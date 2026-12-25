<script setup lang="ts">
import { FyTablePro, type FySearchField, type FyTableColumn } from '@fuyao-plus/ui'
import { ElMessage } from 'element-plus'
import { ref } from 'vue'

interface Order { id: number; name: string; amount: number; status: string }
const pool: Order[] = Array.from({ length: 46 }, (_, i) => ({
  id: i + 1,
  name: `订单-${i + 1}`,
  amount: (i + 1) * 880,
  status: i % 3 === 0 ? '已支付' : i % 3 === 1 ? '待支付' : '已取消',
}))

const sentParams = ref<Record<string, unknown>>({})
function api(params: Record<string, unknown>): Promise<{ list: Order[]; total: number }> {
  sentParams.value = { ...params }
  return new Promise((resolve) => {
    setTimeout(() => {
      const kw = String(params.keyword ?? '').trim()
      const status = String(params.status ?? '')
      const page = Number(params.page ?? 1)
      const size = Number(params.pageSize ?? 10)
      let rows = pool
      if (kw) rows = rows.filter((r) => r.name.includes(kw))
      if (status) rows = rows.filter((r) => r.status === status)
      resolve({ list: rows.slice((page - 1) * size, page * size), total: rows.length })
    }, 250)
  })
}

const fields: FySearchField[] = [
  { field: 'keyword', label: '关键字', component: 'Input', componentProps: { placeholder: '订单名', clearable: true } },
  {
    field: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      clearable: true,
      options: [
        { label: '已支付', value: '已支付' },
        { label: '待支付', value: '待支付' },
        { label: '已取消', value: '已取消' },
      ],
    },
  },
]
const columns: FyTableColumn[] = [
  { prop: 'id', label: '单号', width: 80 },
  { prop: 'name', label: '名称', minWidth: 140 },
  { prop: 'amount', label: '金额', formatter: 'money', decimals: 2, align: 'right', width: 140 },
  { prop: 'status', label: '状态', slot: 'status', width: 100 },
]

const proRef = ref()
const selection = ref<Order[]>([])
</script>

<template>
  <div class="ex">
    <FyTablePro
      ref="proRef"
      v-model:selection="selection"
      title="订单列表"
      :fields="fields"
      :columns="columns"
      :api="api"
      :default-params="{ channel: 'online' }"
      :form-props="{ baseColProps: { span: 8 } }"
      :table-props="{ showCheckbox: true, showIndex: true, showAction: true, actions: [{ label: '详情', onClick: (r) => ElMessage.info(r.name) }], pagerConfig: { pageSize: 10 } }"
    >
      <template #toolbar>
        <el-button @click="proRef?.refresh()">刷新</el-button>
      </template>
      <template #toolbar-right="{ rows }">
        <el-button type="danger" :disabled="!rows.length" @click="ElMessage.warning(`批量删除 ${rows.length} 项`)">
          批量删除（{{ rows.length }}）
        </el-button>
      </template>
      <template #status="{ row }">
        <span :style="{ color: row.status === '已取消' ? '#909399' : '#67c23a' }">{{ row.status }}</span>
      </template>
    </FyTablePro>
    <pre class="ex-echo">最后一次请求参数：{{ JSON.stringify(sentParams) }}</pre>
  </div>
</template>

<style scoped>
.ex { display: flex; flex-direction: column; gap: 12px; width: 100%; }
.ex-echo { padding: 10px 12px; margin: 0; font-family: var(--fy-font-mono, monospace); font-size: 12px; background: var(--el-fill-color-light, #f6f7f9); border-radius: 6px; }
</style>
