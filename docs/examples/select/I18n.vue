<script setup lang="ts">
import { computed, ref } from 'vue'
import { FyConfigProvider, FySelect, en, zhCn } from '@fuyao-plus/ui'

const value = ref<number>()
const locale = ref(zhCn)
const options = [
  { name: '堂食', code: 1 },
  { name: '外卖', code: 2 },
  { name: '自提', code: 3 },
]
const isEn = computed(() => locale.value.name === 'en')
</script>

<template>
  <div style="display: flex; gap: 8px; margin-bottom: 4px">
    <button type="button" @click="locale = zhCn">中文</button>
    <button type="button" @click="locale = en">English</button>
  </div>
  <FyConfigProvider :locale="locale">
    <FySelect
      v-model="value"
      style="width: 240px"
      :options="options"
      :option="{ fieldMap: { labelKey: 'name', valueKey: 'code' }, addDefault: true }"
    />
  </FyConfigProvider>
  <div class="fy-demo-status">
    <span>当前语言：<b>{{ isEn ? 'English' : '中文' }}</b></span>
    <span>切换后 placeholder / 「全部」文案随之变化，组件内零硬编码</span>
  </div>
</template>
