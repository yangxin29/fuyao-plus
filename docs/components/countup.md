# CountUp 数字滚动

`useCountUp` 是一个 **composable（非组件）**：给它一个目标值，它返回一个响应式的、会自己从起点累加/递减到目标的格式化文本。适合金额、笔数等「数字往上跳」的展示。

> 因为它依赖 Vue 的响应式与组件生命周期（`onUnmounted` 清理动画帧），所以放在 `@fuyao-plus/ui`，而非框架无关的 `@fuyao-plus/utils`。

<script setup>
import Basic from '../examples/countup/Basic.vue'
import BasicSrc from '../examples/countup/Basic.vue?raw'
import Dynamic from '../examples/countup/Dynamic.vue'
import DynamicSrc from '../examples/countup/Dynamic.vue?raw'
import Async from '../examples/countup/Async.vue'
import AsyncSrc from '../examples/countup/Async.vue?raw'

const basicApi = [
  { name: 'target', type: 'number | Ref<number> | (() => number)', desc: '目标值，支持数字 / ref / getter' },
  { name: 'from', type: 'number', def: '0', desc: '起始值' },
  { name: 'duration', type: 'number', def: '1500', desc: '动画时长(ms)；<=0 直接落定' },
  { name: 'decimals', type: 'number', def: '0', desc: '小数位数' },
  { name: 'prefix / suffix', type: 'string', def: "''", desc: '前缀（如 ¥）/ 后缀' },
  { name: 'thousands', type: 'boolean', def: 'true', desc: '是否千分位分隔' },
]
const returnApi = [
  { name: 'text', type: 'ComputedRef<string>', desc: '格式化后的展示字符串，直接绑模板' },
  { name: 'current', type: 'Ref<number>', desc: '当前数值（动画过程中实时变化）' },
  { name: 'start(to?)', type: '() => void', desc: '从当前值滚向目标（不传 to 用绑定目标）' },
  { name: 'reset()', type: '() => void', desc: '复位到 from' },
]
const dynamicApi = [
  { name: 'easing', type: "'linear' | 'easeOut' | 'easeInOut' | ((t) => number)", def: "'easeOut'", desc: '缓动预设或自定义函数' },
  { name: 'separator', type: "string", def: "','", desc: '千分位分隔符' },
  { name: 'immediate', type: 'boolean', def: 'true', desc: '挂载后是否立即滚动' },
  { name: 'startOnVisible', type: 'boolean', def: 'false', desc: '进入视口才开始滚（需把返回的 el 绑到元素）' },
  { name: 'visibleThreshold', type: 'number', def: '0', desc: '触发滚动的可见比例阈值(0~1)' },
]
</script>

## 基础用法（金额）

传目标值 + 格式化配置，把返回的 `text` 直接绑到模板即可。「重新滚动」需先 `reset()` 回起点再 `start()`（因为 `start()` 是从**当前值**滚向目标，已在目标时 delta 为 0）。

<Demo title="金额滚动" :code="BasicSrc"><Basic /></Demo>
<ApiTable :rows="basicApi" />

### 返回值

<ApiTable :rows="returnApi" />

## 目标变化自动续滚

`target` 传 `ref` 或 getter 时，值一变就自动从**当前值**平滑滚向新目标，无需手动调 `start()`。适合数据刷新后重新累加的场景。

<Demo title="目标切换续滚" :code="DynamicSrc"><Dynamic /></Demo>
<ApiTable :rows="dynamicApi" />

## 配合异步数据

真实场景里目标值往往来自接口。**把目标做成 `ref`，请求回来后赋值即可**——`useCountUp` 内部 `watch` 了目标，值一变就自动从当前值滚到新值，无需手动调 `start()`。再次赋值（轮询/刷新）同样会续滚。

<Demo title="模拟接口加载 / 刷新" :code="AsyncSrc"><Async /></Demo>

```vue
<script setup lang="ts">
import { useCountUp } from '@fuyao-plus/ui'
import { ref, onMounted } from 'vue'

const amount = ref(0) // 先给 0
const { text } = useCountUp(amount, { duration: 1500, decimals: 2, prefix: '¥' })

onMounted(async () => {
  const res = await fetchSummary()
  amount.value = res.totalAmount // 一赋值，自动从 0 滚到目标
})
</script>

<template>
  <span>{{ text }}</span>
</template>
```

> 若不想让目标常驻响应式、只想「数据到位那一刻滚一次」，可改用命令式：`useCountUp(0, { immediate: false })`，拿到数据后调 `start(res.total)`。加载态可用 `v-if` 控制数字显隐（见上方示例）。

## 进入视口再滚动

数字卡片在首屏之下时，`immediate` 会在挂载时就滚完、用户反而看不到过程。用 `startOnVisible` 让它在滚进视口时才开滚——把返回的 `el` 绑到目标元素即可（靠 `IntersectionObserver`，不是组件专属）：

```vue
<script setup lang="ts">
import { useCountUp } from '@fuyao-plus/ui'
import { ref } from 'vue'

const amount = ref(6152.39)
const { text, el } = useCountUp(amount, {
  decimals: 2,
  prefix: '¥',
  startOnVisible: true,
  visibleThreshold: 0.2, // 露出 20% 时触发
})
</script>

<template>
  <span ref="el">{{ text }}</span>
</template>
```

> 环境不支持 `IntersectionObserver`，或忘了绑 `el` 时，会**自动回退为立即滚动**，不会一直空着。

## 完整用法

```vue
<script setup lang="ts">
import { useCountUp } from '@fuyao-plus/ui'
import { ref } from 'vue'

const amount = ref(6152.39)
const { text, start, reset } = useCountUp(amount, {
  duration: 1500,
  decimals: 2,
  prefix: '¥',
})
</script>

<template>
  <span>{{ text }}</span>
</template>
```

## 说明

- **无障碍**：系统开启「减少动态效果」(`prefers-reduced-motion`) 时直接落定到目标，不做动画。
- **无泄漏**：组件卸载时自动 `cancelAnimationFrame`。
- **SSR 安全**：`window` / `matchMedia` 均有存在性守卫。
- **跨端预留**：动画驱动用的是 `requestAnimationFrame`。若将来要在小程序等无 rAF 的文本环境复用，应把插值内核下沉为注入式 ticker 的纯函数（见仓库决策记录），当前不预拆。
