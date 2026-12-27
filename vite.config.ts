import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { galleryKey, passwordKey } from './src/utils/adminKey'

// Обрабатываем настройки до компиляции TypeScript. Не отдаём исходные секреты браузеру.
function adminConfig(mode: string): Plugin {
  const env = loadEnv(mode, '.', 'ATELIER_')
  return {
    name: 'atelier-admin-config',
    enforce: 'pre',
    async transform(code, id) {
      if (!id.split('?')[0].endsWith('/src/data/atelierData.ts')) return
      const block = code.match(/export const ADMIN_CONFIG = (\{[\s\S]*?\n\})/)
      if (!block) throw new Error('Проверьте формат ADMIN_CONFIG в atelierData.ts')
      const config: Record<string,string> = JSON.parse(block[1])
      const password = env.ATELIER_MASTER_PASSWORD || config.masterPassword
      const token = (env.ATELIER_GITHUB_TOKEN || config.githubToken).trim()
      const owner = env.ATELIER_GITHUB_OWNER || config.githubOwner
      if (!password || (token && (!owner || !password.trim() || password === 'tanya2026'))) {
        throw new Error('Для публикации укажите владельца GitHub и замените пример пароля на уникальный пароль.')
      }
      const salt = crypto.getRandomValues(new Uint8Array(16))
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const key = await galleryKey(await passwordKey(password), salt)
      const encrypted = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, new TextEncoder().encode(token))
      const envelope = btoa(String.fromCharCode(...salt, ...iv, ...new Uint8Array(encrypted)))
      const client = {
        masterPassword: token ? '' : envelope,
        githubOwner: owner,
        githubRepo: env.ATELIER_GITHUB_REPO || config.githubRepo,
        githubBranch: env.ATELIER_GITHUB_BRANCH || config.githubBranch || 'main',
        githubToken: token ? envelope : '',
      }
      return {code:code.replace(block[0], () => 'export const ADMIN_CONFIG = ' + JSON.stringify(client)), map:null}
    },
  }
}

export default defineConfig(({mode}) => ({
  base: './',
  plugins: [adminConfig(mode), react(), tailwindcss()],
}))
