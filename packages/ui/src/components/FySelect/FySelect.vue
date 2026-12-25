<script setup lang="ts">
import { computed, ref, nextTick, onBeforeUnmount } from 'vue'
import { ElIcon, ElOption, ElSelect, ElSelectV2, ElTooltip } from 'element-plus'
import { Loading, WarningFilled } from '@element-plus/icons-vue'
import { useRemoteData } from './useRemoteData'
import { useFyLocale } from '../../locales'
import type { FySelectOption, FySelectProps, FyTableConfig } from './types'

/**
 * FySelect —— 增强型远程下拉选择器
 * 内置竞态防护 / 缓存 / 分页,覆盖常见远程下拉场景
 */
const props = withDefaults(defineProps<FySelectProps>(), {
  modelValue: undefined,
  immediate: true,
  debounceMs: 300,
  virtual: false,
  multiple: false,
  maxCollapseTags: 1,
  clearable: true,
  filterable: true,
  hoverExpand: false,
})

const { t } = useFyLocale()

/** placeholder 未显式传入时,回落到当前语言的默认文案 */
const resolvedPlaceholder = computed(() => props.placeholder ?? t('fy.select.placeholder'))

const emit = defineEmits<{
  'update:modelValue': [val: unknown]
  change: [val: unknown]
  'select-item': [item: FySelectOption | undefined]
  clear: []
  'visible-change': [visible: boolean]
}>()

// ---- 远程数据管理 ----
const extraRef = computed(() => props.extra)
const spareRef = computed(() => props.option?.spareData)

const { list, loading, search, loadMore } = useRemoteData({
  api: props.option?.api,
  fieldMap: props.option?.fieldMap,
  extra: extraRef,
  searchKey: props.option?.searchKey ?? 'keyword',
  debounceMs: props.debounceMs,
  cache: props.option?.cache,
  pagination: props.option?.pagination,
  immediate: props.immediate,
  spareData: spareRef,
})

// 静态 options 模式(无 api 时直接用 props.options)
const displayList = computed(() => {
  const raw = props.option?.api ? list.value : (props.options ?? [])
  const items = [...raw] as FySelectOption[]

  // addDefault: 在最前面插入"全部"
  if (props.option?.addDefault) {
    const ad = props.option.addDefault
    const def =
      typeof ad === 'object'
        ? { [labelKey.value]: ad.label ?? t('fy.select.all'), [valueKey.value]: ad.value ?? '' }
        : { [labelKey.value]: t('fy.select.all'), [valueKey.value]: '' }
    items.unshift(def as FySelectOption)
  }
  return items
})

// ---- 字段映射 ----
const labelKey = computed(() => {
  const k = props.option?.fieldMap?.labelKey ?? 'label'
  return Array.isArray(k) ? k.join('.') : k
})
const valueKey = computed(() => props.option?.fieldMap?.valueKey ?? 'value')

/** 从 item 中按路径取值(支持 'a.b.c' 嵌套) */
function getPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce((acc: unknown, key: string) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[key]
    return undefined
  }, obj)
}

/** 获取显示文本 */
function getLabel(item: FySelectOption): string {
  // labelMerge: 多字段拼接
  if (props.option?.fieldMap?.labelMergeKeys?.length) {
    const sep = props.option.fieldMap.labelMergeSeparator ?? ' - '
    return props.option.fieldMap.labelMergeKeys
      .map((k) => String(getPath(item, k) ?? ''))
      .filter(Boolean)
      .join(sep)
  }
  return String(getPath(item, labelKey.value) ?? '')
}

/** 获取值 */
function getValue(item: FySelectOption): string | number {
  return getPath(item, valueKey.value) as string | number
}

/** 判断是否禁用,返回禁用原因 tooltip */
function getDisabledInfo(item: FySelectOption): { disabled: boolean; tip: string } {
  if (!props.disableFn) return { disabled: false, tip: '' }
  const result = props.disableFn(item)
  if (result === true) {
    const tip = props.disabledTipKey
      ? String(getPath(item, props.disabledTipKey) ?? t('fy.select.disabledTip'))
      : t('fy.select.disabledTip')
    return { disabled: true, tip }
  }
  if (typeof result === 'string') return { disabled: true, tip: result }
  return { disabled: false, tip: '' }
}

// ---- 选中处理 ----
const selectRef = ref()

async function onOptionClick(item: FySelectOption) {
  const val = getValue(item)
  const oldVal = props.modelValue

  // beforeUpdate 拦截
  if (props.option?.beforeUpdate) {
    const pass = await props.option.beforeUpdate(val, oldVal, item)
    if (!pass) return
  }

  emit('update:modelValue', val)
  emit('change', val)
  emit('select-item', item)

  // relation 联动回填
  if (props.option?.relation) {
    const { mapping, target } = props.option.relation
    for (const [targetPath, sourceKey] of Object.entries(mapping)) {
      const keys = targetPath.split('.')
      let obj = target as Record<string, unknown>
      for (let i = 0; i < keys.length - 1; i++) {
        obj = obj[keys[i]] as Record<string, unknown>
      }
      obj[keys[keys.length - 1]] = getPath(item, sourceKey)
    }
  }

  // 关闭下拉
  nextTick(() => selectRef.value?.blur())
}

async function onStandardChange(val: unknown) {
  // table 模式走 onOptionClick,这里不处理
  if (tableConfig.value) return

  if (props.option?.beforeUpdate) {
    const item = displayList.value.find((i) => getValue(i) === val)
    // 必须 await:异步 beforeUpdate 返回 Promise 时,旧实现会误判为拦截而丢弃选择
    const pass = await props.option.beforeUpdate(val, props.modelValue, item)
    if (!pass) return
  }
  emit('update:modelValue', val)
  emit('change', val)
  const item = displayList.value.find((i) => getValue(i) === val)
  emit('select-item', item)

  if (props.option?.relation && item) {
    const { mapping, target } = props.option.relation
    for (const [targetPath, sourceKey] of Object.entries(mapping)) {
      const keys = targetPath.split('.')
      let obj = target as Record<string, unknown>
      for (let i = 0; i < keys.length - 1; i++) {
        obj = obj[keys[i]] as Record<string, unknown>
      }
      obj[keys[keys.length - 1]] = getPath(item, sourceKey)
    }
  }
}

function onClear() {
  emit('update:modelValue', props.multiple ? [] : '')
  emit('clear')
  emit('select-item', undefined)
}

// ---- 远程搜索 ----
function onRemoteSearch(query: string) {
  if (!props.option?.api) return
  search(query)
}

// ---- 滚动加载 ----
let scrollContainer: HTMLElement | null = null

/** 为每个实例生成唯一 popper class 以便定位 */
const uniqueClass = `fy-select-popper-${Math.random().toString(36).slice(2, 8)}`

function onScroll(e: Event) {
  if (!props.option?.pagination?.scrollLoad) return
  const el = e.target as HTMLElement
  if (el.scrollHeight - el.scrollTop - el.clientHeight < 40) {
    loadMore()
  }
}

function attachScroll() {
  nextTick(() => {
    const popper = document.querySelector(`.${uniqueClass}`)
    scrollContainer = popper?.querySelector('.el-select-dropdown__wrap') ?? null
    scrollContainer?.addEventListener('scroll', onScroll)
  })
}

function detachScroll() {
  scrollContainer?.removeEventListener('scroll', onScroll)
  scrollContainer = null
}

onBeforeUnmount(detachScroll)

// ---- hover 展开 ----
const wrapperRef = ref<HTMLElement>()
function onWrapperEnter() {
  if (!props.hoverExpand) return
  selectRef.value?.focus()
}

// ---- visible-change 统一处理 ----
function onVisibleChange(visible: boolean) {
  emit('visible-change', visible)
  if (visible) {
    attachScroll()
  } else {
    detachScroll()
  }
}

// ---- el-select-v2 数据格式 ----
const v2Options = computed(() =>
  displayList.value.map((item) => ({
    value: getValue(item),
    label: getLabel(item),
    disabled: getDisabledInfo(item).disabled,
    raw: item,
  })),
)

// ---- table 模式 ----
const tableConfig = computed<FyTableConfig | null>(() => {
  if (!props.option?.table?.enabled) return null
  return props.option.table
})
</script>

<template>
  <div
    ref="wrapperRef"
    class="fy-select"
    @mouseenter="onWrapperEnter"
  >
    <!-- 虚拟滚动模式: 使用 el-select-v2 -->
    <el-select-v2
      v-if="virtual && !tableConfig"
      ref="selectRef"
      :model-value="props.modelValue"
      :options="v2Options"
      :multiple="props.multiple"
      :max-collapse-tags="props.maxCollapseTags"
      :collapse-tags="props.multiple"
      :clearable="props.clearable"
      :filterable="props.filterable"
      :disabled="props.disabled"
      :placeholder="resolvedPlaceholder"
      :loading="loading && v2Options.length === 0"
      :remote="!!props.option?.api"
      :remote-method="onRemoteSearch"
      :reserve-keyword="false"
      @update:model-value="onStandardChange"
      @clear="onClear"
      @visible-change="onVisibleChange"
    />

    <!-- 标准/表格模式: 使用 el-select -->
    <el-select
      v-else
      ref="selectRef"
      :model-value="props.modelValue"
      :multiple="props.multiple"
      :max-collapse-tags="props.maxCollapseTags"
      :collapse-tags="props.multiple"
      :clearable="props.clearable"
      :filterable="props.filterable"
      :disabled="props.disabled"
      :placeholder="resolvedPlaceholder"
      :loading="loading && displayList.length === 0"
      :remote="!!props.option?.api"
      :remote-method="onRemoteSearch"
      :reserve-keyword="false"
      :popper-class="tableConfig ? `${uniqueClass} fy-select-popper-table` : `${uniqueClass} fy-select-popper`"
      @update:model-value="onStandardChange"
      @clear="onClear"
      @visible-change="onVisibleChange"
    >
      <!-- 表格头部 -->
      <template v-if="tableConfig" #header>
        <div class="fy-select-table-header">
          <span
            v-for="(col, i) in tableConfig.columns"
            :key="i"
            class="fy-select-table-th"
            :style="{ width: tableConfig.columnWidths?.[i] ? `${tableConfig.columnWidths[i]}px` : 'auto' }"
          >
            {{ col }}
          </span>
        </div>
      </template>

      <!-- 初始加载态：列表为空且正在 loading → 居中大 loading -->
      <template v-if="loading && displayList.length === 0" #empty>
        <div class="fy-select-loading">
          <el-icon class="is-loading"><Loading /></el-icon>
          <span>{{ t('fy.common.loading') }}</span>
        </div>
      </template>

      <!-- 选项列表 -->
      <el-option
        v-for="item in displayList"
        :key="getValue(item)"
        :value="getValue(item)"
        :label="getLabel(item)"
        :disabled="getDisabledInfo(item).disabled"
      >
        <!-- 表格模式自定义内容 -->
        <template v-if="tableConfig">
          <el-tooltip
            :disabled="!getDisabledInfo(item).tip"
            :content="getDisabledInfo(item).tip"
            placement="top"
          >
            <div
              class="fy-select-table-row"
              @click.stop="!getDisabledInfo(item).disabled && onOptionClick(item)"
            >
              <span
                v-for="(ck, i) in tableConfig.columnKeys"
                :key="i"
                class="fy-select-table-td"
                :style="{ width: tableConfig.columnWidths?.[i] ? `${tableConfig.columnWidths[i]}px` : 'auto' }"
              >
                {{ String(getPath(item, Array.isArray(ck) ? ck.join('.') : ck) ?? '') }}
              </span>
            </div>
          </el-tooltip>
        </template>

        <!-- 普通模式: 禁用项右侧红色图标 -->
        <template v-else-if="getDisabledInfo(item).disabled">
          <div class="fy-select-option-disabled">
            <span class="fy-select-option-label">{{ getLabel(item) }}</span>
            <el-tooltip :content="getDisabledInfo(item).tip || t('fy.select.disabledTip')" placement="top">
              <el-icon class="fy-select-disabled-icon" :size="14"><WarningFilled /></el-icon>
            </el-tooltip>
          </div>
        </template>
      </el-option>

      <!-- 翻页加载指示器（仅列表已有数据时，与大 loading 互斥） -->
      <template v-if="option?.pagination?.scrollLoad && loading && displayList.length > 0" #footer>
        <div class="fy-select-load-more">
          <el-icon class="is-loading" :size="12"><Loading /></el-icon>
          <span>{{ t('fy.common.loading') }}</span>
        </div>
      </template>
    </el-select>
  </div>
</template>

<style scoped lang="scss">
.fy-select {
  display: inline-block;
  width: 100%;
}

.fy-select-table-header {
  display: flex;
  padding: 0 12px;
  height: 32px;
  align-items: center;
  font-size: 12px;
  color: var(--fy-text-secondary);
}

.fy-select-table-th {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fy-select-table-row {
  display: flex;
  width: 100%;
  cursor: pointer;
}

.fy-select-table-td {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fy-select-load-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 4px 0;
  font-size: 12px;
  color: var(--fy-text-secondary);
}

.fy-select-option-disabled {
  display: flex;
  align-items: center;
  width: 100%;
}

.fy-select-option-label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.fy-select-disabled-icon {
  flex-shrink: 0;
  margin-left: 8px;
  color: var(--fy-color-danger);
}
</style>

<!-- 全局 popper 样式(不能用 scoped,因为 popper 挂在 body) -->
<style lang="scss">
.fy-select-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 200px;
  font-size: 13px;
  color: var(--fy-text-secondary);
}

.fy-select-popper-table,
.fy-select-popper {
  .el-select-dropdown__footer {
    padding: 0 !important;
    border-top: none !important;
  }

  .el-select-dropdown__item {
    padding-right: 12px !important;
  }
}

.fy-select-popper-table {
  .el-select-dropdown__header {
    padding: 0 !important;
  }

  .el-select-dropdown__list {
    padding: 0 !important;
  }

  .el-select-dropdown__item {
    padding: 4px 12px !important;
    height: auto !important;
    line-height: 1.5 !important;
  }
}
</style>
