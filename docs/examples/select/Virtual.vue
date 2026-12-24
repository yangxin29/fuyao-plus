<script setup lang="ts">
import { computed, ref } from 'vue'
import { FySelect } from '@fuyao-plus/ui'

const value = ref<number>()
// 一万条 SKU，开启 virtual 后仅渲染可视区域节点，滚动依然流畅
const options = Array.from({ length: 10000 }, (_, i) => ({
  name: `SKU-${String(i + 1).padStart(5, '0')} 商品`,
  code: i + 1,
}))
const picked = computed(() => options.find((o) => o.code === value.value)?.name ?? '未选择')
</script>

<template>
  <FySelect
    v-model="value"
    virtual
    style="width: 260px"
    :options="options"
    :option="{ fieldMap: { labelKey: 'name', valueKey: 'code' } }"
  />
  <div class="fy-demo-status">
    <span>已选：<b>{{ picked }}</b></span>
    <span>选项总数：<b>10000</b>（虚拟滚动，仅渲染可视区）</span>
  </div>
</template>
