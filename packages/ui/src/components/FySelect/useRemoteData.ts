import { ref, watch, onUnmounted, type Ref } from 'vue'
import type { FyCacheConfig, FyFieldMap, FyPaginationConfig, FySelectOption } from './types'

/** 简易全局缓存 Map */
const cacheMap = new Map<string, { data: unknown[]; time: number }>()

interface UseRemoteDataOptions {
  api?: (params: Record<string, unknown>) => Promise<unknown[]>
  fieldMap?: FyFieldMap
  extra?: Ref<Record<string, unknown> | undefined>
  searchKey?: string
  debounceMs?: number
  cache?: FyCacheConfig
  pagination?: FyPaginationConfig
  immediate?: boolean
  spareData?: Ref<unknown[] | undefined>
}

export function useRemoteData(opts: UseRemoteDataOptions) {
  const list: Ref<FySelectOption[]> = ref([])
  const loading = ref(false)
  const hasMore = ref(true)

  /** 竞态防护:每次请求递增,响应回来时如果不是最新则丢弃 */
  let requestId = 0

  /** 分页状态 */
  const pageIndex = ref(1)
  const pageSize = ref(opts.pagination?.pageSize ?? 30)

  /** 搜索关键字 */
  const keyword = ref('')

  /** 防抖 timer */
  let debounceTimer: ReturnType<typeof setTimeout> | null = null

  /** 组件销毁标记 */
  let destroyed = false
  onUnmounted(() => {
    destroyed = true
    if (debounceTimer) clearTimeout(debounceTimer)
  })

  /** 生成缓存 key */
  function getCacheKey(): string | null {
    if (!opts.cache?.key) return null
    const parts = [opts.cache.key, keyword.value, JSON.stringify(opts.extra?.value ?? {})]
    return parts.join('|')
  }

  /** 读缓存 */
  function readCache(key: string): unknown[] | null {
    const entry = cacheMap.get(key)
    if (!entry) return null
    if (opts.cache?.ttl && Date.now() - entry.time > opts.cache.ttl) {
      cacheMap.delete(key)
      return null
    }
    return entry.data
  }

  /** 写缓存 */
  function writeCache(key: string, data: unknown[]) {
    cacheMap.set(key, { data, time: Date.now() })
  }

  /** 核心请求函数 */
  async function fetch(reset = true) {
    if (!opts.api || destroyed) return

    if (reset) {
      pageIndex.value = 1
      list.value = []
      hasMore.value = true
    }

    const currentId = ++requestId
    loading.value = true

    try {
      const params: Record<string, unknown> = {
        ...(opts.extra?.value ?? {}),
      }
      if (opts.searchKey) {
        params[opts.searchKey] = keyword.value
      }
      if (opts.pagination) {
        params.page = pageIndex.value
        params.pageSize = pageSize.value
      }

      const res = await opts.api(params)

      // 竞态检查:如果不是最新请求的结果,丢弃
      if (currentId !== requestId || destroyed) return

      const data = (Array.isArray(res) ? res : []) as FySelectOption[]

      if (reset) {
        list.value = data
      } else {
        list.value = [...list.value, ...data]
      }

      // 分页判断:返回数据 < pageSize 说明没有更多了
      if (opts.pagination) {
        hasMore.value = data.length >= pageSize.value
      }

      // 写缓存
      const ck = getCacheKey()
      if (ck && reset) writeCache(ck, list.value)
    } catch {
      if (currentId !== requestId || destroyed) return
      // API 失败 → 使用兜底数据
      if (opts.spareData?.value?.length) {
        list.value = opts.spareData.value as FySelectOption[]
      }
    } finally {
      if (currentId === requestId && !destroyed) {
        loading.value = false
      }
    }
  }

  /** 加载下一页 */
  function loadMore() {
    if (!hasMore.value || loading.value) return
    pageIndex.value++
    fetch(false)
  }

  /** 防抖搜索 */
  function search(kw: string) {
    keyword.value = kw
    if (debounceTimer) clearTimeout(debounceTimer)
    const delay = opts.debounceMs ?? 300
    debounceTimer = setTimeout(() => {
      fetch(true)
    }, delay)
  }

  /** 尝试从缓存加载(用于初始化时避免重复请求) */
  function tryLoadCache(): boolean {
    const ck = getCacheKey()
    if (!ck) return false
    const cached = readCache(ck)
    if (cached) {
      list.value = cached as Record<string, unknown>[]
      return true
    }
    return false
  }

  /** 清除缓存 */
  function clearCache() {
    if (opts.cache?.key) {
      // 清除该 key 前缀的所有缓存
      for (const k of cacheMap.keys()) {
        if (k.startsWith(opts.cache.key + '|')) {
          cacheMap.delete(k)
        }
      }
    }
  }

  // 监听 extra 变化 → 重新请求
  if (opts.extra) {
    watch(
      () => JSON.stringify(opts.extra!.value ?? {}),
      () => {
        if (opts.api) fetch(true)
      },
    )
  }

  // 立即请求
  if (opts.immediate !== false && opts.api) {
    if (!tryLoadCache()) {
      fetch(true)
    }
  }

  return {
    list,
    loading,
    hasMore,
    keyword,
    fetch,
    search,
    loadMore,
    clearCache,
  }
}
