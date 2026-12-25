import type { Component } from 'vue'
import FySelectDemo from './FySelectDemo.vue'
import FyModalDemo from './FyModalDemo.vue'
import FyCountUpDemo from './FyCountUpDemo.vue'
import FyTableDemo from './FyTableDemo.vue'
import FyTableProDemo from './FyTableProDemo.vue'
import FySearchFormDemo from './FySearchFormDemo.vue'
import UseTableDemo from './UseTableDemo.vue'
import UtilsDemo from './UtilsDemo.vue'

export interface DemoEntry {
  /** 路由/导航唯一键 */
  key: string
  /** 左侧导航与顶栏显示的标题 */
  label: string
  /** 自包含的演示组件 */
  component: Component
}

/**
 * demo 注册表。新增组件演示只需两步：
 * 1) 在 demos/ 下新建 XxxDemo.vue（自带 script/template/style）
 * 2) 在此数组加一行 { key, label, component }
 * App.vue 无需改动。
 */
export const demos: DemoEntry[] = [
  { key: 'select', label: 'FySelect 选择器', component: FySelectDemo },
  { key: 'modal', label: 'FyModal 弹窗', component: FyModalDemo },
  { key: 'countup', label: 'useCountUp 数字滚动', component: FyCountUpDemo },
  { key: 'fy-table', label: 'FyTable 表格', component: FyTableDemo },
  { key: 'fy-table-pro', label: 'FyTablePro 整页容器', component: FyTableProDemo },
  { key: 'fy-search-form', label: 'FySearchForm 搜索表单', component: FySearchFormDemo },
  { key: 'table', label: 'useTable 表格编排', component: UseTableDemo },
  { key: 'utils', label: 'Utils 工具', component: UtilsDemo },
]
