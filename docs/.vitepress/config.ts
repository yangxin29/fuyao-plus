import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitepress'

// demo 直接别名到库源码,改组件秒级热更,无需先 build
const uiSrc = fileURLToPath(new URL('../../packages/ui/src', import.meta.url))
const utilsSrc = fileURLToPath(new URL('../../packages/utils/src', import.meta.url))

export default defineConfig({
  vite: {
    resolve: {
      alias: {
        '@fuyao-plus/ui': `${uiSrc}/index.ts`,
        '@fuyao-plus/utils': `${utilsSrc}/index.ts`,
      },
    },
  },
  // 部署到 GitHub Pages 时改成你的仓库名，如 '/fuyao-plus/'
  base: '/fuyao-plus/',
  lang: 'zh-CN',
  title: 'Fuyao UI',
  description: '基于 Vue 3 + Element Plus 的业务组件库，主题跟随宿主、内置国际化。',
  lastUpdated: true,
  // 本地全文搜索（顶栏 Ctrl K）
  search: {
    provider: 'local',
    options: {
      translations: {
        'zh-CN': {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: { noResultsText: '无法找到相关结果', displayDetails: '显示详细列表' },
        },
      },
    },
  },
  themeConfig: {
    // 右侧「本页大纲」含二级/三级标题
    outline: 'deep',
    docFooter: { prev: '上一篇', next: '下一篇' },
    nav: [
      { text: '指南', link: '/guide/getting-started' },
      { text: '组件', link: '/components/select', activeMatch: '/components/' },
    ],
    sidebar: {
      '/guide/': [
        {
          text: '基础',
          items: [{ text: '快速开始', link: '/guide/getting-started' }],
        },
      ],
      '/components/': [
        {
          text: '组件',
          items: [
            { text: 'Select 选择器', link: '/components/select' },
            { text: 'Modal 弹窗', link: '/components/modal' },
            { text: 'CountUp 数字滚动', link: '/components/countup' },
            { text: 'Table 表格', link: '/components/fy-table' },
            { text: 'TablePro 整页容器', link: '/components/fy-table-pro' },
            { text: 'SearchForm 搜索表单', link: '/components/fy-search-form' },
            { text: 'useTable 数据编排', link: '/components/table' },
            { text: 'Button 按钮', link: '/components/button' },
          ],
        },
      ],
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/yangxin29/fuyao-plus' },
    ],
  },
})
