<script setup lang="ts">
import { useCountUp } from '@fuyao-plus/ui'
import { ref } from 'vue'

// 目标值变化时，useCountUp 会自动从当前值续滚到新目标（无需手动 start）
const target = ref(1200)
const { text } = useCountUp(target, { duration: 1000, decimals: 2, prefix: '¥' })

const pool = [1200, 8888.88, 42000, 6152.39]
let idx = 0
function next(): void {
  idx = (idx + 1) % pool.length
  target.value = pool[idx]
}
</script>

<template>
  <div class="cu-row">
    <span class="cu-big">{{ text }}</span>
    <button class="cu-btn" @click="next">切换目标</button>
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
