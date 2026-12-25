# SearchForm 搜索表单

`FySearchForm` 是 **schema 驱动的查询 / 表单引擎**：用一个 `fields[]` 配置数组渲染出栅格布局的表单，把每个列表页都在重复的「搜索表单」样板收进一处。它内建条件显隐、展开收起、区间时间拆分、三通道自定义控件（插槽 / render / 注册表），并**可脱离表格独立用在抽屉、弹窗**里——不绑定表格、不做持久化。主题走宿主 Element Plus 变量、按钮文案走库内国际化。

> 依赖 Element Plus。内置控件均为通用件（`Input` / `Select` / `DatePicker` 等）与库内 `FySelect`；**不内置任何业务选择器**——业务控件请用 [`addFormComponent`](#注册自定义控件) 自行注册，保持包自包含。

<script setup>
import Basic from '../examples/fy-search-form/Basic.vue'
import BasicSrc from '../examples/fy-search-form/Basic.vue?raw'
import Advanced from '../examples/fy-search-form/Advanced.vue'
import AdvancedSrc from '../examples/fy-search-form/Advanced.vue?raw'

const fieldApi = [
  { name: 'field', type: 'string', desc: '参数 key（对应表单模型字段）' },
  { name: 'label', type: 'string', desc: '标签文案' },
  { name: 'component', type: 'FyFormComponent', desc: '控件名（内置或已注册的自定义名）；配合 slot 时可省略' },
  { name: 'componentProps', type: 'object | (ctx) => object', desc: '控件属性，支持依赖上下文的函数（联动）' },
  { name: 'colProps / span', type: 'FyFormCol / number', desc: '该字段的栅格列配置（覆盖 baseColProps）' },
  { name: 'defaultValue', type: 'unknown', desc: '默认值，resetFields 恢复到这份' },
  { name: 'ifShow', type: 'boolean | (ctx) => boolean', desc: '条件显隐（响应式，model 变化即重算）' },
  { name: 'required', type: 'boolean', desc: '必填快捷开关（生成 required 规则）' },
  { name: 'rules', type: 'FormItemRule[]', desc: '校验规则（透传 el-form-item）' },
  { name: 'labelWidth', type: 'string | number', desc: '该字段标签宽度（覆盖表单级）' },
  { name: 'slot', type: 'string', desc: '自定义控件具名插槽名（优先级最高）' },
  { name: 'render', type: '(ctx) => VNode', desc: '函数式渲染控件（次于 slot、高于 component）' },
]

const controlApi = [
  { name: 'Input / InputNumber', type: 'ElInput / ElInputNumber', desc: '文本 / 数字输入' },
  { name: 'Select', type: 'FySelect', desc: '库内选择器（支持本地 / 远程）' },
  { name: 'SelectV2', type: 'ElSelectV2', desc: '虚拟列表选择' },
  { name: 'TreeSelect', type: 'ElTreeSelect', desc: '树形选择（数据自备）' },
  { name: 'ApiTreeSelect', type: '内置异步件', desc: '传 api 拉取树 / 列表，含竞态防护、params 变化重查（见下）' },
  { name: 'RadioGroup / CheckboxGroup', type: "内置件", desc: "选项组，componentProps.options 传 { label, value, disabled }[]" },
  { name: 'DatePicker / TimePicker', type: 'ElDatePicker / ElTimePicker', desc: '日期 / 时间（区间靠 componentProps.type）' },
  { name: 'Switch / Rate / Slider', type: 'EP 对应件', desc: '开关 / 评分 / 滑块' },
  { name: 'Slot', type: '占位', desc: '配合 render / slot 使用，不查表' },
]
</script>

## 何时用 FySearchForm

- ✅ **适合**：查询条件多、要栅格排版 + 折叠 + 联动的搜索表单；也可塞进抽屉 / 弹窗做纯表单。
- ⚠️ **不必用**：一两个输入框的极简场景，直接写 `el-form` 更轻。
- ❌ **不覆盖**：动态增删表单项（`updateSchema` / `appendSchemaByField` / `removeSchemaByField` 不在 v1，用 `ifShow` 覆盖绝大多数动态需求）；表单配置的服务端持久化 / 记忆（状态归宿主）。

## 基础用法（schema + 折叠）

`fields[]` 即表单，`baseColProps` 定列宽。字段超出首行容量时自动折叠，点「展开」看全部；点「查询」先校验再抛 `search`：

<Demo title="schema 驱动 + 折叠 + search 事件载荷" :code="BasicSrc"><Basic /></Demo>

```vue
<script setup lang="ts">
import { FySearchForm } from '@fuyao-plus/ui'
const fields = [
  { field: 'keyword', label: '关键字', component: 'Input' },
  { field: 'status', label: '状态', component: 'Select', componentProps: { options } },
  { field: 'range', label: '时间', component: 'DatePicker', componentProps: { type: 'daterange' } },
]
</script>

<template>
  <FySearchForm :fields="fields" :base-col-props="{ span: 6 }" @search="(v) => query(v)" />
</template>
```

## 联动 / 区间拆分 / 自定义控件

`ifShow` 依赖 `model` 做响应式显隐；`fieldMapToTime` 在取值时把区间字段拆成两个 key（第三段为格式）；单元格三通道优先级 **`slot` > `render` > `component`**；业务控件用 `addFormComponent` 注册：

<Demo title="ifShow 联动 + fieldMapToTime + slot + 注册自定义控件" :code="AdvancedSrc"><Advanced /></Demo>

### 注册自定义控件

库本身**不内置业务选择器**（保持通用与自包含）。宿主把自己的组件注册进 `componentMap`，之后就能在 schema 里按名使用，与内置控件同构：

```ts
import { addFormComponent, removeFormComponent } from '@fuyao-plus/ui'
import MySupplierPicker from '@/components/MySupplierPicker.vue'

addFormComponent('SupplierPicker', MySupplierPicker) // 注册（覆盖同名内置）
// fields 里：{ field: 'supplier', component: 'SupplierPicker', componentProps: { ... } }
// removeFormComponent('SupplierPicker') // 可移除
```

## Props

| 参数 | 说明 | 类型 | 默认值 |
| :--- | :--- | :--- | :--- |
| `fields` | 字段配置数组（见下） | `FySearchField[]` | — |
| `v-model` | 表单模型 | `Record<string, any>` | — |
| `base-col-props` | 基础列栅格（默认 span 6，即一行 4 列） | `FyFormCol` | `{ span: 6 }` |
| `row-props` | 透传给 `el-row` 的属性（如 `gutter`） | `Record<string, unknown>` | — |
| `label-width` | 标签宽度 | `string \| number` | — |
| `collapsible` | 是否可折叠 | `boolean` | `true` |
| `collapsed-count` | 折叠时可见字段数；缺省 = 首行容量 − 1（为操作区预留一格；按钮组已收紧，一格即可容纳「查询/重置/展开」与字段同行）；显式大于一行容量时不折叠 | `number` | 首行容量 − 1 |
| `default-expanded` | 默认是否展开 | `boolean` | `false` |
| `submit-on-enter` | 输入框回车即查询 | `boolean` | `false` |
| `field-map-to-time` | 区间字段拆成两个参数：`[区间字段, [起始 key, 结束 key], 格式?]` | `FyFieldMapToTime` | — |
| `show-action-button-group` | 是否显示查询 / 重置按钮组 | `boolean` | `true` |
| `submit-text` / `reset-text` | 按钮文案（默认走 i18n `fy.form.*`） | `string` | i18n |
| `size` | 表单尺寸 | `'large' \| 'default' \| 'small'` | `'default'` |
| `form-attrs` | 透传给底层 `el-form` 的属性（`label-position` / `inline` 等；显式 prop 优先） | `Record<string, unknown>` | — |

### 字段配置 `FySearchField`

<ApiTable :rows="fieldApi" />

### 内置控件 `component`

<ApiTable :rows="controlApi" />

#### ApiTreeSelect（异步下拉树）

通用「传 api 拉选项」控件，只做取数 + 竞态防护 + 联动重查，不绑定任何具体业务接口：

| 参数 | 说明 | 类型 | 默认值 |
| :--- | :--- | :--- | :--- |
| `api` | 数据源，接收合并 `params` 后的参数，返回数组或 `{ list }` / `{ data }` | `(params) => Promise<unknown>` | — |
| `params` | 额外请求参数，变化自动重查 | `Record<string, unknown>` | — |
| `field-map` | 字段映射 `{ labelKey, valueKey, childrenKey }` | `FieldMap` | `label/value/children` |
| `immediate` | 挂载即请求 | `boolean` | `true` |

> 冷门属性经 `v-bind="$attrs"` 直接透传给底层 `el-tree-select`。

## Events

| 事件 | 说明 | 参数 |
| :--- | :--- | :--- |
| `search` | 校验通过后抛出（已应用 `fieldMapToTime` 拆分的）表单值 | `(values: Record<string, any>)` |
| `reset` | 点击重置（内部已 `resetFields`） | — |
| `expand-change` | 展开 / 收起切换 | `(expanded: boolean)` |
| `update:modelValue` | 模型变化（v-model） | `(values)` |

## Slots

| 插槽 | 说明 |
| :--- | :--- |
| `#<字段的 slot 名>` | 自定义该字段控件，作用域参数 `{ model, field, value, setValue }`（`setValue(v)` 写回模型） |

## 暴露方法（ref）

| 方法 | 说明 |
| :--- | :--- |
| `getFieldsValue()` | 取值（已应用 `fieldMapToTime` 拆分；剔除 `ifShow` 隐藏字段的旧值） |
| `setFieldsValue(values)` | 赋值（合并进模型） |
| `resetFields()` | 全部字段（含 `ifShow` 隐藏 / 折叠收起）重置到初始值（`defaultValue` + 初始 `modelValue`）并清校验 |
| `validate()` | 校验，返回 `Promise<boolean>` |
| `submit()` | 触发查询（校验 + emit `search`） |
| `toggleExpand()` | 切换展开 / 收起 |

## 设计边界

- **状态归宿主**：不做服务端配置记忆 / localStorage / 列设置——表单只作受控渲染，值与重置时机由宿主掌握。
- **不做动态增删表单项**：`updateSchema` / `append` / `remove` 砍出 v1，`ifShow` 已覆盖绝大多数动态显隐需求。
- **不内置业务控件**：任何领域选择器都经 `addFormComponent` 由宿主注入，库保持通用、自包含、零业务耦合。
- **空值剔除在容器不在表单**：本组件只负责「塑形 values」（`fieldMapToTime` 拆分），是否剔除空值属上层（如列表容器）职责。
- **隐藏即不参与查询**：`ifShow=false` 的字段不进 `getFieldsValue()` / `search`；「折叠收起」不算隐藏，其值仍参与查询。

## 已知限制

- **混合 / 响应式栅格下布局为估算**：折叠条数与操作列宽度都按单一 `baseColProps.span` 推算。若各字段 `colProps.span` 不一致、或使用响应式栅格（`xs / sm / md` 等），折叠位置与操作列对齐可能不准——这类场景建议统一 `span` 或显式传 `collapsed-count`。

## 主题与国际化

- 查询 / 重置 / 展开 / 收起按钮文案走内置 locale（`fy.form.*`），外层 `<FyConfigProvider :locale>` 切换语言即生效，也可用 `submit-text` / `reset-text` 显式覆盖。
- 控件样式直接复用宿主 Element Plus 主题，无需重新构建。
