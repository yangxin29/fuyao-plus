<script setup lang="ts">
import { FyConfigProvider, en, zhCn } from '@fuyao-plus/ui'
import { computed, ref } from 'vue'
import { demos } from './demos'

// ---- 全局：语言 / 主题（对所有 demo 生效） ----
const locale = ref(zhCn)
const primary = ref('#07c160')
const themes = [
  { color: '#07c160', name: '微信绿' },
  { color: '#409eff', name: '经典蓝' },
  { color: '#f56c6c', name: '热情红' },
  { color: '#7c5cff', name: '优雅紫' },
]
// 只改宿主的 --el-color-primary，库内 --fy-* 回落自动跟随 → 实时换肤
function setTheme(color: string) {
  primary.value = color
  document.documentElement.style.setProperty('--el-color-primary', color)
}

// ---- 导航（数据来自 demos 注册表，加组件无需改本文件） ----
const active = ref(demos[0].key)
const activeDemo = computed(() => demos.find(d => d.key === active.value) ?? demos[0])
</script>

<template>
  <FyConfigProvider :locale="locale">
    <div class="app">
      <!-- 左侧：组件导航 -->
      <aside class="aside">
        <div class="brand">
          <span class="brand__dot" />
          Fuyao UI
        </div>
        <nav class="nav">
          <div
            v-for="d in demos"
            :key="d.key"
            class="nav__item"
            :class="{ 'is-active': active === d.key }"
            @click="active = d.key"
          >
            {{ d.label }}
          </div>
        </nav>
        <div class="aside__foot">
          Vue 3 + Element Plus 业务组件库
        </div>
      </aside>

      <!-- 右侧：内容区 -->
      <main class="main">
        <header class="topbar">
          <h2 class="topbar__title">
            {{ activeDemo.label }}
          </h2>
          <div class="topbar__ctrl">
            <div class="seg">
              <button :class="{ 'is-on': locale === zhCn }" @click="locale = zhCn">
                中文
              </button>
              <button :class="{ 'is-on': locale === en }" @click="locale = en">
                English
              </button>
            </div>
            <div class="dots">
              <button
                v-for="t in themes"
                :key="t.color"
                class="dot"
                :class="{ 'is-on': primary === t.color }"
                :style="{ background: t.color }"
                :title="t.name"
                @click="setTheme(t.color)"
              />
            </div>
          </div>
        </header>

        <div class="content">
          <component :is="activeDemo.component" />
        </div>
      </main>
    </div>
  </FyConfigProvider>
</template>

<style scoped>
.app {
  display: flex;
  min-height: 100vh;
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: var(--fy-text-primary, #1f2329);
  background: var(--fy-bg-page, #f7f8fa);
}

/* 左侧导航 */
.aside {
  display: flex;
  flex-direction: column;
  width: 220px;
  flex-shrink: 0;
  background: var(--el-bg-color, #fff);
  border-right: 1px solid var(--fy-divider, #eceef1);
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 20px;
  font-size: 17px;
  font-weight: 700;
}
.brand__dot {
  width: 12px;
  height: 12px;
  border-radius: 4px;
  background: var(--el-color-primary);
}
.nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 12px;
}
.nav__item {
  padding: 10px 14px;
  font-size: 14px;
  color: var(--fy-text-secondary, #646a73);
  cursor: pointer;
  border-radius: 8px;
  transition: all 0.15s;
}
.nav__item:hover {
  color: var(--el-color-primary);
  background: var(--el-fill-color-light, #f5f7fa);
}
.nav__item.is-active {
  color: var(--el-color-primary);
  font-weight: 600;
  background: var(--el-color-primary-light-9, #ecf5ff);
}
.aside__foot {
  margin-top: auto;
  padding: 16px 20px;
  font-size: 12px;
  color: var(--fy-text-placeholder, #a8abb2);
}

/* 右侧内容 */
.main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 28px;
  background: var(--el-bg-color, #fff);
  border-bottom: 1px solid var(--fy-divider, #eceef1);
}
.topbar__title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}
.topbar__ctrl {
  display: flex;
  gap: 16px;
  align-items: center;
}
.seg {
  display: inline-flex;
  padding: 2px;
  background: var(--el-fill-color-light, #f2f3f5);
  border-radius: 8px;
}
.seg button {
  padding: 5px 12px;
  font-size: 13px;
  color: var(--fy-text-secondary, #646a73);
  cursor: pointer;
  background: none;
  border: none;
  border-radius: 6px;
}
.seg button.is-on {
  color: var(--el-color-primary);
  font-weight: 600;
  background: var(--el-bg-color, #fff);
  box-shadow: 0 1px 2px rgb(0 0 0 / 8%);
}
.dots {
  display: inline-flex;
  gap: 8px;
}
.dot {
  width: 20px;
  height: 20px;
  padding: 0;
  cursor: pointer;
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: 0 0 0 1px var(--fy-divider, #dcdfe6);
}
.dot.is-on {
  box-shadow: 0 0 0 2px var(--el-color-primary);
}
.content {
  max-width: 860px;
  padding: 24px 28px 48px;
}
</style>
