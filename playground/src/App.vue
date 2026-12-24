<script setup lang="ts">
import { FyButton, FyConfigProvider, FySelect, en, zhCn } from '@fuyao-plus/ui'
import { formatMoney } from '@fuyao-plus/utils'
import { ref } from 'vue'

const locale = ref(zhCn)
const primary = ref('#07c160')

// FySelect 演示
const goods = ref<string | number>()
const staticOptions = [
  { name: '苹果', code: 1, stock: 0 },
  { name: '香蕉', code: 2, stock: 5 },
  { name: '橙子', code: 3, stock: 0 },
]
// 模拟远程接口：按 keyword 过滤 + 300ms 延迟
function mockApi(params: Record<string, unknown>) {
  const kw = String(params.keyword ?? '')
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(staticOptions.filter((i) => !kw || i.name.includes(kw)))
    }, 300)
  })
}

// 只改宿主的 --el-color-primary，库内 --fy-* 回落自动跟随 → 实时换肤
function setTheme(color: string) {
  primary.value = color
  document.documentElement.style.setProperty('--el-color-primary', color)
}
</script>

<template>
  <FyConfigProvider :locale="locale">
    <div class="page">
      <h2>Fuyao UI Playground</h2>

      <section>
        <h3>国际化（切换语言）</h3>
        <button @click="locale = zhCn">中文</button>
        <button @click="locale = en">English</button>
        <p class="row">
          <FyButton type="primary" loading />
          <FyButton type="primary" :label="locale === en ? 'Submit' : '提交'" />
        </p>
      </section>

      <section>
        <h3>主题跟随宿主（切换主色）</h3>
        <button @click="setTheme('#07c160')">绿色</button>
        <button @click="setTheme('#409eff')">蓝色</button>
        <button @click="setTheme('#f56c6c')">红色</button>
        <p>当前主色：{{ primary }}（观察上方 primary 按钮实时变色）</p>
      </section>

      <section>
        <h3>FySelect（跟随上方语言 / 主题）</h3>
        <p class="row">
          <FySelect
            v-model="goods"
            style="width: 220px"
            :options="staticOptions"
            :option="{ fieldMap: { labelKey: 'name', valueKey: 'code' }, addDefault: true }"
          />
          <FySelect
            v-model="goods"
            style="width: 220px"
            :option="{ api: mockApi, fieldMap: { labelKey: 'name', valueKey: 'code' }, searchKey: 'keyword' }"
          />
        </p>
        <p>选中值：{{ goods }}（切换语言看 placeholder / "全部" 文案变化）</p>
      </section>

      <section>
        <h3>@fuyao-plus/utils</h3>
        <p>{{ formatMoney(1234567.891, { symbol: '¥' }) }}</p>
      </section>
    </div>
  </FyConfigProvider>
</template>

<style scoped>
.page {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px;
  font-family: system-ui, sans-serif;
}
section {
  margin-bottom: 28px;
}
.row {
  display: flex;
  gap: 12px;
}
button {
  margin-right: 8px;
}
</style>
