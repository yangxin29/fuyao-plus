/**
 * FySelect 类型定义
 */

/** 单个选项的原始数据类型(泛型,业务侧自定义) */
export interface FySelectOption {
  [key: string]: unknown
}

/** 字段映射配置 */
export interface FyFieldMap {
  /** 显示文本对应的字段,支持数组多级取值如 ['item','name'] */
  labelKey: string | string[]
  /** 值对应的字段 */
  valueKey: string
  /** 搜索时实际用于过滤的字段(可与 label 不同) */
  inputKey?: string | string[]
  /** 拼接 label:将多个字段用分隔符拼接显示 */
  labelMergeKeys?: string[]
  /** 拼接分隔符,默认 ' - ' */
  labelMergeSeparator?: string
}

/** 多列表格下拉配置 */
export interface FyTableConfig {
  /** 是否启用多列表格模式 */
  enabled: boolean
  /** 列标题 */
  columns: string[]
  /** 每列对应的字段 key */
  columnKeys: (string | string[])[]
  /** 每列宽度(px) */
  columnWidths?: number[]
}

/** 分页配置 */
export interface FyPaginationConfig {
  /** 每页条数,默认 30 */
  pageSize?: number
  /** 是否开启滚动加载,默认 true */
  scrollLoad?: boolean
}

/** 联动回填映射 */
export interface FyRelationConfig {
  /**
   * 映射表: key = 目标路径(如 'form.city'), value = 源字段(如 'cityName')
   * 选中后执行 set(target, path, item[source])
   */
  mapping: Record<string, string>
  /** 回填目标对象 */
  target: Record<string, unknown>
}

/** 缓存配置 */
export interface FyCacheConfig {
  /** 缓存 key(同 key 不重复请求) */
  key?: string
  /** 缓存过期时间(ms),默认不过期 */
  ttl?: number
}

/**
 * 数据源配置：「从哪里取数据 / 怎么取 / 取回来怎么映射」的配置集中于此
 */
export interface FyOptionConfig {
  /** 数据源 API 函数 */
  api?: (params: Record<string, unknown>) => Promise<unknown[]>
  /** 字段映射 */
  fieldMap?: FyFieldMap
  /** 远程搜索关键字字段名,默认 'keyword' */
  searchKey?: string
  /** 缓存配置 */
  cache?: FyCacheConfig
  /** 分页配置 */
  pagination?: FyPaginationConfig
  /** 兜底数据(API 失败时使用) */
  spareData?: FySelectOption[]
  /** 多列表格下拉配置 */
  table?: FyTableConfig
  /** 联动回填配置 */
  relation?: FyRelationConfig
  /** 自动添加"全部"选项 */
  addDefault?: boolean | { label?: string; value?: unknown }
  /** 改前拦截 */
  beforeUpdate?: (
    newVal: unknown,
    oldVal: unknown,
    item: FySelectOption | undefined,
  ) => boolean | Promise<boolean>
}

/** FySelect 完整 Props */
export interface FySelectProps {
  /** 绑定值 */
  modelValue: string | number | boolean | (string | number)[] | undefined
  /** 数据源配置(api/字段映射/分页/缓存/表格/联动等) */
  option?: FyOptionConfig
  /** 静态选项(无 api 时直接渲染的数据) */
  options?: FySelectOption[]
  /** 额外请求参数(变化时自动重新请求) */
  extra?: Record<string, unknown>
  /** 是否立即请求,默认 true */
  immediate?: boolean
  /** 搜索防抖时间(ms),默认 300 */
  debounceMs?: number
  /** 是否启用虚拟滚动(使用 el-select-v2) */
  virtual?: boolean
  /** 是否多选 */
  multiple?: boolean
  /** 多选最大显示 tag 数 */
  maxCollapseTags?: number
  /** 禁用选项判断函数 */
  disableFn?: (item: FySelectOption) => boolean | string
  /** 禁用原因字段名(用于 tooltip 提示) */
  disabledTipKey?: string
  /** hover 展开下拉,默认 false */
  hoverExpand?: boolean
  /** placeholder */
  placeholder?: string
  /** 是否可清除 */
  clearable?: boolean
  /** 是否可搜索 */
  filterable?: boolean
  /** 禁用 */
  disabled?: boolean
  /** 自定义类名 */
  class?: string
}

/** FySelect 暴露的事件 */
export interface FySelectEmits {
  (e: 'update:modelValue', val: unknown): void
  (e: 'change', val: unknown): void
  (e: 'select-item', item: FySelectOption | undefined): void
  (e: 'clear'): void
  (e: 'visible-change', visible: boolean): void
}
