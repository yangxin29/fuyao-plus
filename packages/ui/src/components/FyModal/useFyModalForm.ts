import { reactive, ref, type Ref } from 'vue'

type Dict = Record<string, unknown>

/** 优先 structuredClone（保 Date 等类型），不支持时回落 JSON 深拷贝 */
function deepClone<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      /* 含函数等不可克隆值时回落 */
    }
  }
  return JSON.parse(JSON.stringify(value)) as T
}

export interface FyModalForm<T extends Dict> {
  /** 正在编辑的响应式对象，绑定给表单 */
  form: T
  /** 干净基准快照，绑定给 FyModal 的 :default-form */
  defaultForm: Ref<T>
  /** 回填数据：同时把 form 与基准刷新为同一份（天然规避"先定基准后回填"误脏） */
  fill: (data: Partial<T>) => void
  /** 保存成功后重置基准为当前 form，脏态归零 */
  reset: () => void
}

/**
 * 表单弹窗的 form + 基准快照管理，配合 FyModal 的 :form / :default-form 使用。
 * 用 fill(data) 一步完成"回填 + 定基准"，无需业务手写 clone。
 *
 * ```ts
 * const { form, defaultForm, fill, reset } = useFyModalForm({ name: '', age: 0 })
 * async function openEdit(id) { fill(await api.detail(id)) }
 * async function onOk(done) { await api.save(form); reset(); done() }
 * ```
 */
export function useFyModalForm<T extends Dict>(initial: T): FyModalForm<T> {
  const form = reactive(deepClone(initial)) as T
  const defaultForm = ref(deepClone(initial)) as Ref<T>

  function fill(data: Partial<T>): void {
    const cloned = deepClone(data) as T
    // 清空旧字段，避免上次残留键干扰深比较
    for (const key of Object.keys(form)) delete (form as Dict)[key]
    Object.assign(form, cloned)
    defaultForm.value = deepClone(cloned)
  }

  function reset(): void {
    defaultForm.value = deepClone(form)
  }

  return { form, defaultForm, fill, reset }
}
