<script setup lang="ts">
import { FyTablePro, type FySearchField, type FyTableColumn } from '@fuyao-plus/ui'
import { ElMessage } from 'element-plus'
import { ref } from 'vue'
import DemoCard from '../components/DemoCard.vue'

interface Order {
  id: number
  name: string
  amount: number
  status: string
}
const pool: Order[] = Array.from({ length: 46 }, (_, i) => ({
  id: i + 1,
  name: `订单-${i + 1}`,
  amount: (i + 1) * 880,
  status: i % 3 === 0 ? '已支付' : i % 3 === 1 ? '待支付' : '已取消',
}))

const echoParams = ref<Record<string, unknown>>({})
function api(params: Record<string, unknown>): Promise<{ list: Order[]; total: number }> {
  echoParams.value = params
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

function onSearch(values: Record<string, unknown>): void {
  ElMessage.success(`查询参数：${JSON.stringify(values)}`)
}
</script>

<template>
  <DemoCard
    title="整页容器：搜索表单 + 工具栏 + 表格 一条链"
    desc="表单点「查询」→ 容器清洗空值 → 整体替换 searchInfo → FyTable 自动回第 1 页重查；勾选行喂给工具栏右侧作用域"
  >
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
      @search="onSearch"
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
    <p class="tip">
      固定参数 <code>channel=online</code>（defaultParams）始终下发、不受表单重置影响；表单空值被剔除。当前最后一次请求参数：
      <code>{{ JSON.stringify(echoParams) }}</code>
    </p>
  </DemoCard>
</template>

<style scoped>
.tip {
  margin: 14px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--fy-text-secondary, #646a73);
}
.tip code {
  padding: 1px 5px;
  font-family: var(--fy-font-mono, monospace);
  background: var(--el-fill-color-light, #f6f7f9);
  border-radius: 4px;
}
</style>
