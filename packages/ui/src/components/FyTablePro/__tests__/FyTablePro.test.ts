import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import ElementPlus from 'element-plus'
import FyTablePro from '../FyTablePro.vue'
import FyTable from '../../FyTable/FyTable.vue'
import type { FySearchField } from '../../FySearchForm/types'
import type { FyTableColumn } from '../../FyTable/types'

async function flush(): Promise<void> {
  for (let i = 0; i < 15; i++) await Promise.resolve()
  await nextTick()
}

type AnyRec = Record<string, any>

function mountPro(props: AnyRec, slots: Record<string, unknown> = {}) {
  return mount(FyTablePro, {
    props: props as never,
    slots: slots as never,
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  })
}

function apiOf(w: ReturnType<typeof mountPro>) {
  return w.vm as unknown as {
    getFormActions: () => AnyRec
    getTableRef: () => AnyRec
    refresh: () => void
    getSelectedRows: () => AnyRec[]
    setFieldsValue: (v: AnyRec) => void
    resetForm: () => void
  }
}

afterEach(() => {
  document.body.innerHTML = ''
})

const cols: FyTableColumn[] = [{ prop: 'id', label: '单号' }]

describe('FyTablePro 接线接缝', () => {
  it('规则C：useSearchForm 时首屏只请求一次', async () => {
    const calls: AnyRec[] = []
    const api = (p: AnyRec): Promise<unknown> => {
      calls.push(p)
      return Promise.resolve({ list: [{ id: 1 }], total: 1 })
    }
    const fields: FySearchField[] = [{ field: 'kw', component: 'Input', defaultValue: 'x' }]
    mountPro({ columns: cols, api, fields })
    await flush()
    expect(calls).toHaveLength(1)
    expect(calls[0].kw).toBe('x')
    expect(calls[0].page).toBe(1)
  })

  it('规则A：search 传全新对象覆盖旧参数（旧 key 不残留）', async () => {
    const calls: AnyRec[] = []
    const api = (p: AnyRec): Promise<unknown> => {
      calls.push(p)
      return Promise.resolve({ list: [], total: 0 })
    }
    const fields: FySearchField[] = [
      { field: 'a', component: 'Input' },
      { field: 'b', component: 'Input' },
    ]
    const w = mountPro({ columns: cols, api, fields })
    await flush()
    const form = apiOf(w).getFormActions()
    form.setFieldsValue({ a: '1', b: '' })
    form.submit()
    await flush()
    expect(calls.at(-1)).toMatchObject({ a: '1' })
    // 改成只填 b：a 应被整体替换删掉（配合 filterEmpty 空值剔除）
    form.setFieldsValue({ a: '', b: '2' })
    form.submit()
    await flush()
    const last = calls.at(-1)!
    expect(last.b).toBe('2')
    expect(last).not.toHaveProperty('a')
  })

  it('规则D：空值不下发、保留 0 / false', async () => {
    const calls: AnyRec[] = []
    const api = (p: AnyRec): Promise<unknown> => {
      calls.push(p)
      return Promise.resolve({ list: [], total: 0 })
    }
    const fields: FySearchField[] = [{ field: 'k', component: 'Input' }]
    const w = mountPro({ columns: cols, api, fields })
    await flush()
    const form = apiOf(w).getFormActions()
    // n/bool/arr 不渲染控件（避开 Input 对非字符串的 prop 告警），但仍进 model 并被 getFieldsValue 带出
    form.setFieldsValue({ k: '', n: 0, bool: false, arr: [] })
    form.submit()
    await flush()
    const last = calls.at(-1)!
    expect(last.n).toBe(0)
    expect(last.bool).toBe(false)
    expect(last).not.toHaveProperty('k')
    expect(last).not.toHaveProperty('arr')
  })

  it('规则B：defaultParams 固定参数存在且不被空表单清掉', async () => {
    const calls: AnyRec[] = []
    const api = (p: AnyRec): Promise<unknown> => {
      calls.push(p)
      return Promise.resolve({ list: [], total: 0 })
    }
    const fields: FySearchField[] = [{ field: 'kw', component: 'Input' }]
    const w = mountPro({ columns: cols, api, fields, defaultParams: { tenant: 't1' } })
    await flush()
    const form = apiOf(w).getFormActions()
    form.setFieldsValue({ kw: '' })
    form.submit()
    await flush()
    const last = calls.at(-1)!
    expect(last.tenant).toBe('t1')
    expect(last).not.toHaveProperty('kw')
  })

  it('规则E：reset 清空 searchInfo、回第 1 页、只重查一次', async () => {
    const calls: AnyRec[] = []
    const api = (p: AnyRec): Promise<unknown> => {
      calls.push(p)
      return Promise.resolve({ list: [{ id: 1 }], total: 50 })
    }
    const fields: FySearchField[] = [{ field: 'kw', component: 'Input' }]
    const w = mountPro({ columns: cols, api, fields })
    await flush()
    expect(calls).toHaveLength(1)
    const form = apiOf(w).getFormActions()
    form.setFieldsValue({ kw: 'abc' })
    form.submit()
    await flush()
    const beforeReset = calls.length
    // 翻到第 3 页
    apiOf(w).getTableRef().setPage(3)
    await flush()
    expect(calls.length).toBe(beforeReset + 1)
    // 重置：回第 1 页 + 清 kw，只多一次请求
    apiOf(w).resetForm()
    await flush()
    expect(calls.length).toBe(beforeReset + 2)
    const last = calls.at(-1)!
    expect(last.page).toBe(1)
    expect(last).not.toHaveProperty('kw')
  })

  it('selection 提升到容器并进工具栏作用域', async () => {
    const api = (): Promise<unknown> => Promise.resolve({ list: [{ id: 1 }], total: 1 })
    const w = mountPro(
      { columns: cols, api, useSearchForm: false },
      { 'toolbar-right': (scope: AnyRec) => h('span', { class: 'tb-rows' }, `rows=${scope.rows.length}`) },
    )
    await flush()
    w.findComponent(FyTable).vm.$emit('selection-change', [{ id: 1 }, { id: 2 }])
    await flush()
    expect(w.find('.tb-rows').text()).toBe('rows=2')
    expect(apiOf(w).getSelectedRows()).toHaveLength(2)
  })

  it('action 插槽跨层可达 FyTable', async () => {
    const api = (): Promise<unknown> => Promise.resolve({ list: [{ id: 7 }], total: 1 })
    const w = mountPro(
      {
        columns: cols,
        api,
        useSearchForm: false,
        tableProps: { showAction: true, actions: [{ label: '编辑' }] },
      },
      { action: () => h('span', { class: 'action-marker' }, 'ACTION_SLOT') },
    )
    await flush()
    expect(w.find('.action-marker').exists()).toBe(true)
    expect(w.text()).toContain('ACTION_SLOT')
  })

  it('fieldMapToTime 拆分结果流入查询参数', async () => {
    const calls: AnyRec[] = []
    const api = (p: AnyRec): Promise<unknown> => {
      calls.push(p)
      return Promise.resolve({ list: [], total: 0 })
    }
    const fields: FySearchField[] = [{ field: 'range', component: 'DatePicker' }]
    const w = mountPro({
      columns: cols,
      api,
      fields,
      formProps: { fieldMapToTime: [['range', ['startTime', 'endTime'], 'YYYY-MM-DD']] },
    })
    await flush()
    const form = apiOf(w).getFormActions()
    form.setFieldsValue({ range: [new Date(2026, 0, 2), new Date(2026, 0, 9)] })
    form.submit()
    await flush()
    const last = calls.at(-1)!
    expect(last.startTime).toBe('2026-01-02')
    expect(last.endTime).toBe('2026-01-09')
    expect(last).not.toHaveProperty('range')
  })
})
