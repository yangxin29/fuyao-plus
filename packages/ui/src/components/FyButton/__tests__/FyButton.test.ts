import { mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { FyConfigProvider } from '../../FyConfigProvider'
import en from '../../../locales/en'
import zhCn from '../../../locales/zh-cn'
import type { FyLocale } from '../../../locales/types'
import { FyButton } from '../index'

function withProvider(locale: FyLocale) {
  return defineComponent({
    render: () =>
      h(FyConfigProvider, { locale }, { default: () => h(FyButton, { loading: true }) }),
  })
}

describe('FyButton', () => {
  it('无 Provider 时回落内置 zh-cn，loading 文案为中文', () => {
    const wrapper = mount(FyButton, {
      props: { loading: true },
      global: { plugins: [ElementPlus] },
    })
    expect(wrapper.text()).toContain('加载中')
  })

  it('FyConfigProvider 注入 en 后 loading 文案变英文', () => {
    const wrapper = mount(withProvider(en), {
      global: { plugins: [ElementPlus] },
    })
    expect(wrapper.text()).toContain('Loading')
  })

  it('显式 label 在无 loading 时生效', () => {
    const wrapper = mount(FyButton, {
      props: { label: '提交' },
      global: { plugins: [ElementPlus] },
    })
    expect(wrapper.text()).toContain('提交')
  })

  it('注入自定义 locale 覆盖单条文案', () => {
    const custom: FyLocale = {
      ...zhCn,
      fy: { ...zhCn.fy, button: { loading: '拼命加载中' } },
    }
    const wrapper = mount(withProvider(custom), {
      global: { plugins: [ElementPlus] },
    })
    expect(wrapper.text()).toContain('拼命加载中')
  })
})
