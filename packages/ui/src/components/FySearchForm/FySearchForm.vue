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
const initialModel = initModel()
const model = reactive<Record<string, any>>({ ...initialModel })

/** 宿主整体替换 modelValue 时同步进内部；逐 key 引用比较，内容一致则跳过（防回声/潜在循环） */
watch(
  () => props.modelValue,
  (mv) => {
    if (!mv) return
    const keys = new Set([...Object.keys(mv), ...Object.keys(model)])
    let same = true
    for (const k of keys) {
      if (model[k] !== mv[k]) {
        same = false
        break
      }
    }
    if (!same) Object.assign(model, mv)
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
/** 逻辑隐藏：ifShow=false（折叠收起不算隐藏，仍参与查询） */
function isHidden(f: FySearchField): boolean {
  return typeof f.ifShow === 'function' ? !f.ifShow(ctxOf(f)) : f.ifShow === false
}
const visibleFields = computed(() => props.fields.filter((f) => !isHidden(f)))
const effectiveSpan = computed(() => props.baseColProps?.span ?? 6)
const perRow = computed(() => Math.max(1, Math.floor(24 / effectiveSpan.value)))
// 折叠时给操作区预留一格（按钮组已收紧，一格即可容纳 查询/重置/展开 同行不掉行）
const collapsedCountNum = computed(() => {
  if (props.collapsedCount != null) return props.collapsedCount
  return Math.max(1, perRow.value - 1)
})
// 字段超过一行容量才折叠；折叠态已显示全部（collapsedCount 显式偏大）时不出展开按钮
const showToggle = computed(
  () =>
    props.collapsible &&
    visibleFields.value.length > perRow.value &&
    visibleFields.value.length > collapsedCountNum.value,
)
const showList = computed(() => {
  if (!props.collapsible || expanded.value || !showToggle.value) return visibleFields.value
  return visibleFields.value.slice(0, collapsedCountNum.value)
})
const gutter = computed(() => (props.rowProps?.gutter as number | undefined) ?? 16)

function colSpanOf(f: FySearchField): number {
  return f.colProps?.span ?? f.span ?? props.baseColProps?.span ?? 6
}
function colAttrs(f: FySearchField): Record<string, unknown> {
  return { ...(props.baseColProps ?? {}), ...(f.colProps ?? {}), span: colSpanOf(f) }
}
/**
 * 操作列占满「最后一行剩余栅格」并右对齐。
 * 折叠时上面已预留一格，故此处能跟在最后一个字段后面同行、按钮贴右；
 * 字段恰好占满一行（mod 0）时操作列独占一行（span 24）仍右对齐。
 */
const actionColBind = computed<Record<string, unknown>>(() => {
  const total = showList.value.reduce((sum, f) => sum + colSpanOf(f), 0)
  const mod = total % 24
  const span = mod === 0 ? 24 : 24 - mod
  return { ...(props.baseColProps ?? {}), span }
})

// —— 控件解析 ——
function resolveComp(f: FySearchField): unknown {
  return f.component ? resolveFormComponent(f.component) : undefined
}
function resolveProps(f: FySearchField): Record<string, unknown> {
  const cp = f.componentProps
  if (typeof cp === 'function') return cp(ctxOf(f)) ?? {}
  return cp ?? {}
}
/**
 * 函数式渲染控件：包成无状态函数式组件供 :is 使用。
 * 必须缓存稳定引用——若每次渲染都返回新函数，:is 会把它当作不同组件而销毁重建，
 * 导致控件闪烁/上下跳动、输入型 render 控件失焦。同一字段同一对象复用同一组件，仅原地 patch。
 */
const renderCompCache = new Map<string, { src: FySearchField; comp: () => unknown }>()
function renderNode(f: FySearchField): () => unknown {
  const hit = renderCompCache.get(f.field)
  if (hit && hit.src === f) return hit.comp
  const comp = () => f.render?.(ctxOf(f))
  renderCompCache.set(f.field, { src: f, comp })
  return comp
}
// 字段从 schema 移除时清理缓存，避免只增不减
watch(
  () => props.fields,
  (fs) => {
    const names = new Set(fs.map((f) => f.field))
    for (const k of renderCompCache.keys()) if (!names.has(k)) renderCompCache.delete(k)
  },
)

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
  // 剔除逻辑隐藏字段的旧值（隐藏不参与查询）
  for (const f of props.fields) {
    if (isHidden(f)) delete out[f.field]
  }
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
  // 统一恢复到初始值（defaultValue + 初始 modelValue 快照）。
  // 不依赖 EP resetFields——它对 ifShow 隐藏 / 折叠收起而未挂载的 form-item 无效，会残留旧值。
  for (const f of props.fields) {
    const iv = initialModel[f.field]
    model[f.field] = Array.isArray(iv) ? [...iv] : iv
  }
  formRef.value?.clearValidate?.()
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
        v-bind="actionColBind"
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
.fy-search-form-action-col :deep(.el-form-item__content) {
  margin-left: 0 !important;
}
.fy-search-form-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  width: 100%;
  gap: var(--fy-search-form-gap);
}
/* 去掉 Element Plus 相邻按钮默认 12px 外边距，间距统一由 gap 控制，操作区更紧凑 */
.fy-search-form-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}
.fy-search-form-toggle-icon {
  margin-left: 2px;
}
</style>
