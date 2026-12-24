import type { App } from 'vue'
import { FyButton } from './components/FyButton'
import { FyConfigProvider } from './components/FyConfigProvider'
import { FySelect } from './components/FySelect'
import './styles/tokens.css'

export { FyButton, FyConfigProvider, FySelect }
export * from './components/FySelect/types'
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
  },
}
