<script setup lang="ts">
import { FySearchForm, type FySearchField } from '@fuyao-plus/ui'
import { ref } from 'vue'

const result = ref<Record<string, any> | null>(null)

const fields: FySearchField[] = [
  { field: 'keyword', label: '关键字', component: 'Input', componentProps: { placeholder: '订单号 / 名称', clearable: true } },
  {
    field: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      options: [
        { label: '全部', value: '' },
        { label: '已支付', value: 'paid' },
        { label: '待支付', value: 'unpaid' },
      ],
      clearable: true,
    },
  },
  { field: 'amount', label: '金额下限', component: 'InputNumber', componentProps: { min: 0 } },
  { field: 'flag', label: '仅看异常', component: 'Switch' },
  { field: 'seller', label: '卖家', component: 'Input' },
  { field: 'channel', label: '渠道', component: 'Input' },
]

function onSearch(values: Record<string, any>): void {
  result.value = values
}
</script>

<template>
  <div class="ex">
    <FySearchForm :fields="fields" :base-col-props="{ span: 6 }" @search="onSearch" />
    <pre class="ex-echo">{{ result ? JSON.stringify(result, null, 2) : '点「查询」后这里回显 search 事件抛出的表单值' }}</pre>
  </div>
</template>

<style scoped>
.ex { display: flex; flex-direction: column; gap: 12px; width: 100%; }
.ex-echo { padding: 12px; margin: 0; font-family: var(--fy-font-mono, monospace); font-size: 12px; background: var(--el-fill-color-light, #f6f7f9); border-radius: 6px; }
</style>
