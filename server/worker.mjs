import { createHash, sign, timingSafeEqual } from 'node:crypto'
import { Buffer } from 'node:buffer'

const ORIGIN = 'https://sheydanosi.github.io'
const REPO = '/repos/sheydanosi/sheydanosi.github.io'
const FILE = 'public/data/gallery.json'
const headers = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
  'Vary': 'Origin'
}
const response = (status, data) => Response.json(data, { status, headers })
class Problem extends Error {
  constructor(status, message) { super(message); this.status = status }
}
function check(ok) {
  if (!ok) throw new Problem(400, 'Проверьте подписи и формат снимков.')
}
async function github(path, token, method = 'GET', data) {
  const result = await fetch('https://api.github.com' + path, {
    method, redirect: 'manual',
    headers: {
      'User-Agent': 'sheydanosi-gallery',
      'Content-Type': 'application/json',
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + token
    },
    body: data && JSON.stringify(data)
  }).catch(() => { throw new Problem(502, 'Не удалось связаться с API GitHub.') })
  if (!result.ok) {
    if (path.endsWith('/installation') && result.status === 404) {
      throw new Problem(503, 'Приложение галереи ещё не установлено в репозитории.')
    }
    if (result.status === 401) throw new Problem(502, 'GitHub отклонил подпись приложения.')
    if ([409,422].includes(result.status)) throw new Problem(409, 'Галерея изменилась. Откройте мастерскую заново.')
    throw new Problem(502, 'GitHub не подтвердил операцию. Проверьте доступ приложения к галерее.')
  }
  return result.json().catch(() => { throw new Problem(502,'GitHub вернул неожиданный ответ.') })
}
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
async function installationToken(env) {
  const now = Math.floor(Date.now() / 1000)
  const payload = encode({alg:'RS256', typ:'JWT'}) + '.' + encode({iat:now-60, exp:now+300, iss:env.GH_CLIENT_ID})
  let jwt
  try {
    jwt = payload + '.' + sign('sha256', Buffer.from(payload), env.GH_PRIVATE_KEY).toString('base64url')
  } catch {
    throw new Problem(502, 'Проверьте ключ подписи приложения на сервере.')
  }
  const app = await github(REPO + '/installation', jwt)
  const result = await github('/app/installations/' + app.id + '/access_tokens', jwt, 'POST', {
    repositories: ['sheydanosi.github.io'], permissions: { contents: 'write' }
  })
  return result.token
}

async function sync(env, publish, body) {
  const token = await installationToken(env)
  const api = (path, data, method) => github(REPO + path, token, method || (data ? 'POST' : 'GET'), data)
  const head = await api('/commits/main')
  const file = await api('/contents/' + FILE + '?ref=' + head.sha)
  const current = JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'))
  if (!publish) return {items:current, sha:file.sha}
  if (body.sha !== file.sha) throw new Problem(409, 'Галерея изменилась. Откройте мастерскую заново.')
  const {items, images} = body
  check(Array.isArray(items) && items.length <= 1500 && Array.isArray(images))
  if (images.length > 15) throw new Problem(413,'Выберите до 15 снимков за один раз.')
  const existing = new Map(current.map(p => [p.id, p.src]))
  const photoData = new Map()
  for (const photo of images) {
    check(photo && typeof photo.id === 'string' && /^work-\d{13}-\d{1,2}$/.test(photo.id) &&
      !existing.has(photo.id) && !photoData.has(photo.id) && typeof photo.content === 'string' &&
      photo.content.length <= 4_500_000 && photo.content.startsWith('/9j/') && !/[^a-zA-Z0-9+/=]/.test(photo.content))
    const jpeg = Buffer.from(photo.content,'base64')
    check(jpeg.length >= 100 && jpeg.at(-2) === 255 && jpeg.at(-1) === 217)
    photoData.set(photo.id, photo.content)
  }
  const ids = new Set()
  const clean = items.map(item => {
    check(item && typeof item.id === 'string' && !ids.has(item.id))
    const {id, title, category, description = ''} = item
    ids.add(id)
    const src = photoData.has(id) ? 'images/gallery/' + id + '.jpg' : existing.get(id)
    check(src && src === item.src && typeof title === 'string' && title.trim() && title.length <= 100 &&
      typeof category === 'string' && category.length <= 80 && category.trim() &&
      typeof description === 'string' && description.length <= 400)
    return {id,src,title,category,description}
  })
  const content = JSON.stringify(clean,null,2) + '\n'
  check(Buffer.byteLength(content) < 950_000 && images.every(p => ids.has(p.id)))
  // No ref changes until the catalog and all its JPEG blobs are complete.
  const tree = []
  async function add(path, content, encoding) {
    const {sha} = await api('/git/blobs',{content,encoding})
    tree.push({path,mode:'100644',type:'blob',sha})
    return sha
  }
  for (const [id, data] of photoData) {
    await add('public/images/gallery/' + id + '.jpg',data,'base64')
  }
  const sha = await add(FILE,content,'utf-8')
  if (sha === file.sha) return {sha}
  const nextTree = await api('/git/trees',{base_tree:head.commit.tree.sha, tree})
  const commit = await api('/git/commits',{
    message:'Обновить работы ателье',tree:nextTree.sha, parents:[head.sha]
  })
  await api('/git/refs/heads/main',{sha:commit.sha,force:false},'PATCH')
  return {sha}
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (request.headers.get('Origin') !== ORIGIN || !['/catalog','/publish'].includes(path)) {
      return new Response(null,{status:404})
    }
    if (request.method === 'OPTIONS') return new Response(null,{status:204,headers})
    if (request.method !== 'POST') return response(405,{})
    if (!env.GH_PRIVATE_KEY || !env.GH_CLIENT_ID || !env.LOGIN_DIGEST) {
      return response(503,{error:'Сервер публикации ещё не подключён.'})
    }
    const key = request.headers.get('CF-Connecting-IP') || 'unknown'
    if (!(await env.ATTEMPTS.limit({key})).success) return response(429,{error:'Повторите попытку через минуту.'})
    const value = request.headers.get('Authorization') || ''
    const hash = createHash('sha256').update(value).digest()
    const expected = Buffer.from(env.LOGIN_DIGEST,'hex')
    if (expected.length !== hash.length || !timingSafeEqual(hash, expected)) return response(401,{error:'Войдите в мастерскую заново.'})
    try {
      if (Number(request.headers.get('Content-Length')) > 24_000_000) {
        throw new Problem(413, 'Загрузите фотографии небольшими группами.')
      }
      const body = path === '/publish' ? await request.json().catch(() => null) : {}
      check(body)
      return response(200,await sync(env,path === '/publish',body))
    } catch (err) {
      if (err instanceof Problem) return response(err.status,{error:err.message})
      return response(502,{error:'Не удалось получить подтверждение. Проверьте галерею перед повторной отправкой.'})
    }
  }
}
