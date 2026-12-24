import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: {
        index: resolve(root, 'src/index.ts'),
        'locales/zh-cn': resolve(root, 'src/locales/zh-cn.ts'),
        'locales/en': resolve(root, 'src/locales/en.ts'),
      },
      formats: ['es'],
      // vite>=5.1 支持；决定 CSS 产物名，与 exports 的 ./style.css 对齐
      cssFileName: 'style',
    },
    rollupOptions: {
      // peer 依赖不打进包，避免运行时双实例
      external: [/^vue/, /^element-plus/, /^@element-plus\//],
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
      },
    },
  },
})
