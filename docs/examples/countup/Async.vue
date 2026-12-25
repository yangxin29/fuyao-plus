<script setup lang="ts">
import { useCountUp } from '@fuyao-plus/ui'
import { ref } from 'vue'

// 目标做成 ref，请求回来后赋值 → useCountUp 内部 watch 到变化，自动从当前值滚到新值
const amount = ref(0)
const loaded = ref(false)
const { text } = useCountUp(amount, { duration: 1500, decimals: 2, prefix: '¥' })

// 模拟接口：延迟后返回一个金额；再次点击返回新的随机值，演示刷新续滚
function fetchSummary(): Promise<number> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(Math.round(Math.random() * 900000) / 100 + 1000), 600)
  })
}

const loading = ref(false)
async function load(): Promise<void> {
  loading.value = true
  loaded.value = false
  amount.value = await fetchSummary() // 赋值即触发滚动
  loading.value = false
  loaded.value = true
}
</script>

<template>
  <div class="cu-row">
    <span v-if="loaded" class="cu-big">{{ text }}</span>
    <span v-else class="cu-placeholder">等待加载…</span>
    <button class="cu-btn" :disabled="loading" @click="load">
      {{ loading ? '加载中…' : loaded ? '刷新数据' : '加载数据' }}
    </button>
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
.cu-placeholder {
  font-size: 14px;
  color: var(--el-text-color-secondary, #909399);
}
.cu-btn {
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  background: var(--el-bg-color, #fff);
  border: 1px solid var(--el-border-color, #dcdfe6);
  border-radius: var(--el-border-radius-base, 4px);
}
.cu-btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>
