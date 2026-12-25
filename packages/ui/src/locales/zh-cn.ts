import type { FyLocale } from './types'

const zhCn: FyLocale = {
  name: 'zh-cn',
  fy: {
    common: {
      loading: '加载中...',
      empty: '暂无数据',
    },
    select: {
      placeholder: '请选择',
      all: '全部',
      noMatch: '无匹配数据',
      disabledTip: '该选项不可选',
    },
    button: {
      loading: '加载中...',
    },
    modal: {
      ok: '保存',
      cancel: '取消',
      closeConfirmTitle: '温馨提示',
      closeConfirmMessage: '您有内容尚未保存，确定关闭吗？',
      closeConfirmOk: '仍然关闭',
      closeConfirmCancel: '继续编辑',
    },
    table: {
      more: '更多',
      action: '操作',
    },
    form: {
      search: '查询',
      reset: '重置',
      expand: '展开',
      collapse: '收起',
    },
  },
}

export default zhCn
