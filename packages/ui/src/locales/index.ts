import { computed, inject, isRef, provide, ref, type Ref } from 'vue'
import type { FyLocale } from './types'
import zhCn from './zh-cn'

/** provide/inject key（用字符串而非 Symbol，避免多份库实例时 key 不一致） */
export const FY_LOCALE_KEY = 'fy-locale'

export type FyLocaleInput = FyLocale | Ref<FyLocale>

/** 在组件 setup 中注入 locale（既支持静态对象，也支持响应式 ref） */
export function provideFyLocale(locale: FyLocaleInput): void {
  const localeRef = isRef(locale) ? locale : (ref(locale) as Ref<FyLocale>)
  provide(FY_LOCALE_KEY, localeRef)
}

export interface UseFyLocaleReturn {
  locale: Ref<FyLocale>
  /** 按点路径取词，如 t('fy.button.loading')；未命中返回 key 本身 */
  t: (key: string) => string
}

/** 组件内取词。无 Provider 时回落到内置 zh-cn，保证库开箱即用。 */
export function useFyLocale(): UseFyLocaleReturn {
  const injected = inject<Ref<FyLocale> | undefined>(FY_LOCALE_KEY, undefined)
  const locale = computed<FyLocale>(() => injected?.value ?? zhCn)

  function t(key: string): string {
    const value = key
      .split('.')
      .reduce<unknown>(
        (acc, part) =>
          acc && typeof acc === 'object'
            ? (acc as Record<string, unknown>)[part]
            : undefined,
        locale.value as unknown,
      )
    return typeof value === 'string' ? value : key
  }

  return { locale, t }
}

export type { FyLocale, FyLocaleMessages } from './types'
