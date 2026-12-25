<script setup lang="ts">
import { FySearchForm, addFormComponent, type FySearchField } from '@fuyao-plus/ui'
import { ElTag } from 'element-plus'
import { h, ref } from 'vue'
import DemoCard from '../components/DemoCard.vue'

// ---- 卡片 1：schema 驱动 + 折叠 + search 事件载荷 ----
const lastValues = ref<Record<string, any> | null>(null)
const fields1: FySearchField[] = [
  { field: 'keyword', label: '关键字', component: 'Input', componentProps: { placeholder: '订单号 / 名称' } },
  {
    field: 'status',
    label: '状态',
    component: 'Select',
    componentProps: {
      options: [
        { label: '全部', value: '' },
        { label: '已支付', value: 'paid' },
        { label: '待支付', value: 'unpaid' },
      ],
      clearable: true,
    },
  },
  { field: 'amount', label: '金额下限', component: 'InputNumber', componentProps: { min: 0 } },
  { field: 'flag', label: '仅看异常', component: 'Switch' },
  { field: 'seller', label: '卖家', component: 'Input' },
  { field: 'channel', label: '渠道', component: 'Input' },
]
function onSearch(values: Record<string, any>): void {
  lastValues.value = values
}

// ---- 卡片 2：ifShow 联动 + render 通道 ----
const fields2: FySearchField[] = [
  {
    field: 'type',
    label: '类型',
    component: 'RadioGroup',
    componentProps: { options: [{ label: '按账号', value: 'account' }, { label: '按商户', value: 'merchant' }] },
    defaultValue: 'account',
  },
  { field: 'account', label: '账号', component: 'Input', ifShow: (ctx) => ctx.model.type === 'account' },
  { field: 'mcc', label: '商户号', component: 'Input', ifShow: (ctx) => ctx.model.type === 'merchant' },
  {
    field: 'hint',
    label: '备注',
    render: (ctx) => h(ElTag, { type: 'info' }, () => `当前类型：${ctx.model.type}`),
  },
]

// ---- 卡片 3：fieldMapToTime 区间拆分 + slot 通道 ----
const fields3: FySearchField[] = [
  { field: 'range', label: '创建时间', component: 'DatePicker', componentProps: { type: 'daterange' } },
  { field: 'custom', label: '自定义', slot: 'city' },
]

// ---- 卡片 4：addFormComponent 注册自定义控件 ----
// 库不内置业务控件；宿主可把自己的选择器注册进来，之后按名在 schema 里用
const ColorPick = {
  name: 'FyColorDemo',
  props: ['modelValue'],
  emits: ['update:modelValue'],
  setup: (props: any, { emit }: any) => () =>
    h('div', { class: 'swatches' }, ['red', 'green', 'blue'].map((c) =>
      h('span', {
        class: ['swatch', { on: props.modelValue === c }],
        style: { background: c },
        onClick: () => emit('update:modelValue', c),
      }),
    )),
}
addFormComponent('ColorPick', ColorPick)
const fields4: FySearchField[] = [
  { field: 'color', label: '标记色', component: 'ColorPick' },
]
</script>

<template>
  <!-- 卡片 1 -->
  <DemoCard
    title="schema 驱动 + 折叠"
    desc="fields[] 即表单；baseColProps 定列宽，字段超出首行自动折叠，点「展开」看全部；点「查询」下方回显抛出的 values"
  >
    <FySearchForm :fields="fields1" :base-col-props="{ span: 6 }" @search="onSearch" />
    <pre class="echo">{{ lastValues ? JSON.stringify(lastValues, null, 2) : '（点「查询」看这里回显 search 抛出的表单值）' }}</pre>
  </DemoCard>

  <!-- 卡片 2 -->
  <DemoCard
    title="ifShow 联动 + render 函数式控件"
    desc="切换「类型」，账号 / 商户号按 ifShow 依赖 model 显隐；备注用 render 直接返回 VNode（包成函数式控件）"
  >
    <FySearchForm :fields="fields2" :collapsible="false" :base-col-props="{ span: 8 }" @search="onSearch" />
  </DemoCard>

  <!-- 卡片 3 -->
  <DemoCard
    title="fieldMapToTime 区间拆分 + slot 具名插槽"
    desc="range 区间值在取值时按 fieldMapToTime 拆成 startTime / endTime；city 由宿主用同名插槽完全自定义控件"
  >
    <FySearchForm :fields="fields3" :collapsible="false" :base-col-props="{ span: 8 }" :field-map-to-time="[['range', ['startTime', 'endTime'], 'YYYY-MM-DD']]" @search="onSearch">
      <template #city="{ value, setValue }">
        <el-select :model-value="value" placeholder="选择城市" clearable style="width: 100%" @update:model-value="setValue">
          <el-option label="上海" value="sh" />
          <el-option label="深圳" value="sz" />
        </el-select>
      </template>
    </FySearchForm>
    <pre class="echo">{{ lastValues ? JSON.stringify(lastValues, null, 2) : '（查询后 range 会被拆成 startTime / endTime）' }}</pre>
  </DemoCard>

  <!-- 卡片 4 -->
  <DemoCard
    title="addFormComponent 注册自定义控件"
    desc="库不内置业务控件；宿主用 addFormComponent 注册后即可在 schema 里按 component 名使用，与内置控件同构"
  >
    <FySearchForm :fields="fields4" :collapsible="false" :base-col-props="{ span: 12 }" @search="onSearch" />
  </DemoCard>
</template>

<style scoped>
.echo {
  padding: 12px;
  margin: 14px 0 0;
  font-family: var(--fy-font-mono, monospace);
  font-size: 12px;
  background: var(--el-fill-color-light, #f6f7f9);
  border-radius: 6px;
}
.swatches {
  display: inline-flex;
  gap: 8px;
}
.swatch {
  width: 24px;
  height: 24px;
  cursor: pointer;
  border: 2px solid transparent;
  border-radius: 4px;
}
.swatch.on {
  border-color: var(--el-color-primary, #409eff);
}
</style>
