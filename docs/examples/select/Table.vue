<script setup lang="ts">
import { computed, ref } from 'vue'
import { FySelect } from '@fuyao-plus/ui'

const value = ref<string>()
const rows = [
  { name: '麻婆豆腐', code: 'C101', category: '川菜', price: 28, stock: 120 },
  { name: '宫保鸡丁', code: 'C102', category: '川菜', price: 32, stock: 0 },
  { name: '清蒸鲈鱼', code: 'C104', category: '粤菜', price: 68, stock: 15 },
  { name: '红烧肉', code: 'C103', category: '家常菜', price: 45, stock: 0 },
  { name: '番茄牛腩', code: 'C105', category: '家常菜', price: 52, stock: 40 },
]
const picked = computed(() => rows.find((o) => o.code === value.value)?.name ?? '未选择')
</script>

<template>
  <FySelect
    v-model="value"
    style="width: 380px"
    :options="rows"
    :option="{
      fieldMap: { labelKey: 'name', valueKey: 'code' },
      table: {
        enabled: true,
        columns: ['菜名', '分类', '价格', '库存'],
        columnKeys: ['name', 'category', 'price', 'stock'],
        columnWidths: [110, 80, 60, 60],
      },
    }"
    :disable-fn="(row) => (Number(row.stock) === 0 ? '该菜品已售罄' : false)"
  />
  <div class="fy-demo-status">
    <span>已选：<b>{{ picked }}</b></span>
    <span>宫保鸡丁 / 红烧肉 库存为 0 → 禁用，hover 提示「该菜品已售罄」</span>
  </div>
</template>
