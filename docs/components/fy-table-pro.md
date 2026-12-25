# TablePro 整页容器

`FyTablePro` 是一个**薄整页容器** = [`FySearchForm`](/components/fy-search-form) + 工具栏区 + [`FyTable`](/components/fy-table)。它**只做一件事**：把「表单参数 → 表格重查」「选中行 → 工具栏」两处最容易写错的接线固化下来——请求编排全程复用 `FyTable` 内部的 `useTable`，不重写、不持久化、不做列设置（状态归宿主）。

> 依赖 Element Plus 与 `FySearchForm` / `FyTable`。若你更享受手动组合的掌控感，直接用 `FySearchForm + FyTable` 即可——`FyTablePro` 是**可选便利层**，不是必用封装。

<script setup>
import Basic from '../examples/fy-table-pro/Basic.vue'
import BasicSrc from '../examples/fy-table-pro/Basic.vue?raw'
</script>

## 何时用（以及不用）

- ✅ **适合**：标准「搜索区 + 工具栏 + 列表」的后台页，想少写接线、少踩「旧参数残留 / 双请求」坑。
- ⚠️ **不必用**：布局非典型（表单和表格不相邻、中间夹统计卡片等）——直接手组 `FySearchForm + FyTable` 更灵活。
- ❌ **不提供**：服务端查询/列配置记忆、列显隐拖拽、localStorage——按设计交还宿主。

## 效果

<Demo title="搜索表单 + 工具栏 + 表格 一条链" :code="BasicSrc"><Basic /></Demo>

## 接线规则（这是本组件的全部价值，也是防 bug 核心）

`FyTablePro` 内部严格按 `useTable` 的合并语义 `params = { ...searchInfo(extra), ...defaultParams(params), 分页 }` 接线，理解它就用得对：

- **规则 A · 表单值整体替换 `searchInfo`**：每次查询把（清洗后的）表单值赋成一个**全新对象**写进 `FyTable` 的 `searchInfo`。因 `useTable` 每次请求都从 `extra.value` 重新展开，赋新对象天然**删除旧 key**，不会残留上一次的条件。**绝不会**用 `table.search(patch)`（它是 merge 进 `params`、会盖过 `searchInfo`）。
- **规则 B · `defaultParams` 只放固定非表单参数**：因合并优先级 `searchInfo < defaultParams`，`defaultParams` 的字段名**不能与表单字段同名**，否则表单改不动它。适合放租户 id、固定渠道这类常量。
- **规则 C · 首屏只请求一次**：`useSearchForm` 为真时容器给 `FyTable` 传 `immediate=false`，`onMounted` 后把表单默认值 flush 进 `searchInfo` 触发**唯一**一次请求，规避「immediate 挂载即查 + 表单再查」的双请求。
- **规则 D · 空值剔除（`filterEmpty`，默认开）**：下发前剔除 `undefined / null / '' / []`，**保留** `0 / false`。清洗只在容器做，表单本身保持纯净。`filterEmpty=false` 可关。
- **规则 E · 重置只清 `searchInfo`**：`resetForm()` 触发表单 `resetFields()` 并令 `searchInfo={}`，靠 `useTable` 的 `extra` 监听自动回第 1 页重查——**不调 `table.reset()`**（避免两条路径 + `params` 残留）。

## Props

| 参数 | 说明 | 类型 | 默认值 |
| :--- | :--- | :--- | :--- |
| `columns` | 表格列配置（透传 FyTable） | `FyTableColumn[]` | — |
| `api` | 请求函数；容器把表单值经 searchInfo 喂给它 | `(params) => Promise<unknown>` | — |
| `default-params` | 固定非表单参数（**勿与表单字段同名**，见规则 B） | `Record<string, unknown>` | `{}` |
| `table-props` | 透传给内部 `FyTable` 的属性（分页/选择/操作列/逃生舱等；显式 prop 优先） | `Partial<FyTableProps>` | `{}` |
| `use-search-form` | 是否启用搜索表单；`false` 退化为纯表格 + 工具栏 | `boolean` | `true` |
| `fields` | 搜索表单字段（`formProps.fields` 的快捷入口） | `FySearchField[]` | `[]` |
| `form-props` | 透传给内部 `FySearchForm` 的属性（折叠/栅格/区间拆分等） | `Partial<FySearchFormProps>` | `{}` |
| `title` | 页面标题（也可用 `#title` 插槽） | `string` | — |
| `show-toolbar` | 是否显示工具栏区 | `boolean` | `true` |
| `filter-empty` | 下发前剔除空值（保留 0/false） | `boolean` | `true` |
| `v-model:selection` | 选中行（提升到容器） | `Record<string, any>[]` | `[]` |

## Events

| 事件 | 说明 | 参数 |
| :--- | :--- | :--- |
| `search` | 查询下发前抛出（已应用 fieldMapToTime + 已清洗）的值 | `(values: Record<string, any>)` |
| `reset` | 重置 | — |
| `selection-change` / `update:selection` | 选中行变化 | `rows: T[]` |
| `row-click` / `sort-change` / `loaded` / `error` | 透传 `FyTable` | 同 `FyTable` |

> 其它任意 `FyTable` 事件（`cell-click`、`row-contextmenu` 等）也可直接写在 `<FyTablePro>` 上，容器会透传给 `FyTable`。

## Slots

| 插槽 | 说明 |
| :--- | :--- |
| `#title` | 自定义标题区（`title` prop 的插槽版） |
| `#toolbar` | 工具栏左侧（新增 / 导入 / 导出等按钮**一律由宿主塞**，容器不内置） |
| `#toolbar-right` | 工具栏右侧，作用域参数 `{ rows }` = 当前选中行 |
| `#<表单字段的 slot 名>` | 转发给内部 `FySearchForm` 的字段插槽 |
| `#action` / `#action-icon` / `#<列 slot 名>` | 转发给内部 `FyTable` 的表格插槽 |

> **保留名**：`toolbar` / `toolbar-right` / `title` 由容器占用。若你的表单字段插槽或表格插槽与它们重名，请改名——v1 不做自动去歧义。

## 暴露方法（ref）

| 方法 | 说明 |
| :--- | :--- |
| `getFormActions()` | 取内部 `FySearchForm` 实例（拿其全部 expose） |
| `getTableRef()` | 取内部 `FyTable` 实例（拿其全部 expose，如 `setPage`） |
| `refresh()` | 当前参数 + 当前页重查 |
| `getSelectedRows()` | 当前选中行 |
| `setFieldsValue(values)` | 设置表单值（不自动回查） |
| `resetForm()` | 重置表单 + 清空查询参数（触发回第 1 页重查） |

## 泛型行类型（TypeScript）

与 `FyTable` 一致，`FyTablePro` 也是泛型组件（`FyTablePro<T>`），`columns` / `tableProps.actions` / `v-model:selection` / `@row-click` 等按你的行模型推导：

```vue
<script setup lang="ts">
import { FyTablePro } from '@fuyao-plus/ui'
import type { FyTableColumn } from '@fuyao-plus/ui'
interface Order { id: number; name: string; status: string }
const columns: FyTableColumn<Order>[] = [{ prop: 'name', label: '名称' }]
</script>

<template>
  <FyTablePro<Order> :columns="columns" :api="fetchOrders" v-model:selection="rows" />
</template>
```

## 设计边界与注意

- **它是薄容器，不是黑箱**：所有 `FySearchForm` / `FyTable` 能力经 `form-props` / `table-props` 与插槽/事件透传保持可达。若接线收益不及手组，退回手组即可。
- **`defaultParams` 同名陷阱（规则 B）**：同名会被 `defaultParams` 盖住导致表单改不动——把它只用于固定参数。
- **首屏一次查询（规则 C）** 依赖挂载后 flush；`api` 模式下的分页 / 竞态 / loading 仍由 `FyTable` 内部 `useTable` 负责，行为与直接用 `FyTable` 完全一致。
- **插槽重名不去歧义**：表单插槽与表格插槽同名会都尝试转发，请自行保证命名不冲突。
