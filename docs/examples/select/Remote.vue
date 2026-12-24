<script setup lang="ts">
import { computed, ref } from 'vue'
import { FySelect } from '@fuyao-plus/ui'

const value = ref<number>()
const cities = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '西安']
const brands = ['旗舰', '社区', '校园', '写字楼']
// 200 家门店，模拟真实数据源
const all = Array.from({ length: 200 }, (_, i) => ({
  name: `${cities[i % cities.length]}${brands[i % brands.length]}店 ${String(i + 1).padStart(3, '0')}`,
  code: i + 1,
}))

// 模拟远程接口：按 keyword 过滤 + 分页 + 400ms 延迟
function api(params: Record<string, unknown>): Promise<unknown[]> {
  const kw = String(params.keyword ?? '')
  const page = Number(params.page ?? 1)
  const pageSize = Number(params.pageSize ?? 30)
  const filtered = all.filter((it) => !kw || it.name.includes(kw))
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(filtered.slice((page - 1) * pageSize, page * pageSize))
    }, 400)
  })
}
const picked = computed(() => all.find((o) => o.code === value.value)?.name ?? '未选择')
</script>

<template>
  <FySelect
    v-model="value"
    style="width: 260px"
    :option="{
      api,
      fieldMap: { labelKey: 'name', valueKey: 'code' },
      searchKey: 'keyword',
      pagination: { pageSize: 30, scrollLoad: true },
    }"
  />
  <div class="fy-demo-status">
    <span>已选门店：<b>{{ picked }}</b></span>
    <span>数据源：<b>200</b> 家 · 每页 <b>30</b></span>
    <span>输入关键字远程搜索，滚动到底自动加载下一页</span>
  </div>
</template>
