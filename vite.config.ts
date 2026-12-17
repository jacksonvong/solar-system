import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const root = dirname(fileURLToPath(import.meta.url))

function ensureTextures(): Plugin {
  let pending: Promise<void> | undefined

  const run = () => {
    pending ??= new Promise<void>((resolve, reject) => {
      const child = spawn(process.execPath, [join(root, 'scripts/fetch-textures.mjs')], {
        cwd: root,
        stdio: 'inherit',
      })
      child.on('error', reject)
      child.on('exit', (code) => {
        if (code === 0) resolve()
        else reject(new Error(`fetch-textures exited with code ${code}`))
      })
    })
    return pending
  }

  return {
    name: 'ensure-textures',
    async configureServer() {
      await run()
    },
    async buildStart() {
      await run()
    },
  }
}

export default defineConfig({
  plugins: [react(), ensureTextures()],
  base: './',
  build: {
    chunkSizeWarningLimit: 1600,
  },
})
