<script setup lang="ts">
import { computed, ref } from 'vue'

/**
 * ApiTable —— 本节 API 速查表：带关键字过滤，紧贴 demo 展示相关配置项。
 */
const props = defineProps<{
  rows: { name: string; type?: string; def?: string; desc: string }[]
  title?: string
}>()

const q = ref('')
const filtered = computed(() => {
  const kw = q.value.trim().toLowerCase()
  if (!kw) return props.rows
  return props.rows.filter(
    (r) =>
      r.name.toLowerCase().includes(kw) ||
      r.desc.toLowerCase().includes(kw) ||
      (r.type ?? '').toLowerCase().includes(kw),
  )
})
</script>

<template>
  <div class="fy-api">
    <div class="fy-api__bar">
      <span class="fy-api__title">{{ title || '本节 API 速查' }}</span>
      <span class="fy-api__count">{{ filtered.length }} 项</span>
      <input
        v-model="q"
        class="fy-api__filter"
        type="text"
        placeholder="过滤属性 / 说明…"
      />
    </div>
    <table class="fy-api__table">
      <thead>
        <tr>
          <th>属性 / 方法</th>
          <th>类型</th>
          <th>默认值</th>
          <th>说明</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="r in filtered" :key="r.name">
          <td><code>{{ r.name }}</code></td>
          <td><code>{{ r.type || '—' }}</code></td>
          <td>{{ r.def || '—' }}</td>
          <td>{{ r.desc }}</td>
        </tr>
        <tr v-if="!filtered.length">
          <td colspan="4" class="fy-api__empty">无匹配项</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
