import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, h } from 'vue'
import ElementPlus, { ElPagination, ElTable, ElTableColumn } from 'element-plus'
import FyTable from '../FyTable.vue'
import type { FyTableAction, FyTableColumn, FyTableProps } from '../types'

async function flush(): Promise<void> {
  for (let i = 0; i < 12; i++) await Promise.resolve()
  await nextTick()
}

function mountTable(props: Record<string, unknown>, slots: Record<string, string> = {}) {
  return mount(FyTable, {
    props: props as never,
    slots,
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  })
}

/** ElTable 为泛型组件，findComponent().props(key) 形参会退化，这里做类型安全取值 */
function tableProp(w: ReturnType<typeof mountTable>, key: string): unknown {
  return (w.findComponent(ElTable).props as unknown as (k: string) => unknown)(key)
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('FyTable', () => {
  it('api 模式：按 dataField/totalField 解析并喂给 el-table + 分页', async () => {
    const api = vi.fn().mockResolvedValue({ data: { records: [{ id: 1, name: 'a' }], total: 42 } })
    const w = mountTable({
      columns: [{ prop: 'name', label: '名称' }],
      api,
      dataField: 'data.records',
      totalField: 'data.total',
    })
    await flush()
    expect(api.mock.calls[0][0]).toMatchObject({ page: 1, pageSize: 20 })
    expect(tableProp(w, 'data')).toEqual([{ id: 1, name: 'a' }])
    expect(w.findComponent(ElPagination).props('total')).toBe(42)
  })

  it('裸数组响应兜底 + loaded 事件', async () => {
    const api = vi.fn().mockResolvedValue([{ a: 1 }, { a: 2 }])
    const w = mountTable({ columns: [{ prop: 'a' }], api })
    await flush()
    expect(tableProp(w, 'data')).toHaveLength(2)
    expect(w.findComponent(ElPagination).props('total')).toBe(2)
    expect(w.emitted('loaded')?.at(-1)?.[0]).toMatchObject({ total: 2 })
  })

  it('formatter 预设 money / date 渲染到单元格', async () => {
    const w = mountTable({
      columns: [
        { prop: 'amount', formatter: 'money', decimals: 2 },
        { prop: 'tm', formatter: 'date', datePattern: 'YYYY-MM-DD' },
      ],
      data: [{ amount: 1234567.891, tm: new Date(2023, 10, 15) }],
      showPager: false,
    })
    await flush()
    const texts = Array.from(w.element.querySelectorAll('.cell')).map((c) => (c as Element).textContent?.trim())
    expect(texts).toContain('1,234,567.89')
    expect(texts).toContain('2023-11-15')
  })

  it('受控模式：翻页只抛事件不自动请求', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], total: 100, pagerConfig: { pageSize: 10 } })
    await flush()
    w.findComponent(ElPagination).vm.$emit('current-change', 3)
    await flush()
    expect(w.emitted('page-change')?.[0]).toEqual([3])
  })

  it('api 模式翻页触发内部重查', async () => {
    const api = vi.fn().mockResolvedValue([])
    const w = mountTable({ columns: [{ prop: 'a' }], api })
    await flush()
    w.findComponent(ElPagination).vm.$emit('current-change', 2)
    await flush()
    expect(api.mock.calls.at(-1)![0]).toMatchObject({ page: 2 })
  })

  it('sort-change 透传（不内置排序）', async () => {
    const w = mountTable({ columns: [{ prop: 'a', sortable: true }], data: [{ a: 1 }], showPager: false })
    await flush()
    w.findComponent(ElTable).vm.$emit('sort-change', { column: {}, prop: 'a', order: 'ascending' })
    await flush()
    expect(w.emitted('sort-change')?.[0]).toEqual([{ prop: 'a', order: 'ascending' }])
  })

  it('selection-change 同步 v-model:selection', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], showCheckbox: true, showPager: false })
    await flush()
    w.findComponent(ElTable).vm.$emit('selection-change', [{ a: 1 }])
    expect(w.emitted('update:selection')?.[0]).toEqual([[{ a: 1 }]])
    expect(w.emitted('selection-change')).toBeTruthy()
  })

  it('searchInfo 变化自动回第 1 页重查', async () => {
    const api = vi.fn().mockResolvedValue([])
    const w = mountTable({ columns: [{ prop: 'a' }], api, searchInfo: { shopId: 1 } })
    await flush()
    const before = api.mock.calls.length
    await w.setProps({ searchInfo: { shopId: 2 } })
    await flush()
    expect(api.mock.calls.length).toBeGreaterThan(before)
    expect(api.mock.calls.at(-1)![0]).toMatchObject({ shopId: 2, page: 1 })
  })

  it('暴露 search/reset：search 合并参数重查、reset 回默认', async () => {
    const api = vi.fn().mockResolvedValue([])
    const w = mountTable({ columns: [{ prop: 'a' }], api, defaultParams: { status: 'PAID' } })
    await flush()
    ;(w.vm as unknown as { search: (p?: Record<string, unknown>) => void }).search({ kw: 'x' })
    await flush()
    expect(api.mock.calls.at(-1)![0]).toMatchObject({ kw: 'x', status: 'PAID' })
    ;(w.vm as unknown as { reset: () => void }).reset()
    await flush()
    expect(api.mock.calls.at(-1)![0]).not.toHaveProperty('kw')
  })

  it('开启序号/复选/操作列渲染对应列', async () => {
    const w = mountTable(
      {
        columns: [{ prop: 'a', slot: 'aCell' }],
        data: [{ a: 1 }],
        showIndex: true,
        showCheckbox: true,
        showAction: true,
        showPager: false,
      },
      { action: '<span class="act-btn">编辑</span>', aCell: '<span class="a-cell">A</span>' },
    )
    await flush()
    const cols = w.findAllComponents(ElTableColumn)
    expect(cols.length).toBe(4) // checkbox + index + a + action
    expect(w.element.querySelector('.act-btn')).toBeTruthy()
    expect(w.element.querySelector('.a-cell')).toBeTruthy()
  })

  it('tableAttrs 透传任意 el-table 原生属性', async () => {
    const w = mountTable({
      columns: [{ prop: 'a' }],
      data: [{ a: 1 }],
      showPager: false,
      tableAttrs: { highlightCurrentRow: true, tooltipEffect: 'dark' },
    })
    await flush()
    expect(tableProp(w, 'highlightCurrentRow')).toBe(true)
    expect(tableProp(w, 'tooltipEffect')).toBe('dark')
  })

  it('已声明的显式 prop 优先于 tableAttrs 同名项', async () => {
    const w = mountTable({
      columns: [{ prop: 'a' }],
      data: [{ a: 1 }],
      border: false,
      showPager: false,
      tableAttrs: { border: true },
    })
    await flush()
    expect(tableProp(w, 'border')).toBe(false)
  })

  it('透传底层 el-table 事件（cell-click / current-change）', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], showPager: false })
    await flush()
    w.findComponent(ElTable).vm.$emit('cell-click', { a: 1 }, {}, null, new MouseEvent('click'))
    w.findComponent(ElTable).vm.$emit('current-change', { a: 1 }, null)
    expect(w.emitted('cell-click')?.[0]).toBeTruthy()
    expect(w.emitted('current-change')?.[0]).toEqual([{ a: 1 }, null])
  })

  it('未在 emits 声明的 el-table 事件也自动转发（cell-mouse-enter）', async () => {
    const onCellMouseEnter = vi.fn()
    const w = mount(FyTable, {
      props: { columns: [{ prop: 'a' }], data: [{ a: 1 }], showPager: false } as never,
      attrs: { onCellMouseEnter },
      global: { plugins: [ElementPlus] },
      attachTo: document.body,
    })
    await flush()
    w.findComponent(ElTable).vm.$emit('cell-mouse-enter', { a: 1 }, {}, null, new MouseEvent('click'))
    expect(onCellMouseEnter).toHaveBeenCalled()
  })

  it('actions 配置渲染操作按钮：ifShow 按行过滤、onClick 回传行与下标', async () => {
    const onClick = vi.fn()
    const w = mountTable({
      columns: [{ prop: 'a' }],
      data: [{ a: 1 }, { a: 2 }],
      showAction: true,
      showPager: false,
      actions: [
        { label: '编辑', onClick },
        { label: '删除', ifShow: (row: any) => row.a === 2, onClick },
      ],
    })
    await flush()
    const btns = w.findAll('.fy-table-actions .el-button')
    // 行1：编辑；行2：编辑 + 删除 = 3
    expect(btns.length).toBe(3)
    expect(w.findAll('.fy-table-actions .el-button').filter((b) => b.text().includes('删除')).length).toBe(1)
    await btns[0].trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onClick.mock.calls[0][0]).toMatchObject({ a: 1 })
    expect(onClick.mock.calls[0][1]).toBe(0)
  })

  it('action.icon 渲染 EP 图标；#action-icon 插槽可覆盖', async () => {
    const Star = { name: 'Star', render: () => h('i', { class: 'star-icon' }) }
    const w = mountTable(
      {
        columns: [{ prop: 'a' }],
        data: [{ a: 1 }],
        showAction: true,
        showPager: false,
        actions: [{ label: '收藏', icon: Star }],
      },
      { 'action-icon': '<span class="custom-icon" />' },
    )
    await flush()
    // 提供了 #action-icon 时应走插槽而非 action.icon
    expect(w.element.querySelector('.custom-icon')).toBeTruthy()
    expect(w.element.querySelector('.star-icon')).toBeFalsy()

    const w2 = mountTable({
      columns: [{ prop: 'a' }],
      data: [{ a: 1 }],
      showAction: true,
      showPager: false,
      actions: [{ label: '收藏', icon: Star }],
    })
    await flush()
    // 无插槽时回退到 action.icon 传入的 EP 图标组件
    expect(w2.element.querySelector('.star-icon')).toBeTruthy()
  })

  it('actionMax 超出折叠进「更多」下拉', async () => {
    const w = mountTable({
      columns: [{ prop: 'a' }],
      data: [{ a: 1 }],
      showAction: true,
      showPager: false,
      actionMax: 2,
      actions: [{ label: 'A' }, { label: 'B' }, { label: 'C' }, { label: 'D' }],
    })
    await flush()
    // 内联 2 个 + 「更多」图标触发按钮 = 3；C/D 在收起的下拉里不进初始 DOM
    expect(w.findAll('.fy-table-actions .el-button').length).toBe(3)
    expect(w.find('.fy-table-more').exists()).toBe(true)
    expect(w.find('.el-dropdown').exists()).toBe(true)
  })

  it('columnProps 透传到 el-table-column', async () => {
    const w = mountTable({
      columns: [{ prop: 'a', label: '甲', columnProps: { showOverflowTooltip: true, sortable: true } }],
      data: [{ a: 1 }],
      showPager: false,
    })
    await flush()
    const p = w.findAllComponents(ElTableColumn)[0].props() as Record<string, unknown>
    expect(p.showOverflowTooltip).toBe(true)
    expect(p.sortable).toBe(true)
  })

  it('formatter 自定义函数优先于预设', async () => {
    const w = mountTable({
      columns: [{ prop: 'a', formatter: (row: any, v: unknown) => `#${v}@${row.b}` }],
      data: [{ a: 7, b: 'x' }],
      showPager: false,
    })
    await flush()
    const texts = Array.from(w.element.querySelectorAll('.cell')).map((c) => (c as Element).textContent?.trim())
    expect(texts).toContain('#7@x')
  })

  it('money 处理负数/千分位，date 支持时分秒与非法兜底', async () => {
    const w = mountTable({
      columns: [
        { prop: 'n', formatter: 'money' },
        { prop: 'tm', formatter: 'date', datePattern: 'YYYY-MM-DD HH:mm:ss' },
        { prop: 'notdate', formatter: 'date' },
      ],
      data: [{ n: -1234567.891, tm: new Date(2023, 10, 15, 9, 8, 7), notdate: 'not-a-date' }],
      showPager: false,
    })
    await flush()
    const texts = Array.from(w.element.querySelectorAll('.cell')).map((c) => (c as Element).textContent?.trim())
    expect(texts).toContain('-1,234,567.89')
    expect(texts).toContain('2023-11-15 09:08:07')
    expect(texts).toContain('not-a-date')
  })

  it('immediate=false 时 api 模式挂载不自动请求', async () => {
    const api = vi.fn().mockResolvedValue([])
    mountTable({ columns: [{ prop: 'a' }], api, immediate: false })
    await flush()
    expect(api).not.toHaveBeenCalled()
  })

  it('beforeFetch 清洗参数、formatResult 覆盖默认解析', async () => {
    const api = vi.fn().mockResolvedValue({ rows: [{ a: 9 }], count: 5 })
    const w = mountTable({
      columns: [{ prop: 'a' }],
      api,
      defaultParams: { q: 'x', drop: 1 },
      beforeFetch: (p: Record<string, unknown>) => {
        const c = { ...p }
        delete c.drop
        return c
      },
      formatResult: (res: any) => ({ list: res.rows, total: res.count }),
    })
    await flush()
    const sent = api.mock.calls[0][0]
    expect(sent).toMatchObject({ q: 'x' })
    expect(sent).not.toHaveProperty('drop')
    expect(tableProp(w, 'data')).toEqual([{ a: 9 }])
    expect(w.findComponent(ElPagination).props('total')).toBe(5)
  })

  it('pagerConfig 控制分页 layout（自定义优先；showTotal=false 去掉 total）', async () => {
    const w1 = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], pagerConfig: { layout: 'prev, pager, next' } })
    await flush()
    expect(w1.findComponent(ElPagination).props('layout')).toBe('prev, pager, next')
    const w2 = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], pagerConfig: { showTotal: false } })
    await flush()
    expect(w2.findComponent(ElPagination).props('layout')).not.toContain('total')
  })

  it('size-change 抛出', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], total: 100, pagerConfig: { pageSize: 10 } })
    await flush()
    w.findComponent(ElPagination).vm.$emit('size-change', 50)
    await flush()
    expect(w.emitted('size-change')?.[0]).toEqual([50])
  })

  it('暴露 refresh/setPage/getTableRef/clearSelection', async () => {
    const api = vi.fn().mockResolvedValue([])
    const w = mountTable({ columns: [{ prop: 'a' }], api, showCheckbox: true })
    await flush()
    const vm = w.vm as unknown as {
      refresh: () => void
      setPage: (n: number) => void
      clearSelection: () => void
      getTableRef: () => { clearSelection: () => void }
    }
    const before = api.mock.calls.length
    vm.refresh()
    await flush()
    expect(api.mock.calls.length).toBe(before + 1)
    vm.setPage(3)
    await flush()
    expect(api.mock.calls.at(-1)![0]).toMatchObject({ page: 3 })
    const t = vm.getTableRef()
    expect(typeof t.clearSelection).toBe('function')
    const spy = vi.spyOn(t, 'clearSelection')
    vm.clearSelection()
    expect(spy).toHaveBeenCalled()
  })

  it('外部把 selection 置空触发内部 clearSelection', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], showCheckbox: true, selection: [{ a: 1 }] })
    await flush()
    const t = (w.vm as unknown as { getTableRef: () => { clearSelection: () => void } }).getTableRef()
    const spy = vi.spyOn(t, 'clearSelection')
    await w.setProps({ selection: [] })
    await flush()
    expect(spy).toHaveBeenCalled()
  })

  it('actions disabled 按行禁用按钮', async () => {
    const w = mountTable({
      columns: [{ prop: 'a' }],
      data: [{ a: 1 }, { a: 2 }],
      showAction: true,
      showPager: false,
      actions: [{ label: '删除', disabled: (row: any) => row.a === 1 }],
    })
    await flush()
    const btns = w.findAll('.fy-table-actions .el-button')
    expect(btns.length).toBe(2)
    expect(btns[0].classes()).toContain('is-disabled')
    expect(btns[1].classes()).not.toContain('is-disabled')
  })

  it('stopActionPropagation 默认阻止操作按钮点击冒泡（不触发 row-click）', async () => {
    const onClick = vi.fn()
    const w = mountTable({
      columns: [{ prop: 'a' }],
      data: [{ a: 1 }],
      showAction: true,
      showPager: false,
      actions: [{ label: '编辑', onClick }],
    })
    await flush()
    let bubbled = false
    w.element.addEventListener('click', () => { bubbled = true })
    w.find('.fy-table-actions .el-button').element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(bubbled).toBe(false)
  })

  it('stopActionPropagation=false 时操作按钮点击照常冒泡', async () => {
    const w = mountTable({
      columns: [{ prop: 'a' }],
      data: [{ a: 1 }],
      showAction: true,
      showPager: false,
      stopActionPropagation: false,
      actions: [{ label: '编辑', onClick: vi.fn() }],
    })
    await flush()
    let bubbled = false
    w.element.addEventListener('click', () => { bubbled = true })
    w.find('.fy-table-actions .el-button').element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(bubbled).toBe(true)
  })

  it('rowKey 透传且复选列开启 reserve-selection', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], rowKey: 'code', showCheckbox: true, showPager: false })
    await flush()
    expect(tableProp(w, 'rowKey')).toBe('code')
    const selCol = w.findAllComponents(ElTableColumn).find((c) => (c.props() as Record<string, unknown>).type === 'selection')
    expect((selCol?.props() as Record<string, unknown>).reserveSelection).toBe(true)
  })

  it('debounce 透传：search 延迟发请求，到时后合并参数命中', async () => {
    vi.useFakeTimers()
    try {
      const api = vi.fn().mockResolvedValue([])
      const w = mountTable({ columns: [{ prop: 'a' }], api, debounce: 300, immediate: false })
      await flush()
      ;(w.vm as unknown as { search: (p?: Record<string, unknown>) => void }).search({ kw: 'abc' })
      expect(api).not.toHaveBeenCalled()
      vi.advanceTimersByTime(300)
      await flush()
      expect(api).toHaveBeenCalledTimes(1)
      expect(api.mock.calls[0][0]).toMatchObject({ kw: 'abc' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('受控模式 loading=true 渲染 v-loading 遮罩', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], loading: true, showPager: false })
    await flush()
    expect(w.element.querySelector('.el-loading-mask')).toBeTruthy()
  })

  it('emptyText 默认走 i18n，显式传入覆盖', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [], showPager: false })
    await flush()
    expect(tableProp(w, 'emptyText')).toBe('暂无数据')
    const w2 = mountTable({ columns: [{ prop: 'a' }], data: [], emptyText: '没有记录', showPager: false })
    await flush()
    expect(tableProp(w2, 'emptyText')).toBe('没有记录')
  })

  it('stripe / size 透传到底层 el-table', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], stripe: true, size: 'small', showPager: false })
    await flush()
    expect(tableProp(w, 'stripe')).toBe(true)
    expect(tableProp(w, 'size')).toBe('small')
  })

  it('序号列跨页连续（api 模式翻到第 2 页从 3 开始）', async () => {
    const api = vi.fn().mockResolvedValue({ list: [{ id: 1 }, { id: 2 }], total: 10 })
    const w = mountTable({ columns: [{ prop: 'id' }], api, showIndex: true, pagerConfig: { pageSize: 2 } })
    await flush()
    const cells = () => Array.from(w.element.querySelectorAll('.el-table__body .cell')).map((c) => (c as Element).textContent?.trim())
    expect(cells()).toContain('1')
    expect(cells()).toContain('2')
    ;(w.vm as unknown as { setPage: (n: number) => void }).setPage(2)
    await flush()
    expect(cells()).toContain('3')
    expect(cells()).toContain('4')
  })

  it('#action 插槽内容追加在 actions 之后', async () => {
    const w = mountTable(
      { columns: [{ prop: 'a' }], data: [{ a: 1 }], showAction: true, showPager: false, actions: [{ label: '编辑' }] },
      { action: '<span class="slot-extra">更多</span>' },
    )
    await flush()
    expect(w.findAll('.fy-table-actions .el-button').length).toBe(1)
    expect(w.find('.slot-extra').exists()).toBe(true)
  })

  it('操作列标题默认走 i18n（zh-cn「操作」），显式 actionLabel 覆盖', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], showAction: true, showPager: false, actions: [{ label: '编辑' }] })
    await flush()
    expect((w.findAllComponents(ElTableColumn).at(-1)!.props() as Record<string, unknown>).label).toBe('操作')
    const w2 = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], showAction: true, actionLabel: 'Manage', showPager: false, actions: [{ label: '编辑' }] })
    await flush()
    expect((w2.findAllComponents(ElTableColumn).at(-1)!.props() as Record<string, unknown>).label).toBe('Manage')
  })

  it('actionFixed 默认 right，传 false 取消固定', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], showAction: true, showPager: false, actions: [{ label: '编辑' }] })
    await flush()
    expect((w.findAllComponents(ElTableColumn).at(-1)!.props() as Record<string, unknown>).fixed).toBe('right')
    const w2 = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], showAction: true, actionFixed: false, showPager: false, actions: [{ label: '编辑' }] })
    await flush()
    expect((w2.findAllComponents(ElTableColumn).at(-1)!.props() as Record<string, unknown>).fixed).toBe(false)
  })

  it('api 请求失败抛 error 事件', async () => {
    const err = new Error('boom')
    const api = vi.fn().mockRejectedValue(err)
    const w = mountTable({ columns: [{ prop: 'a' }], api })
    await flush()
    expect(w.emitted('error')?.[0]).toEqual([err])
  })

  it('操作列缓存随 actions 变化重算（computed 响应式）', async () => {
    const w = mountTable({ columns: [{ prop: 'a' }], data: [{ a: 1 }], showAction: true, showPager: false, actionMax: 2, actions: [{ label: 'X' }, { label: 'Y' }] })
    await flush()
    expect(w.find('.fy-table-more').exists()).toBe(false)
    await w.setProps({ actions: [{ label: 'X' }, { label: 'Y' }, { label: 'Z' }] })
    await flush()
    // 3 个 > actionMax=2 → 内联 2 + 「更多」触发器 1
    expect(w.findAll('.fy-table-actions .el-button').length).toBe(3)
    expect(w.find('.fy-table-more').exists()).toBe(true)
  })

  it('操作列按钮跟随行对象：数据重排后不错位', async () => {
    const w = mountTable({
      columns: [{ prop: 'a' }],
      data: [{ a: 1 }, { a: 2 }],
      showAction: true,
      showPager: false,
      actions: [{ label: '删除', ifShow: (row: any) => row.a === 1 }],
    })
    await flush()
    let cells = w.findAll('.fy-table-actions')
    expect(cells[0].text()).toContain('删除')
    expect(cells[1].text()).not.toContain('删除')
    // 交换行顺序，「删除」应跟着 a===1 的行走，而非固定在第一行
    await w.setProps({ data: [{ a: 2 }, { a: 1 }] })
    await flush()
    cells = w.findAll('.fy-table-actions')
    expect(cells[0].text()).not.toContain('删除')
    expect(cells[1].text()).toContain('删除')
  })

  it('泛型 T：列 formatter / 操作回调 / data 推导行类型（编译期校验）', () => {
    type Order = { id: number; amount: number }
    // 若泛型未贯穿，下列 row 会退化为 unknown/any 或报错；vue-tsc 会在此拦截
    const col: FyTableColumn<Order> = { prop: 'amount', formatter: (row) => `¥${row.amount}` }
    const act: FyTableAction<Order> = { ifShow: (row) => row.id > 0, onClick: (row) => void row.amount }
    const props: FyTableProps<Order> = { columns: [col], actions: [act], data: [{ id: 1, amount: 2 }] }
    expect(props.data?.[0]?.amount).toBe(2)
  })
})
