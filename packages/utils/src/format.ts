/**
 * 金额格式化（零依赖纯函数）
 *
 * @example
 * formatMoney(1234.5)          // '1,234.50'
 * formatMoney(1234.5, { symbol: '¥' }) // '¥1,234.50'
 * formatMoney(1234, { decimals: 0, thousands: false }) // '1234'
 */
export interface FormatMoneyOptions {
  /** 货币符号，默认空 */
  symbol?: string
  /** 小数位数，默认 2 */
  decimals?: number
  /** 是否千分位分隔，默认 true */
  thousands?: boolean
}

export function formatMoney(
  value: number | string | null | undefined,
  options: FormatMoneyOptions = {},
): string {
  const { symbol = '', decimals = 2, thousands = true } = options
  const num = typeof value === 'string' ? Number.parseFloat(value) : value

  if (num === null || num === undefined || Number.isNaN(num)) {
    return `${symbol}${(0).toFixed(decimals)}`
  }

  const fixed = Math.abs(num).toFixed(decimals)
  const [intPart, decPart] = fixed.split('.')
  const int = thousands ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : intPart
  const body = decPart ? `${int}.${decPart}` : int
  const sign = num < 0 ? '-' : ''

  return `${sign}${symbol}${body}`
}
