<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElButton, ElCol, ElForm, ElFormItem, ElIcon, ElRow } from 'element-plus'
import type { FormItemRule } from 'element-plus'
import { ArrowDown, ArrowUp } from '@element-plus/icons-vue'
import { useFyLocale } from '../../locales'
import { resolveFormComponent } from './componentMap'
import type { FyRenderCtx, FySearchField, FySearchFormEmits, FySearchFormExpose, FySearchFormProps } from './types'

/**
 * FySearchForm —— schema 驱动的搜索/查询表单
 * fields[] → 栅格表单；支持条件显隐、展开收起、区间时间拆分、自定义控件插槽与控件注册扩展。
 * 独立可复用（也可用于抽屉/弹窗），不绑定表格、不做持久化；主题走 EP 变量、按钮文案走库内 i18n。
 */
const props = withDefaults(defineProps<FySearchFormProps>(), {
  modelValue: undefined,
  rowProps: undefined,
  baseColProps: undefined,
  labelWidth: undefined,
  collapsible: true,
  collapsedCount: undefined,
  defaultExpanded: false,
  submitOnEnter: false,
  fieldMapToTime: undefined,
  showActionButtonGroup: true,
  submitText: undefined,
  resetText: undefined,
  size: 'default',
  formAttrs: undefined,
})

const emit = defineEmits<FySearchFormEmits>()
const { t } = useFyLocale()

const formRef = ref<InstanceType<typeof ElForm> | null>(null)
const expanded = ref(props.defaultExpanded)

// —— 表单模型（内部为准；仅 setVal/setFieldsValue/resetFields 改动） ——
function initModel(): Record<string, any> {
  const m: Record<string, any> = {}
  for (const f of props.fields) {
    const dv = f.defaultValue
    m[f.field] = Array.isArray(dv) ? [...dv] : dv
  }
  if (props.modelValue) Object.assign(m, props.modelValue)
  return m
}
const model = reactive<Record<string, any>>(initModel())

/** 宿主整体替换 modelValue 时同步进内部（引用变化，非深比较，避免回声） */
watch(
  () => props.modelValue,
  (mv) => {
    if (mv && mv !== model) Object.assign(model, mv)
  },
)

function setVal(field: string, value: unknown): void {
  model[field] = value
  emit('update:modelValue', { ...model })
}

// —— 显隐 / 折叠 ——
function ctxOf(f: FySearchField): FyRenderCtx {
  return { field: f.field, model, value: model[f.field] }
}
const visibleFields = computed(() =>
  props.fields.filter((f) => (typeof f.ifShow === 'function' ? !!f.ifShow(ctxOf(f)) : f.ifShow !== false)),
)
const effectiveSpan = computed(() => props.baseColProps?.span ?? 6)
const collapsedCountNum = computed(
  () => props.collapsedCount ?? Math.max(1, Math.floor(24 / effectiveSpan.value)),
)
const showToggle = computed(
  () => props.collapsible && visibleFields.value.length > collapsedCountNum.value,
)
const showList = computed(() => {
  if (!props.collapsible || expanded.value) return visibleFields.value
  return visibleFields.value.slice(0, collapsedCountNum.value)
})
const gutter = computed(() => (props.rowProps?.gutter as number | undefined) ?? 16)

function colAttrs(f: FySearchField): Record<string, unknown> {
  const span = f.colProps?.span ?? f.span ?? props.baseColProps?.span ?? 6
  return { ...(props.baseColProps ?? {}), ...(f.colProps ?? {}), span }
}
function actionColAttrs(): Record<string, unknown> {
  return { ...(props.baseColProps ?? {}), span: effectiveSpan.value }
}

// —— 控件解析 ——
function resolveComp(f: FySearchField): unknown {
  return f.component ? resolveFormComponent(f.component) : undefined
}
function resolveProps(f: FySearchField): Record<string, unknown> {
  const cp = f.componentProps
  if (typeof cp === 'function') return cp(ctxOf(f)) ?? {}
  return cp ?? {}
}
/** 函数式渲染控件：包成无状态函数式组件供 :is 使用 */
function renderNode(f: FySearchField) {
  return () => f.render?.(ctxOf(f))
}

// —— 校验规则（表单级，按 prop 建映射，EP 最可靠的校验路径） ——
function fieldRules(f: FySearchField): FormItemRule[] | undefined {
  if (f.rules) return f.rules
  if (f.required) return [{ required: true, message: f.label || f.field, trigger: ['blur', 'change'] }]
  return undefined
}
const formRules = computed<Record<string, FormItemRule[]>>(() => {
  const map: Record<string, FormItemRule[]> = {}
  for (const f of props.fields) {
    const r = fieldRules(f)
    if (r) map[f.field] = r
  }
  return map
})

// —— 取值（应用 fieldMapToTime 拆分） ——
function formatDateValue(v: unknown, pattern: string): string {
  if (v === null || v === undefined || v === '') return ''
  const date = v instanceof Date ? v : new Date(v as string | number)
  if (Number.isNaN(date.getTime())) return String(v)
  const p = (x: number): string => String(x).padStart(2, '0')
  const map: Record<string, string> = {
    YYYY: String(date.getFullYear()),
    MM: p(date.getMonth() + 1),
    DD: p(date.getDate()),
    HH: p(date.getHours()),
    mm: p(date.getMinutes()),
    ss: p(date.getSeconds()),
  }
  return pattern.replace(/YYYY|MM|DD|HH|mm|ss/g, (m) => map[m])
}
function getFieldsValue(): Record<string, any> {
  const out: Record<string, any> = { ...model }
  for (const [rangeKey, [startKey, endKey], fmt] of props.fieldMapToTime ?? []) {
    const val = out[rangeKey]
    if (Array.isArray(val)) {
      out[startKey] = fmt ? formatDateValue(val[0], fmt) : val[0]
      out[endKey] = fmt ? formatDateValue(val[1], fmt) : val[1]
    } else {
      out[startKey] = undefined
      out[endKey] = undefined
    }
    delete out[rangeKey]
  }
  return out
}

// —— 行为 ——
async function validate(): Promise<boolean> {
  const form = formRef.value
  if (!form) return false
  try {
    // EP validate()：无效时可能 reject，也可能 resolve(false)，两者都视为不通过
    const res = await form.validate()
    return res !== false
  } catch {
    return false
  }
}
function submit(): void {
  void validate().then((ok) => {
    if (ok) emit('search', getFieldsValue())
  })
}
function onReset(): void {
  resetFields()
  emit('reset')
}
function resetFields(): void {
  formRef.value?.resetFields()
  emit('update:modelValue', { ...model })
}
function setFieldsValue(values: Record<string, any>): void {
  Object.assign(model, values)
  emit('update:modelValue', { ...model })
}
function toggleExpand(): void {
  expanded.value = !expanded.value
  emit('expand-change', expanded.value)
}
function onEnter(e: KeyboardEvent): void {
  if (!props.submitOnEnter) return
  if ((e.target as HTMLElement | null)?.tagName === 'BUTTON') return
  submit()
}

// 宿主挂载后若传入 modelValue（引用未变的兜底），再同步一次
onMounted(() => {
  if (props.modelValue) Object.assign(model, props.modelValue)
})

defineExpose<FySearchFormExpose>({
  getFieldsValue,
  setFieldsValue,
  resetFields,
  validate,
  submit,
  toggleExpand,
})
</script>

<template>
  <el-form
    ref="formRef"
    class="fy-search-form"
    :model="model"
    :rules="formRules"
    :label-width="props.labelWidth"
    :size="props.size"
    v-bind="props.formAttrs"
    @submit.prevent
    @keyup.enter="onEnter"
  >
    <el-row :gutter="gutter" v-bind="props.rowProps">
      <el-col v-for="f in showList" :key="f.field" v-bind="colAttrs(f)">
        <el-form-item
          :label="f.label"
          :prop="f.field"
          :label-width="f.labelWidth"
        >
          <slot
            v-if="f.slot"
            :name="f.slot"
            :model="model"
            :field="f.field"
            :value="model[f.field]"
            :setValue="(v: unknown) => setVal(f.field, v)"
          />
          <component v-else-if="f.render" :is="renderNode(f)" />
          <component
            v-else-if="resolveComp(f)"
            :is="resolveComp(f)"
            :model-value="model[f.field]"
            v-bind="resolveProps(f)"
            @update:model-value="(v: unknown) => setVal(f.field, v)"
          />
        </el-form-item>
      </el-col>

      <el-col
        v-if="props.showActionButtonGroup || showToggle"
        v-bind="actionColAttrs()"
        class="fy-search-form-action-col"
      >
        <el-form-item>
          <div class="fy-search-form-actions">
            <el-button
              v-if="props.showActionButtonGroup"
              type="primary"
              @click="submit"
            >
              {{ props.submitText || t('fy.form.search') }}
            </el-button>
            <el-button v-if="props.showActionButtonGroup" @click="onReset">
              {{ props.resetText || t('fy.form.reset') }}
            </el-button>
            <el-button
              v-if="showToggle"
              link
              type="primary"
              class="fy-search-form-toggle"
              @click="toggleExpand"
            >
              {{ expanded ? t('fy.form.collapse') : t('fy.form.expand') }}
              <el-icon class="fy-search-form-toggle-icon">
                <component :is="expanded ? ArrowUp : ArrowDown" />
              </el-icon>
            </el-button>
          </div>
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
</template>

<style lang="scss" scoped>
.fy-search-form {
  --fy-search-form-gap: 8px;
}
.fy-search-form-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--fy-search-form-gap);
}
.fy-search-form-toggle-icon {
  margin-left: 2px;
}
</style>
