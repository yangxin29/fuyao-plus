import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'

/** 缓动预设 */
export type FyCountUpEasing = 'linear' | 'easeOut' | 'easeInOut'

export interface UseCountUpOptions {
  /** 起始值，默认 0 */
  from?: number
  /** 动画时长(ms)，默认 1500；<=0 或系统「减少动态效果」时直接跳到目标 */
  duration?: number
  /** 小数位数，默认 0 */
  decimals?: number
  /** 前缀，如 '¥' */
  prefix?: string
  /** 后缀 */
  suffix?: string
  /** 是否千分位分隔，默认 true */
  thousands?: boolean
  /** 分隔符，默认 ',' */
  separator?: string
  /** 缓动函数或预设名，默认 'easeOut' */
  easing?: FyCountUpEasing | ((t: number) => number)
  /** 挂载后是否立即滚动到目标，默认 true */
  immediate?: boolean
  /** 进入视口才开始滚动（需把返回的 el 绑到目标元素），默认 false */
  startOnVisible?: boolean
  /** 触发滚动的可见比例阈值(0~1)，默认 0 */
  visibleThreshold?: number
}

export interface UseCountUpReturn {
  /** 当前数值（动画过程中实时变化） */
  current: Ref<number>
  /** 格式化后的展示字符串，直接绑定到模板 */
  text: ComputedRef<string>
  /** 手动开始/重滚动；不传 to 则滚向目标值 */
  start: (to?: number) => void
  /** 复位到起始值 */
  reset: () => void
  /** 需绑定到目标元素的 ref（仅 startOnVisible=true 时使用） */
  el: Ref<HTMLElement | null>
}

const EASINGS: Record<FyCountUpEasing, (t: number) => number> = {
  linear: (t) => t,
  easeOut: (t) => 1 - Math.pow(1 - t, 3),
  easeInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * 数字滚动效果：把目标值以动画方式从起始值累加/递减到目标，返回响应式格式化文本。
 * 用法：`const { text } = useCountUp(6152.39, { decimals: 2, prefix: '¥' })`
 *
 * 目标值支持传数字 / ref / getter；目标变化会自动从当前值续滚到新目标。
 */
export function useCountUp(
  target: number | Ref<number> | (() => number),
  options: UseCountUpOptions = {},
): UseCountUpReturn {
  const {
    from = 0,
    duration = 1500,
    decimals = 0,
    prefix = '',
    suffix = '',
    thousands = true,
    separator = ',',
    easing = 'easeOut',
    immediate = true,
    startOnVisible = false,
    visibleThreshold = 0,
  } = options

  const readTarget = (): number => {
    const raw = typeof target === 'function' ? target() : isRefLike(target) ? target.value : target
    const n = Number(raw)
    return Number.isFinite(n) ? n : 0
  }

  const current = ref(from)
  const el = ref<HTMLElement | null>(null)
  let rafId: number | null = null
  let io: IntersectionObserver | null = null
  let visibleDone = false

  function format(n: number): string {
    const neg = n < 0
    const fixed = Math.abs(n).toFixed(decimals)
    const [intPart, decPart] = fixed.split('.')
    const int = thousands && separator ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : intPart
    const body = decPart ? `${int}.${decPart}` : int
    return `${neg ? '-' : ''}${prefix}${body}${suffix}`
  }

  const text = computed(() => format(current.value))

  function cancel(): void {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
  }

  function start(to?: number): void {
    const dest = to !== undefined ? to : readTarget()
    cancel()
    const ease = typeof easing === 'function' ? easing : EASINGS[easing] ?? EASINGS.easeOut
    // 无动画场景：时长<=0 或系统要求减少动态效果，直接落定
    if (duration <= 0 || prefersReducedMotion()) {
      current.value = dest
      return
    }
    const begin = current.value
    const delta = dest - begin
    if (delta === 0) return
    const t0 = performance.now()
    const step = (now: number): void => {
      const p = Math.min((now - t0) / duration, 1)
      current.value = begin + delta * ease(p)
      if (p < 1) {
        rafId = requestAnimationFrame(step)
      } else {
        current.value = dest
        rafId = null
      }
    }
    rafId = requestAnimationFrame(step)
  }

  function reset(): void {
    cancel()
    current.value = from
  }

  // 目标变化时从当前值续滚到新目标（startOnVisible 未触发前先不抢跑）
  watch(
    () => readTarget(),
    (v) => {
      if (startOnVisible && !visibleDone) return
      start(v)
    },
  )

  function cleanupIO(): void {
    if (io) {
      io.disconnect()
      io = null
    }
  }

  if (!startOnVisible && immediate) start()

  onMounted(() => {
    if (!startOnVisible) return
    // 环境不支持或未绑定 el → 直接开始，避免永远不显示
    if (typeof IntersectionObserver === 'undefined' || !el.value) {
      visibleDone = true
      start()
      return
    }
    io = new IntersectionObserver(
      (entries) => {
        if (visibleDone) return
        if (entries.some((e) => e.isIntersecting)) {
          visibleDone = true
          start()
          cleanupIO()
        }
      },
      { threshold: visibleThreshold },
    )
    io.observe(el.value)
  })

  onUnmounted(() => {
    cleanupIO()
    cancel()
  })

  return { current, text, start, reset, el }
}

/** 轻量判断是否为 ref（避免额外引入 isRef 造成对 vue 内部 API 的耦合） */
function isRefLike(v: unknown): v is Ref<number> {
  return typeof v === 'object' && v !== null && 'value' in v
}
