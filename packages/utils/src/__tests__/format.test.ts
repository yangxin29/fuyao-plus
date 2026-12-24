import { describe, expect, it } from 'vitest'
import { formatMoney } from '../format'

describe('formatMoney', () => {
  it('默认两位小数 + 千分位', () => {
    expect(formatMoney(1234.5)).toBe('1,234.50')
    expect(formatMoney(1234567)).toBe('1,234,567.00')
  })

  it('支持货币符号', () => {
    expect(formatMoney(1234.5, { symbol: '¥' })).toBe('¥1,234.50')
  })

  it('可关闭千分位与自定义小数位', () => {
    expect(formatMoney(1234, { decimals: 0, thousands: false })).toBe('1234')
  })

  it('负数保留符号', () => {
    expect(formatMoney(-9876.5, { symbol: '¥' })).toBe('-¥9,876.50')
  })

  it('空值/非法值兜底为 0', () => {
    expect(formatMoney(null)).toBe('0.00')
    expect(formatMoney('abc')).toBe('0.00')
    expect(formatMoney(undefined, { symbol: '$' })).toBe('$0.00')
  })

  it('字符串数字可被解析', () => {
    expect(formatMoney('88.9')).toBe('88.90')
  })
})
