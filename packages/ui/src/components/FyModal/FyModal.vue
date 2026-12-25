<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElButton, ElDialog, ElMessageBox } from 'element-plus'
import { isDirtyValue } from './useDirty'
import { useFyLocale } from '../../locales'
import type { FyModalExpose, FyModalProps, FyModalSize } from './types'

/**
 * FyModal —— 增强型业务弹窗
 * 在 el-dialog 之上提供：尺寸预设、统一页脚按钮、内容 loading、
 * 关闭前拦截、脏数据检测 + 关闭二次确认、可配置分割线。
 * 主题跟随宿主（--fy-* → --el-*），文案走库内 i18n。
 */
const props = withDefaults(defineProps<FyModalProps>(), {
  visible: false,
  size: 'small',
  showFooter: true,
  showOkBtn: true,
  showCancelBtn: true,
  confirmLoading: false,
  cancelLoading: false,
  loading: false,
  dirty: false,
  disableOkWhenPristine: true,
  // 显式默认 undefined：避免含布尔字面量的类型被 Vue 编译成 Boolean prop 后，缺省时被强转为 false
  closeConfirm: undefined,
  headerBordered: true,
  footerBordered: 'auto',
  appendToBody: true,
  closeOnClickModal: false,
  destroyOnClose: true,
  draggable: true,
})

const emit = defineEmits<{
  'update:visible': [visible: boolean]
  ok: [done: () => void]
  cancel: []
  open: []
  opened: []
  closed: []
  'dirty-change': [isDirty: boolean]
}>()

const { t } = useFyLocale()

// ---- 尺寸 → 宽度 ----
const sizeWidthMap: Record<FyModalSize, string> = {
  mini: '448px',
  small: '592px',
  medium: '876px',
  large: '1100px',
}
const resolvedWidth = computed(() => {
  if (props.width != null) {
    return typeof props.width === 'number' ? `${props.width}px` : props.width
  }
  return sizeWidthMap[props.size ?? 'small']
})

// ---- 脏数据检测（数据驱动，无需 watch 手动维护） ----
const isDirty = computed(() => {
  if (!props.dirty) return false
  return isDirtyValue(props.form, props.defaultForm, {
    ignoreKeys: props.dirtyIgnoreKeys,
    strictKeys: props.dirtyStrictKeys,
  })
})
watch(isDirty, (v) => emit('dirty-change', v))

// 开启 dirty 且未改动时禁用"保存"（对齐参考实现的招牌交互）
const okDisabled = computed(
  () =>
    !!props.okButtonProps?.disabled ||
    (!!props.dirty && !!props.disableOkWhenPristine && !isDirty.value),
)

// ---- 内容滚动 → 页脚 auto 分割线 ----
const bodyRef = ref<HTMLElement>()
const isScrolled = ref(false)
function onBodyScroll() {
  const el = bodyRef.value
  isScrolled.value = !!el && el.scrollTop > 0
}

const rootClass = computed(() => ({
  'is-header-bordered': props.headerBordered,
  'is-footer-bordered': props.footerBordered === true,
  'is-footer-auto': props.footerBordered === 'auto',
  'is-scroll': isScrolled.value,
}))

// ---- 命令式：open(data) / close()，数据通过作用域插槽下发 ----
// 说明：Vue3 中插槽内容的 inject 解析的是「插槽宿主组件」的实例链，而非渲染
// <slot/> 的本组件，故不用 provide/inject 传数据，改用可靠的 scoped slot。
const innerData = ref<unknown>(undefined)
// 内部可见态：既跟随父组件 v-model:visible，也让 ref.open()/close() 在未绑 v-model 时独立生效
const innerVisible = ref(props.visible)
watch(
  () => props.visible,
  (v) => {
    innerVisible.value = v
  },
)
function close(): void {
  innerVisible.value = false
  emit('update:visible', false)
}
function open(data?: unknown): void {
  if (data !== undefined) innerData.value = data
  innerVisible.value = true
  emit('update:visible', true)
}
defineExpose<FyModalExpose>({ open, close })

// ---- 关闭流程：beforeClose 拦截 → 脏检测二次确认 → 真正关闭 ----
async function guardedClose(proceed: () => void): Promise<void> {
  if (props.beforeClose) {
    const pass = await props.beforeClose()
    if (!pass) return
  }
  if (props.dirty && isDirty.value && props.closeConfirm !== false) {
    const cc = props.closeConfirm ?? {}
    try {
      await ElMessageBox.confirm(
        cc.message ?? t('fy.modal.closeConfirmMessage'),
        cc.title ?? t('fy.modal.closeConfirmTitle'),
        {
          type: cc.type ?? 'warning',
          // 默认文案走库内 i18n，与标题/正文同源，随 FyConfigProvider 切换（不依赖宿主 Element Plus locale）
          confirmButtonText: cc.okText ?? t('fy.modal.closeConfirmOk'),
          cancelButtonText: cc.cancelText ?? t('fy.modal.closeConfirmCancel'),
        },
      )
    } catch {
      return // 用户选择留在弹窗
    }
  }
  proceed()
}

function onBeforeClose(done: () => void): void {
  guardedClose(done)
}
function onCancel(): void {
  guardedClose(() => {
    emit('cancel')
    close()
  })
}
function onOk(): void {
  emit('ok', close)
}
function onModelValue(v: boolean): void {
  innerVisible.value = v
  emit('update:visible', v)
}
function onOpen(): void {
  isScrolled.value = false
  emit('open')
}
function onClosed(): void {
  isScrolled.value = false
  emit('closed')
}
</script>

<template>
  <el-dialog
    class="fy-modal"
    :class="rootClass"
    :model-value="innerVisible"
    :width="resolvedWidth"
    :top="props.top ?? '15vh'"
    :append-to-body="props.appendToBody"
    :close-on-click-modal="props.closeOnClickModal"
    :destroy-on-close="props.destroyOnClose"
    :draggable="props.draggable"
    :fullscreen="props.fullscreen"
    :before-close="onBeforeClose"
    @update:model-value="onModelValue"
    @open="onOpen"
    @opened="emit('opened')"
    @closed="onClosed"
  >
    <template #header>
      <div class="fy-modal-header">
        <span class="fy-modal-title">{{ props.title }}</span>
        <span class="fy-modal-title-toolbar">
          <slot name="titleToolbar" />
        </span>
      </div>
    </template>

    <div
      ref="bodyRef"
      v-loading="props.loading"
      class="fy-modal-body"
      :element-loading-text="props.loadingTip ?? t('fy.common.loading')"
      @scroll="onBodyScroll"
    >
      <slot :data="innerData" />
    </div>

    <template v-if="props.showFooter || $slots.footer" #footer>
      <slot name="footer">
        <div class="fy-modal-footer">
          <el-button
            v-if="props.showCancelBtn"
            v-bind="props.cancelButtonProps"
            :loading="props.cancelLoading"
            @click="onCancel"
          >
            {{ props.cancelText ?? t('fy.modal.cancel') }}
          </el-button>
          <el-button
            v-if="props.showOkBtn"
            type="primary"
            v-bind="props.okButtonProps"
            :loading="props.confirmLoading"
            :disabled="okDisabled"
            @click="onOk"
          >
            {{ props.okText ?? t('fy.modal.ok') }}
          </el-button>
        </div>
      </slot>
    </template>
  </el-dialog>
</template>

<!-- append-to-body 使内容脱离 scoped 作用域，需全局样式（参照 FySelect popper 做法） -->
<style lang="scss">
.fy-modal {
  padding: 0;
  border-radius: var(--fy-modal-radius);

  .el-dialog__header {
    padding: 10px 24px;
    margin: 0;
    border-bottom: 1px solid transparent;
  }

  .fy-modal-header {
    display: flex;
    align-items: center;
  }

  .fy-modal-title {
    font-size: 14px;
    font-weight: 500;
    color: var(--fy-text-primary);
  }

  .fy-modal-title-toolbar {
    display: inline-flex;
    align-items: center;
    margin-left: auto;
  }

  .el-dialog__body {
    padding: 0;
  }

  .fy-modal-body {
    padding: 20px 24px;
    max-height: var(--fy-modal-body-max-height);
    overflow: auto;
  }

  .el-dialog__footer {
    padding: 0;
    border-top: 1px solid transparent;
  }

  .fy-modal-footer {
    display: flex;
    gap: 12px;
    justify-content: flex-end;
    padding: 8px 24px 16px;
  }

  // 分割线：表头常驻线
  &.is-header-bordered .el-dialog__header {
    border-bottom-color: var(--fy-modal-divider);
  }

  // 分割线：页脚常驻线 / auto 滚动后浮现
  &.is-footer-bordered .el-dialog__footer,
  &.is-footer-auto.is-scroll .el-dialog__footer {
    border-top-color: var(--fy-modal-divider);
  }
}
</style>
