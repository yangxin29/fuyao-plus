import { mount } from '@vue/test-utils'
import ElementPlus, { ElMessageBox } from 'element-plus'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, reactive, h } from 'vue'
import { FyModal } from '../index'
import type { FyModalExpose } from '../types'

function mountModal(props: Record<string, unknown> = {}, slots: Record<string, string> = {}) {
  return mount(FyModal, {
    props: { appendToBody: false, ...props },
    slots: { default: '<div class="test-body">内容区</div>', ...slots },
    global: { plugins: [ElementPlus] },
  })
}

function btnByText(wrapper: ReturnType<typeof mountModal>, text: string) {
  return wrapper.findAll('button').find((b) => b.text().includes(text))
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('FyModal', () => {
  it('visible=false 时不渲染内容', () => {
    const wrapper = mountModal({ visible: false })
    expect(wrapper.find('.test-body').exists()).toBe(false)
  })

  it('命令式 open() 无需绑定 v-model 也能开窗', async () => {
    const wrapper = mountModal()
    await nextTick()
    expect(wrapper.find('.test-body').exists()).toBe(false)
    ;(wrapper.vm as unknown as FyModalExpose).open({ id: 1 })
    await nextTick()
    expect(wrapper.find('.test-body').exists()).toBe(true)
  })

  it('visible=true 渲染标题与内容，按钮文案取中文 locale', async () => {
    const wrapper = mountModal({ visible: true, title: '编辑用户' })
    await nextTick()
    expect(wrapper.find('.fy-modal-title').text()).toBe('编辑用户')
    expect(wrapper.find('.test-body').exists()).toBe(true)
    expect(btnByText(wrapper, '取消')).toBeTruthy()
    expect(btnByText(wrapper, '保存')).toBeTruthy()
  })

  it('点击保存 emit ok 并携带 done()，调用 done 关闭弹窗', async () => {
    const wrapper = mountModal({ visible: true })
    await nextTick()
    await btnByText(wrapper, '保存')!.trigger('click')
    const okEvents = wrapper.emitted('ok')
    expect(okEvents).toHaveLength(1)
    const done = okEvents![0][0] as () => void
    expect(typeof done).toBe('function')
    done()
    expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false])
  })

  it('未开启 dirty：点取消直接关闭并发 cancel', async () => {
    const confirmSpy = vi.spyOn(ElMessageBox, 'confirm')
    const wrapper = mountModal({ visible: true })
    await nextTick()
    await btnByText(wrapper, '取消')!.trigger('click')
    expect(confirmSpy).not.toHaveBeenCalled()
    expect(wrapper.emitted('cancel')).toHaveLength(1)
    expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false])
  })

  it('dirty 开启且未改动时，保存按钮被禁用', async () => {
    const form = reactive({ name: 'a' })
    const wrapper = mountModal({ visible: true, dirty: true, form, defaultForm: { name: 'a' } })
    await nextTick()
    expect(btnByText(wrapper, '保存')!.attributes('disabled')).toBeDefined()
  })

  it('dirty 开启且已改动时，保存按钮可用', async () => {
    const form = reactive<Record<string, unknown>>({ name: 'a' })
    const wrapper = mountModal({ visible: true, dirty: true, form, defaultForm: { name: 'a' } })
    await nextTick()
    form.name = 'b'
    await nextTick()
    expect(btnByText(wrapper, '保存')!.attributes('disabled')).toBeUndefined()
  })

  it('dirty 已改动 + 取消：弹二次确认，确认后关闭', async () => {
    const confirmSpy = vi.spyOn(ElMessageBox, 'confirm').mockResolvedValue({} as never)
    const form = reactive<Record<string, unknown>>({ name: 'a' })
    const wrapper = mountModal({ visible: true, dirty: true, form, defaultForm: { name: 'a' } })
    await nextTick()
    form.name = 'b'
    await nextTick()
    await btnByText(wrapper, '取消')!.trigger('click')
    await vi.waitFor(() => expect(confirmSpy).toHaveBeenCalledTimes(1))
    await vi.waitFor(() => expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false]))
  })

  it('dirty 已改动 + 取消：确认框点“取消”则留在弹窗，不关闭', async () => {
    vi.spyOn(ElMessageBox, 'confirm').mockRejectedValue('cancel')
    const form = reactive<Record<string, unknown>>({ name: 'a' })
    const wrapper = mountModal({ visible: true, dirty: true, form, defaultForm: { name: 'a' } })
    await nextTick()
    form.name = 'b'
    await nextTick()
    await btnByText(wrapper, '取消')!.trigger('click')
    await vi.waitFor(() => expect(form.name).toBe('b'))
    // 未触发关闭
    expect(wrapper.emitted('update:visible')).toBeUndefined()
  })

  it('beforeClose 返回 false 时阻止关闭', async () => {
    const beforeClose = vi.fn().mockResolvedValue(false)
    const wrapper = mountModal({ visible: true, beforeClose })
    await nextTick()
    await btnByText(wrapper, '取消')!.trigger('click')
    await vi.waitFor(() => expect(beforeClose).toHaveBeenCalled())
    expect(wrapper.emitted('update:visible')).toBeUndefined()
  })

  it('closeConfirm=false：dirty 已改动点取消也不弹确认，直接关闭', async () => {
    const confirmSpy = vi.spyOn(ElMessageBox, 'confirm')
    const form = reactive<Record<string, unknown>>({ name: 'a' })
    const wrapper = mountModal({ visible: true, dirty: true, form, defaultForm: { name: 'a' }, closeConfirm: false })
    await nextTick()
    form.name = 'b'
    await nextTick()
    await btnByText(wrapper, '取消')!.trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false]))
    expect(confirmSpy).not.toHaveBeenCalled()
  })

  it('closeConfirm 传对象：用自定义文案/图标调用确认框', async () => {
    const confirmSpy = vi.spyOn(ElMessageBox, 'confirm').mockResolvedValue({} as never)
    const form = reactive<Record<string, unknown>>({ name: 'a' })
    const wrapper = mountModal({
      visible: true,
      dirty: true,
      form,
      defaultForm: { name: 'a' },
      closeConfirm: { title: '注意', message: '要丢弃吗', okText: '丢弃', cancelText: '留下', type: 'info' },
    })
    await nextTick()
    form.name = 'b'
    await nextTick()
    await btnByText(wrapper, '取消')!.trigger('click')
    await vi.waitFor(() => expect(confirmSpy).toHaveBeenCalledTimes(1))
    expect(confirmSpy).toHaveBeenCalledWith(
      '要丢弃吗',
      '注意',
      expect.objectContaining({ type: 'info', confirmButtonText: '丢弃', cancelButtonText: '留下' }),
    )
  })

  it('size 预设映射到宽度', async () => {
    const wrapper = mountModal({ visible: true, size: 'small' })
    await nextTick()
    expect(wrapper.find('.el-dialog').attributes('style')).toContain('592px')
  })

  it('width 数值转 px 且优先于 size', async () => {
    const wrapper = mountModal({ visible: true, size: 'small', width: 800 })
    await nextTick()
    expect(wrapper.find('.el-dialog').attributes('style')).toContain('800px')
  })

  it('width 字符串透传', async () => {
    const wrapper = mountModal({ visible: true, width: '60%' })
    await nextTick()
    expect(wrapper.find('.el-dialog').attributes('style')).toContain('60%')
  })

  it('脏状态变化时 emit dirty-change', async () => {
    const form = reactive<Record<string, unknown>>({ name: 'a' })
    const wrapper = mountModal({ visible: true, dirty: true, form, defaultForm: { name: 'a' } })
    await nextTick()
    form.name = 'b'
    await nextTick()
    expect(wrapper.emitted('dirty-change')!.at(-1)).toEqual([true])
  })

  it('命令式 open(data) 将 data 透传进默认作用域插槽', async () => {
    const wrapper = mount(FyModal, {
      props: { appendToBody: false },
      slots: {
        default: (props: { data: unknown }) => h('div', { class: 'cmd-data' }, JSON.stringify(props.data)),
      },
      global: { plugins: [ElementPlus] },
    })
    await nextTick()
    ;(wrapper.vm as unknown as FyModalExpose).open({ id: 1 })
    await nextTick()
    expect(wrapper.find('.cmd-data').text()).toContain('"id":1')
  })

  it('showFooter=false 不渲染页脚按钮', async () => {
    const wrapper = mountModal({ visible: true, showFooter: false })
    await nextTick()
    expect(btnByText(wrapper, '保存')).toBeUndefined()
    expect(btnByText(wrapper, '取消')).toBeUndefined()
  })

  it('showCancelBtn=false 只隐藏取消按钮', async () => {
    const wrapper = mountModal({ visible: true, showCancelBtn: false })
    await nextTick()
    expect(btnByText(wrapper, '取消')).toBeUndefined()
    expect(btnByText(wrapper, '保存')).toBeTruthy()
  })

  it('beforeClose 返回 true 时放行关闭', async () => {
    const beforeClose = vi.fn().mockResolvedValue(true)
    const wrapper = mountModal({ visible: true, beforeClose })
    await nextTick()
    await btnByText(wrapper, '取消')!.trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('update:visible')!.at(-1)).toEqual([false]))
    expect(beforeClose).toHaveBeenCalled()
  })

  it('okButtonProps.disabled 不能覆盖脏检测的禁用（受控优先）', async () => {
    const form = reactive<Record<string, unknown>>({ name: 'a' })
    const wrapper = mountModal({
      visible: true,
      dirty: true,
      form,
      defaultForm: { name: 'a' },
      okButtonProps: { disabled: false },
    })
    await nextTick()
    expect(btnByText(wrapper, '保存')!.attributes('disabled')).toBeDefined()
  })
})
