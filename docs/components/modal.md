# Modal 弹窗

`FyModal` 在 `el-dialog` 之上封装了尺寸预设、统一页脚、内容 loading、关闭前拦截、**脏数据检测 + 关闭二次确认**、**可配置分割线**等能力。主题跟随宿主、缺省文案走内置国际化。

> 依赖 Element Plus 的 `el-dialog`，宿主项目需已引入 Element Plus 样式。每个示例都可直接操作，点右上角「查看代码 / 复制代码 / 全屏预览」。

<script setup>
import Dirty from '../examples/modal/Dirty.vue'
import DirtySrc from '../examples/modal/Dirty.vue?raw'
import Divider from '../examples/modal/Divider.vue'
import DividerSrc from '../examples/modal/Divider.vue?raw'
import Imperative from '../examples/modal/Imperative.vue'
import ImperativeSrc from '../examples/modal/Imperative.vue?raw'

const dirtyApi = [
  { name: 'dirty', type: 'boolean', desc: '开启脏数据检测' },
  { name: 'form', type: 'Record<string, unknown>', desc: '正在编辑的表单对象' },
  { name: 'default-form', type: 'Record<string, unknown>', desc: '干净基准快照，与 form 深比较得出是否改动' },
  { name: 'disable-ok-when-pristine', type: 'boolean', def: 'true', desc: '未改动时禁用「保存」按钮' },
  { name: 'close-confirm', type: "false | { title, message, okText, cancelText, type }", desc: '自定义关闭二次确认的文案/图标；传 false 则不弹确认' },
  { name: '@dirty-change', type: '(isDirty) => void', desc: '脏状态变化回调' },
  { name: '@ok', type: '(done) => void', desc: '点击保存；done() 在保存成功后关窗' },
]
const dividerApi = [
  { name: 'size', type: "'mini' | 'small' | 'medium' | 'large'", def: 'small', desc: '预设宽度档位' },
  { name: 'width', type: 'string | number', desc: '显式宽度，优先级高于 size' },
  { name: 'header-bordered', type: 'boolean', def: 'true', desc: '表头底部分割线' },
  { name: 'footer-bordered', type: "boolean | 'auto'", def: 'auto', desc: '页脚顶线：常驻 / 隐藏 / 内容滚动后浮现' },
]
const imperativeApi = [
  { name: 'open(data?)', type: '暴露方法', desc: '通过 ref 调用，打开弹窗并携带数据' },
  { name: 'close()', type: '暴露方法', desc: '关闭弹窗' },
  { name: '#default', type: '作用域插槽', desc: "以 { data } 接收 open() 传入的数据" },
]
</script>

## 脏数据检测

开启 `dirty` 后传入 `form` 与 `default-form`，组件对二者做深比较得出是否改动：未改动时「保存」按钮禁用；有改动时点右上角 × 或「取消」会弹出二次确认，避免误关丢失编辑。推荐配合 `useFyModalForm` 使用，`fill()` 在数据到手时才定基准，异步回填不会被误判为脏。

确认框的标题/正文/按钮/图标默认取内置 locale（`fy.modal.closeConfirm*`），可通过 `close-confirm` 对象逐字段覆盖；传 `close-confirm="false"` 则彻底关闭该确认（仅保留 `before-close` 拦截）。

`close-confirm` 各字段（均可选，不传的字段自动回落内置 locale）：

| 字段 | 说明 | 类型 | 默认值 |
| :--- | :--- | :--- | :--- |
| `title` | 确认框标题 | `string` | locale（“温馨提示”） |
| `message` | 确认框正文 | `string` | locale |
| `okText` | 确认按钮文案（语义为“关闭并放弃改动”，**不会保存**） | `string` | locale（“仍然关闭”） |
| `cancelText` | 取消按钮文案（语义为“留在弹窗继续编辑”） | `string` | locale（“继续编辑”） |
| `type` | 确认框左上角的提示图标类型（属 `ElMessageBox` 的选项，与 el-dialog 无关） | `'success' \| 'warning' \| 'info' \| 'error'` | `'warning'` |

<Demo title="表单脏检测 + 关闭二次确认" :code="DirtySrc"><Dirty /></Demo>
<ApiTable :rows="dirtyApi" />

## 尺寸与可配置分割线

`size` 提供四档预设宽度，`width` 可显式覆盖。分割线独立可配：`header-bordered` 控制表头底线，`footer-bordered` 支持 `true`（常驻）/ `false`（隐藏）/ `auto`（内容滚动后才浮现），适配从简洁表单到长内容审阅的各种场景。

<Demo title="尺寸 + 分割线策略" :code="DividerSrc"><Divider /></Demo>
<ApiTable :rows="dividerApi" />

## 命令式 open(data)

除了 `v-model:visible` 声明式控制，也可拿到实例调用 `open(data)` 一步开窗并携带数据；内容通过默认作用域插槽的 `data` 接收。适合表格行「编辑」按钮直接传整行的场景。

<Demo title="ref.open(data) 传数据" :code="ImperativeSrc"><Imperative /></Demo>
<ApiTable :rows="imperativeApi" />

## 完整 Props

| 参数 | 说明 | 类型 | 默认值 |
| :--- | :--- | :--- | :--- |
| `v-model:visible` | 显隐 | `boolean` | `false` |
| `title` | 标题 | `string` | — |
| `size` | 预设尺寸档位 | `'mini' \| 'small' \| 'medium' \| 'large'` | `'small'` |
| `width` | 显式宽度（px 数值或带单位字符串），优先于 `size` | `string \| number` | — |
| `top` | 距顶距离 | `string` | `'15vh'` |
| `ok-text` / `cancel-text` | 页脚按钮文案，缺省取 locale | `string` | locale |
| `show-footer` | 是否显示页脚 | `boolean` | `true` |
| `show-ok-btn` / `show-cancel-btn` | 是否显示对应按钮 | `boolean` | `true` |
| `confirm-loading` / `cancel-loading` | 对应按钮 loading | `boolean` | `false` |
| `ok-button-props` / `cancel-button-props` | 透传给按钮的额外 Element Plus props | `Partial<ElButtonProps>` | — |
| `loading` | 内容区 loading 遮罩 | `boolean` | `false` |
| `loading-tip` | loading 提示文案 | `string` | — |
| `before-close` | 关闭前异步拦截，返回 `false` 阻止关闭 | `() => boolean \| Promise<boolean>` | — |
| `fullscreen` | 全屏 | `boolean` | `false` |
| `dirty` | 开启脏数据检测 | `boolean` | `false` |
| `form` / `default-form` | 编辑对象 / 干净基准快照 | `Record<string, unknown>` | — |
| `dirty-ignore-keys` | 深比较忽略字段（任意层级按 key 匹配） | `string[]` | `[]` |
| `dirty-strict-keys` | `false` ↔ 空 也算改动的字段 | `string[]` | `[]` |
| `disable-ok-when-pristine` | 开启 `dirty` 时未改动是否禁用「保存」 | `boolean` | `true` |
| `close-confirm` | 关闭二次确认的文案/图标覆盖；传 `false` 则不弹确认 | `false \| { title?, message?, okText?, cancelText?, type? }` | 取 locale |
| `header-bordered` | 表头底部分割线 | `boolean` | `true` |
| `footer-bordered` | 页脚顶线策略 | `boolean \| 'auto'` | `'auto'` |
| `append-to-body` | 透传 el-dialog（已给默认值） | `boolean` | `true` |
| `close-on-click-modal` | 点击遮罩关闭 | `boolean` | `false` |
| `destroy-on-close` | 关闭即销毁内容 | `boolean` | `true` |
| `draggable` | 可拖拽 | `boolean` | `true` |

## Events

| 事件 | 说明 | 参数 |
| :--- | :--- | :--- |
| `update:visible` | 显隐变化 | `visible: boolean` |
| `ok` | 点击保存；调用 `done()` 关窗 | `done: () => void` |
| `cancel` | 点击取消（通过脏检测后） | — |
| `open` / `opened` / `closed` | 开窗动画开始 / 结束 / 关窗动画结束 | — |
| `dirty-change` | 脏状态变化 | `isDirty: boolean` |

## Slots

| 插槽 | 说明 |
| :--- | :--- |
| `default` | 弹窗内容；作用域参数 `{ data }` 为 `open(data)` 传入的数据 |
| `titleToolbar` | 标题右侧工具区（如帮助图标） |
| `footer` | 自定义页脚，覆盖默认按钮组 |

## 组合式 API

| 名称 | 说明 |
| :--- | :--- |
| `useFyModalForm(initial)` | 返回 `{ form, defaultForm, fill, reset }`；`fill(data)` 回填并定基准，`reset()` 手动重置基准（保存成功后调用） |
| `isDirtyValue(current, origin, options?)` | 纯函数脏比较内核，内置空值等价、数字↔字符串归一、`false`≈空豁免三条防误判规则，可按 `ignoreKeys` / `strictKeys` 微调 |

## 透传 el-dialog 属性

`FyModal` 的根节点即 `el-dialog` 且未关闭 `inheritAttrs`，因此**未在上方 Props 中声明的 el-dialog 属性/事件会自动透传**，例如 `align-center`、`overflow`、`show-close`、`close-icon`、`lock-scroll`、`modal-class`，以及 `@close`、`@resize`、`@scroll` 等，可直接写在 `<FyModal>` 上生效。

三点注意：

1. **已被 FyModal 接管的属性请走对应 prop，裸传不生效**（显式绑定优先于透传）：`visible / width / top / append-to-body / close-on-click-modal / destroy-on-close / draggable / fullscreen / before-close`。
2. `@open / @opened / @closed` 由 FyModal 拦截后重新 emit，照常可收到。
3. 透传的属性**不在 `FyModalProps` 类型内，没有 TS 类型与自动补全**，属于“逃生舱”而非稳定契约；需要长期依赖的能力建议提为显式 prop。

## 主题与国际化

- **主题**：分割线等颜色走 `--fy-modal-divider` 等设计 Token，默认回落 `--el-*`，因此跟随宿主 Element Plus 主题，无需重新构建。
- **国际化**：「保存」「取消」及关闭二次确认的标题/正文均来自 locale（`fy.modal.*`）。外层用 `<FyConfigProvider :locale>` 切换语言即生效，组件内零硬编码文案。
