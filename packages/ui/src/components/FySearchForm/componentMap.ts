/**
 * FySearchForm 控件注册表。
 * 内置一批通用 Element Plus 控件（及库内 FySelect），宿主可用 addFormComponent 注册自定义控件。
 * 库本身不内置任何业务选择器，业务控件由宿主挂载，保持包自包含与通用性。
 */
import type { Component } from 'vue'
import {
  ElDatePicker,
  ElInput,
  ElInputNumber,
  ElRate,
  ElSelectV2,
  ElSlider,
  ElSwitch,
  ElTimePicker,
  ElTreeSelect,
} from 'element-plus'
import { FySelect } from '../FySelect'
import ApiTreeSelect from './components/ApiTreeSelect.vue'
import RadioGroup from './components/RadioGroup.vue'
import CheckboxGroup from './components/CheckboxGroup.vue'

const componentMap = new Map<string, Component>()

componentMap.set('Input', ElInput)
componentMap.set('InputNumber', ElInputNumber)
componentMap.set('Select', FySelect)
componentMap.set('SelectV2', ElSelectV2)
componentMap.set('TreeSelect', ElTreeSelect)
componentMap.set('ApiTreeSelect', ApiTreeSelect)
componentMap.set('RadioGroup', RadioGroup)
componentMap.set('CheckboxGroup', CheckboxGroup)
componentMap.set('DatePicker', ElDatePicker)
componentMap.set('TimePicker', ElTimePicker)
componentMap.set('Switch', ElSwitch)
componentMap.set('Rate', ElRate)
componentMap.set('Slider', ElSlider)

/** 注册自定义控件（覆盖同名内置项） */
export function addFormComponent(name: string, component: Component): void {
  componentMap.set(name, component)
}

/** 移除控件 */
export function removeFormComponent(name: string): void {
  componentMap.delete(name)
}

/** 解析控件名 → 组件；未注册返回 undefined */
export function resolveFormComponent(name: string): Component | undefined {
  return componentMap.get(name)
}

export { componentMap }
