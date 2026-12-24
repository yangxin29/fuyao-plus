# @fuyao-plus/utils

零框架依赖的纯函数工具集。可被任意项目（含 Node 脚本、非 Vue 工程）使用，不引入 vue / element-plus。

## 安装

```bash
pnpm add @fuyao-plus/utils
```

## 使用

```ts
import { formatMoney } from '@fuyao-plus/utils'

formatMoney(1234.5, { symbol: '¥' }) // '¥1,234.50'
```

## API

| 函数 | 说明 |
| :--- | :--- |
| `formatMoney(value, options?)` | 金额格式化，支持符号 / 小数位 / 千分位 / 空值兜底 |
