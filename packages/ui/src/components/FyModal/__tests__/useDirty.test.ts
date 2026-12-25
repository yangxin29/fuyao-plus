import { describe, it, expect } from 'vitest'
import { isDirtyValue } from '../useDirty'

describe('isDirtyValue 深比较内核', () => {
  it('完全相同 → 不脏', () => {
    expect(isDirtyValue({ a: 1, b: 'x' }, { a: 1, b: 'x' })).toBe(false)
  })

  it('普通字段变化 → 脏', () => {
    expect(isDirtyValue({ a: 2 }, { a: 1 })).toBe(true)
  })

  it('新增 / 删除字段 → 脏', () => {
    expect(isDirtyValue({ a: 1, b: 2 }, { a: 1 })).toBe(true)
    expect(isDirtyValue({ a: 1 }, { a: 1, b: 2 })).toBe(true)
  })

  it('空值等价：null / undefined / "" 互等 → 不脏', () => {
    expect(isDirtyValue({ a: '' }, { a: null })).toBe(false)
    expect(isDirtyValue({ a: undefined }, { a: '' })).toBe(false)
    expect(isDirtyValue({ a: null }, { a: undefined })).toBe(false)
  })

  it('数字 ↔ 数字字符串归一 → 不脏', () => {
    expect(isDirtyValue({ a: '5' }, { a: 5 })).toBe(false)
    expect(isDirtyValue({ a: 5 }, { a: '5' })).toBe(false)
    // 数值不同仍算脏
    expect(isDirtyValue({ a: '6' }, { a: 5 })).toBe(true)
  })

  it('false ≈ 空 豁免 → 不脏', () => {
    expect(isDirtyValue({ agree: false }, { agree: null })).toBe(false)
    expect(isDirtyValue({ agree: false }, { agree: undefined })).toBe(false)
    // 反向也豁免
    expect(isDirtyValue({ agree: null }, { agree: false })).toBe(false)
  })

  it('strictKeys 内的 false ↔ 空 → 算脏', () => {
    expect(
      isDirtyValue({ agree: false }, { agree: null }, { strictKeys: ['agree'] }),
    ).toBe(true)
  })

  it('空 → 非空 → 脏', () => {
    expect(isDirtyValue({ a: 'x' }, { a: null })).toBe(true)
    expect(isDirtyValue({ a: 0 }, { a: '' })).toBe(true)
  })

  it('嵌套对象递归比较', () => {
    const origin = { user: { name: 'a', age: 1 } }
    expect(isDirtyValue({ user: { name: 'a', age: 1 } }, origin)).toBe(false)
    expect(isDirtyValue({ user: { name: 'a', age: 2 } }, origin)).toBe(true)
  })

  it('数组：长度变化 / 元素变化 / 全等', () => {
    expect(isDirtyValue({ list: [1, 2] }, { list: [1, 2] })).toBe(false)
    expect(isDirtyValue({ list: [1, 2, 3] }, { list: [1, 2] })).toBe(true)
    expect(isDirtyValue({ list: [1, 9] }, { list: [1, 2] })).toBe(true)
    // 数组元素是对象也递归
    expect(
      isDirtyValue({ list: [{ id: 1 }] }, { list: [{ id: 1 }] }),
    ).toBe(false)
  })

  it('Date：同时间戳不脏，不同则脏', () => {
    const d1 = new Date('2026-01-01')
    const d2 = new Date('2026-01-01')
    const d3 = new Date('2026-06-06')
    expect(isDirtyValue({ at: d1 }, { at: d2 })).toBe(false)
    expect(isDirtyValue({ at: d1 }, { at: d3 })).toBe(true)
  })

  it('ignoreKeys：任意层级按 key 忽略', () => {
    expect(
      isDirtyValue({ id: 2, name: 'a' }, { id: 1, name: 'a' }, { ignoreKeys: ['id'] }),
    ).toBe(false)
    // 嵌套层级的 id 同样被忽略
    expect(
      isDirtyValue(
        { row: { id: 9, v: 1 } },
        { row: { id: 1, v: 1 } },
        { ignoreKeys: ['id'] },
      ),
    ).toBe(false)
  })

  it('任一侧缺失基准 → 不脏（无基准不误报）', () => {
    expect(isDirtyValue({ a: 1 }, undefined)).toBe(false)
    expect(isDirtyValue(undefined, { a: 1 })).toBe(false)
  })
})
