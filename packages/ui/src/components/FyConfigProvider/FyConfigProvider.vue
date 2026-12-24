<script setup lang="ts">
import { provide, ref, toRef, watch } from 'vue'
import { FY_LOCALE_KEY } from '../../locales'
import type { FyLocale } from '../../locales/types'

const props = defineProps<{ locale: FyLocale }>()

const localeRef = ref(props.locale)
watch(
  toRef(props, 'locale'),
  (val) => {
    localeRef.value = val
  },
)

provide(FY_LOCALE_KEY, localeRef)
</script>

<template>
  <slot />
</template>
