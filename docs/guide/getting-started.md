# 快速开始

## 安装

```bash
pnpm add @fuyao-plus/ui element-plus vue
```

## 全局注册

```ts
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import FuyaoUI from '@fuyao-plus/ui'
import '@fuyao-plus/ui/style.css'
import App from './App.vue'

createApp(App).use(ElementPlus).use(FuyaoUI).mount('#app')
```

## 按需引入

```ts
import { FyButton, FyConfigProvider, en } from '@fuyao-plus/ui'
```

## 国际化

用 `FyConfigProvider` 包裹应用（或局部）设置语言，语言包可从子路径按需引入：

```vue
<script setup lang="ts">
import { FyConfigProvider } from '@fuyao-plus/ui'
import en from '@fuyao-plus/ui/locale/en'
</script>

<template>
  <FyConfigProvider :locale="en">
    <App />
  </FyConfigProvider>
</template>
```

组件内取词：

```ts
import { useFyLocale } from '@fuyao-plus/ui'
const { t } = useFyLocale()
t('fy.select.placeholder')
```

## 主题定制

库内组件只引用 `--fy-*` 变量，其默认值回落到 Element Plus 标准变量 `--el-*`：

```css
:root {
  /* 方式一：设置宿主 EP 主色，库自动跟随 */
  --el-color-primary: #07c160;

  /* 方式二：直接覆盖库 token 做更细控制 */
  --fy-color-primary: #07c160;
}
```

运行时修改这些 CSS 变量即可换肤 / 暗黑，无需重新构建库。
