# Fuyao UI

> 基于 Vue 3 + Element Plus 的企业级业务组件库与工具集。主题色跟随宿主项目（`--fy-*` 回落 `--el-*`），内置国际化（`FyConfigProvider`），零硬编码颜色与文案。

## 在线文档与演示

- 📖 **在线文档 / 组件手册**：<https://yangxin29.github.io/fuyao-plus/>
- 🚀 **快速上手**：<https://yangxin29.github.io/fuyao-plus/guide/getting-started.html>
- 🎛️ **FySelect 交互演示**（远程搜索 / 分页 / 表格 / 虚拟滚动 / 国际化）：<https://yangxin29.github.io/fuyao-plus/components/select.html>

- **包**：`@fuyao-plus/ui`（组件） · `@fuyao-plus/utils`（零框架依赖的纯函数工具）
- **仓库形态**：pnpm workspace 单仓多包，两个包各自独立版本、独立发布
- **License**：MIT

## 设计底座（两条铁律）

1. **主题跟宿主走**：库内一律使用 `--fy-*` 变量，其默认值回落到 Element Plus 标准变量（`--el-*`）。宿主只要设置 `--el-color-primary`，库自动跟随；也可显式覆盖 `--fy-*` 做更细控制；运行时改这些 CSS 变量即可换肤/暗黑，无需重新构建。
2. **国际化**：库自带 locale 契约（命名空间 `fy`）与默认语言包，通过 `<FyConfigProvider :locale>` 注入；组件内用 `useFyLocale().t('fy.xxx.*')` 取词，并保留 prop 直接传字符串覆盖的能力。宿主可注入自己的翻译（复用既有词表），库不写死任何中文。

## 目录结构

```
fuyao-plus/
├── packages/
│   ├── ui/          # @fuyao-plus/ui   Vue3 + Element Plus 组件
│   │   └── src/
│   │       ├── styles/tokens.css        # --fy-* 回落 --el-*
│   │       ├── locales/                 # zh-cn / en + FyConfigProvider + useFyLocale
│   │       └── components/FyButton/     # 示例组件（跑通整条链）
│   └── utils/       # @fuyao-plus/utils  纯 TS，零框架依赖
├── playground/      # 本地调试台（验证主题切换 + 语言切换）
├── docs/            # VitePress 文档站
└── .github/workflows/  # ci / release / pages
```

## 快速开始

```bash
pnpm install
pnpm build      # 构建两个包
pnpm test       # 运行测试
pnpm dev        # 启动 playground
pnpm docs:dev   # 启动文档站
```

## 使用示例

```ts
import { FyButton, FyConfigProvider } from '@fuyao-plus/ui'
import zhCn from '@fuyao-plus/ui/locale/zh-cn'
import '@fuyao-plus/ui/style.css'
```

```vue
<FyConfigProvider :locale="zhCn">
  <FyButton loading>提交</FyButton>
</FyConfigProvider>
```

## 本地开发命令

| 命令 | 说明 |
| :--- | :--- |
| `pnpm build` | 构建 `packages/*`（lib + `.d.ts`） |
| `pnpm typecheck` | 全包类型检查 |
| `pnpm test` | 运行单元测试 |
| `pnpm lint` / `pnpm lint:style` | ESLint / Stylelint |
| `pnpm dev` | playground 调试台 |
| `pnpm docs:dev` | VitePress 文档站 |

## License

[MIT](./LICENSE)
