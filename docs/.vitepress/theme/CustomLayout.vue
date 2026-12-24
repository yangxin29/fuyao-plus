<script setup lang="ts">
import DefaultTheme from 'vitepress/theme'

const { Layout } = DefaultTheme
</script>

<template>
  <Layout>
    <!-- 顶栏版本徽章 -->
    <template #nav-bar-content-after>
      <a class="fy-ver" href="https://www.npmjs.com/package/@fuyao-plus/ui" target="_blank" rel="noreferrer">
        v0.0.0
      </a>
    </template>
  </Layout>
</template>
