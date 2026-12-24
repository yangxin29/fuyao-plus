import ElementPlus from 'element-plus'
import * as ElIcons from '@element-plus/icons-vue'
import DefaultTheme from 'vitepress/theme'
import 'element-plus/dist/index.css'
import Demo from './Demo.vue'
import ApiTable from './ApiTable.vue'
import CustomLayout from './CustomLayout.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout: CustomLayout,
  enhanceApp({ app }) {
    // 文档站里 demo 直接用真实 Element Plus 组件渲染
    app.use(ElementPlus)
    for (const [key, comp] of Object.entries(ElIcons)) {
      app.component(key, comp)
    }
    // 全局注册：演示卡片容器 + 本节 API 速查表
    app.component('Demo', Demo)
    app.component('ApiTable', ApiTable)
  },
}
