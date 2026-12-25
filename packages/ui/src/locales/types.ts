/**
 * Fuyao UI 国际化契约。
 * 库定义 key 结构与默认语言包；宿主可注入符合此结构的翻译对象。
 */
export interface FyLocaleMessages {
  common: {
    loading: string
    empty: string
  }
  select: {
    placeholder: string
    all: string
    noMatch: string
    disabledTip: string
  }
  button: {
    loading: string
  }
  modal: {
    ok: string
    cancel: string
    closeConfirmTitle: string
    closeConfirmMessage: string
    closeConfirmOk: string
    closeConfirmCancel: string
  }
  table: {
    more: string
    action: string
  }
  form: {
    search: string
    reset: string
    expand: string
    collapse: string
  }
}

export interface FyLocale {
  /** 语言标识，如 'zh-cn' */
  name: string
  /** 命名空间，避免与宿主自身 locale 冲突 */
  fy: FyLocaleMessages
}
