// 最小 flat config：先保证 `pnpm lint` 可跑通，后续按需接入
// @vue/eslint-config-typescript / eslint-plugin-vue 等规则集。
export default [
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      'docs/.vitepress/cache/**',
      'coverage/**',
    ],
  },
]
