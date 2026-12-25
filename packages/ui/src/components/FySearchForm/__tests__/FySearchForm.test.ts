import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import ElementPlus, { ElButton, ElFormItem, ElInput, ElCol } from 'element-plus'
import FySearchForm from '../FySearchForm.vue'
import { addFormComponent, removeFormComponent } from '../componentMap'
import type { FySearchField } from '../types'

async function flush(): Promise<void> {
  for (let i = 0; i < 12; i++) await Promise.resolve()
  await nextTick()
}

function mountForm(props: Record<string, unknown>, slots: Record<string, unknown> = {}) {
  return mount(FySearchForm, {
    props: props as never,
    slots: slots as never,
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  })
}

/** 取暴露方法（defineExpose） */
function api(w: ReturnType<typeof mountForm>) {
  return w.vm as unknown as {
    getFieldsValue: () => Record<string, any>
    setFieldsValue: (v: Record<string, any>) => void
    resetFields: () => void
    validate: () => Promise<boolean>
    submit: () => void
    toggleExpand: () => void
  }
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('FySearchForm', () => {
  it('按 schema 渲染表单项与栅格列（含操作列）', async () => {
    const fields: FySearchField[] = [
      { field: 'name', label: '名称', component: 'Input' },
      { field: 'age', label: '年龄', component: 'InputNumber' },
    ]
    const w = mountForm({ fields, baseColProps: { span: 12 } })
    await flush()
    // 2 字段 + 1 操作列
    expect(w.findAllComponents(ElFormItem)).toHaveLength(3)
    expect(w.findAllComponents(ElCol)).toHaveLength(3)
    expect(w.text()).toContain('名称')
    expect(w.text()).toContain('年龄')
  })

  it('component 通道：Input 绑定进模型并可 getFieldsValue', async () => {
    const fields: FySearchField[] = [{ field: 'kw', component: 'Input' }]
    const w = mountForm({ fields })
    await flush()
    const input = w.findComponent(ElInput)
    await input.setValue('hello')
    expect(api(w).getFieldsValue()).toMatchObject({ kw: 'hello' })
  })

  it('ifShow 响应式过滤：依赖字段变化后目标项显隐', async () => {
    const fields: FySearchField[] = [
      { field: 'type', component: 'Input' },
      { field: 'extra', label: '附加', component: 'Input', ifShow: (ctx) => ctx.model.type === '1' },
    ]
    const w = mountForm({ fields, baseColProps: { span: 24 }, collapsible: false })
    await flush()
    expect(w.text()).not.toContain('附加')
    api(w).setFieldsValue({ type: '1' })
    await flush()
    expect(w.text()).toContain('附加')
  })

  it('slot 通道：具名插槽渲染自定义控件，setValue 回写模型', async () => {
    const fields: FySearchField[] = [{ field: 'custom', label: '自定义', slot: 'mySlot' }]
    const w = mountForm(
      { fields },
      {
        mySlot: (scope: any) =>
          h('button', { class: 'slot-marker', onClick: () => scope.setValue('fromSlot') }, 'SLOT_TEXT'),
      },
    )
    await flush()
    expect(w.find('.slot-marker').exists()).toBe(true)
    expect(w.text()).toContain('SLOT_TEXT')
    await w.find('.slot-marker').trigger('click')
    await flush()
    expect(api(w).getFieldsValue().custom).toBe('fromSlot')
  })

  it('render 通道：函数式渲染控件', async () => {
    const fields: FySearchField[] = [
      { field: 'r', component: 'Slot', render: () => h('span', { class: 'render-marker' }, 'RENDERED') },
    ]
    const w = mountForm({ fields })
    await flush()
    expect(w.find('.render-marker').exists()).toBe(true)
    expect(w.text()).toContain('RENDERED')
  })

  it('折叠：默认只显示首行容量，点击展开显示全部', async () => {
    const fields: FySearchField[] = Array.from({ length: 6 }, (_, i) => ({
      field: `f${i}`,
      label: `字段${i}`,
      component: 'Input' as const,
    }))
    const w = mountForm({ fields, baseColProps: { span: 6 } }) // 折叠为操作区预留一格：24/6 - 1 = 3
    await flush()
    // 折叠：3 字段 + 操作列（查询/重置/展开与字段同行，展开不掉行）
    expect(w.findAllComponents(ElFormItem)).toHaveLength(4)
    expect(w.text()).not.toContain('字段3')
    expect(w.text()).not.toContain('字段5')
    const toggle = w.findAllComponents(ElButton).find((b) => b.text().includes('展开'))
    expect(toggle).toBeTruthy()
    await toggle!.trigger('click')
    await flush()
    // 展开：6 字段 + 操作列
    expect(w.findAllComponents(ElFormItem)).toHaveLength(7)
    expect(w.text()).toContain('字段5')
  })

  it('折叠切换抛 expand-change 事件', async () => {
    const fields: FySearchField[] = Array.from({ length: 6 }, (_, i) => ({ field: `f${i}`, component: 'Input' as const }))
    const w = mountForm({ fields, baseColProps: { span: 6 } })
    await flush()
    api(w).toggleExpand()
    await flush()
    expect(w.emitted('expand-change')?.at(-1)?.[0]).toBe(true)
  })

  it('fieldMapToTime：区间值拆成两个参数并删除原区间字段', async () => {
    const fields: FySearchField[] = [{ field: 'range', label: '日期', component: 'DatePicker' }]
    const w = mountForm({ fields, fieldMapToTime: [['range', ['startTime', 'endTime'], 'YYYY-MM-DD']] })
    await flush()
    const d1 = new Date(2026, 0, 2)
    const d2 = new Date(2026, 0, 9)
    api(w).setFieldsValue({ range: [d1, d2] })
    await flush()
    const values = api(w).getFieldsValue()
    expect(values).not.toHaveProperty('range')
    expect(values.startTime).toBe('2026-01-02')
    expect(values.endTime).toBe('2026-01-09')
  })

  it('addFormComponent 注册自定义控件后生效，removeFormComponent 可移除', async () => {
    addFormComponent('MyMark', {
      name: 'MyMark',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      setup: () => () => h('span', { class: 'my-mark' }, 'MY_MARK'),
    })
    const fields: FySearchField[] = [{ field: 'x', component: 'MyMark' }]
    const w = mountForm({ fields })
    await flush()
    expect(w.find('.my-mark').exists()).toBe(true)
    removeFormComponent('MyMark')
  })

  it('点击查询抛 search（携带最新值）', async () => {
    const fields: FySearchField[] = [{ field: 'kw', component: 'Input' }]
    const w = mountForm({ fields })
    await flush()
    await w.findComponent(ElInput).setValue('abc')
    const searchBtn = w.findAllComponents(ElButton).find((b) => b.text().includes('查询'))!
    await searchBtn.trigger('click')
    await flush()
    expect(w.emitted('search')?.at(-1)?.[0]).toMatchObject({ kw: 'abc' })
  })

  it('submit 依据 validate 结果决定是否抛 search（守卫逻辑）', async () => {
    // 说明：EP ElForm.validate 在 jsdom 下不执行规则（恒 resolve），无法直接测拦截。
    // 故本例以受控 validate 桩替换 ElForm，专测组件自身的「校验通过才 submit」接线。
    const validateStub = vi.fn()
    const FakeForm = {
      name: 'ElForm',
      inheritAttrs: false,
      setup(_props: unknown, { expose, slots }: any) {
        expose({ validate: validateStub, resetFields: () => {} })
        return () => h('form', slots.default?.())
      },
    }
    const fields: FySearchField[] = [{ field: 'kw', label: '关键字', component: 'Input', required: true }]
    const w = mount(FySearchForm, {
      props: { fields } as never,
      global: { plugins: [ElementPlus], stubs: { ElForm: FakeForm } },
      attachTo: document.body,
    })
    await flush()
    validateStub.mockRejectedValueOnce(new Error('invalid'))
    api(w).submit()
    await flush()
    expect(w.emitted('search')).toBeUndefined()
    validateStub.mockResolvedValueOnce(true)
    api(w).setFieldsValue({ kw: 'ok' })
    await flush()
    api(w).submit()
    await flush()
    expect(w.emitted('search')?.at(-1)?.[0]).toMatchObject({ kw: 'ok' })
  })

  it('点击重置抛 reset 并清空回默认值', async () => {
    const fields: FySearchField[] = [{ field: 'kw', component: 'Input', defaultValue: 'init' }]
    const w = mountForm({ fields })
    await flush()
    api(w).setFieldsValue({ kw: 'changed' })
    await flush()
    const resetBtn = w.findAllComponents(ElButton).find((b) => b.text().includes('重置'))!
    await resetBtn.trigger('click')
    await flush()
    expect(w.emitted('reset')).toBeTruthy()
    expect(api(w).getFieldsValue().kw).toBe('init')
  })

  it('modelValue 外部替换时同步进内部模型', async () => {
    const fields: FySearchField[] = [{ field: 'kw', component: 'Input' }]
    const w = mountForm({ fields, modelValue: { kw: 'a' } })
    await flush()
    expect(api(w).getFieldsValue().kw).toBe('a')
    await w.setProps({ modelValue: { kw: 'b' } })
    await flush()
    expect(api(w).getFieldsValue().kw).toBe('b')
  })

  it('showActionButtonGroup=false 隐藏按钮组', async () => {
    const fields: FySearchField[] = [{ field: 'kw', component: 'Input' }]
    const w = mountForm({ fields, showActionButtonGroup: false })
    await flush()
    expect(w.findAllComponents(ElButton)).toHaveLength(0)
    expect(w.findAllComponents(ElFormItem)).toHaveLength(1)
  })

  it('ifShow 隐藏字段不参与查询，且重置把隐藏/可见字段都回默认', async () => {
    const fields: FySearchField[] = [
      { field: 'type', component: 'Input', defaultValue: 'account' },
      { field: 'account', component: 'Input', defaultValue: 'a0', ifShow: (ctx) => ctx.model.type === 'account' },
      { field: 'mcc', component: 'Input', defaultValue: 'm0', ifShow: (ctx) => ctx.model.type === 'merchant' },
    ]
    const w = mountForm({ fields, collapsible: false })
    await flush()
    // 初始 type=account → mcc 隐藏，不下发
    let v = api(w).getFieldsValue()
    expect(v).toMatchObject({ type: 'account', account: 'a0' })
    expect(v).not.toHaveProperty('mcc')
    // 改值并切到 merchant → account 隐藏不下发、mcc 可见
    api(w).setFieldsValue({ account: 'aX', mcc: 'mX', type: 'merchant' })
    await flush()
    v = api(w).getFieldsValue()
    expect(v).not.toHaveProperty('account')
    expect(v.mcc).toBe('mX')
    // 重置 → 全部回初始；type 回 account，mcc 又隐藏
    api(w).resetFields()
    await flush()
    v = api(w).getFieldsValue()
    expect(v.type).toBe('account')
    expect(v.account).toBe('a0')
    expect(v).not.toHaveProperty('mcc')
    // 关键：隐藏的 mcc 也被重置回默认（EP resetFields 做不到，会残留 mX）
    api(w).setFieldsValue({ type: 'merchant' })
    await flush()
    expect(api(w).getFieldsValue().mcc).toBe('m0')
  })

  it('显式 collapsedCount 大于一行容量时不出展开按钮', async () => {
    const fields: FySearchField[] = Array.from({ length: 6 }, (_, i) => ({ field: `f${i}`, component: 'Input' as const }))
    const w = mountForm({ fields, baseColProps: { span: 6 }, collapsedCount: 10 })
    await flush()
    // 折叠态已显示全部（6 ≤ 10），不应有展开/收起按钮
    const toggle = w.findAllComponents(ElButton).find((b) => b.text().includes('展开') || b.text().includes('收起'))
    expect(toggle).toBeUndefined()
    expect(w.findAllComponents(ElFormItem)).toHaveLength(7) // 6 字段 + 操作列
  })
})
