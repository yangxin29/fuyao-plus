# Button 按钮

`@fuyao-plus/ui` 的示例组件，用于演示「主题跟随 + 国际化」两条底座。

## 基础用法

```vue
<script setup lang="ts">
import { FyButton } from '@fuyao-plus/ui'
</script>

<template>
  <FyButton type="primary" label="提交" />
  <FyButton type="primary" loading />
</template>
```

## Props

| 参数 | 说明 | 类型 | 默认值 |
| :--- | :--- | :--- | :--- |
| `type` | 按钮类型 | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger' \| 'info' \| 'text'` | `'default'` |
| `size` | 尺寸 | `'large' \| 'default' \| 'small'` | `'default'` |
| `loading` | 加载中；为 `true` 时文案取 `fy.button.loading` | `boolean` | `false` |
| `disabled` | 禁用 | `boolean` | `false` |
| `label` | 无默认插槽时的兜底文案 | `string` | `''` |

## Events

| 事件 | 说明 | 参数 |
| :--- | :--- | :--- |
| `click` | 点击 | `MouseEvent` |

## 国际化

`loading` 态文案来自 locale（`fy.button.loading`），切换 `FyConfigProvider` 的 `locale` 即改变该文案，组件内无任何硬编码中文。
