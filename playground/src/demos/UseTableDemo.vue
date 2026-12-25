<script setup lang="ts">
import { useTable } from '@fuyao-plus/ui'
import { ref } from 'vue'
import DemoCard from '../components/DemoCard.vue'

// 模拟 55 条订单数据
interface Order { id: number; name: string; amount: number; status: string }
const pool: Order[] = Array.from({ length: 55 }, (_, i) => ({
  id: i + 1,
  name: `订单-${i + 1}`,
  amount: (i + 1) * 128.5,
  status: i % 3 === 0 ? '已支付' : i % 3 === 1 ? '待支付' : '已取消',
}))

// 模拟接口：按 keyword/status 过滤 + page/pageSize 分页，300ms 延迟
function fetchOrders(params: Record<string, unknown>): Promise<{ list: Order[]; total: number }> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const kw = String(params.keyword ?? '').trim()
      const status = params.status as string | undefined
      const page = Number(params.page ?? 1)
      const pageSize = Number(params.pageSize ?? 10)
      let rows = pool
      if (kw) rows = rows.filter((r) => r.name.includes(kw))
      if (status) rows = rows.filter((r) => r.status === status)
      const start = (page - 1) * pageSize
      resolve({ list: rows.slice(start, start + pageSize), total: rows.length })
    }, 300)
  })
}

const keyword = ref('')
const {
  data, loading, total, page, pageSize, params, search, reset, refresh, setPage, setPageSize,
} = useTable<Order>(fetchOrders, {
  defaultParams: { status: '' },
  pageSize: 10,
  debounce: 300,
})

function doSearch(): void {
  search({ keyword: keyword.value })
}
</script>

<template>
  <DemoCard title="基础：分页 + loading + 总数" desc="useTable 编排请求/竞态/分页，UI 用 el-table 自绑，非组件">
    <div style="margin-bottom: 12px; display: flex; gap: 8px; align-items: center">
      <input v-model="keyword" placeholder="搜索订单名" style="padding: 6px 10px; border: 1px solid #dcdfe6; border-radius: 4px" />
      <button class="btn" @click="doSearch">搜索（300ms 防抖）</button>
      <button class="btn" @click="reset">重置</button>
      <button class="btn" @click="refresh">刷新（保留当前页）</button>
    </div>

    <el-table v-loading="loading" :data="data" border size="small" style="width: 100%">
      <el-table-column prop="id" label="#" width="60" />
      <el-table-column prop="name" label="名称" />
      <el-table-column prop="amount" label="金额" />
      <el-table-column prop="status" label="状态" />
    </el-table>

    <div style="margin-top: 12px; display: flex; justify-content: space-between; align-items: center">
      <span class="hint">共 {{ total }} 条 · 当前参数 {{ JSON.stringify(params) }}</span>
      <el-pagination
        layout="prev, pager, next, sizes"
        :total="total"
        :current-page="page"
        :page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        @current-change="setPage"
        @size-change="setPageSize"
      />
    </div>
  </DemoCard>

  <DemoCard title="竞态演示：快速翻页不串数据" desc="连续点下一页触发多个请求，慢响应回来会被丢弃（requestId 守卫）">
    <button class="btn" @click="setPage(page + 1)">下一页（可快速连点）</button>
    <span class="hint" style="margin-left: 12px">当前第 {{ page }} 页，首行 #{{ data[0]?.id ?? '-' }}</span>
  </DemoCard>
</template>

<style scoped>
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
</style>
