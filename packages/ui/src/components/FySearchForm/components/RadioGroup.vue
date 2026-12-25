<script setup lang="ts">
import { ElRadio, ElRadioButton, ElRadioGroup } from 'element-plus'
import type { FyGroupOption } from '../types'

/** RadioGroup —— 选项式单选：把 options 数组渲染成 el-radio(-button)，对齐 v-model */
const props = withDefaults(
  defineProps<{
    options?: FyGroupOption[]
    /** 'default' 圆点单选，'button' 按钮组 */
    optionType?: 'default' | 'button'
  }>(),
  { options: () => [], optionType: 'default' },
)

const model = defineModel<any>()
</script>

<template>
  <ElRadioGroup v-model="model">
    <component
      :is="props.optionType === 'button' ? ElRadioButton : ElRadio"
      v-for="opt in props.options"
      :key="String(opt.value)"
      :value="(opt.value as any)"
      :disabled="opt.disabled"
    >
      {{ opt.label }}
    </component>
  </ElRadioGroup>
</template>
