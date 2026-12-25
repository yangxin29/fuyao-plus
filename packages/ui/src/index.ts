import type { App } from 'vue'
import { FyButton } from './components/FyButton'
import { FyConfigProvider } from './components/FyConfigProvider'
import { FySelect } from './components/FySelect'
import { FyModal, isDirtyValue, useFyModalForm } from './components/FyModal'
import { FySearchForm, addFormComponent, removeFormComponent } from './components/FySearchForm'
import { FyTable } from './components/FyTable'
import { FyTablePro } from './components/FyTablePro'
import { useCountUp } from './composables/useCountUp'
import { useTable } from './composables/useTable'
import './styles/tokens.css'

export { FyButton, FyConfigProvider, FySelect, FyModal, FyTable, FyTablePro, FySearchForm }
export { addFormComponent, removeFormComponent }
export * from './components/FySelect/types'
export * from './components/FyModal/types'
export * from './components/FyTable/types'
export * from './components/FyTablePro/types'
export * from './components/FySearchForm/types'
export { isDirtyValue, useFyModalForm, useCountUp, useTable }
export type {
  UseCountUpOptions,
  UseCountUpReturn,
  FyCountUpEasing,
} from './composables/useCountUp'
export type {
  UseTableOptions,
  UseTableReturn,
  FyTableApi,
  FyTableResult,
} from './composables/useTable'
export type { FyDirtyOptions, FyModalForm } from './components/FyModal'
export * from './locales'
// 内置语言包同时从主入口导出（子路径 @fuyao-plus/ui/locale/* 亦可按需引入）
export { default as zhCn } from './locales/zh-cn'
export { default as en } from './locales/en'

/** Vue 插件：app.use(FuyaoUI) 全局注册 */
export default {
  install(app: App) {
    app.component('FyButton', FyButton)
    app.component('FyConfigProvider', FyConfigProvider)
    app.component('FySelect', FySelect)
    app.component('FyModal', FyModal)
    app.component('FyTable', FyTable)
    app.component('FyTablePro', FyTablePro)
    app.component('FySearchForm', FySearchForm)
  },
}
