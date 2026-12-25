# Table 表格数据编排

`useTable` 是一个 **composable（非组件）**：给它一个请求函数，它返回响应式的 `data / loading / total / page` 和一整套编排方法（查询、分页、刷新、重置）。把「参数拼装 → 请求 → 竞态 → 分页 → loading」这条每个列表页都要重写的逻辑收进一处，UI 仍由你决定（配 `el-table`、vxe 或纯逻辑皆可）。

> 它只做数据编排、不碰渲染，因此零新增依赖（只依赖 `vue`），也不绑定任何请求库或后端结构。

<script setup>
import Basic from '../examples/table/Basic.vue'
import BasicSrc from '../examples/table/Basic.vue?raw'
import Adapt from '../examples/table/Adapt.vue'
import AdaptSrc from '../examples/table/Adapt.vue?raw'

const optionsApi = [
  { name: 'api', type: '(params) => Promise<unknown>', desc: '请求函数（第一个入参，注入式，不绑请求库）' },
  { name: 'defaultParams', type: 'Record<string, unknown>', def: '{}', desc: '初始查询参数，reset() 恢复到这份' },
  { name: 'pageKey', type: 'string', def: "'page'", desc: '页码字段名（后端叫 pageNum 就改成它）' },
  { name: 'sizeKey', type: 'string', def: "'pageSize'", desc: '每页条数字段名' },
  { name: 'pageSize', type: 'number', def: '20', desc: '初始每页条数' },
  { name: 'immediate', type: 'boolean', def: 'true', desc: '挂载后是否立即请求' },
  { name: 'formatResult', type: '(res) => { list, total }', desc: '适配任意后端响应结构' },
  { name: 'beforeFetch', type: '(params) => params', desc: '发请求前清洗/补参数' },
  { name: 'debounce', type: 'number', def: '0', desc: 'search() 防抖毫秒（搜索框联动）' },
  { name: 'extra', type: 'Ref<Record>', desc: '外部依赖参数，变化自动回第 1 页重查' },
]
const returnApi = [
  { name: 'data', type: 'Ref<T[]>', desc: '当前页数据' },
  { name: 'loading', type: 'Ref<boolean>', desc: '加载中' },
  { name: 'total', type: 'Ref<number>', desc: '总条数' },
  { name: 'page / pageSize', type: 'Ref<number>', desc: '当前页码 / 每页条数' },
  { name: 'params', type: 'Ref<Record>', desc: '当前生效查询参数（不含分页字段）' },
  { name: 'error', type: 'Ref<unknown>', desc: '最近一次错误，成功后置 null' },
  { name: 'search(patch?)', type: '() => void', desc: '合并参数并回第 1 页重查（查询）' },
  { name: 'refresh()', type: '() => void', desc: '当前参数 + 当前页重查（刷新，不跳页）' },
  { name: 'reset()', type: '() => void', desc: '恢复 defaultParams、回第 1 页（重置）' },
  { name: 'setPage(n) / setPageSize(n)', type: '() => void', desc: '切页 / 改每页条数（后者回第 1 页）' },
]
</script>

## 基础用法

传一个返回 `{ list, total }` 的请求函数即可。默认挂载就查第一页，翻页、搜索、重置全部内置。

<Demo title="分页 / 搜索 / 重置" :code="BasicSrc"><Basic /></Demo>

```vue
<script setup lang="ts">
import { useTable } from '@fuyao-plus/ui'

const api = (params) => request.post('/order/list', params) // 返回 { list, total }
const { data, loading, total, page, pageSize, search, reset, setPage, setPageSize } =
  useTable(api, { pageSize: 20, debounce: 300 })
</script>

<template>
  <el-table v-loading="loading" :data="data" />
  <el-pagination :total="total" :current-page="page" :page-size="pageSize"
    @current-change="setPage" @size-change="setPageSize" />
</template>
```

### 选项 Options

<ApiTable :rows="optionsApi" />

### 返回值 Return

<ApiTable :rows="returnApi" />

## 适配不同后端结构

请求走哪个库、响应长什么样、分页字段叫什么——**都不强绑**。分页字段名靠 `pageKey/sizeKey`，任意响应结构靠 `formatResult` 一行适配：

<Demo title="pageNum + { data: { records, totalCount } }" :code="AdaptSrc"><Adapt /></Demo>

```ts
useTable(backend, {
  pageKey: 'pageNum',
  formatResult: (res) => ({ list: res.data.records, total: res.data.totalCount }),
})
```

> 缺省解析规则：响应是裸数组 → `{ list: 数组, total: 长度 }`；是对象 → 取 `list` / `total`（无 `total` 时用长度兜底）。其它结构一律用 `formatResult` 适配，无需改库。

## 竞态防护

内部用请求序号守卫：连续触发多次请求时，**慢回来的旧响应会被丢弃**，只保留最新一次结果——快速翻页、搜索联想词都不会串数据。

## 排序 / 多选怎么放

- **排序**：`useTable` 不内置（后端排序字段命名各异，内置反而要为兼容加映射）。在 `el-table` 的 `@sort-change` 里调 `search({ 你要的字段 })` 即可，会自动回第 1 页重查。
- **多选勾选**：属于 UI 态，交给表格组件层（如后续的 `FyTable`），`useTable` 只管数据。

## 说明

- **无头**：不渲染任何东西、零新依赖，可配任意表格库或纯逻辑使用。
- **SSR / 卸载安全**：`onUnmounted` 清防抖 timer，销毁后丢弃在途响应。
- **分页模型**：当前只做**页码分页**。游标 / 无限滚动是不同模型，将来出现真实需求时以**新增可选项**方式扩展（向后兼容），不预先抽象。
