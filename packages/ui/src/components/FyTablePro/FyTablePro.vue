<script setup lang="ts" generic="T extends Record<string, any> = Record<string, any>">
import { computed, onMounted, ref, useAttrs, useSlots, type Ref } from 'vue'
import FySearchForm from '../FySearchForm/FySearchForm.vue'
import FyTable from '../FyTable/FyTable.vue'
import type { FyTableProEmits, FyTableProExpose, FyTableProProps } from './types'

defineOptions({ inheritAttrs: false })

/**
 * FyTablePro —— 整页列表容器（薄）
 * = FySearchForm + 工具栏区 + FyTable，只固化两处接线：
 *   ①「表单参数 → 表格重查」：表单值整体替换 searchInfo（规则 A），defaultParams 只放固定参数（规则 B），
 *     useSearchForm 时关 immediate 靠 flush 触发唯一首屏查询（规则 C），容器清洗空值（规则 D），
 *     重置清空 searchInfo 而非调 table.reset（规则 E）。
 *   ②「selection → 工具栏」：选中行提升到容器，喂给 #toolbar-right 作用域。
 * 请求编排全程复用 FyTable（内部 useTable），不重写、不持久化、不做列设置。
 */
const props = withDefaults(defineProps<FyTableProProps<T>>(), {
  useSearchForm: true,
  fields: () => [],
  formProps: () => ({}),
  api: undefined,
  defaultParams: () => ({}),
  tableProps: () => ({}),
  title: undefined,
  showToolbar: true,
  filterEmpty: true,
  selection: () => [],
})

const emit = defineEmits<FyTableProEmits<T>>()
const attrs = useAttrs()
const slots = useSlots()

/** 宿主挂在容器上的未声明事件监听（on*）→ 转发给 FyTable（进而到底层 el-table） */
const forwardedEvents = computed(() => {
  const on: Record<string, unknown> = {}
  for (const k in attrs) if (k.startsWith('on')) on[k] = (attrs as Record<string, unknown>)[k]
  return on
})
/** 非事件属性（class/style 等）留在最外层容器 */
const rootAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const k in attrs) if (!k.startsWith('on')) rest[k] = (attrs as Record<string, unknown>)[k]
  return rest
})

const formRef = ref<InstanceType<typeof FySearchForm> | null>(null)
const tableRef = ref<{ refresh: () => void } | null>(null)
const selectedRows = ref([]) as Ref<T[]>

// —— 规则 A：表单值走 searchInfo（整体替换赋全新对象，旧 key 天然删除）——
const queryParams = ref<Record<string, any>>({})
const searchInfo = computed(() => queryParams.value)

// —— 规则 D：空值剔除（保留 0 / false）；清洗只在容器做，表单保持纯净 ——
function isEmpty(v: unknown): boolean {
  if (v === undefined || v === null || v === '') return true
  return Array.isArray(v) && v.length === 0
}
function clean(src: Record<string, any>): Record<string, any> {
  if (!props.filterEmpty) return { ...src }
  const out: Record<string, any> = {}
  for (const k in src) if (!isEmpty(src[k])) out[k] = src[k]
  return out
}

// —— 规则 C：useSearchForm 时关 immediate，首屏唯一查询由 onMounted flush 触发 ——
const tableImmediate = computed(() =>
  props.useSearchForm ? false : (props.tableProps?.immediate ?? true),
)

// —— 表单/表格属性合并（显式 prop 优先）——
const mergedFormProps = computed(() => {
  const fields = props.fields.length ? props.fields : (props.formProps?.fields ?? [])
  return { ...props.formProps, fields }
})

// —— 接线：表单查询 → 清洗 → 整体替换 queryParams ——
function onFormSearch(values: Record<string, any>): void {
  const cleaned = clean(values)
  queryParams.value = cleaned
  emit('search', cleaned)
}
// —— 规则 E：重置只清 searchInfo（回第 1 页重查由 useTable 的 extra 监听负责），不调 table.reset ——
function onFormReset(): void {
  queryParams.value = {}
  emit('reset')
}

// —— selection 提升到容器 ——
function onSelectionChange(rows: T[]): void {
  selectedRows.value = rows
  emit('update:selection', rows)
  emit('selection-change', rows)
}

// —— FyTable 事件透传（命名处理函数，避免模板内联类型标注）——
function onRowClick(row: T, col: unknown, e: MouseEvent): void {
  emit('row-click', row, col, e)
}
function onSortChange(p: { prop: string; order: string | null }): void {
  emit('sort-change', p)
}
function onLoaded(p: { list: T[]; total: number }): void {
  emit('loaded', p)
}
function onError(e: unknown): void {
  emit('error', e)
}

// —— 首屏唯一查询：读表单实际默认值 → flush（若与空初值等价则主动查一次）——
onMounted(() => {
  if (!props.useSearchForm) return
  const seed = clean(formRef.value?.getFieldsValue() ?? {})
  const willFireWatch = JSON.stringify(seed) !== JSON.stringify(queryParams.value)
  queryParams.value = seed
  if (!willFireWatch) tableRef.value?.refresh()
})

// —— 跨层插槽转发：保留名归容器，字段插槽给表单，其余给表格 ——
const RESERVED = new Set(['toolbar', 'toolbar-right', 'title'])
const formSlotNames = computed(() => {
  const fields = mergedFormProps.value.fields ?? []
  return new Set(fields.filter((f) => f.slot).map((f) => f.slot as string))
})
const providedSlotNames = computed(() => Object.keys(slots))
const formSlotNamesProvided = computed(() =>
  providedSlotNames.value.filter((n) => formSlotNames.value.has(n)),
)
const tableSlotNames = computed(() =>
  providedSlotNames.value.filter((n) => !RESERVED.has(n) && !formSlotNames.value.has(n)),
)

defineExpose<FyTableProExpose<T>>({
  getFormActions: () => formRef.value,
  getTableRef: () => tableRef.value,
  refresh: () => tableRef.value?.refresh(),
  getSelectedRows: () => selectedRows.value,
  setFieldsValue: (values: Record<string, any>) => formRef.value?.setFieldsValue(values),
  resetForm: () => {
    formRef.value?.resetFields()
    queryParams.value = {}
  },
})
</script>

<template>
  <div class="fy-table-pro" v-bind="rootAttrs">
    <div v-if="props.title || $slots.title" class="fy-table-pro-title">
      <slot name="title">{{ props.title }}</slot>
    </div>

    <FySearchForm
      v-if="props.useSearchForm"
      ref="formRef"
      class="fy-table-pro-form"
      v-bind="mergedFormProps"
      @search="onFormSearch"
      @reset="onFormReset"
    >
      <template v-for="name in formSlotNamesProvided" #[name]="scope">
        <slot :name="name" v-bind="scope" />
      </template>
    </FySearchForm>

    <div v-if="props.showToolbar" class="fy-table-pro-toolbar">
      <div class="fy-table-pro-toolbar-left">
        <slot name="toolbar" />
      </div>
      <div class="fy-table-pro-toolbar-right">
        <slot name="toolbar-right" :rows="selectedRows" />
      </div>
    </div>

    <FyTable
      ref="tableRef"
      v-bind="{ ...props.tableProps, ...forwardedEvents }"
      :columns="props.columns"
      :api="props.api"
      :default-params="props.defaultParams"
      :search-info="searchInfo"
      :immediate="tableImmediate"
      :selection="props.selection"
      @selection-change="onSelectionChange"
      @row-click="onRowClick"
      @sort-change="onSortChange"
      @loaded="onLoaded"
      @error="onError"
    >
      <template v-for="name in tableSlotNames" #[name]="scope">
        <slot :name="name" v-bind="scope" />
      </template>
    </FyTable>
  </div>
</template>

<style lang="scss" scoped>
.fy-table-pro {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}
.fy-table-pro-title {
  font-size: 16px;
  font-weight: 600;
}
.fy-table-pro-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.fy-table-pro-toolbar-left,
.fy-table-pro-toolbar-right {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
