<script setup lang="ts">
import { ElCheckbox, ElCheckboxButton, ElCheckboxGroup } from 'element-plus'
import type { FyGroupOption } from '../types'

/** CheckboxGroup —— 选项式多选：把 options 数组渲染成 el-checkbox(-button)，对齐 v-model */
const props = withDefaults(
  defineProps<{
    options?: FyGroupOption[]
    /** 'default' 复选框，'button' 按钮组 */
    optionType?: 'default' | 'button'
  }>(),
  { options: () => [], optionType: 'default' },
)

const model = defineModel<any[]>({ default: () => [] })
</script>

<template>
  <ElCheckboxGroup v-model="model">
    <component
      :is="props.optionType === 'button' ? ElCheckboxButton : ElCheckbox"
      v-for="opt in props.options"
      :key="String(opt.value)"
      :value="(opt.value as any)"
      :disabled="opt.disabled"
    >
      {{ opt.label }}
    </component>
  </ElCheckboxGroup>
</template>
