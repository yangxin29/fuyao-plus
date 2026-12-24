<script setup lang="ts">
import { ref } from 'vue'

/**
 * Demo —— 文档演示卡片：顶部标题栏 + 交互示例标签 + 复制/全屏/查看代码。
 * 默认插槽放真实组件；code 传示例文件的 ?raw 源码。
 */
const props = defineProps<{ title?: string; desc?: string; code?: string }>()

const showCode = ref(false)
const fullscreen = ref(false)
const copied = ref(false)

async function copyCode() {
  if (!props.code) return
  try {
    await navigator.clipboard.writeText(props.code)
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  } catch {
    // 剪贴板不可用时忽略
  }
}
</script>

<template>
  <div class="fy-demo" :class="{ 'is-fullscreen': fullscreen }">
    <div class="fy-demo__head">
      <span class="fy-demo__tag">交互示例</span>
      <span v-if="title" class="fy-demo__title">{{ title }}</span>
      <div class="fy-demo__actions">
        <button class="fy-demo__btn" type="button" @click="showCode = !showCode">
          {{ showCode ? '收起代码' : '查看代码' }}
        </button>
        <button v-if="code" class="fy-demo__btn" type="button" @click="copyCode">
          {{ copied ? '已复制 ✓' : '复制代码' }}
        </button>
        <button class="fy-demo__btn" type="button" @click="fullscreen = !fullscreen">
          {{ fullscreen ? '退出全屏' : '全屏预览' }}
        </button>
      </div>
    </div>

    <p v-if="desc" class="fy-demo__desc"><slot name="desc">{{ desc }}</slot></p>
    <div class="fy-demo__canvas">
      <slot />
    </div>
    <pre
      v-if="showCode && code"
      class="fy-demo__code"
    ><code>{{ code }}</code></pre>
  </div>
</template>
