<script setup lang="ts">
/**
 * DemoCard —— playground 演示卡片外壳：标题 + 说明 + 内容插槽。
 * 各 demo 复用，避免卡片结构与样式在每个文件里重复。
 */
defineProps<{ title: string; desc?: string }>()
</script>

<template>
  <section class="card">
    <div class="card__head">
      <div class="card__title">
        {{ title }}
      </div>
      <div v-if="desc" class="card__desc">
        {{ desc }}
      </div>
    </div>
    <div class="card__body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.card {
  margin-bottom: 20px;
  overflow: hidden;
  background: var(--el-bg-color, #fff);
  border: 1px solid var(--fy-divider, #eceef1);
  border-radius: 12px;
  box-shadow: 0 1px 2px rgb(0 0 0 / 4%);
}
.card__head {
  padding: 16px 20px;
  border-bottom: 1px solid var(--fy-divider, #eceef1);
}
.card__title {
  font-size: 15px;
  font-weight: 600;
}
.card__desc {
  margin-top: 4px;
  font-size: 13px;
  color: var(--fy-text-secondary, #646a73);
}
.card__body {
  padding: 22px 20px;
}
</style>
