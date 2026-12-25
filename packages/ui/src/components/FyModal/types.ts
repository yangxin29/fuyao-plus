import type { ButtonProps as ElButtonProps } from 'element-plus'

/**
 * FyModal 类型定义
 */

/** 预设尺寸 → 宽度映射（对齐参考实现的观感，另加 large 一档） */
export type FyModalSize = 'mini' | 'small' | 'medium' | 'large'

/** 页脚顶线显示策略：常驻 / 隐藏 / 内容滚动后浮现 */
export type FyFooterBordered = boolean | 'auto'

/** 脏数据关闭二次确认框的自定义文案/图标；传 false 则彻底关闭该确认 */
export interface FyModalCloseConfirm {
  /** 标题，默认取 locale fy.modal.closeConfirmTitle */
  title?: string
  /** 正文，默认取 locale fy.modal.closeConfirmMessage */
  message?: string
  /** 确认按钮文案，默认取 locale fy.modal.closeConfirmOk */
  okText?: string
  /** 取消按钮文案，默认取 locale fy.modal.closeConfirmCancel */
  cancelText?: string
  /** 图标类型，默认 warning */
  type?: 'success' | 'warning' | 'info' | 'error'
}

export interface FyModalProps {
  /** 显隐，支持 v-model:visible */
  visible?: boolean
  /** 标题 */
  title?: string

  // ---- 尺寸 ----
  /** 预设尺寸，默认 small；被 width 覆盖 */
  size?: FyModalSize
  /** 显式宽度（px 数值或带单位字符串），优先级高于 size */
  width?: string | number
  /** 距顶距离，默认 15vh */
  top?: string

  // ---- 按钮 ----
  /** 确定按钮文案，默认取 locale（保存） */
  okText?: string
  /** 取消按钮文案，默认取 locale（取消） */
  cancelText?: string
  /** 是否显示页脚，默认 true */
  showFooter?: boolean
  /** 是否显示确定按钮，默认 true */
  showOkBtn?: boolean
  /** 是否显示取消按钮，默认 true */
  showCancelBtn?: boolean
  /** 确定按钮 loading */
  confirmLoading?: boolean
  /** 取消按钮 loading */
  cancelLoading?: boolean
  /** 确定按钮额外 props */
  okButtonProps?: Partial<ElButtonProps>
  /** 取消按钮额外 props */
  cancelButtonProps?: Partial<ElButtonProps>

  // ---- 行为 ----
  /** 内容区 loading */
  loading?: boolean
  /** loading 提示文案 */
  loadingTip?: string
  /** 关闭前异步拦截：返回 false 阻止关闭 */
  beforeClose?: () => boolean | Promise<boolean>
  /** 全屏 */
  fullscreen?: boolean

  // ---- 脏数据检测 ----
  /** 开启脏检测，默认 false */
  dirty?: boolean
  /** 正在编辑的表单对象（配合 dirty） */
  form?: Record<string, unknown>
  /** 干净基准快照（配合 dirty） */
  defaultForm?: Record<string, unknown>
  /** 深比较忽略字段（任意层级按 key 匹配） */
  dirtyIgnoreKeys?: string[]
  /** false/空 变化也算脏的字段 */
  dirtyStrictKeys?: string[]
  /** 开启 dirty 时，未改动是否禁用确定按钮，默认 true */
  disableOkWhenPristine?: boolean
  /** 脏检测关闭二次确认：传对象覆盖文案/图标，传 false 关闭该确认（默认全取 locale） */
  closeConfirm?: false | FyModalCloseConfirm

  // ---- 分割线 ----
  /** 表头底线，默认 true */
  headerBordered?: boolean
  /** 页脚顶线，默认 auto（滚动后浮现） */
  footerBordered?: FyFooterBordered

  // ---- el-dialog 透传（已给库内默认值） ----
  /** 默认 true */
  appendToBody?: boolean
  /** 默认 false */
  closeOnClickModal?: boolean
  /** 默认 true */
  destroyOnClose?: boolean
  /** 默认 true */
  draggable?: boolean
}

export interface FyModalEmits {
  (e: 'update:visible', visible: boolean): void
  /** 点击确定；done() 用于保存成功后关窗 */
  (e: 'ok', done: () => void): void
  (e: 'cancel'): void
  (e: 'open'): void
  (e: 'opened'): void
  (e: 'closed'): void
  (e: 'dirty-change', isDirty: boolean): void
}

/** defineExpose 暴露的命令式方法 */
export interface FyModalExpose {
  /** 打开弹窗，可携带数据（内容通过默认作用域插槽 #default="{ data }" 接收） */
  open: (data?: unknown) => void
  /** 关闭弹窗 */
  close: () => void
}
