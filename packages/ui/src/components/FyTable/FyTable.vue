<script setup lang="ts" generic="T extends Record<string, any> = Record<string, any>">
import { computed, ref, toRaw, useAttrs, watch } from 'vue'
import { ElButton, ElDropdown, ElDropdownItem, ElDropdownMenu, ElIcon, ElPagination, ElTable, ElTableColumn } from 'element-plus'
import { MoreFilled } from '@element-plus/icons-vue'
import { useTable } from '../../composables/useTable'
import { useFyLocale } from '../../locales'
import type { FyTableAction, FyTableColumn, FyTableEmits, FyTableExpose, FyTableProps } from './types'

defineOptions({ inheritAttrs: false })

/**
 * FyTable —— 业务表格（基于 el-table）
 * 配置驱动列渲染 + 内置分页/loading/空态/选择/序号。
 * 传 api 即由内部 useTable 接管请求与竞态（开箱即用）；不传 api 则用 data 受控。
 * 主题走 --fy-* → --el-*，空态文案走库内 i18n。不含列设置/localStorage（状态归宿主）。
 */
const props = withDefaults(defineProps<FyTableProps<T>>(), {
  api: undefined,
  data: undefined,
  total: 0,
  defaultParams: () => ({}),
  searchInfo: () => ({}),
  pageKey: 'page',
  sizeKey: 'pageSize',
  dataField: 'list',
  totalField: 'total',
  immediate: true,
  debounce: 0,
  formatResult: undefined,
  beforeFetch: undefined,
  tableAttrs: undefined,
  loading: false,
  showIndex: false,
  showCheckbox: false,
  rowKey: 'id',
  selection: () => [],
  showPager: true,
  pagerConfig: () => ({}),
  emptyText: undefined,
  height: undefined,
  maxHeight: undefined,
  size: 'default',
  border: true,
  stripe: false,
  showAction: false,
  actionWidth: 120,
  actionLabel: undefined,
  actionFixed: 'right',
  actions: () => [],
  actionMax: 0,
  stopActionPropagation: true,
})

// 行数据模型泛型 T（默认 Record<string, any>）；声明式 emits 走 FyTableEmits<T>，行相关事件自动拿到 T
const emit = defineEmits<FyTableEmits<T>>()

const { t } = useFyLocale()
const attrs = useAttrs()
/** 将父级挂在 <FyTable> 上的未声明事件监听（on*）转发到底层 el-table；已声明的 emit 不在此列 */
const forwardedEvents = computed(() => {
  const on: Record<string, unknown> = {}
  for (const k in attrs) if (k.startsWith('on')) on[k] = (attrs as Record<string, unknown>)[k]
  return on
})
/** 非事件属性（class/style 等）仍留在最外层容器，保持原有语义 */
const rootAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const k in attrs) if (!k.startsWith('on')) rest[k] = (attrs as Record<string, unknown>)[k]
  return rest
})
const tableRef = ref<{ clearSelection: () => void } | null>(null)
const useApi = computed(() => typeof props.api === 'function')

// 受控模式的本地分页态（api 模式下由 useTable 掌管，不使用）
const localPage = ref(1)
const localSize = ref(props.pagerConfig?.pageSize ?? 20)

/** 点路径取值，支持 'data.records' */
function getPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, k) => (acc == null ? acc : (acc as any)[k]), obj)
}

/** 默认响应解析：优先 dataField/totalField（支持点路径），裸数组兜底 */
function autoFormat(res: unknown): { list: T[]; total: number } {
  if (Array.isArray(res)) return { list: res as T[], total: res.length }
  const listRaw = res ? getPath(res, props.dataField) : undefined
  const list = (Array.isArray(listRaw) ? listRaw : []) as T[]
  const totalRaw = res ? getPath(res, props.totalField) : undefined
  return { list, total: Number(totalRaw) || list.length }
}

// 内部数据编排：始终实例化，无 api 时其请求恒返回空（受控模式不会触发）
const searchInfoRef = computed(() => props.searchInfo)
const inner = useTable<T>(
  (params) => (props.api ? props.api(params) : Promise.resolve({ list: [], total: 0 })),
  {
    defaultParams: { ...props.defaultParams },
    pageKey: props.pageKey,
    sizeKey: props.sizeKey,
    pageSize: props.pagerConfig?.pageSize ?? 20,
    immediate: props.immediate && useApi.value,
    debounce: props.debounce,
    beforeFetch: props.beforeFetch,
    formatResult: props.formatResult ?? autoFormat,
    extra: searchInfoRef,
  },
)

const rows = computed(() => (useApi.value ? inner.data.value : props.data ?? []))
const loadingView = computed(() => (useApi.value ? inner.loading.value : props.loading))
const totalView = computed(() => (useApi.value ? inner.total.value : props.total ?? 0))
const pageView = computed(() => (useApi.value ? inner.page.value : localPage.value))
const sizeView = computed(() => (useApi.value ? inner.pageSize.value : localSize.value))

const pagerLayout = computed(() => {
  const cfg = props.pagerConfig ?? {}
  if (cfg.layout) return cfg.layout
  const base = 'sizes, prev, pager, next, jumper'
  return cfg.showTotal === false ? base : `total, ${base}`
})
const pagerAlign = computed(() => props.pagerConfig?.align ?? 'right')
const pagerPageSizes = computed(() => props.pagerConfig?.pageSizes ?? [20, 50, 100, 200])

// 序号列跨页连续
function indexMethod(i: number): number {
  return (pageView.value - 1) * sizeView.value + i + 1
}

function onPageChange(v: number): void {
  if (useApi.value) inner.setPage(v)
  else localPage.value = v
  emit('page-change', v)
}
function onSizeChange(v: number): void {
  if (useApi.value) inner.setPageSize(v)
  else {
    localSize.value = v
    localPage.value = 1
  }
  emit('size-change', v)
}
function onSelectionChange(sel: T[]): void {
  emit('update:selection', sel)
  emit('selection-change', sel)
}
function onSortChange(payload: { prop: string; order: string | null }): void {
  // 排序不内置：仅透传，宿主自行 search（自动回第 1 页）
  emit('sort-change', payload)
}

// api 模式数据落地后抛 loaded
watch(
  () => inner.data.value,
  (list) => {
    if (useApi.value) emit('loaded', { list, total: inner.total.value })
  },
)

// api 模式请求失败透传 error（仅非空时抛，避免成功时重复触发）
watch(
  () => inner.error.value,
  (err) => {
    if (useApi.value && err) emit('error', err)
  },
)

// 外部把 selection 清空时同步清内部（仅处理清空，避免对象匹配歧义）
watch(
  () => props.selection,
  (sel) => {
    if (Array.isArray(sel) && sel.length === 0) tableRef.value?.clearSelection()
  },
)

/** 单元格渲染：slot 优先，其次 formatter 预设/函数，最后原样 */
function renderCell(col: FyTableColumn<T>, row: T): string {
  const value = col.prop ? getPath(row, col.prop) : undefined
  const f = col.formatter
  if (typeof f === 'function') return f(row, value)
  if (f === 'money') return formatMoney(value, col.decimals ?? 2)
  if (f === 'date') return formatDate(value, col.datePattern ?? 'YYYY-MM-DD')
  if (value === null || value === undefined) return ''
  return String(value)
}

function formatMoney(v: unknown, decimals: number): string {
  const n = Number(v)
  if (v === null || v === undefined || v === '' || !Number.isFinite(n)) return ''
  const [int, dec] = Math.abs(n).toFixed(decimals).split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${n < 0 ? '-' : ''}${grouped}${dec ? `.${dec}` : ''}`
}

function formatDate(v: unknown, pattern: string): string {
  if (v === null || v === undefined || v === '') return ''
  const num = typeof v === 'number' || /^\d+$/.test(String(v)) ? Number(v) : (v as string)
  const date = v instanceof Date ? v : new Date(num)
  if (Number.isNaN(date.getTime())) return String(v)
  const p = (x: number): string => String(x).padStart(2, '0')
  const map: Record<string, string> = {
    YYYY: String(date.getFullYear()),
    MM: p(date.getMonth() + 1),
    DD: p(date.getDate()),
    HH: p(date.getHours()),
    mm: p(date.getMinutes()),
    ss: p(date.getSeconds()),
  }
  return pattern.replace(/YYYY|MM|DD|HH|mm|ss/g, (m) => map[m])
}

/** 解析布尔或按行函数式开关 */
function resolveFlag(
  v: boolean | ((row: T, i: number) => boolean) | undefined,
  row: T,
  i: number,
  def: boolean,
): boolean {
  if (typeof v === 'function') return !!v(row, i)
  return v === undefined ? def : !!v
}
/**
 * 操作列按行缓存：行对象 → { 内联按钮, 折叠进「更多」的按钮 }。
 * 仅在 rows/actions/actionMax 变化时重算一次，避免每次渲染对每行重复 filter；
 * 以 `toRaw(row)` 为 key（el-table 回传给插槽的是响应式代理，归一化到原始对象才能稳定命中），
 * 行内容→按钮绑定不依赖下标，el-table 客户端排序重排行后按钮仍锁定原行、不错位。
 */
const rowActionsMap = computed(() => {
  const map = new Map<unknown, { inline: FyTableAction<T>[]; more: FyTableAction<T>[] }>()
  const list = props.actions || []
  const max = props.actionMax
  rows.value.forEach((row, i) => {
    const visible = list.filter((a) => resolveFlag(a.ifShow, row, i, true))
    map.set(toRaw(row), max > 0 ? { inline: visible.slice(0, max), more: visible.slice(max) } : { inline: visible, more: [] })
  })
  return map
})
const EMPTY_ROW_ACTIONS: { inline: FyTableAction<T>[]; more: FyTableAction<T>[] } = { inline: [], more: [] }
/** 取某行的操作按钮（命中缓存，O(1)，不再重复 filter） */
function actionsOf(row: T): { inline: FyTableAction<T>[]; more: FyTableAction<T>[] } {
  return rowActionsMap.value.get(toRaw(row)) ?? EMPTY_ROW_ACTIONS
}
function isActionDisabled(a: FyTableAction<T>, row: T, i: number): boolean {
  return resolveFlag(a.disabled, row, i, false)
}
function onActionClick(a: FyTableAction<T>, row: T, i: number, e?: MouseEvent): void {
  if (props.stopActionPropagation) e?.stopPropagation()
  a.onClick?.(row, i)
}

defineExpose<FyTableExpose>({
  refresh: () => inner.refresh(),
  search: (patch) => inner.search(patch),
  reset: () => inner.reset(),
  setPage: (n) => onPageChange(n),
  clearSelection: () => tableRef.value?.clearSelection(),
  getTableRef: () => tableRef.value,
})
</script>

<template>
  <div class="fy-table" v-bind="rootAttrs">
    <el-table
      ref="tableRef"
      v-bind="{ ...props.tableAttrs, ...forwardedEvents }"
      v-loading="loadingView"
      :data="rows"
      :row-key="props.rowKey"
      :border="props.border"
      :stripe="props.stripe"
      :size="props.size"
      :height="props.height"
      :max-height="props.maxHeight"
      :empty-text="props.emptyText ?? t('fy.common.empty')"
      @selection-change="onSelectionChange"
      @row-click="(row, col, e) => emit('row-click', row, col, e)"
      @sort-change="(col: any) => onSortChange({ prop: col?.prop ?? '', order: col?.order ?? null })"
      @cell-click="(row, column, cell, e) => emit('cell-click', row, column, cell, e)"
      @cell-dblclick="(row, column, cell, e) => emit('cell-dblclick', row, column, cell, e)"
      @header-click="(column, e) => emit('header-click', column, e)"
      @current-change="(cur: any, old: any) => emit('current-change', cur, old)"
      @select="(sel, row) => emit('select', sel, row)"
      @select-all="(sel) => emit('select-all', sel)"
      @expand-change="(row, rows) => emit('expand-change', row, rows)"
      @row-contextmenu="(row, column, e) => emit('row-contextmenu', row, column, e)"
    >
      <el-table-column
        v-if="props.showCheckbox"
        type="selection"
        :width="48"
        :reserve-selection="!!props.rowKey"
        align="center"
      />
      <el-table-column
        v-if="props.showIndex"
        type="index"
        label="#"
        :index="indexMethod"
        :width="60"
        align="center"
      />
      <el-table-column
        v-for="(col, i) in props.columns"
        :key="col.prop || i"
        :prop="col.prop"
        :label="col.label"
        :width="col.width"
        :min-width="col.minWidth"
        :fixed="col.fixed"
        :align="col.align || 'left'"
        :sortable="col.sortable"
        v-bind="col.columnProps"
      >
        <template #default="scope">
          <slot v-if="col.slot" :name="col.slot" v-bind="scope" />
          <span v-else>{{ renderCell(col, scope.row) }}</span>
        </template>
      </el-table-column>
      <el-table-column
        v-if="props.showAction"
        :label="props.actionLabel || t('fy.table.action')"
        :width="props.actionWidth"
        :fixed="props.actionFixed"
        align="center"
      >
        <template #default="scope">
          <div class="fy-table-actions">
            <el-button
              v-for="(a, i) in actionsOf(scope.row).inline"
              :key="`act-${i}-${a.label}`"
              link
              :type="a.type || 'primary'"
              :disabled="isActionDisabled(a, scope.row, scope.$index)"
              :loading="a.loading"
              @click="(e: MouseEvent) => onActionClick(a, scope.row, scope.$index, e)"
            >
              <el-icon v-if="a.icon || $slots['action-icon']" class="fy-table-action-icon">
                <slot name="action-icon" :action="a" :index="i"><component :is="a.icon" /></slot>
              </el-icon>
              <span v-if="a.label">{{ a.label }}</span>
            </el-button>
            <el-dropdown
              v-if="actionsOf(scope.row).more.length"
              trigger="click"
              popper-class="fy-table-more-popper"
            >
              <el-button link type="primary" class="fy-table-more" :title="t('fy.table.more')" @click.stop>
                <el-icon><MoreFilled /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item
                    v-for="(a, i) in actionsOf(scope.row).more"
                    :key="`more-${i}-${a.label}`"
                  >
                    <el-button
                      link
                      :type="a.type || 'primary'"
                      :disabled="isActionDisabled(a, scope.row, scope.$index)"
                      @click="(e: MouseEvent) => onActionClick(a, scope.row, scope.$index, e)"
                    >
                      <el-icon v-if="a.icon || $slots['action-icon']" class="fy-table-action-icon">
                        <slot name="action-icon" :action="a" :index="i"><component :is="a.icon" /></slot>
                      </el-icon>
                      <span v-if="a.label">{{ a.label }}</span>
                    </el-button>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <slot name="action" v-bind="scope" />
          </div>
        </template>
      </el-table-column>
    </el-table>

    <div
      v-if="props.showPager"
      class="fy-table-pager"
      :style="{ justifyContent: pagerAlign }"
    >
      <el-pagination
        background
        :layout="pagerLayout"
        :page-sizes="pagerPageSizes"
        :total="totalView"
        :current-page="pageView"
        :page-size="sizeView"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.fy-table-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
.fy-table-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 14px;
  white-space: nowrap;
}
/* 对齐常规操作列：去掉 EP link 按钮默认内边距/最小宽，文字紧凑成一组 */
.fy-table-actions :deep(.el-button.is-link) {
  min-width: auto;
  height: auto;
  padding: 0;
}
.fy-table-action-icon {
  margin-right: 3px;
}
.fy-table-more .el-icon {
  font-size: 16px;
}
</style>

<style lang="scss">
/* 下拉弹层挂到 body，scoped 够不到，故用非 scoped + popper-class 限定作用域 */
.fy-table-more-popper {
  .el-dropdown-menu {
    min-width: 108px;
    padding: 6px 0;
  }
  .el-dropdown-menu__item {
    padding: 6px 18px;
    line-height: 1.5;

    .el-button.is-link {
      min-width: auto;
      height: auto;
      padding: 0;
    }
  }
}
</style>
