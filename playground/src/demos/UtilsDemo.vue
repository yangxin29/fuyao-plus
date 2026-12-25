<script setup lang="ts">
import { formatMoney } from '@fuyao-plus/utils'
import DemoCard from '../components/DemoCard.vue'
</script>

<template>
  <DemoCard title="@fuyao-plus/utils" desc="纯函数工具集">
    <p class="money">
      {{ formatMoney(1234567.891, { symbol: '¥' }) }}
    </p>
  </DemoCard>
</template>

<style scoped>
.money {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: var(--el-color-primary);
}
</style>
