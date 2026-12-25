<script setup lang="ts">
import { computed, onMounted, ref, useAttrs, watch } from 'vue'
import { ElTreeSelect } from 'element-plus'

/**
 * ApiTreeSelect —— 通用「传 api 拉取树/列表数据」的下拉树选择。
 * 只做「取数 + 竞态防护 + 联动重查」，把异步数据喂给 ElTreeSelect；
 * 选项结构靠 fieldMap 映射，不绑定任何具体业务接口。冷门属性经 v-bind 透传。
 */
defineOptions({ inheritAttrs: false })

interface FieldMap {
  labelKey?: string
  valueKey?: string
  childrenKey?: string
}

const props = withDefaults(
  defineProps<{
    modelValue?: unknown
    /** 数据源：接收（合并 params 后的）参数，返回数组或 { list } / { data } */
    api?: (params: Record<string, unknown>) => Promise<unknown>
    /** 额外请求参数，变化自动重查 */
    params?: Record<string, unknown>
    /** 字段映射，默认 label/value/children */
    fieldMap?: FieldMap
    /** 挂载即请求，默认 true */
    immediate?: boolean
  }>(),
  {
    modelValue: undefined,
    api: undefined,
    params: undefined,
    fieldMap: undefined,
    immediate: true,
  },
)

const emit = defineEmits<{ (e: 'update:modelValue', val: unknown): void }>()
const attrs = useAttrs()

const data = ref<Record<string, unknown>[]>([])
const loading = ref(false)

/** ElTreeSelect 节点映射（响应式，随 fieldMap 变化） */
const treeProps = computed(() => ({
  label: props.fieldMap?.labelKey ?? 'label',
  children: props.fieldMap?.childrenKey ?? 'children',
}))
const nodeKey = computed(() => props.fieldMap?.valueKey ?? 'value')

/** 竞态防护：每次请求自增，非最新响应丢弃 */
let requestId = 0

async function load(): Promise<void> {
  if (!props.api) return
  const currentId = ++requestId
  loading.value = true
  try {
    const res = await props.api({ ...(props.params ?? {}) })
    if (currentId !== requestId) return
    data.value = normalize(res)
  } catch {
    if (currentId !== requestId) return
    data.value = []
  } finally {
    if (currentId === requestId) loading.value = false
  }
}

function normalize(res: unknown): Record<string, unknown>[] {
  if (Array.isArray(res)) return res as Record<string, unknown>[]
  const obj = res as { list?: unknown[]; data?: unknown[] } | null
  const list = obj?.list ?? obj?.data
  return Array.isArray(list) ? (list as Record<string, unknown>[]) : []
}

onMounted(() => {
  if (props.immediate) void load()
})
watch(
  () => JSON.stringify(props.params ?? {}),
  () => {
    if (props.api) void load()
  },
)

defineExpose({ reload: load })
</script>

<template>
  <ElTreeSelect
    :model-value="(props.modelValue as any)"
    :data="data"
    :props="treeProps"
    :node-key="nodeKey"
    :loading="loading"
    v-bind="attrs"
    @update:model-value="(v: unknown) => emit('update:modelValue', v)"
  />
</template>
