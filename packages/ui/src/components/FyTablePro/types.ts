/**
 * FyTablePro 类型定义
 * 薄整页容器 = FySearchForm + 工具栏区 + FyTable。
 * 只固化「表单参数 → 表格重查」「selection → 工具栏」两处接线，
 * 请求编排全程复用 FyTable（内部 useTable），不重写、不持久化、不做列设置。
 */
import type { FySearchField, FySearchFormProps } from '../FySearchForm/types'
import type { FyTableColumn, FyTableProps } from '../FyTable/types'

/** 表格请求函数（对齐 FyTable.api） */
export type FyTableProApi = (params: Record<string, unknown>) => Promise<unknown>

export interface FyTableProProps<T = Record<string, any>> {
  // —— 表单侧 ——
  /** 是否启用搜索表单，默认 true；false 时退化为纯表格 + 工具栏 */
  useSearchForm?: boolean
  /** 搜索表单字段配置（等价于 formProps.fields 的快捷入口） */
  fields?: FySearchField[]
  /** 透传给内部 FySearchForm 的属性（fields 之外的折叠/栅格/区间拆分等） */
  formProps?: Partial<FySearchFormProps>

  // —— 表格侧 ——
  /** 列配置（透传 FyTable） */
  columns: FyTableColumn<T>[]
  /** 请求函数；容器把表单值经 searchInfo 喂给它 */
  api?: FyTableProApi
  /**
   * 固定非表单参数（如租户 id）。
   * ⚠️ 字段名不得与表单字段同名：useTable 合并优先级 defaultParams(params) > searchInfo(extra)，
   * 同名会盖过表单值导致其改不动。
   */
  defaultParams?: Record<string, unknown>
  /** 透传给内部 FyTable 的属性（分页/选择/操作列/逃生舱等；显式 prop 优先） */
  tableProps?: Partial<FyTableProps<T>>

  // —— 布局 ——
  /** 页面标题（也可用 #title 插槽自定义） */
  title?: string
  /** 是否显示工具栏区，默认 true */
  showToolbar?: boolean
  /** 是否剔除空值（undefined/null/''/[]，保留 0/false）后再下发，默认 true */
  filterEmpty?: boolean
  /** 选中行（v-model:selection） */
  selection?: T[]
}

export interface FyTableProEmits<T = Record<string, any>> {
  /** 查询：表单校验通过后（已清洗）的参数下发前抛出 */
  (e: 'search', values: Record<string, any>): void
  /** 重置 */
  (e: 'reset'): void
  /** 选中行变化（同时支持 v-model:selection） */
  (e: 'selection-change', rows: T[]): void
  (e: 'update:selection', rows: T[]): void
  // —— 透传 FyTable 行事件 ——
  (e: 'row-click', row: T, column: unknown, event: MouseEvent): void
  (e: 'sort-change', payload: { prop: string; order: string | null }): void
  (e: 'loaded', payload: { list: T[]; total: number }): void
  (e: 'error', err: unknown): void
}

/** FyTablePro 通过 ref 暴露的方法 */
export interface FyTableProExpose<T = Record<string, any>> {
  /** 取内部 FySearchForm 实例（拿其全部 expose） */
  getFormActions: () => unknown
  /** 取内部 FyTable 实例（拿其全部 expose） */
  getTableRef: () => unknown
  /** 当前参数 + 当前页重查 */
  refresh: () => void
  /** 当前选中行 */
  getSelectedRows: () => T[]
  /** 设置表单值（不回查；配合 refresh 或用户点查询生效） */
  setFieldsValue: (values: Record<string, any>) => void
  /** 重置表单并清空查询参数（触发一次回第 1 页重查） */
  resetForm: () => void
}
