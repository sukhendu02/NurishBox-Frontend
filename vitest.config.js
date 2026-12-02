import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

export default mergeConfig(viteConfig, defineConfig({
  test: {
    environment: 'jsdom',
    include: ['test/unit/**/*.{test,spec}.{js,jsx}'],
    setupFiles: ['./test/setup.js'],
  },
}))
