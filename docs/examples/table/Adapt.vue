<script setup lang="ts">
import { useTable } from '@fuyao-plus/ui'

interface Row { id: number; title: string }
const pool: Row[] = Array.from({ length: 33 }, (_, i) => ({ id: i + 1, title: `单据-${i + 1}` }))

// 模拟一个「结构完全不同」的后端：分页字段叫 pageNum/pageSize，
// 响应是 { data: { records: [...], totalCount: n } }
function backend(params: Record<string, unknown>): Promise<unknown> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const pageNum = Number(params.pageNum ?? 1)
      const size = Number(params.pageSize ?? 10)
      resolve({ data: { records: pool.slice((pageNum - 1) * size, pageNum * size), totalCount: pool.length } })
    }, 250)
  })
}

const { data, loading, total, page, pageSize, setPage, setPageSize } = useTable<Row>(backend, {
  pageKey: 'pageNum', // 告诉 useTable：页码字段叫什么
  sizeKey: 'pageSize',
  pageSize: 10,
  // 任意后端结构靠 formatResult 适配成 { list, total }
  formatResult: (res) => {
    const d = (res as any).data
    return { list: d.records, total: d.totalCount }
  },
})
</script>

<template>
  <div class="tb">
    <p class="tip">后端字段是 <code>pageNum</code>、响应是 <code>{ data: { records, totalCount } }</code>——靠 <code>pageKey</code> + <code>formatResult</code> 适配，无需改库。</p>
    <el-table v-loading="loading" :data="data" border size="small">
      <el-table-column prop="id" label="#" width="60" />
      <el-table-column prop="title" label="标题" />
    </el-table>
    <el-pagination
      class="tb-pager"
      layout="total, prev, pager, next"
      :total="total"
      :current-page="page"
      :page-size="pageSize"
      @current-change="setPage"
      @size-change="setPageSize"
    />
  </div>
</template>

<style scoped>
.tb { display: flex; flex-direction: column; gap: 12px; }
.tip { margin: 0; font-size: 13px; color: var(--el-text-color-secondary); }
.tb-pager { justify-content: flex-end; }
</style>
