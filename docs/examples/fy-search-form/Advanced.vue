<script setup lang="ts">
import { FySearchForm, addFormComponent, type FySearchField } from '@fuyao-plus/ui'
import { h, ref } from 'vue'

const result = ref<Record<string, any> | null>(null)
function onSearch(values: Record<string, any>): void {
  result.value = values
}

// 注册自定义控件：库不内置业务控件，宿主把私有选择器注册进来后按名使用
const StarPick = {
  name: 'StarPick',
  props: ['modelValue'],
  emits: ['update:modelValue'],
  setup: (props: any, { emit }: any) => () =>
    h('div', { style: 'display:inline-flex;gap:6px' }, [1, 2, 3].map((n) =>
      h('span', {
        style: { cursor: 'pointer', color: n <= props.modelValue ? '#e6a23c' : '#c0c4cc' },
        onClick: () => emit('update:modelValue', n),
      }, '★'),
    )),
}
addFormComponent('StarPick', StarPick)

const fields: FySearchField[] = [
  {
    field: 'type',
    label: '查询方式',
    component: 'RadioGroup',
    componentProps: { options: [{ label: '按账号', value: 'account' }, { label: '按商户', value: 'merchant' }] },
    defaultValue: 'account',
  },
  // ifShow 依赖 model 里其它字段，响应式显隐
  { field: 'account', label: '账号', component: 'Input', ifShow: (ctx) => ctx.model.type === 'account' },
  { field: 'mcc', label: '商户号', component: 'Input', ifShow: (ctx) => ctx.model.type === 'merchant' },
  // fieldMapToTime：range 区间在取值时拆成 startTime / endTime
  { field: 'range', label: '时间范围', component: 'DatePicker', componentProps: { type: 'daterange' } },
  // slot：宿主用同名具名插槽完全自定义控件
  { field: 'priority', label: '优先级', slot: 'priority' },
  // render：函数式返回 VNode
  { field: 'stars', label: '星标', component: 'StarPick' },
]
</script>

<template>
  <div class="ex">
    <FySearchForm
      :fields="fields"
      :base-col-props="{ span: 8 }"
      :collapsible="false"
      :field-map-to-time="[['range', ['startTime', 'endTime'], 'YYYY-MM-DD']]"
      @search="onSearch"
    >
      <template #priority="{ value, setValue }">
        <el-select :model-value="value" placeholder="选择优先级" clearable style="width: 100%" @update:model-value="setValue">
          <el-option label="高" value="high" />
          <el-option label="中" value="mid" />
          <el-option label="低" value="low" />
        </el-select>
      </template>
    </FySearchForm>
    <pre class="ex-echo">{{ result ? JSON.stringify(result, null, 2) : '切换查询方式看 ifShow 联动；查询后 range 被拆成 startTime / endTime' }}</pre>
  </div>
</template>

<style scoped>
.ex { display: flex; flex-direction: column; gap: 12px; width: 100%; }
.ex-echo { padding: 12px; margin: 0; font-family: var(--fy-font-mono, monospace); font-size: 12px; background: var(--el-fill-color-light, #f6f7f9); border-radius: 6px; }
</style>
