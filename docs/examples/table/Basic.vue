<script setup lang="ts">
import { useTable } from '@fuyao-plus/ui'
import { ref } from 'vue'

interface Row { id: number; name: string; amount: number }
const pool: Row[] = Array.from({ length: 47 }, (_, i) => ({
  id: i + 1,
  name: `记录-${i + 1}`,
  amount: (i + 1) * 99.9,
}))

// 模拟接口：接收 { page, pageSize, keyword }，返回 { list, total }
function api(params: Record<string, unknown>): Promise<{ list: Row[]; total: number }> {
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

const keyword = ref('')
const { data, loading, total, page, pageSize, search, reset, setPage, setPageSize } =
  useTable<Row>(api, { pageSize: 10, debounce: 300 })
</script>

<template>
  <div class="tb">
    <div class="tb-bar">
      <input v-model="keyword" placeholder="搜索名称" class="tb-input" @input="search({ keyword })" />
      <button class="tb-btn" @click="reset">重置</button>
    </div>
    <el-table v-loading="loading" :data="data" border size="small">
      <el-table-column prop="id" label="#" width="60" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="amount" label="金额" />
    </el-table>
    <el-pagination
      class="tb-pager"
      layout="total, prev, pager, next, sizes"
      :total="total"
      :current-page="page"
      :page-size="pageSize"
      :page-sizes="[10, 20]"
      @current-change="setPage"
      @size-change="setPageSize"
    />
  </div>
</template>

<style scoped>
.tb { display: flex; flex-direction: column; gap: 12px; }
.tb-bar { display: flex; gap: 8px; }
.tb-input { padding: 6px 10px; border: 1px solid var(--el-border-color); border-radius: 4px; }
.tb-btn { padding: 6px 14px; font-size: 13px; cursor: pointer; border: 1px solid var(--el-border-color); border-radius: 4px; background: #fff; }
.tb-pager { justify-content: flex-end; }
</style>
