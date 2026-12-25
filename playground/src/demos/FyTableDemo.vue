<script setup lang="ts">
import { FyTable, type FyTableColumn, type FyTableAction } from '@fuyao-plus/ui'
import { Delete, Edit, Plus, View } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { computed, ref } from 'vue'
import DemoCard from '../components/DemoCard.vue'

interface Order {
  id: number
  name: string
  amount: number
  tm: number
  status: string
}

const pool: Order[] = Array.from({ length: 48 }, (_, i) => ({
  id: i + 1,
  name: `订单-${i + 1}`,
  amount: (i + 1) * 1234.5678,
  tm: Date.now() - i * 86400000,
  status: i % 3 === 0 ? '已支付' : i % 3 === 1 ? '待支付' : '已取消',
}))

/** 标准响应：{ list, total } */
function api(params: Record<string, unknown>): Promise<{ list: Order[]; total: number }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const kw = String(params.keyword ?? '').trim()
      const page = Number(params.page ?? 1)
      const size = Number(params.pageSize ?? 10)
      const rows = kw ? pool.filter((r) => r.name.includes(kw)) : pool
      resolve({ list: rows.slice((page - 1) * size, page * size), total: rows.length })
    }, 300)
  })
}

/** 野字段响应：入参 pageNum/pageSize，出参 { data: { records, totalCount } } */
function wildApi(params: Record<string, unknown>): Promise<unknown> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const page = Number(params.pageNum ?? 1)
      const size = Number(params.pageSize ?? 10)
      resolve({
        data: {
          records: pool.slice((page - 1) * size, page * size),
          totalCount: pool.length,
        },
      })
    }, 300)
  })
}

const baseColumns: FyTableColumn[] = [
  { prop: 'id', label: '单号', width: 80 },
  { prop: 'name', label: '名称', minWidth: 120 },
  { prop: 'amount', label: '金额', formatter: 'money', decimals: 2, align: 'right', width: 140 },
  { prop: 'tm', label: '创建时间', formatter: 'date', datePattern: 'YYYY-MM-DD HH:mm', width: 170 },
]

// ---- 卡片 1：api 模式基础（列预设 + status 插槽 + 序号/选择） ----
const tableRef = ref()
const selection = ref<Order[]>([])
const keyword = ref('')
const columns1: FyTableColumn[] = [...baseColumns, { prop: 'status', label: '状态', slot: 'status', width: 100 }]

function doSearch(): void {
  tableRef.value?.search({ keyword: keyword.value })
}
function doReset(): void {
  keyword.value = ''
  tableRef.value?.reset()
}

// ---- 卡片 1.5：纯文字操作列（不传 icon 即默认无图标，最贴近常规列表页） ----
const actionsText: FyTableAction[] = [
  { label: '详情', onClick: (r) => ElMessage.info(`详情 ${r.name}`) },
  { label: '编辑', onClick: (r) => ElMessage.success(`编辑 ${r.name}`) },
  { label: '禁用', onClick: (r) => ElMessage.warning(`禁用 ${r.name}`) },
  { label: '删除', type: 'danger', onClick: (r) => ElMessage.error(`删除 ${r.name}`) },
]

// ---- 卡片 2：操作列 actions（EP 图标 + ifShow + actionMax 折叠「更多」） ----
const actions2: FyTableAction[] = [
  { label: '查看', icon: View, onClick: (r) => ElMessage.info(`查看 ${r.name}`) },
  { label: '编辑', icon: Edit, onClick: (r) => ElMessage.success(`编辑 ${r.name}`) },
  { label: '复制', icon: Plus, onClick: (r) => ElMessage.success(`复制 ${r.name}`) },
  {
    label: '删除',
    type: 'danger',
    icon: Delete,
    ifShow: (r) => r.status !== '已取消',
    onClick: (r) => ElMessage.warning(`删除 ${r.name}`),
  },
]

// ---- 卡片 3：#action-icon 插槽覆盖 + disabled 按行 + 受控 data ----
const controlledData = ref<Order[]>(pool.slice(0, 6))
const controlledTotal = computed(() => pool.length)
const actions3: FyTableAction[] = [
  { label: '查看', onClick: (r) => ElMessage.info(`查看 ${r.name}`) },
  { label: '编辑', disabled: (r) => r.status === '已取消', onClick: (r) => ElMessage.success(`编辑 ${r.name}`) },
]
function onControlledPage(p: number): void {
  controlledData.value = pool.slice((p - 1) * 6, p * 6)
}

// ---- 卡片 4：透传逃生舱（tableAttrs + 事件 + 字段适配） ----
const highlightRow = ref<Order | null>(null)
function onRowClick(row: Record<string, any>): void {
  highlightRow.value = row as Order
}
</script>

<template>
  <!-- 卡片 1 -->
  <DemoCard
    title="开箱即用（api 模式）"
    desc="传 api 即自动请求 / 分页 / 竞态 / loading；money、date 是内置格式化预设，状态列用 slot"
  >
    <div class="row">
      <input v-model="keyword" placeholder="搜索订单名" class="ipt" @keyup.enter="doSearch" />
      <button class="btn" @click="doSearch">搜索</button>
      <button class="btn" @click="doReset">重置</button>
      <button class="btn" @click="tableRef?.refresh()">刷新</button>
      <span class="hint" style="margin-left: auto">已选 {{ selection.length }} 项</span>
    </div>

    <FyTable
      ref="tableRef"
      :columns="columns1"
      :api="api"
      v-model:selection="selection"
      show-index
      show-checkbox
      :pager-config="{ pageSize: 10, pageSizes: [10, 20, 50] }"
    >
      <template #status="{ row }">
        <span :style="{ color: row.status === '已取消' ? '#909399' : '#67c23a' }">{{ row.status }}</span>
      </template>
    </FyTable>
  </DemoCard>

  <!-- 卡片 2 -->
  <DemoCard
    title="操作列 actions：纯文字（默认无图标）+ 折叠更多"
    desc="不传 icon 就是纯文字链接，最贴近常规列表页；action-max 超出部分收进「···」下拉"
  >
    <FyTable
      :columns="baseColumns"
      :api="api"
      show-action
      :actions="actionsText"
      :action-max="2"
      :action-width="150"
      :pager-config="{ pageSize: 5, layout: 'prev, pager, next' }"
    />
    <p class="tip">
      每行只显示「详情 / 编辑」，「禁用 / 删除」收进末尾的「···」图标下拉。
    </p>
  </DemoCard>

  <!-- 卡片 3 -->
  <DemoCard
    title="操作列 actions：EP 图标 + 按行显隐 + 折叠更多"
    desc="actions 把重复的行操作变配置；icon 传 @element-plus/icons-vue 组件，ifShow 按行控制，action-max 超出折叠进「更多」"
  >
    <FyTable
      :columns="baseColumns"
      :api="api"
      show-action
      :actions="actions2"
      :action-max="2"
      :action-width="210"
      :pager-config="{ pageSize: 5, layout: 'prev, pager, next' }"
    />
    <p class="tip">
      每行只显示「查看 / 编辑」，其余收进「更多」；「删除」在状态为「已取消」的行被 ifShow 隐藏。
    </p>
  </DemoCard>

  <!-- 卡片 3 -->
  <DemoCard
    title="#action-icon 插槽覆盖 + disabled 按行 + 受控 data"
    desc="不传 icon 时用 #action-icon 具名插槽自定义图标；disabled 传函数按行禁用；本例数据由宿主掌控（受控模式）"
  >
    <FyTable
      :columns="baseColumns"
      :data="controlledData"
      :total="controlledTotal"
      show-action
      :actions="actions3"
      :action-width="160"
      :pager-config="{ pageSize: 6, layout: 'prev, pager, next, jumper' }"
      @page-change="onControlledPage"
    >
      <template #action-icon="{ action }">
        <span :style="{ marginRight: '2px' }">{{ action.label === '查看' ? '👁' : '✎' }}</span>
      </template>
    </FyTable>
    <p class="tip">
      「编辑」在状态为「已取消」的行被 disabled；图标由插槽里的 emoji 覆盖，证明插槽优先于 icon 字段。翻页由宿主截断数据（受控模式不自动请求）。
    </p>
  </DemoCard>

  <!-- 卡片 4 -->
  <DemoCard
    title="透传逃生舱：字段适配 + tableAttrs + 事件"
    desc="page-key/data-field/total-field 适配任意后端结构；table-attrs 透传 el-table 原生属性；@row-click 等事件直接写在组件上"
  >
    <p class="tip" style="margin-top: 0">
      当前高亮行：<b>{{ highlightRow ? highlightRow.name : '（点一行试试）' }}</b>
      —— 由 <code>highlight-current-row</code>（走 table-attrs）+ <code>@row-click</code> 实现。
    </p>
    <FyTable
      :columns="columns1"
      :api="wildApi"
      page-key="pageNum"
      data-field="data.records"
      total-field="data.totalCount"
      :table-attrs="{ highlightCurrentRow: true }"
      :pager-config="{ pageSize: 5, layout: 'prev, pager, next' }"
      @row-click="onRowClick"
    >
      <template #status="{ row }">
        <span :style="{ color: row.status === '已取消' ? '#909399' : '#67c23a' }">{{ row.status }}</span>
      </template>
    </FyTable>
  </DemoCard>
</template>

<style scoped>
.row {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 12px;
}
.ipt {
  padding: 6px 10px;
  border: 1px solid var(--fy-border, #dcdfe6);
  border-radius: var(--fy-radius, 4px);
}
.btn {
  padding: 6px 14px;
  font-size: 13px;
  cursor: pointer;
  background: var(--fy-bg, #fff);
  border: 1px solid var(--fy-border, #dcdfe6);
  border-radius: var(--fy-radius, 4px);
}
.hint {
  font-size: 13px;
  color: var(--fy-text-secondary, #646a73);
}
.tip {
  margin: 12px 0 0;
  font-size: 13px;
  line-height: 1.6;
  color: var(--fy-text-secondary, #646a73);
}
.tip code {
  padding: 1px 5px;
  font-family: var(--fy-font-mono, monospace);
  background: var(--el-fill-color-light, #f6f7f9);
  border-radius: 4px;
}
</style>
