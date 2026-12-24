import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const root = fileURLToPath(new URL('.', import.meta.url))
const uiSrc = resolve(root, '../packages/ui/src')
const utilsSrc = resolve(root, '../packages/utils/src')

// 直接别名到源码，改库代码 playground 秒级热更，无需先 build
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@fuyao-plus/ui': resolve(uiSrc, 'index.ts'),
      '@fuyao-plus/utils': resolve(utilsSrc, 'index.ts'),
    },
  },
})
