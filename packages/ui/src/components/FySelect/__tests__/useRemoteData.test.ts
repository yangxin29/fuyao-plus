import { describe, it, expect, vi, afterEach } from 'vitest'
import { defineComponent, ref, nextTick, type Ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useRemoteData } from '../useRemoteData'
import type { FyCacheConfig, FyPaginationConfig } from '../types'

/** 在真实组件 setup 上下文中运行 composable，使 onUnmounted 正常注册、无告警 */
function withSetup<T>(composable: () => T) {
  let result!: T
  const wrapper = mount(
    defineComponent({
      setup() {
        result = composable()
        return () => null
      },
    }),
  )
  return { result, wrapper }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

afterEach(() => {
  vi.useRealTimers()
})

describe('useRemoteData', () => {
  it('immediate=true 时自动请求并填充 list', async () => {
    const api = vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }])
    const { result } = withSetup(() => useRemoteData({ api, searchKey: 'kw' }))
    await vi.waitFor(() => expect(result.list.value).toHaveLength(2))
    expect(api).toHaveBeenCalledTimes(1)
    expect(result.loading.value).toBe(false)
  })

  it('immediate=false 时不自动请求', () => {
    const api = vi.fn().mockResolvedValue([])
    withSetup(() => useRemoteData({ api, immediate: false }))
    expect(api).not.toHaveBeenCalled()
  })

  it('竞态防护：慢的旧请求不覆盖快的新请求', async () => {
    const api = vi
      .fn()
      .mockImplementationOnce(() => delay(100).then(() => [{ v: 'old' }]))
      .mockImplementationOnce(() => delay(10).then(() => [{ v: 'new' }]))
    const { result } = withSetup(() => useRemoteData({ api, immediate: false }))
    result.fetch(true) // call1 慢
    result.fetch(true) // call2 快
    await vi.waitFor(() => expect(result.list.value).toEqual([{ v: 'new' }]))
    // 等慢请求也回来后，list 仍应是新数据
    await delay(150)
    expect(result.list.value).toEqual([{ v: 'new' }])
  })

  it('search 按 debounceMs 防抖后才发请求', async () => {
    vi.useFakeTimers()
    const api = vi.fn().mockResolvedValue([])
    const { result } = withSetup(() =>
      useRemoteData({ api, searchKey: 'kw', debounceMs: 300, immediate: false }),
    )
    result.search('abc')
    expect(api).not.toHaveBeenCalled()
    vi.advanceTimersByTime(299)
    expect(api).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(300)
    expect(api).toHaveBeenCalledTimes(1)
    expect(api).toHaveBeenCalledWith(expect.objectContaining({ kw: 'abc' }))
  })

  it('fetch(reset=true) 请求前先清空旧列表', () => {
    const api = vi.fn().mockReturnValue(new Promise(() => {})) // 永不 resolve
    const { result } = withSetup(() => useRemoteData({ api, immediate: false }))
    result.list.value = [{ v: 'stale' }]
    result.fetch(true)
    // fetch 同步部分已清空
    expect(result.list.value).toEqual([])
  })

  it('分页：loadMore 追加数据，末页 hasMore=false', async () => {
    const api = vi.fn((params: Record<string, unknown>) => {
      const page = Number(params.page)
      if (page === 1) return Promise.resolve(Array.from({ length: 30 }, (_, i) => ({ id: i })))
      if (page === 2)
        return Promise.resolve(Array.from({ length: 30 }, (_, i) => ({ id: i + 30 })))
      return Promise.resolve([{ id: 999 }]) // < pageSize → 无更多
    })
    const pagination: FyPaginationConfig = { pageSize: 30 }
    const { result } = withSetup(() => useRemoteData({ api, pagination, immediate: false }))
    result.fetch(true)
    await vi.waitFor(() => expect(result.list.value).toHaveLength(30))
    expect(result.hasMore.value).toBe(true)
    result.loadMore()
    await vi.waitFor(() => expect(result.list.value).toHaveLength(60))
    result.loadMore()
    await vi.waitFor(() => expect(result.hasMore.value).toBe(false))
    expect(result.list.value).toHaveLength(61)
  })

  it('API 失败时使用 spareData 兜底', async () => {
    const api = vi.fn().mockRejectedValue(new Error('boom'))
    const spareData = ref([{ v: 'spare' }]) as Ref<unknown[]>
    const { result } = withSetup(() => useRemoteData({ api, spareData, immediate: false }))
    result.fetch(true)
    await vi.waitFor(() => expect(result.list.value).toEqual([{ v: 'spare' }]))
  })

  it('缓存命中时不再发请求', async () => {
    const key = 'cache-hit-' + Math.random().toString(36).slice(2)
    const cache: FyCacheConfig = { key }
    const api1 = vi.fn().mockResolvedValue([{ v: 1 }])
    const { result: r1 } = withSetup(() => useRemoteData({ api: api1, cache, immediate: false }))
    r1.fetch(true)
    await vi.waitFor(() => expect(api1).toHaveBeenCalledTimes(1))

    // 新实例相同 key，immediate 应直接读缓存、不发请求
    const api2 = vi.fn().mockResolvedValue([{ v: 2 }])
    const { result: r2 } = withSetup(() => useRemoteData({ api: api2, cache, immediate: true }))
    expect(r2.list.value).toEqual([{ v: 1 }])
    expect(api2).not.toHaveBeenCalled()
  })

  it('extra 变化时自动重新请求', async () => {
    const api = vi.fn().mockResolvedValue([])
    const extra = ref({ shopId: 1 })
    withSetup(() => useRemoteData({ api, extra, immediate: false }))
    // immediate=false 首次不发请求
    expect(api).not.toHaveBeenCalled()
    // 改变 extra → watch 触发 fetch
    extra.value = { shopId: 2 }
    await nextTick()
    await vi.waitFor(() => expect(api).toHaveBeenCalledTimes(1))
    expect(api).toHaveBeenLastCalledWith(expect.objectContaining({ shopId: 2 }))
  })
})
