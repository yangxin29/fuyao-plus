<script setup lang="ts">
import { useCountUp } from '@fuyao-plus/ui'
import { ref } from 'vue'
import DemoCard from '../components/DemoCard.vue'

// 金额滚动：两位小数 + ¥ 前缀
const amount = ref(6152.39)
const { text: amountText, start: startAmount, reset: resetAmount } = useCountUp(amount, {
  duration: 1500,
  decimals: 2,
  prefix: '¥',
})

// 整数计数：笔数
const count = ref(3086)
const { text: countText, start: startCount, reset: resetCount } = useCountUp(count, {
  duration: 1200,
})

// start() 从当前值滚向目标；已到目标时需先 reset() 回起点再重播
function replayAmount(): void {
  resetAmount()
  startAmount()
}
function replayCount(): void {
  resetCount()
  startCount()
}

// 切换目标验证「续滚」：改 ref 即从当前值滚向新值
const dynamic = ref(1200)
const { text: dynamicText } = useCountUp(dynamic, { duration: 1000, prefix: '¥', decimals: 2 })
const pool = [1200, 8888.88, 42000, 6152.39]
let idx = 0
function switchTarget() {
  idx = (idx + 1) % pool.length
  dynamic.value = pool[idx]
}

// 进视口才滚：把返回的 el 绑到元素，IntersectionObserver 触发后滚一次
const below = ref(8888.88)
const { text: belowText, el: belowEl } = useCountUp(below, {
  duration: 1500,
  decimals: 2,
  prefix: '¥',
  startOnVisible: true,
  visibleThreshold: 0.3,
})
</script>

<template>
  <DemoCard title="金额滚动（useCountUp）" desc="useCountUp 返回响应式 text，直接绑定即可，非组件">
    <p class="big">{{ amountText }}</p>
    <button class="btn" @click="replayAmount()">重新滚动</button>
  </DemoCard>

  <DemoCard title="整数计数" desc="decimals=0，默认千分位">
    <p class="big">{{ countText }}</p>
    <button class="btn" @click="replayCount()">重新滚动</button>
  </DemoCard>

  <DemoCard title="目标变化自动续滚" desc="改目标 ref，从当前值平滑滚到新值">
    <p class="big">{{ dynamicText }}</p>
    <button class="btn" @click="switchTarget">切换目标</button>
  </DemoCard>

  <div class="spacer" />

  <DemoCard
    title="进入视口才滚动（startOnVisible）"
    desc="这张卡在首屏之下：往下滚，卡片进入视口时数字才开始滚（真机验证 IntersectionObserver）"
  >
    <p ref="belowEl" class="big">{{ belowText }}</p>
    <p class="hint">绑 el 到元素，滚进视口后只滚一次；未滚到时始终为 ¥0.00</p>
  </DemoCard>
</template>

<style scoped>
.big {
  margin: 0;
  font-size: 32px;
  font-weight: 700;
  color: var(--el-color-primary);
  font-variant-numeric: tabular-nums;
}
.btn {
  margin-top: 12px;
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  background: var(--fy-bg, #fff);
  border: 1px solid var(--fy-border, #dcdfe6);
  border-radius: var(--fy-radius, 4px);
}
.hint {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--fy-text-secondary, #646a73);
}
.spacer {
  height: 80vh;
}
</style>
