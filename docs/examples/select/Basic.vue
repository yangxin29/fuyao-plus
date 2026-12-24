<script setup lang="ts">
import { computed, ref } from 'vue'
import { FySelect } from '@fuyao-plus/ui'

const value = ref<number>()
const options = [
  { name: '麻婆豆腐', code: 101, category: '川菜' },
  { name: '宫保鸡丁', code: 102, category: '川菜' },
  { name: '红烧肉', code: 103, category: '家常菜' },
  { name: '清蒸鲈鱼', code: 104, category: '粤菜' },
  { name: '番茄牛腩', code: 105, category: '家常菜' },
]
const picked = computed(() => options.find((o) => o.code === value.value)?.name ?? '未选择')
</script>

<template>
  <FySelect
    v-model="value"
    style="width: 220px"
    :options="options"
    :option="{ fieldMap: { labelKey: 'name', valueKey: 'code' }, addDefault: true }"
  />
  <div class="fy-demo-status">
    <span>当前菜品：<b>{{ picked }}</b></span>
    <span>数据源：<b>{{ options.length }}</b> 项（含自动「全部」）</span>
  </div>
</template>
