import { describe, it, expect, vi, afterEach } from 'vitest'
import { defineComponent, h, ref, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { useCountUp } from '../useCountUp'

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

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useCountUp', () => {
  it('duration=0 直接落到目标值并按前缀/小数格式化', () => {
    const r = withSetup(() => useCountUp(6152.39, { duration: 0, decimals: 2, prefix: '¥' }))
    expect(r.current.value).toBe(6152.39)
    expect(r.text.value).toBe('¥6,152.39')
  })

  it('千分位 + 前后缀', () => {
    const r = withSetup(
      () => useCountUp(1234567, { duration: 0, prefix: '¥', suffix: ' 元' }),
    )
    expect(r.text.value).toBe('¥1,234,567 元')
  })

  it('thousands=false 不做分隔', () => {
    const r = withSetup(() => useCountUp(1234567, { duration: 0, thousands: false }))
    expect(r.text.value).toBe('1234567')
  })

  it('负数保留符号在前缀前', () => {
    const r = withSetup(() => useCountUp(-1234.5, { duration: 0, decimals: 2, prefix: '¥' }))
    expect(r.text.value).toBe('-¥1,234.50')
  })

  it('reset 回到起始值 from', () => {
    const r = withSetup(() => useCountUp(100, { from: 5, duration: 0 }))
    expect(r.current.value).toBe(100)
    r.reset()
    expect(r.current.value).toBe(5)
  })

  it('目标为 ref 时，变化会续滚到新目标（duration=0 即落定）', async () => {
    const target = ref(10)
    const r = withSetup(() => useCountUp(target, { duration: 0 }))
    expect(r.current.value).toBe(10)
    target.value = 20
    await nextTick()
    expect(r.current.value).toBe(20)
  })

  it('动画模式：受控 rAF 逐帧推进最终到达目标', () => {
    let ts = 0
    const cbs: FrameRequestCallback[] = []
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cbs.push(cb)
      return cbs.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.stubGlobal('performance', { now: () => ts })

    const r = withSetup(() => useCountUp(1000, { duration: 1000 }))
    // 首帧已排入队列，逐帧推进直到 p>=1
    for (let i = 0; i < 6 && cbs.length; i++) {
      ts += 300
      cbs.shift()!(ts)
    }
    expect(r.current.value).toBe(1000)
    expect(r.text.value).toBe('1,000')
  })

  it('immediate=false 时挂载不自动滚动', () => {
    const r = withSetup(() => useCountUp(800, { duration: 0, immediate: false }))
    expect(r.current.value).toBe(0)
    r.start()
    expect(r.current.value).toBe(800)
  })

  it('start() 目标与当前相同时不动（重播需先 reset）', () => {
    const r = withSetup(() => useCountUp(500, { duration: 0 }))
    expect(r.current.value).toBe(500)
    r.start() // 目标仍为 500，delta=0，不应变化
    expect(r.current.value).toBe(500)
  })

  it('reset() 回起点后 start() 重新滚到目标', () => {
    const r = withSetup(() => useCountUp(500, { from: 0, duration: 0 }))
    r.reset()
    expect(r.current.value).toBe(0)
    r.start()
    expect(r.current.value).toBe(500)
  })

  it('startOnVisible:绑定 el 后，进入视口才开始滚动', async () => {
    const cbs: IntersectionObserverCallback[] = []
    class FakeIO {
      cb: IntersectionObserverCallback
      constructor(cb: IntersectionObserverCallback) {
        this.cb = cb
        cbs.push(cb)
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', FakeIO)

    let r!: ReturnType<typeof useCountUp>
    const Host = defineComponent({
      setup() {
        r = useCountUp(500, { startOnVisible: true, duration: 0 })
        return () => h('div', { ref: (e: unknown) => { r.el.value = e as HTMLElement } })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    await nextTick()
    // 尚未进入视口 → 不滚动
    expect(r.current.value).toBe(0)
    // 模拟进入视口
    cbs[0]!([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    expect(r.current.value).toBe(500)
    wrapper.unmount()
  })

  it('startOnVisible:环境不支持 IntersectionObserver 时直接开始', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    let r!: ReturnType<typeof useCountUp>
    const Host = defineComponent({
      setup() {
        r = useCountUp(300, { startOnVisible: true, duration: 0 })
        return () => h('div')
      },
    })
    mount(Host, { attachTo: document.body })
    expect(r.current.value).toBe(300)
  })
})
