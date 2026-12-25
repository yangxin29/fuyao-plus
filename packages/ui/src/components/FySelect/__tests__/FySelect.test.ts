import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ElementPlus, { ElSelect, ElSelectV2 } from 'element-plus'
import { nextTick } from 'vue'
import FySelect from '../FySelect.vue'
import type { FySelectProps } from '../types'

/** 挂载 FySelect,注入 Element Plus */
function mountFy(props: Partial<FySelectProps> = {}) {
  return mount(FySelect, {
    props: { modelValue: undefined, ...props } as FySelectProps,
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  })
}

/** 直接触发内部 el-select 的 update:model-value,绕开弹层 DOM 交互 */
function triggerSelect(wrapper: ReturnType<typeof mountFy>, val: unknown) {
  wrapper.findComponent(ElSelect).vm.$emit('update:model-value', val)
}

const staticOptions = [
  { name: '苹果', code: 1, stock: 0 },
  { name: '香蕉', code: 2, stock: 5 },
  { name: '橙子', code: 3, stock: 0 },
]

const nameCodeMap = { labelKey: 'name', valueKey: 'code' } as const

// el-select 弹层 teleport 到 body，attachTo: document.body 会跨用例残留，每个用例后清空
afterEach(() => {
  document.body.innerHTML = ''
})

describe('FySelect 组件层', () => {
  it('标准模式:选中后 emit update:modelValue / change / select-item(带原始 item)', () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap },
    })
    triggerSelect(wrapper, 2)
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([2])
    expect(wrapper.emitted('change')?.[0]).toEqual([2])
    const item = wrapper.emitted('select-item')?.[0]?.[0] as Record<string, unknown>
    expect(item).toMatchObject({ name: '香蕉', code: 2 })
  })

  it('字段映射 getValue:emit 的值能在 options 中定位到对应 item(验证 valueKey)', () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap },
    })
    triggerSelect(wrapper, 3)
    const item = wrapper.emitted('select-item')?.[0]?.[0] as Record<string, unknown>
    expect(item?.name).toBe('橙子')
  })

  it('嵌套字段映射:labelKey 支持数组多级路径取值', async () => {
    const wrapper = mountFy({
      options: [{ item: { title: '深层标题' }, id: 'a' }],
      option: { fieldMap: { labelKey: ['item', 'title'], valueKey: 'id' } },
    })
    // 打开下拉以渲染 el-option 文本
    await wrapper.find('.el-select').trigger('click')
    await nextTick()
    const labels = Array.from(document.querySelectorAll('.el-select-dropdown__item')).map(
      (el) => el.textContent?.trim(),
    )
    expect(labels.some((t) => t?.includes('深层标题'))).toBe(true)
  })

  it('addDefault:在最前面插入"全部"且可被选中', () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap, addDefault: true },
    })
    // 默认项 value 为 '',emit '' 应命中插入的"全部"
    triggerSelect(wrapper, '')
    const item = wrapper.emitted('select-item')?.[0]?.[0] as Record<string, unknown>
    expect(item?.name).toBe('全部')
  })

  it('addDefault 自定义 label/value', () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap, addDefault: { label: '不限', value: -1 } },
    })
    triggerSelect(wrapper, -1)
    const item = wrapper.emitted('select-item')?.[0]?.[0] as Record<string, unknown>
    expect(item?.name).toBe('不限')
  })

  it('disableFn 返回字符串作为禁用原因,禁用项渲染为 is-disabled', async () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap },
      disableFn: (i) => (Number(i.stock) === 0 ? '库存不足' : false),
    })
    await wrapper.find('.el-select').trigger('click')
    await nextTick()
    const disabledItems = Array.from(document.querySelectorAll('.el-select-dropdown__item')).filter(
      (el) => el.classList.contains('is-disabled'),
    )
    // 苹果(stock 0) 与 橙子(stock 0) 两个被禁用
    expect(disabledItems.length).toBe(2)
  })

  it('beforeUpdate 返回 false 时拦截,不 emit', () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap, beforeUpdate: () => false },
    })
    triggerSelect(wrapper, 1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('select-item')).toBeUndefined()
  })

  it('beforeUpdate 异步返回 true 时放行 emit（标准模式）', async () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap, beforeUpdate: async () => true },
    })
    triggerSelect(wrapper, 1)
    await vi.waitFor(() => expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([1]))
  })

  it('beforeUpdate 异步返回 false 时拦截，不 emit（标准模式）', async () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap, beforeUpdate: async () => false },
    })
    triggerSelect(wrapper, 1)
    await nextTick()
    await new Promise((r) => setTimeout(r))
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('select-item')).toBeUndefined()
  })

  it('relation:选中后按 mapping 回填 target', () => {
    const target: Record<string, unknown> = { form: { fruitName: '' } }
    const wrapper = mountFy({
      options: staticOptions,
      option: {
        fieldMap: nameCodeMap,
        relation: { mapping: { 'form.fruitName': 'name' }, target },
      },
    })
    triggerSelect(wrapper, 2)
    expect((target.form as Record<string, unknown>).fruitName).toBe('香蕉')
  })

  it('clear:单选 emit 空字符串,多选 emit 空数组', () => {
    const single = mountFy({ options: staticOptions, option: { fieldMap: nameCodeMap } })
    single.findComponent(ElSelect).vm.$emit('clear')
    expect(single.emitted('update:modelValue')?.[0]).toEqual([''])
    expect(single.emitted('clear')).toBeTruthy()

    const multi = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap },
      multiple: true,
    })
    multi.findComponent(ElSelect).vm.$emit('clear')
    expect(multi.emitted('update:modelValue')?.[0]).toEqual([[]])
  })

  it('远程模式:api 返回后填充,选中回填 emit', async () => {
    const api = vi.fn().mockResolvedValue([{ label: 'L1', value: 'v1' }])
    const wrapper = mountFy({ option: { api } })
    await vi.waitFor(() => expect(api).toHaveBeenCalledTimes(1))
    // list 已填充,emit 命中 item
    triggerSelect(wrapper, 'v1')
    const item = wrapper.emitted('select-item')?.[0]?.[0] as Record<string, unknown>
    expect(item?.label).toBe('L1')
  })

  it('table 模式:启用后渲染表头', async () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: {
        fieldMap: nameCodeMap,
        table: {
          enabled: true,
          columns: ['名称', '编码'],
          columnKeys: ['name', 'code'],
        },
      },
    })
    await wrapper.find('.el-select').trigger('click')
    await nextTick()
    const header = document.querySelector('.fy-select-table-header')
    expect(header).not.toBeNull()
    expect(header?.textContent).toContain('名称')
    expect(header?.textContent).toContain('编码')
  })

  it('table 模式:点击行触发 onOptionClick，emit 三件套并 await beforeUpdate', async () => {
    const beforeUpdate = vi.fn().mockResolvedValue(true)
    const wrapper = mountFy({
      options: staticOptions,
      option: {
        fieldMap: nameCodeMap,
        beforeUpdate,
        table: { enabled: true, columns: ['名称', '编码'], columnKeys: ['name', 'code'] },
      },
    })
    await wrapper.find('.el-select').trigger('click')
    await nextTick()
    const rows = Array.from(document.querySelectorAll('.fy-select-table-row'))
    expect(rows.length).toBe(3)
    ;(rows[1] as HTMLElement).click()
    await vi.waitFor(() => expect(beforeUpdate).toHaveBeenCalled())
    await vi.waitFor(() => expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([2]))
    const item = wrapper.emitted('select-item')?.[0]?.[0] as Record<string, unknown>
    expect(item?.name).toBe('香蕉')
  })

  it('虚拟模式:渲染 el-select-v2 并按字段映射 options', () => {
    const wrapper = mountFy({
      options: staticOptions,
      option: { fieldMap: nameCodeMap },
      virtual: true,
    })
    const v2 = wrapper.findComponent(ElSelectV2)
    expect(v2.exists()).toBe(true)
    const opts = v2.props('options') as Array<{ label: string; value: unknown }>
    expect(opts.map((o) => o.value)).toEqual([1, 2, 3])
    expect(opts.map((o) => o.label)).toEqual(['苹果', '香蕉', '橙子'])
  })

  it('labelMerge:labelMergeKeys 多字段拼接显示', async () => {
    const wrapper = mountFy({
      options: [{ code: 1, surname: '张', name: '三' }],
      option: {
        fieldMap: { labelKey: 'name', valueKey: 'code', labelMergeKeys: ['surname', 'name'], labelMergeSeparator: '/' },
      },
    })
    await wrapper.find('.el-select').trigger('click')
    await nextTick()
    const labels = Array.from(document.querySelectorAll('.el-select-dropdown__item')).map(
      (el) => el.textContent?.trim(),
    )
    expect(labels.some((t) => t?.includes('张/三'))).toBe(true)
  })

  it('加载态守卫:无数据时 el-select loading=true，有数据后为 false', async () => {
    let resolveApi: (v: unknown[]) => void = () => {}
    const api = vi.fn(() => new Promise<unknown[]>((r) => { resolveApi = r }))
    const wrapper = mountFy({ option: { api } })
    await vi.waitFor(() => expect(api).toHaveBeenCalledTimes(1))
    expect(wrapper.findComponent(ElSelect).props('loading')).toBe(true)
    resolveApi([{ label: 'L', value: 'v' }])
    await vi.waitFor(() => expect(wrapper.findComponent(ElSelect).props('loading')).toBe(false))
  })
})
