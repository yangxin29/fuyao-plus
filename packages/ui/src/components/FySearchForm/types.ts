/**
 * FySearchForm 类型定义
 * schema 驱动的搜索/查询表单：用一个字段配置数组渲染出栅格布局的表单，
 * 支持条件显隐、展开收起、区间时间拆分成两个参数、自定义控件插槽与控件注册扩展。
 * 独立可复用（也可用在抽屉/弹窗里），不绑定表格、不做持久化。
 */
import type { Component, VNode } from 'vue'
import type { FormItemRule } from 'element-plus'

/**
 * 控件名：内置键见 componentMap；通过 addFormComponent 注册后，
 * `string & {}` 允许宿主使用任意自定义名并获得补全。
 */
export type FyFormComponent =
  | 'Input'
  | 'InputNumber'
  | 'Select'
  | 'SelectV2'
  | 'TreeSelect'
  | 'ApiTreeSelect'
  | 'RadioGroup'
  | 'CheckboxGroup'
  | 'DatePicker'
  | 'TimePicker'
  | 'Switch'
  | 'Rate'
  | 'Slider'
  | 'Slot'
  | (string & {})

/** 栅格列配置（对应 el-col 常用项） */
export interface FyFormCol {
  span?: number
  offset?: number
  xs?: number | { span: number; offset?: number }
  sm?: number | { span: number; offset?: number }
  md?: number | { span: number; offset?: number }
  lg?: number | { span: number; offset?: number }
  xl?: number | { span: number; offset?: number }
}

/** 传给函数式配置的渲染上下文 */
export interface FyRenderCtx {
  /** 当前字段名 */
  field: string
  /** 响应式表单模型（可读取其它联动字段） */
  model: Record<string, any>
  /** 当前字段值（等价 model[field]，便于书写） */
  value: unknown
}

/** 单个字段配置 */
export interface FySearchField {
  /** 参数 key（对应表单模型字段） */
  field: string
  /** 标签文案 */
  label?: string
  /** 控件名（内置或已注册的自定义名）；配合 slot 时可省略 */
  component?: FyFormComponent
  /** 控件属性：静态对象，或依赖上下文的函数（联动） */
  componentProps?: Record<string, unknown> | ((ctx: FyRenderCtx) => Record<string, unknown>)
  /** 列栅格配置（覆盖 baseColProps） */
  colProps?: FyFormCol
  /** 简写列宽，等价 colProps.span */
  span?: number
  /** 默认值（resetFields 会恢复到这份） */
  defaultValue?: unknown
  /** 是否显示：布尔或按上下文函数（响应式，model 变化即重算） */
  ifShow?: boolean | ((ctx: FyRenderCtx) => boolean)
  /** 必填快捷开关（生成 required 规则） */
  required?: boolean
  /** 校验规则（透传 el-form-item rules） */
  rules?: FormItemRule[]
  /** 该字段的标签宽度（覆盖表单级 labelWidth） */
  labelWidth?: string | number
  /** 自定义控件具名插槽名（优先级最高） */
  slot?: string
  /** 函数式渲染控件（优先级次于 slot、高于 component） */
  render?: (ctx: FyRenderCtx) => VNode | VNode[] | string
}

/**
 * 区间字段拆成两个参数：[区间字段, [起始 key, 结束 key], 格式?]
 * 例：['range', ['startTime', 'endTime'], 'YYYY-MM-DD HH:mm:ss']
 */
export type FyFieldMapToTime = [string, [string, string], string?][]

export interface FySearchFormProps {
  /** 字段配置 */
  fields: FySearchField[]
  /** 表单模型（v-model） */
  modelValue?: Record<string, any>
  /** 透传给 el-row 的属性（如 gutter） */
  rowProps?: Record<string, unknown>
  /** 基础列栅格（默认 span 6，即一行 4 列） */
  baseColProps?: FyFormCol
  /** 标签宽度 */
  labelWidth?: string | number
  /** 是否可折叠，默认 true */
  collapsible?: boolean
  /** 折叠时可见字段数；缺省按首行容量 Math.floor(24 / span) 计算 */
  collapsedCount?: number
  /** 默认是否展开，默认 false */
  defaultExpanded?: boolean
  /** 输入框回车即查询，默认 false */
  submitOnEnter?: boolean
  /** 区间字段拆分成两个参数 */
  fieldMapToTime?: FyFieldMapToTime
  /** 是否显示查询/重置按钮组，默认 true */
  showActionButtonGroup?: boolean
  /** 查询按钮文案（默认走 i18n fy.form.search） */
  submitText?: string
  /** 重置按钮文案（默认走 i18n fy.form.reset） */
  resetText?: string
  /** 表单尺寸 */
  size?: 'large' | 'default' | 'small'
  /** 透传给底层 el-form 的属性（label-position/inline 等；已声明的显式 prop 优先） */
  formAttrs?: Record<string, unknown>
}

export interface FySearchFormEmits {
  (e: 'update:modelValue', values: Record<string, any>): void
  /** 查询：校验通过后抛出（已应用 fieldMapToTime 的）表单值 */
  (e: 'search', values: Record<string, any>): void
  /** 重置 */
  (e: 'reset'): void
  /** 展开/收起切换 */
  (e: 'expand-change', expanded: boolean): void
}

/** FySearchForm 通过 ref 暴露的方法 */
export interface FySearchFormExpose {
  /** 取值（已应用 fieldMapToTime 拆分） */
  getFieldsValue: () => Record<string, any>
  /** 赋值（合并进模型） */
  setFieldsValue: (values: Record<string, any>) => void
  /** 重置到默认值并清校验 */
  resetFields: () => void
  /** 校验，返回是否通过 */
  validate: () => Promise<boolean>
  /** 触发查询（校验 + emit search） */
  submit: () => void
  /** 切换展开/收起 */
  toggleExpand: () => void
}

/** 供注册表使用的组件值类型 */
export type FyFormComponentValue = Component

/** 选项式控件（RadioGroup/CheckboxGroup/Select 等）的通用选项 */
export interface FyGroupOption {
  label: string
  value: unknown
  disabled?: boolean
}
