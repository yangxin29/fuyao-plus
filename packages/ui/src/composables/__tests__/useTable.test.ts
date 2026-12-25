import { describe, it, expect, vi, afterEach } from 'vitest'
import { defineComponent, ref, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { useTable } from '../useTable'

/** 在组件 setup 中运行 composable，使 onUnmounted 正常注册 */
function withSetup<T>(fn: () => T): T {
  let result!: T
  mount(
    defineComponent({
      setup() {
        result = fn()
        return () => null
      },
    }),
  )
  return result
}

/** 冲刷微任务，让已 resolve 的 fetch 落定 */
async function flush(): Promise<void> {
  for (let i = 0; i < 8; i++) await Promise.resolve()
  await nextTick()
}

afterEach(() => {
  vi.useRealTimers()
})

describe('useTable', () => {
  it('immediate 默认挂载即查，并带默认分页字段', async () => {
    const api = vi.fn().mockResolvedValue({ list: [{ id: 1 }], total: 1 })
    const r = withSetup(() => useTable(api))
    await flush()
    expect(api).toHaveBeenCalledTimes(1)
    expect(api.mock.calls[0][0]).toMatchObject({ page: 1, pageSize: 20 })
    expect(r.data.value).toEqual([{ id: 1 }])
    expect(r.total.value).toBe(1)
    expect(r.loading.value).toBe(false)
  })

  it('immediate=false 挂载不查，refresh 后才查', async () => {
    const api = vi.fn().mockResolvedValue({ list: [], total: 0 })
    const r = withSetup(() => useTable(api, { immediate: false }))
    await flush()
    expect(api).not.toHaveBeenCalled()
    r.refresh()
    await flush()
    expect(api).toHaveBeenCalledTimes(1)
  })

  it('裸数组响应兜底：total = 数组长度', async () => {
    const api = vi.fn().mockResolvedValue([{ a: 1 }, { a: 2 }, { a: 3 }])
    const r = withSetup(() => useTable(api))
    await flush()
    expect(r.data.value).toHaveLength(3)
    expect(r.total.value).toBe(3)
  })

  it('formatResult 适配任意后端结构', async () => {
    const api = vi.fn().mockResolvedValue({ data: { records: [{ x: 9 }], count: 128 } })
    const r = withSetup(() =>
      useTable(api, {
        formatResult: (res) => {
          const d = (res as any).data
          return { list: d.records, total: d.count }
        },
      }),
    )
    await flush()
    expect(r.data.value).toEqual([{ x: 9 }])
    expect(r.total.value).toBe(128)
  })

  it('pageKey/sizeKey 自定义分页字段名', async () => {
    const api = vi.fn().mockResolvedValue([])
    withSetup(() => useTable(api, { pageKey: 'pageNum', sizeKey: 'limit', pageSize: 50 }))
    await flush()
    expect(api.mock.calls[0][0]).toMatchObject({ pageNum: 1, limit: 50 })
  })

  it('beforeFetch 发请求前清洗参数', async () => {
    const api = vi.fn().mockResolvedValue([])
    withSetup(() =>
      useTable(api, {
        defaultParams: { range: ['A', 'B'] },
        beforeFetch: (p) => {
          const { range, ...rest } = p as any
          return { ...rest, start: range[0], end: range[1] }
        },
      }),
    )
    await flush()
    const sent = api.mock.calls[0][0]
    expect(sent).toMatchObject({ start: 'A', end: 'B' })
    expect(sent.range).toBeUndefined()
  })

  it('search 合并参数并回到第 1 页', async () => {
    const api = vi.fn().mockResolvedValue([])
    const r = withSetup(() => useTable(api, { immediate: false }))
    r.setPage(3)
    r.search({ keyword: 'abc' })
    await flush()
    expect(r.page.value).toBe(1)
    expect(r.params.value).toMatchObject({ keyword: 'abc' })
    expect(api.mock.calls.at(-1)![0]).toMatchObject({ keyword: 'abc', page: 1 })
  })

  it('search 防抖：连续调用只发最后一次', async () => {
    vi.useFakeTimers()
    const api = vi.fn().mockResolvedValue([])
    const r = withSetup(() => useTable(api, { immediate: false, debounce: 300 }))
    r.search({ k: 1 })
    r.search({ k: 2 })
    r.search({ k: 3 })
    expect(api).not.toHaveBeenCalled()
    vi.advanceTimersByTime(300)
    await vi.runOnlyPendingTimersAsync()
    expect(api).toHaveBeenCalledTimes(1)
    expect(api.mock.calls[0][0]).toMatchObject({ k: 3 })
  })

  it('reset 恢复 defaultParams 并回第 1 页', async () => {
    const api = vi.fn().mockResolvedValue([])
    const r = withSetup(() => useTable(api, { defaultParams: { status: 'PAID' } }))
    r.search({ status: 'DONE', extra1: 'x' })
    await flush()
    r.reset()
    await flush()
    expect(r.params.value).toEqual({ status: 'PAID' })
    expect(r.page.value).toBe(1)
  })

  it('setPage 保留参数换页，setPageSize 回第 1 页', async () => {
    const api = vi.fn().mockResolvedValue([])
    const r = withSetup(() => useTable(api, { immediate: false }))
    r.setPage(2)
    await flush()
    expect(api.mock.calls.at(-1)![0]).toMatchObject({ page: 2 })
    r.setPageSize(100)
    await flush()
    expect(r.page.value).toBe(1)
    expect(api.mock.calls.at(-1)![0]).toMatchObject({ page: 1, pageSize: 100 })
  })

  it('竞态：慢的旧请求不覆盖新请求结果', async () => {
    let resolve1: (v: unknown) => void = () => {}
    const api = vi
      .fn()
      .mockImplementationOnce(() => new Promise((r) => { resolve1 = r }))
      .mockImplementationOnce(() => Promise.resolve({ list: [{ p: 'new' }], total: 2 }))
    const r = withSetup(() => useTable(api, { immediate: false }))
    r.refresh() // 第一个请求挂起
    r.refresh() // 第二个请求立即返回
    await flush()
    expect(r.data.value).toEqual([{ p: 'new' }])
    resolve1({ list: [{ p: 'old' }], total: 1 }) // 旧请求迟到
    await flush()
    // 旧结果被丢弃，data 仍是新结果
    expect(r.data.value).toEqual([{ p: 'new' }])
    expect(r.total.value).toBe(2)
  })

  it('extra 变化自动回第 1 页重查', async () => {
    const api = vi.fn().mockResolvedValue([])
    const extra = ref<Record<string, unknown>>({ shopId: 1 })
    const r = withSetup(() => useTable(api, { extra }))
    await flush()
    r.setPage(4)
    await flush()
    extra.value = { shopId: 2 }
    await flush()
    expect(r.page.value).toBe(1)
    expect(api.mock.calls.at(-1)![0]).toMatchObject({ shopId: 2, page: 1 })
  })

  it('请求失败置 error，成功后清空', async () => {
    const err = new Error('boom')
    const api = vi.fn().mockRejectedValueOnce(err).mockResolvedValueOnce([])
    const r = withSetup(() => useTable(api, { immediate: false }))
    r.refresh()
    await flush()
    expect(r.error.value).toBe(err)
    expect(r.loading.value).toBe(false)
    r.refresh()
    await flush()
    expect(r.error.value).toBeNull()
  })

  it('防抖挂起时穿插 reset：过期搜索不再触发', async () => {
    vi.useFakeTimers()
    const api = vi.fn().mockResolvedValue([])
    const r = withSetup(() => useTable(api, { immediate: false, debounce: 300 }))
    r.search({ keyword: 'abc' }) // 只排定时器，未发请求
    expect(api).not.toHaveBeenCalled()
    r.reset() // 立即查，应取消挂起的搜索
    await vi.runOnlyPendingTimersAsync()
    vi.advanceTimersByTime(300) // 即便定时器已清，推进也不该再发
    await vi.runOnlyPendingTimersAsync()
    expect(api).toHaveBeenCalledTimes(1) // 只有 reset 这一次
    expect(api.mock.calls[0][0]).not.toHaveProperty('keyword')
  })

  it('防抖挂起时穿插 setPage：过期搜索不再覆盖翻页', async () => {
    vi.useFakeTimers()
    const api = vi.fn().mockResolvedValue([])
    const r = withSetup(() => useTable(api, { immediate: false, debounce: 300 }))
    r.search({ keyword: 'abc' })
    r.setPage(3) // 立即翻页，取消挂起的搜索请求
    vi.advanceTimersByTime(300)
    await vi.runOnlyPendingTimersAsync()
    expect(api).toHaveBeenCalledTimes(1) // 只剩翻页这一次，过期搜索不再重发
    // 搜索词已作为参数立即生效（防抖只延迟请求），翻页自然带上
    expect(api.mock.calls[0][0]).toMatchObject({ keyword: 'abc', page: 3 })
  })
})
