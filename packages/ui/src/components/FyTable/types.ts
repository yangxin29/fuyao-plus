/**
 * FyTable 类型定义
 * 基于 el-table 的业务表格：配置驱动列渲染 + 内置分页/loading/空态/选择，
 * 传 api 即内部接管请求（复用 useTable），或传 data 受控使用。
 */
import type { Component } from 'vue'
import type { UseTableOptions } from '../../composables/useTable'

/** 内置列格式化预设（其余业务形态用 formatter 函数或 slot） */
export type FyColumnPreset = 'money' | 'date'

/** 单列配置（泛型 T 为行数据模型，默认宽松记录） */
export interface FyTableColumn<T = Record<string, any>> {
  /** 字段名（对应行数据的 key）；开启 slot 时可省略 */
  prop?: string
  /** 列标题 */
  label?: string
  /** 列宽 */
  width?: string | number
  /** 最小列宽 */
  minWidth?: string | number
  /** 固定列 */
  fixed?: 'left' | 'right' | boolean
  /** 对齐方式 */
  align?: 'left' | 'center' | 'right'
  /** 是否可排序；'custom' 表示交给后端排序（组件仅抛 @sort-change） */
  sortable?: boolean | 'custom'
  /** 单元格格式化：内置预设或自定义函数；不传则原样显示 */
  formatter?: FyColumnPreset | ((row: T, value: unknown) => string)
  /** 金额预设的小数位，默认 2 */
  decimals?: number
  /** 日期预设的格式，默认 'YYYY-MM-DD'，可含 HH:mm:ss */
  datePattern?: string
  /** 自定义单元格具名插槽名（优先级高于 formatter） */
  slot?: string
  /** 需要额外透传给 el-table-column 的属性 */
  columnProps?: Record<string, unknown>
}

/** 操作列按钮配置（泛型 T 为行数据模型） */
export interface FyTableAction<T = Record<string, any>> {
  /** 按钮文案 */
  label?: string
  /** 按钮类型，透传 el-button type，默认 primary */
  type?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'default'
  /** 是否禁用：布尔或按行函数 */
  disabled?: boolean | ((row: T, index: number) => boolean)
  /** 是否显示：布尔或按行函数（默认显示） */
  ifShow?: boolean | ((row: T, index: number) => boolean)
  /** 按钮 loading */
  loading?: boolean
  /** 图标组件（如 @element-plus/icons-vue 导出的图标）；也可用 #action-icon 插槽覆盖 */
  icon?: Component
  /** 点击回调 */
  onClick?: (row: T, index: number) => void
}

/** 分页配置 */
export interface FyPagerConfig {
  /** 每页条数，默认 20 */
  pageSize?: number
  /** 可选每页条数 */
  pageSizes?: number[]
  /** el-pagination layout */
  layout?: string
  /** 对齐方式，默认 right */
  align?: 'left' | 'center' | 'right'
  /** 是否在 total 前后显示文字，默认 true */
  showTotal?: boolean
}

export interface FyTableProps<T = Record<string, any>> {
  /** 列配置 */
  columns: FyTableColumn<T>[]
  /** 请求函数：传了即由组件内部接管分页/竞态/loading（复用 useTable）；不传则用 data 受控 */
  api?: (params: Record<string, unknown>) => Promise<unknown>
  /** 受控模式的数据（无 api 时使用） */
  data?: T[]
  /** 受控模式的总条数（无 api 且需要分页时用） */
  total?: number

  // —— 以下透传给内部 useTable（仅 api 模式生效）——
  /** 初始查询参数 */
  defaultParams?: Record<string, unknown>
  /** 额外查询参数（变化自动回第 1 页重查） */
  searchInfo?: Record<string, unknown>
  /** 页码字段名，默认 'page' */
  pageKey?: string
  /** 每页字段名，默认 'pageSize' */
  sizeKey?: string
  /** 响应中列表字段名（支持点路径），默认 'list' */
  dataField?: string
  /** 响应中总数字段名，默认 'total' */
  totalField?: string
  /** 挂载即请求，默认 true */
  immediate?: boolean
  /** 搜索防抖 ms */
  debounce?: number
  /** 完全自定义响应解析（优先于 dataField/totalField） */
  formatResult?: (res: unknown) => { list: T[]; total: number }
  /** 发请求前清洗参数 */
  beforeFetch?: (params: Record<string, unknown>) => Record<string, unknown>
  /** 透传给底层 el-table 的任意原生属性（冷门配置逃生舱；已声明的显式 prop 优先级更高） */
  tableAttrs?: Record<string, unknown>

  // —— 展示与选择 ——
  /** 受控模式 loading */
  loading?: boolean
  /** 显示序号列 */
  showIndex?: boolean
  /** 显示复选框列 */
  showCheckbox?: boolean
  /** 行主键字段，默认 'id' */
  rowKey?: string
  /** 选中行（v-model:selection） */
  selection?: T[]
  /** 是否显示分页 */
  showPager?: boolean
  /** 分页配置；false 等价于不显示 */
  pagerConfig?: FyPagerConfig
  /** 空态文案（默认走 i18n） */
  emptyText?: string
  /** 高度 */
  height?: string | number
  /** 最大高度 */
  maxHeight?: string | number
  /** 尺寸 */
  size?: 'large' | 'default' | 'small'
  /** 是否边框 */
  border?: boolean
  /** 是否斑马纹 */
  stripe?: boolean
  /** 是否显示操作列 */
  showAction?: boolean
  /** 操作列宽度，默认 120 */
  actionWidth?: number
  /** 操作列标题（默认走 i18n fy.table.action） */
  actionLabel?: string
  /** 操作列固定方向，默认 'right'；传 false 取消固定 */
  actionFixed?: 'left' | 'right' | false
  /** 操作列按钮配置（showAction 时生效）；与 #action 插槽可共存 */
  actions?: FyTableAction<T>[]
  /** 操作按钮超过该数量折叠进「更多」下拉；默认 0 不折叠 */
  actionMax?: number
  /** 点击操作按钮时是否阻止冒泡到 row-click，默认 true */
  stopActionPropagation?: boolean
}

export interface FyTableEmits<T = Record<string, any>> {
  (e: 'update:selection', rows: T[]): void
  (e: 'selection-change', rows: T[]): void
  (e: 'row-click', row: T, column: unknown, event: MouseEvent): void
  (e: 'sort-change', payload: { prop: string; order: string | null }): void
  (e: 'page-change', page: number): void
  (e: 'size-change', size: number): void
  (e: 'loaded', payload: { list: T[]; total: number }): void
  /** api 模式请求失败（透传 useTable 的 error） */
  (e: 'error', err: unknown): void
  // —— 透传自底层 el-table 的事件（原样转发） ——
  (e: 'cell-click', row: T, column: unknown, cell: unknown, event: MouseEvent): void
  (e: 'cell-dblclick', row: T, column: unknown, cell: unknown, event: MouseEvent): void
  (e: 'header-click', column: unknown, event: MouseEvent): void
  (e: 'current-change', currentRow: T, oldCurrentRow: T): void
  (e: 'select', selection: unknown, row: T): void
  (e: 'select-all', selection: unknown): void
  (e: 'expand-change', row: T, expandedRows: unknown): void
  (e: 'row-contextmenu', row: T, column: unknown, event: MouseEvent): void
}

/** FyTable 通过 ref 暴露的方法 */
export interface FyTableExpose {
  /** 用当前参数 + 当前页重查（api 模式） */
  refresh: () => void
  /** 合并参数并回第 1 页重查（api 模式） */
  search: (patch?: Record<string, unknown>) => void
  /** 恢复 defaultParams、回第 1 页重查（api 模式） */
  reset: () => void
  /** 跳转到指定页 */
  setPage: (n: number) => void
  /** 清空选择 */
  clearSelection: () => void
  /** 取底层 el-table 实例 */
  getTableRef: () => unknown
}

/** 供类型引用：FyTable 可透传的 useTable 选项子集 */
export type FyTableUseTableKeys = keyof Pick<
  UseTableOptions<Record<string, any>>,
  'pageKey' | 'sizeKey' | 'pageSize' | 'immediate' | 'debounce' | 'formatResult' | 'beforeFetch'
>
