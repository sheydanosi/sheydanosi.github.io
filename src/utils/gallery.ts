import type { PhotoItem } from '../types/atelier'

export const DEMO_KEY = 'shey:gallery:' + location.pathname
export const AUTH_KEY = 'shey:account:' + location.pathname

export const TOKEN_KEY = 'shey:token:' + location.pathname
export const GALLERY_UPDATED = 'shey:gallery-updated'
export const SERVER = location.origin === 'https://sheydanosi.github.io'
  ? import.meta.env.VITE_GALLERY_SERVER || '' : ''

export function validateGallery(value: unknown): PhotoItem[] {
  if (!Array.isArray(value) || !value.every(p => p && typeof p.id === 'string' &&
      typeof p.src === 'string' && typeof p.title === 'string' && typeof p.category === 'string' &&
      (!p.description || typeof p.description === 'string')) ||
      new Set(value.map(p => p.id)).size !== value.length) {
    throw new Error('Проверьте структуру gallery.json и уникальность номеров фотографий.')
  }
  return value
}

export function localData(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch { return null }
}

export async function readGallery(useDemo = true) {
  const demo = useDemo && !SERVER && !localData(TOKEN_KEY) && localData(DEMO_KEY)
  if (demo) return { items: validateGallery(demo), demo: true }
  const result = await fetch(`./data/gallery.json?t=${Date.now()}`, { cache: 'no-store' })
  if (!result.ok) throw new Error('Не удалось открыть галерею. Проверьте подключение и повторите попытку.')
  return { items: validateGallery(await result.json()), demo: false }
}
