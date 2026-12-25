# Table 表格

`FyTable` 是基于 `el-table` 的业务表格：把每个列表页都要重写的「列配置渲染 + 分页 + loading + 空态 + 选择 + 序号」收进一处。**传一个 `api` 即开箱即用**——组件内部复用 [`useTable`](/components/table) 接管请求、分页、竞态与 loading；不想让组件接管数据时，退回到 `data` 受控模式。主题跟随宿主、空态文案走内置国际化。

> 依赖 Element Plus 的 `el-table` / `el-pagination`，宿主项目需已引入 Element Plus 样式。
>
> 加载态用的是 Element Plus 的 **`v-loading` 指令**：全量引入 Element Plus 时自带；若走按需引入，请确保已注册 `v-loading`（引入 `ElLoading` 及其样式，如 `import 'element-plus/es/components/loading/style/css'`），否则 `loading` 不会生效。

<script setup>
import Basic from '../examples/fy-table/Basic.vue'
import BasicSrc from '../examples/fy-table/Basic.vue?raw'
import Adapt from '../examples/fy-table/Adapt.vue'
import AdaptSrc from '../examples/fy-table/Adapt.vue?raw'

const columnApi = [
  { name: 'prop', type: 'string', desc: '字段名（对应行数据 key）；用 slot 时可省略' },
  { name: 'label', type: 'string', desc: '列标题' },
  { name: 'width / minWidth', type: 'string | number', desc: '列宽 / 最小列宽' },
  { name: 'fixed', type: "'left' | 'right' | boolean", desc: '固定列' },
  { name: 'align', type: "'left' | 'center' | 'right'", def: "'left'", desc: '对齐方式' },
  { name: 'sortable', type: "boolean | 'custom'", desc: '列排序；`custom` 表示交给后端，组件仅抛 `@sort-change`' },
  { name: 'formatter', type: "'money' | 'date' | (row, value) => string", desc: '单元格格式化：内置预设或自定义函数' },
  { name: 'decimals', type: 'number', def: '2', desc: '`money` 预设的小数位' },
  { name: 'datePattern', type: "string", def: "'YYYY-MM-DD'", desc: '`date` 预设的格式，可含 HH:mm:ss' },
  { name: 'slot', type: 'string', desc: '自定义单元格具名插槽名（优先于 formatter）' },
  { name: 'columnProps', type: 'Record<string, unknown>', desc: '额外透传给 el-table-column 的属性' },
]
</script>

## 何时用 FyTable

`FyTable` 是**面向后台列表 / CRUD 场景的「业务表格」**——它把 `el-table` 本身不会做的「请求编排 + 分页 + 竞态守卫 + loading + 操作列配置化」收进一处（属于真实行为增强，而非样式套壳）。因此它的通用性有明确边界：

- ✅ **适合**：数据来自接口、要分页 / 搜索 / 行操作的列表页——传个 `api` 即开箱可用。
- ⚠️ **不必用**：纯静态展示、无请求的表格，直接用 `el-table` 更轻；需要 `el-table` 冷门能力时，走下方[透传逃生舱](#透传-el-table-能力逃生舱)。
- ❌ **不覆盖**：非 Element Plus 技术栈（它构建在 `el-table` 之上）；列显隐 / 拖拽 / 持久化等用户态（按设计交还宿主，见[设计边界](#设计边界)）。

## 基础用法（api 模式）

传 `api` 后，请求 / 分页 / 竞态 / loading 全部由组件内部处理。列用 `columns` 配置驱动，`money`/`date` 是内置格式化预设，需要复杂单元格时用 `slot` 具名插槽，行操作用 `show-action` + `#action` 插槽：

<Demo title="开箱即用：api + 列配置 + 选择 + 序号 + 操作列" :code="BasicSrc"><Basic /></Demo>

```vue
<script setup lang="ts">
import { FyTable } from '@fuyao-plus/ui'
const columns = [
  { prop: 'name', label: '名称' },
  { prop: 'amount', label: '金额', formatter: 'money', align: 'right' },
  { prop: 'status', label: '状态', slot: 'status' },
]
</script>

<template>
  <FyTable :columns="columns" :api="fetchOrders" show-index show-checkbox v-model:selection="rows" />
</template>
```

## 适配后端 / 受控模式

后端分页字段名、响应结构各不相同——`pageKey`/`sizeKey` 改分页入参名，`dataField`/`totalField`（支持点路径）指到列表与总数所在字段。若你想自己管数据与请求时机，则**不传 `api`、改传 `data`/`total`** 进入受控模式：

<Demo title="适配野字段 + 受控 data" :code="AdaptSrc"><Adapt /></Demo>

```ts
// 后端：入参 pageNum/pageSize，响应 { data: { records, totalCount } }
;<FyTable
  :columns="columns"
  :api="wildApi"
  page-key="pageNum"
  data-field="data.records"
  total-field="data.totalCount"
/>

// 受控：组件不发请求，数据由宿主给
;<FyTable :columns="columns" :data="list" :total="total" :loading="loading" />
```

## 操作列 actions

行操作是每个列表页都在重复的样板（几个 `el-button` + 按行权限/状态判断）。`actions` 把它变成配置：每项支持 `disabled` / `ifShow` 传**按行函数**，`onClick(row, index)` 回传当前行。图标二选一：`icon` 直接传 Element Plus 图标组件（库不内置图标依赖，由你从 `@element-plus/icons-vue` 传入），或用 `#action-icon` 具名插槽自定义。`action-max` 大于 0 时，超出部分自动收进「更多」下拉。

```vue
<script setup lang="ts">
import { Edit, Delete } from '@element-plus/icons-vue'
const actions = [
  { label: '编辑', icon: Edit, onClick: (row) => edit(row) },
  { label: '删除', type: 'danger', icon: Delete, ifShow: (row) => row.canDelete, onClick: (row) => del(row) },
]
</script>

<template>
  <FyTable :columns="columns" :api="api" show-action :actions="actions" :action-max="3" />
</template>
```

### 操作项 `FyTableAction`

| 字段 | 说明 | 类型 | 默认值 |
| :--- | :--- | :--- | :--- |
| `label` | 按钮文案 | `string` | — |
| `type` | 按钮类型，透传 el-button | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info' \| 'default'` | `'primary'` |
| `disabled` | 是否禁用 | `boolean \| (row, index) => boolean` | `false` |
| `ifShow` | 是否显示 | `boolean \| (row, index) => boolean` | `true` |
| `loading` | 按钮 loading | `boolean` | `false` |
| `icon` | 图标组件（如 EP 图标）；可被 `#action-icon` 插槽覆盖 | `Component` | — |
| `onClick` | 点击回调 | `(row, index) => void` | — |

> 若 `actions` 不够表达（如需要下拉/确认气泡等复杂交互），继续用 `#action` 插槽手写，两者可在同一操作列共存（先渲染 `actions`，再追加插槽内容）。

## Props

| 参数 | 说明 | 类型 | 默认值 |
| :--- | :--- | :--- | :--- |
| `columns` | 列配置数组（见下） | `FyTableColumn[]` | — |
| `api` | 请求函数：传了即由组件接管分页/竞态/loading | `(params) => Promise<unknown>` | — |
| `data` | 受控模式数据（无 `api` 时使用） | `Record<string, any>[]` | — |
| `total` | 受控模式总条数 | `number` | `0` |
| `default-params` | 初始查询参数，`reset()` 恢复到这份 | `Record<string, unknown>` | `{}` |
| `search-info` | 额外查询参数，变化自动回第 1 页重查 | `Record<string, unknown>` | `{}` |
| `page-key` / `size-key` | 分页入参字段名 | `string` | `'page'` / `'pageSize'` |
| `data-field` / `total-field` | 响应中列表 / 总数字段名（支持点路径） | `string` | `'list'` / `'total'` |
| `format-result` | 完全自定义响应解析（优先于 `data-field`/`total-field`） | `(res) => { list, total }` | — |
| `before-fetch` | 发请求前清洗 / 补参数 | `(params) => params` | — |
| `table-attrs` | 透传给底层 el-table 的任意原生属性（冷门配置逃生舱，显式 prop 优先） | `Record<string, unknown>` | — |
| `immediate` | 挂载即请求（仅 api 模式） | `boolean` | `true` |
| `debounce` | `search()` 防抖毫秒 | `number` | `0` |
| `loading` | 受控模式 loading | `boolean` | `false` |
| `show-index` | 显示序号列（跨页连续） | `boolean` | `false` |
| `show-checkbox` | 显示复选框列 | `boolean` | `false` |
| `row-key` | 行主键字段（选择跨页保留依赖它） | `string` | `'id'` |
| `v-model:selection` | 选中行 | `Record<string, any>[]` | `[]` |
| `show-pager` | 是否显示分页 | `boolean` | `true` |
| `pager-config` | 分页配置：`{ pageSize, pageSizes, layout, align, showTotal }` | `FyPagerConfig` | `{}` |
| `empty-text` | 空态文案（默认取内置 locale） | `string` | locale |
| `height` / `max-height` | 表格高度 / 最大高度 | `string \| number` | — |
| `size` | 尺寸 | `'large' \| 'default' \| 'small'` | `'default'` |
| `border` / `stripe` | 边框 / 斑马纹 | `boolean` | `true` / `false` |
| `show-action` | 显示右侧固定操作列（配合 `actions` 或 `#action` 插槽） | `boolean` | `false` |
| `action-width` / `action-label` | 操作列宽度 / 标题（标题不传时走 i18n `fy.table.action`） | `number` / `string` | `120` / i18n |
| `action-fixed` | 操作列固定方向；传 `false` 取消固定 | `'left' \| 'right' \| false` | `'right'` |
| `actions` | 操作列按钮配置数组（见下） | `FyTableAction[]` | `[]` |
| `action-max` | 操作按钮超过该数量折叠进「更多」下拉；`0` 不折叠 | `number` | `0` |
| `stop-action-propagation` | 点操作按钮时是否阻止冒泡到 `row-click` | `boolean` | `true` |

### 列配置 `FyTableColumn`

<ApiTable :rows="columnApi" />

## Events

| 事件 | 说明 | 参数 |
| :--- | :--- | :--- |
| `update:selection` / `selection-change` | 选中行变化 | `rows: Record<string, any>[]` |
| `row-click` | 行点击（透传 el-table） | `(row, column, event)` |
| `sort-change` | 列排序变化，交由宿主处理 | `{ prop, order }` |
| `page-change` / `size-change` | 页码 / 每页条数变化 | `number` |
| `loaded` | api 模式一次请求落地后触发 | `{ list, total }` |
| `error` | api 模式请求失败（透传内部 `useTable` 的错误） | `unknown` |
| `cell-click` / `cell-dblclick` | 单元格单击 / 双击（透传 el-table） | `(row, column, cell, event)` |
| `header-click` | 表头单击（透传 el-table） | `(column, event)` |
| `current-change` | 当前高亮行变化（透传 el-table） | `(currentRow, oldCurrentRow)` |
| `select` / `select-all` | 单行勾选 / 全选（透传 el-table） | `(selection, row)` / `(selection)` |
| `expand-change` | 展开行变化（透传 el-table） | `(row, expandedRows)` |
| `row-contextmenu` | 行右击（透传 el-table） | `(row, column, event)` |

## Slots

| 插槽 | 说明 |
| :--- | :--- |
| `#<列的 slot 名>` | 自定义单元格，作用域参数为 el-table 的 `{ row, column, $index }` |
| `#action` | 操作列内容（`show-action` 时），作用域参数同上；与 `actions` 共存时追加在其后 |
| `#action-icon` | 操作按钮图标，作用域参数 `{ action, index }`，覆盖 `action.icon` |

## 暴露方法（ref）

| 方法 | 说明 |
| :--- | :--- |
| `refresh()` | 当前参数 + 当前页重查 |
| `search(patch?)` | 合并参数并回第 1 页重查 |
| `reset()` | 恢复 `default-params`、回第 1 页重查 |
| `setPage(n)` | 跳转到指定页 |
| `clearSelection()` | 清空选择 |
| `getTableRef()` | 取底层 `el-table` 实例 |

## 透传 el-table 能力（逃生舱）

`FyTable` 只显式接了最常用的 el-table 能力，其余通过三层逃生舱覆盖，无需等库升级：

1. **属性 / 参数** → `table-attrs`：任意 el-table 原生 prop 都塞这个对象，内部 `v-bind` 到 el-table。例如高亮当前行、树形、自定义类名/样式：

```vue
<FyTable
  :columns="columns"
  :api="api"
  :table-attrs="{ highlightCurrentRow: true, treeProps: { children: 'sub' }, rowClassName: ({ row }) => row.bad ? 'is-bad' : '' }"
/>
```

> 已被显式 prop 接管的字段（如 `border` / `stripe` / `size` / `height` / `data`）**以显式 prop 为准**，`table-attrs` 里的同名项会被覆盖。`table-attrs` 不在类型约束内，属逃生舱而非稳定契约，长期依赖的能力建议提为显式 prop。

2. **列级属性** → 每列的 `columnProps`：`v-bind` 到对应 `el-table-column`，覆盖 show-overflow-tooltip 等列原生项。
3. **事件** → 除上方 Events 表里已声明（带类型/自动补全）的几个外，**其它任意 el-table 事件都可直接 `@xxx` 写在 `<FyTable>` 上**，内部会自动转发到底层 el-table（如 `@cell-mouse-enter`、`@header-contextmenu`、`@row-dblclick` 等）。
4. **方法** → `getTableRef()` 拿到底层 el-table 实例，直接调 `toggleRowSelection`、`setCurrentRow` 等实例方法。

## 泛型行类型（TypeScript）

`FyTable` 是泛型组件（`FyTable<T>`），默认 `T = Record<string, any>`（不写就等价于宽松模式，老用法零改动）。显式传入行类型后，`columns` 的 `formatter(row)`、`actions` 的 `ifShow/disabled/onClick(row)`、`data`、`v-model:selection` 及 `@row-click` / `@loaded` 等事件的 `row` 都会推导成你的模型：

```vue
<script setup lang="ts">
import { FyTable } from '@fuyao-plus/ui'
import type { FyTableColumn, FyTableAction } from '@fuyao-plus/ui'

interface Order { id: number; amount: number; status: string }
// 列/操作里 row 自动是 Order，拼错字段名会被 vue-tsc 拦下
const columns: FyTableColumn<Order>[] = [
  { prop: 'id', label: '单号' },
  { prop: 'amount', formatter: (row) => `¥${row.amount.toFixed(2)}` },
]
const actions: FyTableAction<Order>[] = [
  { label: '查看', ifShow: (row) => row.status === 'PAID', onClick: (row) => console.log(row.id) },
]
</script>

<template>
  <!-- 传 :data="orders" 时 T 也能自动推断为 Order；显式写 <FyTable<Order> ...> 更稳 -->
  <FyTable<Order> :columns="columns" :actions="actions" :api="fetchOrders" show-action />
</template>
```

## 设计边界

- **排序不内置**：后端排序字段命名各异，组件只在列 `sortable: 'custom'` 时抛 `@sort-change`，宿主在其中调 `search({ 你的字段 })` 即可（自动回第 1 页）。
- **列显隐 / 持久化不做**：表格组件不应私自往 `localStorage` 写状态，列配置只作渲染输入，用户级持久化属业务层职责。
- **分页模型**：当前只做页码分页，游标 / 无限滚动留待真实需求以新增可选项扩展。
- **竞态 / 卸载安全**：沿用 `useTable` 的请求序号守卫，慢回来的旧响应被丢弃；组件销毁不泄漏。

## 已知限制与注意

以下是设计上的取舍（非 bug），用之前值得知道：

- **配置类 prop 为初始化快照**：`page-key` / `size-key` / `debounce` / `before-fetch` / `format-result` / `default-params` 以及 `pager-config.pageSize` 在组件创建时传入内部 `useTable`，**挂载后再改这些 prop 不会生效**（它们是一次性配置）。而 `api`、`data`、`search-info`、`columns`、`actions`、`data-field`/`total-field` 是响应式的，可动态变。
- **`date` 预设按毫秒时间戳解析**：`formatter: 'date'` 对纯数字按 `new Date(ms)` 处理，**秒级（10 位）时间戳会被当成 1970**。后端若返回秒级，先乘 1000 或用 `formatter` 函数自行处理。
- **受控模式不截断数据**：不传 `api` 时组件不发请求也不切片，分页仅抛 `@page-change`，数据窗口由宿主控制；此时序号列依赖 `localPage × pageSize` 推导，若宿主每页数据非从 `(page-1)×size` 起，序号会不连续。
- **`selection` 建议用 `v-model:selection`**：组件只在外部把 `selection` 置为空数组时联动清空内部；若每帧传入一个新的空数组（未用 `v-model`），会反复触发 `clearSelection`。

## 主题与国际化

- 空态等缺省文案走内置 locale（`fy.common.*`），外层 `<FyConfigProvider :locale>` 切换语言即生效。
- 分页/表格样式直接复用宿主 Element Plus 主题，无需重新构建。
