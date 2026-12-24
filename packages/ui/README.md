# @fuyao-plus/ui

基于 Vue 3 + Element Plus 的业务组件库。主题色跟随宿主、内置国际化。

## 安装

```bash
pnpm add @fuyao-plus/ui element-plus vue
```

## 快速开始

```ts
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import FuyaoUI from '@fuyao-plus/ui'
import '@fuyao-plus/ui/style.css'
import App from './App.vue'

createApp(App).use(ElementPlus).use(FuyaoUI).mount('#app')
```

## 国际化

```vue
<script setup lang="ts">
import { FyConfigProvider } from '@fuyao-plus/ui'
import en from '@fuyao-plus/ui/locale/en'
</script>

<template>
  <FyConfigProvider :locale="en">
    <FyButton loading>提交</FyButton>
  </FyConfigProvider>
</template>
```

也可用 `useFyLocale()` 在任意组件内取词：

```ts
import { useFyLocale } from '@fuyao-plus/ui'
const { t } = useFyLocale()
t('fy.select.placeholder') // 'Please select'（在 en Provider 下）
```

## 主题定制

库内组件只引用 `--fy-*` 变量，其默认值回落 `--el-*`。宿主设置 Element Plus 主色即可让库自动跟随：

```css
:root {
  --el-color-primary: #07c160; /* 库自动跟随 */
  /* 或更细粒度直接覆盖库 token： */
  --fy-color-primary: #07c160;
}
```

## 组件

| 组件 | 说明 |
| :--- | :--- |
| `FyButton` | 示例组件（后续迁移 FySelect 等） |
| `FyConfigProvider` | 全局 locale 注入 |
