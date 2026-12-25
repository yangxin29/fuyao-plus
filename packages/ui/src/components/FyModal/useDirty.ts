/**
 * FyModal 脏数据检测内核
 *
 * 自实现轻量深比较，零第三方依赖（不引 lodash）。内置三条"防误判"规则，
 * 这也是它比 `JSON.stringify(a) === JSON.stringify(b)` 更准的原因：
 *  1. 空值等价：`null / undefined / ''` 三者互相视为相等（后端回 null、用户填了又清空）
 *  2. 数字↔字符串：`5` 与 `'5'` 视为相等（表单值常为字符串，回填可能是数字）
 *  3. false ≈ 空：未勾选的 `false` 与后端 `null` 视为相等（除非字段列入 strictKeys）
 *
 * 支持对象 / 数组 / Date 的递归比较；`ignoreKeys` 按字段名在任意层级忽略。
 */

export interface FyDirtyOptions {
  /** 忽略的字段名（任意层级按 key 匹配，如内部 id、排序号） */
  ignoreKeys?: string[]
  /** 即使 false / 空 值发生变化也算脏的字段名（默认 false≈空 不算脏） */
  strictKeys?: string[]
}

interface ResolvedOptions {
  ignoreKeys: string[]
  strictKeys: string[]
}

type Dict = Record<string, unknown>

const isPlainObject = (v: unknown): v is Dict =>
  v !== null && typeof v === 'object' && !Array.isArray(v)

const isDate = (v: unknown): v is Date => v instanceof Date

/** 空值等价判定：undefined / null / '' 都算"空" */
const isEmptyish = (v: unknown): boolean =>
  v === undefined || v === null || v === ''

/** 标量层面对比（应用三条防误判规则） */
function scalarEqual(cur: unknown, ori: unknown, key: string, opts: ResolvedOptions): boolean {
  if (cur === ori) return true

  const curEmpty = isEmptyish(cur)
  const oriEmpty = isEmptyish(ori)
  // 规则 1：双方皆空 → 相等
  if (curEmpty && oriEmpty) return true

  // 规则 3：false ≈ 空（除非该字段列入 strictKeys）
  if (!opts.strictKeys.includes(key)) {
    if ((cur === false && oriEmpty) || (ori === false && curEmpty)) return true
  }

  // 一空一非空 → 不等
  if (curEmpty !== oriEmpty) return false

  // 以下双方皆非空
  if (isDate(cur) && isDate(ori)) return cur.getTime() === ori.getTime()

  // 规则 2：number ↔ 数字字符串
  if (typeof cur === 'number' && typeof ori === 'string') return String(cur) === ori
  if (typeof cur === 'string' && typeof ori === 'number') return cur === String(ori)

  return cur === ori
}

function valueEqual(cur: unknown, ori: unknown, key: string, opts: ResolvedOptions): boolean {
  if (cur === ori) return true

  if (isDate(cur) || isDate(ori)) return scalarEqual(cur, ori, key, opts)

  const curArr = Array.isArray(cur)
  const oriArr = Array.isArray(ori)
  if (curArr || oriArr) {
    // 一侧数组、一侧非数组（含空值）一律视为脏，避免 [] 与 null 误判为相等
    if (!curArr || !oriArr) return false
    if (cur.length !== ori.length) return false
    return cur.every((e, i) => valueEqual(e, ori[i], key, opts))
  }

  const curObj = isPlainObject(cur)
  const oriObj = isPlainObject(ori)
  if (curObj && oriObj) return objectEqual(cur, ori, opts)
  // 一侧对象、一侧非对象 → 脏
  if (curObj !== oriObj) return false

  return scalarEqual(cur, ori, key, opts)
}

function objectEqual(a: Dict, b: Dict, opts: ResolvedOptions): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const key of keys) {
    if (opts.ignoreKeys.includes(key)) continue
    if (!valueEqual(a[key], b[key], key, opts)) return false
  }
  return true
}

/**
 * 判断 current 相对 origin 是否发生变化（存在脏字段）。
 * 任一侧为空对象/未提供时返回 false（无基准即不算脏）。
 */
export function isDirtyValue(
  current: Dict | undefined,
  origin: Dict | undefined,
  options: FyDirtyOptions = {},
): boolean {
  if (!current || !origin) return false
  const opts: ResolvedOptions = {
    ignoreKeys: options.ignoreKeys ?? [],
    strictKeys: options.strictKeys ?? [],
  }
  return !objectEqual(current, origin, opts)
}
