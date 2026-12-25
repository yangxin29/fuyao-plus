<script setup lang="ts">
import { FyTable, type FyTableColumn } from '@fuyao-plus/ui'
import { ref } from 'vue'

interface Row { id: number; name: string; amount: number }
const pool: Row[] = Array.from({ length: 40 }, (_, i) => ({
  id: i + 1,
  name: `商品-${i + 1}`,
  amount: (i + 1) * 88.8,
}))

// 模拟一个「字段名很野」的后端：分页入参叫 pageNum/pageSize，响应包在 data.records/totalCount
function wildApi(params: Record<string, unknown>): Promise<{ data: { records: Row[]; totalCount: number } }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const page = Number(params.pageNum ?? 1)
      const size = Number(params.pageSize ?? 10)
      resolve({ data: { records: pool.slice((page - 1) * size, page * size), totalCount: pool.length } })
    }, 250)
  })
}

const columns: FyTableColumn[] = [
  { prop: 'id', label: 'ID', width: 80 },
  { prop: 'name', label: '名称' },
  { prop: 'amount', label: '金额', formatter: 'money', align: 'right' },
]

// —— 受控模式：数据完全由外部给，组件不管请求 ——
const staticData = ref<Row[]>(pool.slice(0, 5))
</script>

<template>
  <div class="ex">
    <h4 class="ex-tip">适配后端字段（api 模式）：pageKey/sizeKey 改分页字段名，dataField/totalField 支持点路径</h4>
    <FyTable
      :columns="columns"
      :api="wildApi"
      page-key="pageNum"
      size-key="pageSize"
      data-field="data.records"
      total-field="data.totalCount"
      :pager-config="{ pageSize: 10 }"
    />

    <h4 class="ex-tip">受控模式：不传 api，改传 data / total，请求时机与分页由宿主自己管</h4>
    <FyTable :columns="columns" :data="staticData" :show-pager="false" />
  </div>
</template>

<style scoped>
.ex { display: flex; flex-direction: column; gap: 12px; width: 100%; }
.ex-tip { margin: 4px 0; font-size: 13px; font-weight: 400; color: var(--el-text-color-secondary); }
</style>
