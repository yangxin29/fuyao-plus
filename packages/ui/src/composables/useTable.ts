import { onUnmounted, ref, watch, type Ref } from 'vue'

/** 请求函数：接收合并后的参数，返回原始响应（结构由 normalize/formatResult 适配） */
export type FyTableApi = (params: Record<string, unknown>) => Promise<unknown>

/** 归一化后的数据结构 */
export interface FyTableResult<T> {
  list: T[]
  total: number
}

export interface UseTableOptions<T> {
  /** 初始查询参数；reset() 会恢复到这份 */
  defaultParams?: Record<string, unknown>
  /** 页码字段名，默认 'page'（对齐后端可改成 'pageNum' 等） */
  pageKey?: string
  /** 每页条数字段名，默认 'pageSize' */
  sizeKey?: string
  /** 初始每页条数，默认 20 */
  pageSize?: number
  /** 挂载后是否立即请求，默认 true */
  immediate?: boolean
  /** 发请求前对参数做最后清洗/补充（如日期范围拆 start/end） */
  beforeFetch?: (params: Record<string, unknown>) => Record<string, unknown>
  /** 适配不同后端响应结构 → { list, total }；缺省按 { list, total } / 裸数组解析 */
  formatResult?: (res: unknown) => FyTableResult<T>
  /** search() 防抖毫秒，默认 0（不防抖） */
  debounce?: number
  /** 外部依赖参数，变化时自动回第 1 页重查 */
  extra?: Ref<Record<string, unknown> | undefined>
}

export interface UseTableReturn<T> {
  /** 当前页数据 */
  data: Ref<T[]>
  /** 加载中 */
  loading: Ref<boolean>
  /** 总条数（来自后端；裸数组时等于长度） */
  total: Ref<number>
  /** 当前页码 */
  page: Ref<number>
  /** 当前每页条数 */
  pageSize: Ref<number>
  /** 当前生效的查询参数（不含分页字段） */
  params: Ref<Record<string, unknown>>
  /** 最近一次请求的错误（成功时置 null） */
  error: Ref<unknown>
  /** 用「当前参数 + 当前页」重查（刷新，不跳页） */
  refresh: () => void
  /** 合并新参数并回第 1 页重查（查询） */
  search: (patch?: Record<string, unknown>) => void
  /** 恢复 defaultParams、回第 1 页、重查（重置） */
  reset: () => void
  /** 切换到指定页 */
  setPage: (n: number) => void
  /** 修改每页条数并回第 1 页 */
  setPageSize: (n: number) => void
}

/** 默认响应解析：裸数组 → {list, total:长度}；对象 → 取 list/total，缺 total 用长度兜底 */
function defaultNormalize<T>(res: unknown): FyTableResult<T> {
  if (Array.isArray(res)) return { list: res as T[], total: res.length }
  const obj = (res ?? {}) as { list?: T[]; total?: number }
  const list = Array.isArray(obj.list) ? obj.list : []
  return { list, total: Number(obj.total) || list.length }
}

/**
 * 表格数据编排（无头 composable）：只管「参数 → 请求 → 竞态 → 分页 → loading/total」，不碰 UI。
 * 用法：`const { data, loading, total, search, setPage } = useTable(api, { defaultParams: {...} })`
 *
 * 任意后端结构靠 `formatResult` 适配；分页字段名靠 `pageKey/sizeKey` 配置；请求方式靠注入 `api` —— 三者均可解耦，库不强绑。
 */
export function useTable<T = Record<string, unknown>>(
  api: FyTableApi,
  options: UseTableOptions<T> = {},
): UseTableReturn<T> {
  const {
    pageKey = 'page',
    sizeKey = 'pageSize',
    immediate = true,
    beforeFetch,
    formatResult,
    debounce = 0,
    extra,
  } = options

  const cloneDefaults = (): Record<string, unknown> => ({ ...(options.defaultParams ?? {}) })

  const data = ref<T[]>([]) as Ref<T[]>
  const loading = ref(false)
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(options.pageSize ?? 20)
  const params = ref<Record<string, unknown>>(cloneDefaults())
  const error = ref<unknown>(null)

  /** 竞态防护：每次请求自增，响应回来非最新则丢弃（沿用 useRemoteData 模式） */
  let requestId = 0
  let debounceTimer: ReturnType<typeof setTimeout> | null = null
  let destroyed = false
  onUnmounted(() => {
    destroyed = true
    if (debounceTimer) clearTimeout(debounceTimer)
  })

  /** 缝①：分页状态 + 查询参数 → 请求参数（extra < params < 分页字段，最后过 beforeFetch） */
  function buildParams(): Record<string, unknown> {
    const merged: Record<string, unknown> = {
      ...(extra?.value ?? {}),
      ...params.value,
      [pageKey]: page.value,
      [sizeKey]: pageSize.value,
    }
    return beforeFetch ? beforeFetch(merged) : merged
  }

  /** 缝②：原始响应 → { list, total } */
  function normalize(res: unknown): FyTableResult<T> {
    return formatResult ? formatResult(res) : defaultNormalize<T>(res)
  }

  /** 缝③：唯一请求核心，所有触发方法都走它 */
  async function fetch(): Promise<void> {
    if (destroyed) return
    const currentId = ++requestId
    loading.value = true
    error.value = null
    try {
      const res = await api(buildParams())
      // 竞态：非最新请求的结果直接丢弃
      if (currentId !== requestId || destroyed) return
      const { list, total: t } = normalize(res)
      data.value = list
      total.value = t
    } catch (e) {
      if (currentId !== requestId || destroyed) return
      error.value = e
    } finally {
      if (currentId === requestId && !destroyed) loading.value = false
    }
  }

  /** 取消挂起的防抖请求 */
  function cancelPending(): void {
    if (debounceTimer) {
      clearTimeout(debounceTimer)
      debounceTimer = null
    }
  }

  /** 立即请求：先取消挂起的防抖，避免过期搜索覆盖本次操作 */
  function runNow(): void {
    cancelPending()
    void fetch()
  }

  function refresh(): void {
    runNow()
  }

  function search(patch?: Record<string, unknown>): void {
    if (patch) params.value = { ...params.value, ...patch }
    page.value = 1
    if (debounce > 0) {
      cancelPending()
      debounceTimer = setTimeout(() => {
        debounceTimer = null
        void fetch()
      }, debounce)
    } else {
      runNow()
    }
  }

  function reset(): void {
    params.value = cloneDefaults()
    page.value = 1
    runNow()
  }

  function setPage(n: number): void {
    page.value = n
    runNow()
  }

  function setPageSize(n: number): void {
    pageSize.value = n
    page.value = 1
    runNow()
  }

  // 外部依赖参数变化 → 回第 1 页重查
  if (extra) {
    watch(
      () => JSON.stringify(extra.value ?? {}),
      () => {
        page.value = 1
        runNow()
      },
    )
  }

  if (immediate) void fetch()

  return {
    data,
    loading,
    total,
    page,
    pageSize,
    params,
    error,
    refresh,
    search,
    reset,
    setPage,
    setPageSize,
  }
}
