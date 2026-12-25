<script setup lang="ts">
import { FyTable, type FyTableColumn } from '@fuyao-plus/ui'
import { ref } from 'vue'

interface Order { id: number; name: string; amount: number; tm: number; status: string }
const pool: Order[] = Array.from({ length: 48 }, (_, i) => ({
  id: i + 1,
  name: `订单-${i + 1}`,
  amount: (i + 1) * 1234.5678,
  tm: Date.now() - i * 86400000,
  status: i % 3 === 0 ? '已支付' : i % 3 === 1 ? '待支付' : '已取消',
}))

// 模拟接口：接收 { page, pageSize, keyword }，返回 { list, total }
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

const columns: FyTableColumn[] = [
  { prop: 'id', label: '单号', width: 80 },
  { prop: 'name', label: '名称', minWidth: 120 },
  { prop: 'amount', label: '金额', formatter: 'money', decimals: 2, align: 'right', width: 140 },
  { prop: 'tm', label: '创建时间', formatter: 'date', datePattern: 'YYYY-MM-DD', width: 130 },
  { prop: 'status', label: '状态', slot: 'status', width: 100 },
]

const tableRef = ref()
const selection = ref<Order[]>([])
const keyword = ref('')
</script>

<template>
  <div class="ex">
    <div class="ex-bar">
      <input v-model="keyword" placeholder="搜索订单名" class="ex-input" />
      <button class="ex-btn" @click="tableRef?.search({ keyword })">搜索</button>
      <button class="ex-btn" @click="keyword = ''; tableRef?.reset()">重置</button>
      <span class="ex-hint">已选 {{ selection.length }} 项</span>
    </div>

    <FyTable
      ref="tableRef"
      :columns="columns"
      :api="api"
      v-model:selection="selection"
      show-index
      show-checkbox
      show-action
      :pager-config="{ pageSize: 10, pageSizes: [10, 20, 50] }"
    >
      <template #status="{ row }">
        <span :style="{ color: row.status === '已取消' ? '#909399' : '#67c23a' }">{{ row.status }}</span>
      </template>
      <template #action="{ row }">
        <el-button link type="primary">编辑</el-button>
        <el-button link type="danger">删除 {{ row.name }}</el-button>
      </template>
    </FyTable>
  </div>
</template>

<style scoped>
.ex { display: flex; flex-direction: column; gap: 12px; width: 100%; }
.ex-bar { display: flex; gap: 8px; align-items: center; }
.ex-input { padding: 6px 10px; border: 1px solid var(--el-border-color); border-radius: 4px; }
.ex-btn { padding: 6px 14px; font-size: 13px; cursor: pointer; border: 1px solid var(--el-border-color); border-radius: 4px; background: #fff; }
.ex-hint { margin-left: auto; font-size: 13px; color: var(--el-text-color-secondary); }
</style>
