<script setup lang="ts">
import { FySelect } from '@fuyao-plus/ui'
import { reactive, ref } from 'vue'
import DemoCard from '../components/DemoCard.vue'

const goods = ref<string | number>()
const goodsDisabled = ref<string | number>()
const goodsMerge = ref<string | number>()
const goodsTable = ref<string | number>()
const goodsVirtual = ref<string | number>()
const goodsPaged = ref<string | number>()
const goodsMulti = ref<(string | number)[]>([])
const goodsRelation = ref<string | number>()

// 联动回填目标：选中后自动写入 fruit
const relationTarget = reactive<{ fruit: string }>({ fruit: '' })

const fieldMap = { labelKey: 'name', valueKey: 'code' }

const staticOptions = [
  { name: '苹果', code: 1, stock: 0 },
  { name: '香蕉', code: 2, stock: 5 },
  { name: '橙子', code: 3, stock: 0 },
]

const mergeOptions = [
  { surname: '张', name: '三', code: 1 },
  { surname: '李', name: '四', code: 2 },
]

const tableOptions = [
  { name: '苹果', code: 1, price: 5.2, stock: 100 },
  { name: '香蕉', code: 2, price: 3.8, stock: 50 },
  { name: '橙子', code: 3, price: 6.0, stock: 0 },
]

// 虚拟滚动：1 万条，仅渲染可视区域
const bigOptions = Array.from({ length: 10000 }, (_, i) => ({ name: `商品-${i + 1}`, code: i + 1 }))

function mockApi(params: Record<string, unknown>) {
  const kw = String(params.keyword ?? '')
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(staticOptions.filter((i) => !kw || i.name.includes(kw)))
    }, 300)
  })
}

// 分页滚动加载：从 100 条里按页切，末页返回不足 pageSize 触发 hasMore=false
const pagedPool = Array.from({ length: 100 }, (_, i) => ({ name: `数据-${i + 1}`, code: i + 1 }))
function pagedApi(params: Record<string, unknown>) {
  const page = Number(params.page ?? 1)
  const pageSize = Number(params.pageSize ?? 20)
  const start = (page - 1) * pageSize
  return new Promise((resolve) => {
    setTimeout(() => resolve(pagedPool.slice(start, start + pageSize)), 400)
  })
}
</script>

<template>
  <DemoCard
    title="静态选项 + addDefault"
    desc="options 直接渲染，fieldMap 做字段映射，addDefault 插入「全部」"
  >
    <FySelect
      v-model="goods"
      style="width: 240px"
      :options="staticOptions"
      :option="{ fieldMap, addDefault: true }"
    />
    <p class="hint">
      选中值：{{ goods ?? '—' }}（切换右上角语言看 placeholder / 「全部」文案变化）
    </p>
  </DemoCard>

  <DemoCard
    title="远程搜索（内置防抖 + 竞态防护）"
    desc="immediate=false，输入才查；300ms 防抖 + 竞态防护，慢请求不会覆盖新请求"
  >
    <FySelect
      v-model="goods"
      style="width: 240px"
      :immediate="false"
      :option="{ api: mockApi, fieldMap, searchKey: 'keyword' }"
    />
  </DemoCard>

  <DemoCard
    title="禁用项 + 禁用原因提示"
    desc="disableFn 判定禁用（返回字符串即禁用原因），hover 右侧警告图标看提示"
  >
    <FySelect
      v-model="goodsDisabled"
      style="width: 240px"
      :options="staticOptions"
      :option="{ fieldMap }"
      :disable-fn="(i) => (Number(i.stock) === 0 ? '库存不足，暂不可选' : false)"
    />
  </DemoCard>

  <DemoCard
    title="labelMerge 多字段拼接显示"
    desc="labelMergeKeys 把姓 + 名拼成一个 label，分隔符可配"
  >
    <FySelect
      v-model="goodsMerge"
      style="width: 240px"
      :options="mergeOptions"
      :option="{
        fieldMap: { labelKey: 'name', valueKey: 'code', labelMergeKeys: ['surname', 'name'], labelMergeSeparator: ' · ' },
      }"
    />
  </DemoCard>

  <DemoCard
    title="多列表格下拉"
    desc="option.table 渲染带表头的多列，列宽可配"
  >
    <FySelect
      v-model="goodsTable"
      style="width: 320px"
      :options="tableOptions"
      :option="{
        fieldMap,
        table: {
          enabled: true,
          columns: ['名称', '单价', '库存'],
          columnKeys: ['name', 'price', 'stock'],
          columnWidths: [120, 90, 90],
        },
      }"
    />
  </DemoCard>

  <DemoCard
    title="虚拟滚动（1 万条）"
    desc="virtual 切到 el-select-v2，只渲染可视区域，万级数据依然流畅"
  >
    <FySelect
      v-model="goodsVirtual"
      style="width: 240px"
      :options="bigOptions"
      :option="{ fieldMap }"
      virtual
    />
  </DemoCard>

  <DemoCard
    title="分页滚动加载"
    desc="option.pagination 开启滚动翻页，滚到底自动加载下一页，末页停止"
  >
    <FySelect
      v-model="goodsPaged"
      style="width: 240px"
      :option="{ api: pagedApi, fieldMap, pagination: { pageSize: 20, scrollLoad: true } }"
    />
  </DemoCard>

  <DemoCard
    title="多选 + 折叠 tags"
    desc="multiple 多选，超过 maxCollapseTags 折叠为 +N"
  >
    <FySelect
      v-model="goodsMulti"
      style="width: 320px"
      :options="staticOptions"
      :option="{ fieldMap }"
      multiple
      :max-collapse-tags="1"
    />
    <p class="hint">已选：{{ goodsMulti.length ? goodsMulti.join(', ') : '—' }}</p>
  </DemoCard>

  <DemoCard
    title="联动回填 relation"
    desc="option.relation 选中后把源字段写回目标对象，实现表单联动"
  >
    <FySelect
      v-model="goodsRelation"
      style="width: 240px"
      :options="staticOptions"
      :option="{ fieldMap, relation: { mapping: { fruit: 'name' }, target: relationTarget } }"
    />
    <p class="hint">回填结果 relationTarget.fruit = {{ relationTarget.fruit || '—' }}</p>
  </DemoCard>
</template>

<style scoped>
.hint {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--fy-text-secondary, #646a73);
}
</style>
