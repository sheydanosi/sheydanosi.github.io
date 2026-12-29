import type { PhotoItem } from '../types/atelier'
import { SERVER, validateGallery } from './gallery'

export type Account = { owner: string, repo: string, branch: string, token: string, access?: string }
export type Catalog = { items: PhotoItem[], sha: string }
const catalogPath = 'public/data/gallery.json'

async function serverRequest(access: string, action: 'catalog' | 'publish', body: object) {
  if (!['https://sheydanosi-upload.pages.dev', 'https://sheydanosi-gallery.vovkastepovoj.workers.dev'].includes(SERVER)) {
    throw new Error('Проверьте адрес сервера публикации.')
  }
  const result = await fetch(SERVER + '/' + action, {
    method:'POST', redirect:'error', credentials:'omit', cache:'no-store',
    headers:{Authorization:'Bearer ' + access, 'Content-Type':'application/json'},
    body:JSON.stringify(body),
    signal:AbortSignal.timeout(90000),
  })
  const data = await result.json().catch(() => null)
  if (!result.ok || !data?.sha) throw new Error(data?.error || 'Сервер публикации не ответил. Попробуйте ещё раз.')
  return data
}

export async function publishGallery(access: string, items: PhotoItem[], sha: string, jpeg: Record<string,string>) {
  const images = Object.entries(jpeg).map(([id,data]) => ({id, content:data.split(',')[1]}))
  const result = await serverRequest(access,'publish',{items,sha,images})
  return result.sha as string
}

async function contents(account: Account, path: string, data?: object) {
  const { owner, repo, token, branch } = account
  const valid = (s: string) => /^[\w.-]+$/.test(s) && s !== '.' && s !== '..'
  if (!valid(owner) || !valid(repo) || !token) throw new Error('Проверьте логин, имя репозитория и ключ.')
  const url = 'https://api.github.com/repos/' + owner + '/' + repo + '/contents/' + path +
    (data ? '' : '?ref=' + encodeURIComponent(branch))
  const response = await fetch(url, {
    method: data ? 'PUT' : 'GET',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token,
      ...(data && { 'Content-Type': 'application/json' }),
    },
    cache: 'no-store',
    redirect: 'error',
    body: data && JSON.stringify({...data, branch}),
  })
  if (!response.ok) {
    const errors: Record<number, string> = {
      401: 'Ключ недействителен или истёк. Смените ключ.',
      403: 'GitHub отклонил запрос. Проверьте разрешение Contents на запись и лимит запросов.',
      404: 'Проверьте владельца, имя репозитория, доступ и файл public/data/gallery.json.',
      409: 'Данные изменились на другом устройстве. Обновите страницу и проверьте галерею.',
      422: 'Не удалось записать файл. Проверьте права на основную ветку и обновите галерею.',
    }
    throw new Error(errors[response.status] || 'Ошибка GitHub ' + response.status + '. Повторите попытку позже.')
  }
  return response.json()
}

export async function loadCatalog(account: Account): Promise<Catalog> {
  if (account.access) {
    const data = await serverRequest(account.access,'catalog',{})
    return {sha:data.sha,items:validateGallery(data.items)}
  }
  const file = await contents(account, catalogPath)
  if (!file.sha || !file.content) throw new Error('Не удалось прочитать gallery.json. Проверьте размер и формат файла.')
  const bytes = Uint8Array.from(atob(file.content), c => c.charCodeAt(0))
  return { sha: file.sha, items: validateGallery(JSON.parse(new TextDecoder().decode(bytes))) }
}

export async function uploadPhoto(account: Account, src: string, jpeg: string) {
  if (!/^images\/gallery\/work-\d+-\d+\.jpg$/.test(src)) throw new Error('Некорректное имя фотографии.')
  await contents(account, 'public/' + src, { message: 'Фото ателье ' + src, content: jpeg.split(',')[1] })
}

export async function saveCatalog(account: Account, items: PhotoItem[], sha: string) {
  // Отправляем SHA открытой версии. GitHub отклонит запись поверх чужой правки.
  if (!sha) throw new Error('Обновите страницу перед сохранением.')
  const bytes = new TextEncoder().encode(JSON.stringify(validateGallery(items), null, 2) + '\n')
  let binary = ''
  for (const n of bytes) binary += String.fromCharCode(n)
  const response = await contents(account, catalogPath, {
    message: 'Обновить галерею ателье', content: btoa(binary), sha,
  })
  return response.content.sha as string
}
