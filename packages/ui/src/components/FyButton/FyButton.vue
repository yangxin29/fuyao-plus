<script setup lang="ts">
import { ElButton } from 'element-plus'
import { computed } from 'vue'
import { useFyLocale } from '../../locales'

type ButtonType =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'text'
type ButtonSize = 'large' | 'default' | 'small'

interface Props {
  type?: ButtonType
  size?: ButtonSize
  loading?: boolean
  disabled?: boolean
  /** 无默认插槽时的兜底文案；loading 时被 locale 文案覆盖 */
  label?: string
}

const props = withDefaults(defineProps<Props>(), {
  type: 'default',
  size: 'default',
  loading: false,
  disabled: false,
  label: '',
})

const emit = defineEmits<{ (e: 'click', event: MouseEvent): void }>()

const { t } = useFyLocale()

// loading 时取 locale 文案，体现「零硬编码 + 国际化」
const content = computed(() => (props.loading ? t('fy.button.loading') : props.label))
</script>

<template>
  <ElButton
    class="fy-button"
    :type="type"
    :size="size"
    :loading="loading"
    :disabled="disabled"
    @click="emit('click', $event)"
  >
    <slot>{{ content }}</slot>
  </ElButton>
</template>

<style scoped>
.fy-button {
  border-radius: var(--fy-radius);
}
</style>
