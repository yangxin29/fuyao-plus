# Select 选择器

`FySelect` 是增强型远程下拉选择器，内置竞态防护、缓存、分页、虚拟滚动等能力。所有「从哪里取数据 / 怎么取 / 取回怎么映射」的配置集中在 `option` 对象里。

> 依赖 Element Plus 的 `el-select` / `el-select-v2`，宿主项目需已引入 Element Plus 样式。每个示例都可直接操作，点右上角「查看代码 / 复制代码 / 全屏预览」。

<script setup>
import Basic from '../examples/select/Basic.vue'
import BasicSrc from '../examples/select/Basic.vue?raw'
import Remote from '../examples/select/Remote.vue'
import RemoteSrc from '../examples/select/Remote.vue?raw'
import Table from '../examples/select/Table.vue'
import TableSrc from '../examples/select/Table.vue?raw'
import Virtual from '../examples/select/Virtual.vue'
import VirtualSrc from '../examples/select/Virtual.vue?raw'
import I18n from '../examples/select/I18n.vue'
import I18nSrc from '../examples/select/I18n.vue?raw'

const basicApi = [
  { name: 'v-model', type: 'unknown', desc: '双向绑定选中值' },
  { name: 'options', type: 'FySelectOption[]', desc: '静态选项数组（无 api 时直接渲染）' },
  { name: 'option.fieldMap', type: '{ labelKey, valueKey }', desc: '字段映射，labelKey 支持数组多级路径' },
  { name: 'option.addDefault', type: 'boolean | { label, value }', desc: '在最前插入「全部」项' },
]
const remoteApi = [
  { name: 'option.api', type: '(params) => Promise<T[]>', desc: '数据源函数，params 含 keyword/page/pageSize' },
  { name: 'option.searchKey', type: 'string', def: 'keyword', desc: '远程搜索关键字字段名' },
  { name: 'option.pagination', type: '{ pageSize, scrollLoad }', desc: '分页 + 滚动到底自动加载' },
  { name: 'debounceMs', type: 'number', def: '300', desc: '搜索防抖间隔（内置竞态防护）' },
  { name: 'option.cache', type: '{ key, ttl }', desc: '同 key 命中缓存不重复请求' },
]
const tableApi = [
  { name: 'option.table.enabled', type: 'boolean', desc: '开启多列表格下拉' },
  { name: 'option.table.columns', type: 'string[]', desc: '表头标题' },
  { name: 'option.table.columnKeys', type: '(string | string[])[]', desc: '每列取值字段' },
  { name: 'disableFn', type: '(item) => boolean | string', desc: '返回字符串即禁用原因（tooltip）' },
  { name: '@select-item', type: '(item) => void', desc: '选中项完整原始数据' },
]
const virtualApi = [
  { name: 'virtual', type: 'boolean', def: 'false', desc: '改用 el-select-v2，仅渲染可视区节点' },
  { name: 'options', type: 'FySelectOption[]', desc: '大数据量选项' },
  { name: 'option.fieldMap', type: '{ labelKey, valueKey }', desc: '字段映射' },
]
const i18nApi = [
  { name: 'FyConfigProvider :locale', type: 'FyLocale', desc: '注入语言包，切换即换文案' },
  { name: 'placeholder', type: 'string', desc: '缺省取 locale fy.select.placeholder' },
  { name: 'option.addDefault', type: 'boolean', desc: '「全部」文案取 locale fy.select.all' },
]
</script>

## 静态选项

无 `api` 时直接渲染 `options`，配合 `fieldMap` 做字段映射，`addDefault` 在最前插入「全部」。

<Demo title="静态选项 + addDefault" :code="BasicSrc"><Basic /></Demo>
<ApiTable :rows="basicApi" />

## 远程搜索 + 分页滚动加载

传 `option.api`，输入即按 `searchKey` 远程搜索（内置防抖 + 竞态防护）；`pagination.scrollLoad` 滚动到底自动加载下一页，已有数据保持可见。

<Demo title="远程搜索 / 分页滚动加载" :code="RemoteSrc"><Remote /></Demo>
<ApiTable :rows="remoteApi" />

## 多列表格下拉 + 禁用提示

`option.table.enabled` 开启多列表格；`disableFn` 返回字符串即作为禁用原因，hover 显示 tooltip。

<Demo title="多列表格 + 禁用提示" :code="TableSrc"><Table /></Demo>
<ApiTable :rows="tableApi" />

## 虚拟滚动（万级数据）

`virtual` 为 `true` 时改用 `el-select-v2`，只渲染可视区域节点，万级选项仍流畅。

> ⚠️ **虚拟模式不支持 `pagination` 滚动翻页**：`el-select-v2` 的下拉容器与标准模式不同，滚动到底的监听未接入。需要滚动分页时请**不要**同时开 `virtual`（用标准模式 + `pagination`）；大数据量若无需分页，直接 `virtual` 渲染静态 `options` 即可。

<Demo title="虚拟滚动（10000 条）" :code="VirtualSrc"><Virtual /></Demo>
<ApiTable :rows="virtualApi" />

## 国际化

外层 `<FyConfigProvider :locale>` 切换语言，`placeholder` / 「全部」/ 加载态文案随之变化，组件内零硬编码中文。

<Demo title="国际化联动" :code="I18nSrc"><I18n /></Demo>
<ApiTable :rows="i18nApi" />

## 完整 Props

| 参数 | 说明 | 类型 | 默认值 |
| :--- | :--- | :--- | :--- |
| `model-value` | 绑定值 | `string \| number \| boolean \| array` | — |
| `option` | 数据源配置对象（见下） | `FyOptionConfig` | — |
| `options` | 静态选项（无 `api` 时直接渲染） | `FySelectOption[]` | — |
| `extra` | 额外请求参数，变化时自动重查 | `Record<string, unknown>` | — |
| `immediate` | 是否挂载即请求 | `boolean` | `true` |
| `debounce-ms` | 搜索防抖（ms） | `number` | `300` |
| `virtual` | 启用虚拟滚动（el-select-v2） | `boolean` | `false` |
| `multiple` | 多选 | `boolean` | `false` |
| `max-collapse-tags` | 多选折叠 tag 数 | `number` | `1` |
| `disable-fn` | 禁用判断，返回 `true`/字符串（作为提示） | `(item) => boolean \| string` | — |
| `disabled-tip-key` | 禁用原因取值字段 | `string` | — |
| `hover-expand` | hover 展开下拉 | `boolean` | `false` |
| `placeholder` | 占位符，缺省时取 locale `fy.select.placeholder` | `string` | — |
| `clearable` / `filterable` / `disabled` | 透传 Element Plus | `boolean` | `true/true/false` |

### `option` 配置项（`FyOptionConfig`）

| 字段 | 说明 |
| :--- | :--- |
| `api` | 数据源函数 `(params) => Promise<T[]>` |
| `fieldMap` | `{ labelKey, valueKey, labelMergeKeys?, labelMergeSeparator? }`，`labelKey` 支持数组多级路径 |
| `searchKey` | 远程搜索关键字字段名，默认 `keyword` |
| `cache` | `{ key, ttl? }`，同 key 命中缓存不重复请求 |
| `pagination` | `{ pageSize?, scrollLoad? }`，滚动到底自动加载下一页（仅标准模式，**虚拟模式不支持**） |
| `spareData` | API 失败时的兜底数据 |
| `table` | 多列表格下拉配置 |
| `relation` | `{ mapping, target }` 选中后联动回填外部对象 |
| `addDefault` | `true` 或 `{ label, value }`，在最前插入「全部」项 |
| `beforeUpdate` | 改前拦截 `(newVal, oldVal, item) => boolean \| Promise<boolean>` |

## Events

| 事件 | 说明 | 参数 |
| :--- | :--- | :--- |
| `update:modelValue` | 绑定值变化 | `val` |
| `change` | 选中变化 | `val` |
| `select-item` | 选中项完整原始数据（联动关键） | `item \| undefined` |
| `clear` | 清空 | — |
| `visible-change` | 下拉显隐 | `visible: boolean` |

## 主题与国际化

- **主题**：组件内所有颜色走 `--fy-*` 设计 Token，其默认值回落 `--el-*`，因此跟随宿主 Element Plus 主题，无需重新构建。
- **国际化**：`placeholder`、`addDefault` 的「全部」、加载态「加载中...」、禁用提示「该选项不可选」均来自 locale（`fy.select.*` / `fy.common.loading`）。外层用 `<FyConfigProvider :locale>` 切换语言即生效，组件内零硬编码中文。
