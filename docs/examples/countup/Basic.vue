<script setup lang="ts">
import { useCountUp } from '@fuyao-plus/ui'
import { ref } from 'vue'

// 金额滚动：¥ 前缀 + 两位小数 + 千分位
const amount = ref(6152.39)
const { text, start, reset } = useCountUp(amount, {
  duration: 1500,
  decimals: 2,
  prefix: '¥',
})

// start() 从当前值滚向目标；已到目标时需先 reset() 回起点再重播
function replay(): void {
  reset()
  start()
}
</script>

<template>
  <div class="cu-row">
    <span class="cu-big">{{ text }}</span>
    <button class="cu-btn" @click="replay">重新滚动</button>
  </div>
</template>

<style scoped>
.cu-row {
  display: flex;
  gap: 16px;
  align-items: center;
}
.cu-big {
  font-size: 32px;
  font-weight: 700;
  color: var(--el-color-primary);
  font-variant-numeric: tabular-nums;
}
.cu-btn {
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  background: var(--el-bg-color, #fff);
  border: 1px solid var(--el-border-color, #dcdfe6);
  border-radius: var(--el-border-radius-base, 4px);
}
</style>
