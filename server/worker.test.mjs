import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync } from 'node:crypto'
import { readFileSync } from 'node:fs'
import worker from './worker.mjs'

const gallery = JSON.parse(readFileSync(new URL('../public/data/gallery.json', import.meta.url)))
const authorization = 'Bearer fake-test-login'
const env = {
  ATTEMPTS:{ limit:async () => ({success:true}) },
  GH_CLIENT_ID:'test',
  GH_PRIVATE_KEY:generateKeyPairSync('rsa', {modulusLength:2048}).privateKey,
  LOGIN_DIGEST:createHash('sha256').update(authorization).digest('hex'),
}
const headers = {origin:'https://sheydanosi.github.io',authorization}
const call = (path, body, options = headers) => worker.fetch(new Request('https://example.org/'+path,{
  method:'POST',headers:options,body:JSON.stringify(body)
}),env)

test('Публикация ограничена каталогом и фотографиями одного репозитория',async t => {
  const calls = []
  const ref = '/git/refs/heads/main'
  t.mock.method(globalThis,'fetch',async (url,opts) => {
    assert.equal(new URL(url).origin,'https://api.github.com')
    const path = new URL(url).pathname.replace('/repos/sheydanosi/sheydanosi.github.io','')
    const body = JSON.parse(opts.body || 'null')
    calls.push({path,body,method:opts.method})
    const json = item => Response.json(item)
    if (path === '/installation') return json({id:1})
    if (path === '/app/installations/1/access_tokens') {
      assert.deepEqual(body,{repositories:['sheydanosi.github.io'],permissions:{contents:'write'}})
      return json({token:'server-only-test'})
    }
    assert.equal(opts.headers.Authorization,'Bearer server-only-test')
    if (path === '/commits/main') return json({sha:'head',commit:{tree:{sha:'base'}}})
    if (path === '/contents/public/data/gallery.json') {
      assert.equal(new URL(url).search,'?ref=head')
      return json({sha:'before',content:Buffer.from(JSON.stringify(gallery)).toString('base64')})
    }
    if (path === '/git/commits') assert.deepEqual(body.parents,['head'])
    assert.ok(['/git/blobs','/git/trees','/git/commits',ref].includes(path))
    return json({sha:'new'})
  })
  assert.equal((await call('catalog',{}, {...headers,authorization:''})).status,401)
  assert.equal((await call('publish',{}, {...headers,origin:'https://example.org'})).status,404)
  assert.equal(calls.length,0)
  assert.deepEqual(await (await call('catalog',{})).json(),{items:gallery,sha:'before'})
  assert.equal((await call('publish',{sha:'old'})).status,409)
  const id = 'work-1700000000000-0'
  const photo = {id,src:'images/gallery/'+id+'.jpg',title:'Снимок',category:'Показ 9 января'}
  const content = readFileSync(new URL('../public/images/hero-atelier.jpg',import.meta.url)).toString('base64')
  const data = {sha:'before', images:[{id,content}], items:[photo,...gallery]}
  const invalid = {...data,items:[{...photo,src:'../index.html'}]}
  assert.equal((await call('publish',invalid)).status,400)
  assert.equal(calls.filter(c=>c.method!=='GET' && c.path.startsWith('/git')).length,0)
  assert.deepEqual(await (await call('publish',data)).json(),{sha:'new'})
  assert.deepEqual(calls.find(c=>c.path==='/git/trees').body.tree.map(x=>x.path),[
    'public/'+photo.src,'public/data/gallery.json'
  ])
  assert.deepEqual(calls.filter(c=>c.path===ref),[{path:ref,body:{sha:'new',force:false},method:'PATCH'}])
})
