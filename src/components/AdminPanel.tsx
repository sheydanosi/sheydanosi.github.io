import { useEffect, useState, useRef, type FormEvent } from 'react'
import { ArrowLeft, ArrowUpToLine, ImagePlus, LogOut, Save, Trash2, X } from 'lucide-react'
import { Photo } from './Common'
import { ADMIN_CONFIG, PHOTO_CATEGORIES, PASSWORD_CHECK, SHOW_CATEGORY } from '../data/atelierData'
import type { PhotoItem } from '../types/atelier'
import { optimizeImage } from '../utils/imageOptimizer'
import { loadCatalog, uploadPhoto, saveCatalog, publishGallery, type Account } from '../utils/githubSync'
import { AUTH_KEY, DEMO_KEY, TOKEN_KEY, GALLERY_UPDATED, localData, readGallery, SERVER } from '../utils/gallery'
import { passwordKey, savedKey, unlock, sealToken, galleryAccess } from '../utils/adminKey'

type Draft = PhotoItem & { file: File }
type State = {error?: boolean, message: string}
const errorText = (err: unknown) => err instanceof TypeError ? 'Проверьте соединение с интернетом и повторите попытку.'
  : err instanceof Error ? err.message : 'Не удалось сохранить изменения.'

function Fields({ item, change }: {item: PhotoItem, change: (patch: Partial<PhotoItem>) => void}) {
  return <div className="fields">
    <label>Подпись к фото<input required maxLength={100} value={item.title} placeholder="Вечернее платье с показа 9 января"
      onChange={e => change({title:e.target.value})}/></label>
    <label>Категория<select value={item.category} onChange={e => change({category:e.target.value})}>
      {PHOTO_CATEGORIES.map(cat => <option key={cat}>{cat}</option>)}
    </select></label>
    <label className="check"><input type="checkbox" checked={item.category === SHOW_CATEGORY}
      onChange={e => change({category:e.target.checked ? SHOW_CATEGORY : PHOTO_CATEGORIES[1]})}/>Коллекция 9 января</label>
    <label>Короткое описание<textarea maxLength={400} rows={2} value={item.description || ''} placeholder="Ткань, детали пошива (необязательно)"
      onChange={e => change({description:e.target.value})}/></label>
  </div>
}

export default function AdminPanel({close}: {close: (gallery?: boolean) => void}) {
  const [account, setAccount] = useState<Account>()
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(true)
  const [status, setStatus] = useState<State>({message:''})
  const [sha, setSha] = useState('')
  const [items, setItems] = useState<PhotoItem[]>([])
  const [pending, setPending] = useState<Draft[]>([])
  const [dirty, setDirty] = useState(false)
  const [drag, setDrag] = useState(false)
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const urls = useRef(new Set<string>())
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const all = urls.current
    return () => all.forEach(url => URL.revokeObjectURL(url))
  }, [])
  useEffect(() => {
    if (!dirty && !pending.length && !(busy && account)) return
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); e.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, pending, busy, account])

  const [tokenInput, setTokenInput] = useState('')
  const [connectionError, setConnectionError] = useState(false)
  const online = Boolean(account?.access || account?.token)
  const keyRef = useRef<CryptoKey | undefined>(undefined)
  const modal = useRef<HTMLDialogElement>(null)
  const settings = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const el = modal.current!
    const overflow = document.body.style.overflow
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => { el.close(); document.body.style.overflow = overflow }
  }, [])

  function dismiss(gallery = false) {
    if (busy && account) return
    if ((pending.length || dirty) && !confirm('Закрыть мастерскую без сохранения изменений?')) return
    close(gallery)
  }

  function showGallery(photos: PhotoItem[], demo: boolean, images: Record<string,string> = {}) {
    // Показываем готовые JPEG сразу, пока GitHub Pages публикует сборку.
    const items = photos.map(item => ({...item, src:images[item.id] || item.src}))
    window.dispatchEvent(new CustomEvent(GALLERY_UPDATED, {detail:{items, demo}}))
  }

  async function enter(previous?: CryptoKey) {
    setBusy(true)
    setStatus({message:'Открываем мастерскую…'})
    try {
      if (!crypto.subtle) throw new Error('Для входа откройте сайт по HTTPS или на localhost.')
      const key = previous || await passwordKey(password)
      await unlock(key, ADMIN_CONFIG.masterPassword || PASSWORD_CHECK)
      keyRef.current = key
      setPassword('')
      const credentials: Account = {
        owner:ADMIN_CONFIG.githubOwner, repo:ADMIN_CONFIG.githubRepo,
        branch:ADMIN_CONFIG.githubBranch, token:'',
      }
      let message = ''
      if (!previous && remember) {
        try {
          await savedKey('save', key)
          localStorage.setItem(AUTH_KEY, 'remembered')
        } catch { message = 'Браузер не смог запомнить вход. В следующий раз введите пароль снова.' }
      }
      const stored = localData(TOKEN_KEY)
      try {
        if (SERVER) {
          const access = await galleryAccess(key)
          const catalog = await loadCatalog({...credentials,access})
          credentials.access = access
          setItems(catalog.items)
          setSha(catalog.sha)
          showGallery(catalog.items, false)
        } else if (stored) {
          const token = await unlock(key, stored).catch(() => {
            throw new Error('Не удалось прочитать сохранённый токен. Введите его заново.')
          })
          const catalog = await loadCatalog({...credentials, token})
          credentials.token = token
          setItems(catalog.items)
          setSha(catalog.sha)
        } else {
          setItems((await readGallery()).items)
        }
        setConnectionError(false)
        setStatus({message})
      } catch (e) {
        setConnectionError(true)
        setStatus({error:true, message:errorText(e)})
      }
      setAccount(credentials)
    } catch (e) {
      if (previous) await savedKey('forget').catch(() => {})
      setStatus({error:true, message:errorText(e)})
    } finally { setBusy(false) }
  }

  async function connect(e: FormEvent) {
    e.preventDefault()
    if (!account || !keyRef.current || busy || !tokenInput.trim()) return
    if (dirty && !confirm('Загрузить список работ из GitHub и отменить несохранённые правки галереи?')) return
    const credentials = {...account, access:undefined, token:tokenInput.trim()}
    setBusy(true)
    setStatus({message:'Проверяем доступ к галерее…'})
    try {
      const catalog = await loadCatalog(credentials)
      const encrypted = await sealToken(keyRef.current, credentials.token)
      localStorage.setItem(TOKEN_KEY, JSON.stringify(encrypted))
      setTokenInput('')
      setAccount(credentials)
      setItems(catalog.items)
      setSha(catalog.sha)
      setDirty(false)
      setConnectionError(false)
      showGallery(catalog.items, false, previews)
      if (settings.current) settings.current.open = false
      setStatus({message:'Токен сохранён на этом устройстве. Загружена галерея с GitHub.'})
    } catch (e) { setStatus({error:true, message:errorText(e)}) }
    finally { setBusy(false) }
  }

  useEffect(() => {
    try {
      if (localStorage.getItem(AUTH_KEY) === 'remembered') {
        savedKey('read').then(key => key ? enter(key) : setBusy(false)).catch(() => setBusy(false))
        return
      }
    } catch { /* Вход доступен и без запоминания. */ }
    setBusy(false)
  }, [])

  function login(e: FormEvent) {
    e.preventDefault()
    void enter()
  }
  function release(src: string) {
    URL.revokeObjectURL(src)
    urls.current.delete(src)
  }
  async function logout() {
    if ((pending.length || dirty) && !confirm('Выйти и отменить несохранённые изменения?')) return
    try {
      localStorage.removeItem(AUTH_KEY)
      localStorage.removeItem(TOKEN_KEY)
    } catch { /* Сохранение в браузере недоступно. */ }
    keyRef.current = undefined
    setTokenInput(''); setConnectionError(false)
    const warning = await savedKey('forget').then(() => '').catch(() => 'Чтобы забыть вход, очистите данные сайта в браузере.')
    urls.current.forEach(release)
    setAccount(undefined); setRemember(false); setItems([])
    setDirty(false); setPending([]); setStatus({message:warning}); setPreviews({}); setSha('')
  }
  function choose(files: FileList | null) {
    if (!files?.length || busy) return
    const drafts = Array.from(files).filter(file => /^image\/(jpeg|png|webp|avif|heic|heif|gif)$/i.test(file.type)).map(file => {
      const src = URL.createObjectURL(file)
      urls.current.add(src)
      return { file, src, id: src, title:'', category: PHOTO_CATEGORIES[1], description:'' }
    })
    setPending(prev => [...prev,...drafts])
    setStatus(drafts.length === files.length ? {message:''} : {error:true, message:'Часть файлов не распознана. Выберите снимки JPEG, PNG или WebP.'})
  }

  async function commit(publish: boolean, existing = items) {
    if (!account || busy) return
    const drafts = publish ? pending : []
    if (account.access && drafts.length > 15) {
      setStatus({error:true,message:'Выберите до 15 снимков за один раз.'})
      return
    }
    if ([...drafts, ...existing].some(item => !item.title.trim())) {
      setStatus({error:true, message:'Добавьте подпись к каждой работе.'})
      return
    }
    setBusy(true)
    try {
      const now = Date.now()
      const fresh: PhotoItem[] = []
      const jpeg: Record<string,string> = {}
      for (const [i,draft] of drafts.entries()) {
        setStatus({message:'1/3 Сжимаем фотографии… ' + (i+1) + ' из ' + drafts.length})
        const id = 'work-' + now + '-' + i
        jpeg[id] = await optimizeImage(draft.file)
        fresh.push({ id, title:draft.title.trim(), description:draft.description?.trim(), category:draft.category,
          src:online ? 'images/gallery/' + id + '.jpg' : jpeg[id] })
      }
      const next = [...fresh,...existing]
      if (online) {
        if (account.access) {
          setStatus({message:'Сохраняем изменения на сайте…'})
          setSha(await publishGallery(account.access, next, sha, jpeg))
        } else {
          for (const [i,item] of fresh.entries()) {
            setStatus({message:'2/3 Отправляем снимки на сайт… ' + (i+1) + ' из ' + fresh.length})
            await uploadPhoto(account, item.src, jpeg[item.id])
          }
          setStatus({message:publish ? '3/3 Обновляем галерею…' : 'Обновляем галерею…'})
          setSha(await saveCatalog(account, next, sha))
        }
        setPreviews(prev => ({...prev,...jpeg}))
        setStatus({message:'Готово! Галерея обновлена. Другие посетители увидят изменения после публикации GitHub Pages.'})
      } else {
        try { localStorage.setItem(DEMO_KEY, JSON.stringify(next)) }
        catch { throw new Error('Мало места в браузере. Уберите несколько снимков или используйте режим GitHub. Изменения не сохранены.') }
        setStatus({message:'Готово! Изменения видны в галерее на этом устройстве.'})
      }
      if (publish) { pending.forEach(d => release(d.src)); setPending([]) }
      showGallery(next, !online, {...previews,...jpeg})
      setItems(next); setDirty(false)
    } catch(e) { setStatus({error:true, message:errorText(e)}) }
    finally { setBusy(false) }
  }

  function edit(next: PhotoItem[]) {
    setItems(next); setDirty(true); setStatus({message:''})
  }
  return <dialog className={'admin' + (account ? '' : ' login-modal')} ref={modal}
    aria-label={account ? 'Мастерская Татьяны' : 'Вход для мастера'}
    onCancel={e => {e.preventDefault(); dismiss()}}>
    <div className="admin-top"><div className="wrap">
      <button className="link" disabled={busy} onClick={() => dismiss(true)}><ArrowLeft size={17}/>К галерее сайта</button>
      {account && <button className="link" disabled={busy} onClick={logout}><LogOut size={17}/>Выйти</button>}
      <button className="circle" aria-label="Закрыть мастерскую" disabled={busy} onClick={() => dismiss()}><X/></button>
    </div></div>
    <div className="wrap admin-content">
      {account && <h2 className="admin-title">Мастерская Татьяны</h2>}
      {status.message && <div role="status" className={'notice' + (status.error ? ' error' : '')}>{status.message}</div>}
      {!account ? <div className="card login">
        <h2>Вход для мастера</h2>
        <form onSubmit={login}><fieldset className="fields" disabled={busy}>
          <label>Пароль<input type="password" required autoComplete="current-password" value={password}
            onChange={e => setPassword(e.target.value)}/></label>
          <label className="check"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/>Запомнить меня на этом телефоне / компьютере</label>
          <button className="btn solid">Войти</button>
        </fieldset></form>
      </div> : <fieldset disabled={busy}>
        <p className="mode">{connectionError ? 'Галерея недоступна. Проверьте связь и откройте мастерскую повторно.' :
          online ? 'Публикация на сайте' : 'Локальный режим • Снимки видны только в этом браузере'}</p>
        <details className="access" ref={settings}>
          <summary>Расширенные настройки</summary>
          <form className="fields" onSubmit={connect}>
            <p>Резервный доступ для администратора с правом записи Contents в {ADMIN_CONFIG.githubRepo}. Сохраняйте его только на личном устройстве. «Выйти» удалит токен и сохранённый вход.</p>
            <label>GitHub Token<input type="password" autoComplete="off" required value={tokenInput}
              placeholder={account.token ? 'Заменить токен' : 'Вставьте токен'} onChange={e => setTokenInput(e.target.value)}/></label>
            <button className="btn outline-btn" disabled={!tokenInput.trim()}>Сохранить токен</button>
          </form>
        </details>
        {!connectionError && <>
        <div className={'drop' + (drag ? ' drag' : '')}
          onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
          onDrop={e => {e.preventDefault(); setDrag(false); choose(e.dataTransfer.files)}}>
          <input ref={picker} type="file" accept="image/*" multiple hidden
            onChange={e => { choose(e.target.files); e.target.value = '' }}/>
          <button className="btn solid" onClick={() => picker.current?.click()}><ImagePlus/>Выбрать фото</button>
          <p>Или перетащите сюда несколько снимков. Размер подберём автоматически.</p>
        </div>
        {pending.length > 0 && <>
          <h2>Новые работы ({pending.length})</h2>
          <div className="admin-grid">{pending.map(d =>
            <article className="card editor" key={d.id}>
              <Photo src={d.src} alt={d.file.name}/>
              <button className="circle remove" aria-label="Убрать снимок" onClick={() => {
                release(d.src); setPending(pending.filter(p => p.id !== d.id))
              }}><X/></button>
              <Fields item={d} change={patch => setPending(pending.map(p => p.id === d.id ? {...p,...patch} : p))}/>
            </article>)}</div>
          <button className="btn solid publish" onClick={() => commit(true)}>{online ? 'Опубликовать' : 'Сохранить на этом устройстве'}</button>
          {dirty && <p>Правки существующих работ тоже сохранятся.</p>}
        </>}
        <h2>Галерея ({items.length})</h2>
        <p>«Вверх» переносит работу на первое место. «Удалить» убирает её из галереи.{online && ' Исходный файл в GitHub останется.'}</p>
        <div className="admin-grid">{items.map((item,i) =>
          <article className="card editor" key={item.id}>
            <Photo src={previews[item.id] || item.src} alt={item.title} loading="lazy"/>
            <Fields item={item} change={patch => edit(items.map(p => p.id === item.id ? {...p,...patch} : p))}/>
            <div className="editor-actions">
              <button className="link" disabled={!i} onClick={() => edit([item,...items.filter(p => p.id !== item.id)])}><ArrowUpToLine size={17}/>Вверх</button>
              <button className="link" onClick={() => {
                if (confirm('Убрать «' + item.title + '» из галереи?' + (dirty ? ' Остальные правки галереи тоже сохранятся.' : ''))) {
                  void commit(false, items.filter(p => p.id !== item.id))
                }
              }}><Trash2 size={17}/>Удалить</button>
            </div>
          </article>)}</div>
        {dirty && <div className="save-bar"><button className="btn solid" onClick={() => commit(false)}><Save size={18}/>Сохранить изменения</button></div>}
        {!online && <button className="link" onClick={async () => {
          if (!confirm('Стереть локальные изменения и вернуть исходную галерею?')) return
          try {
            const original = await readGallery(false)
            localStorage.removeItem(DEMO_KEY)
            showGallery(original.items, false)
            setItems(original.items); setDirty(false); setStatus({message:'Исходная галерея восстановлена.'})
          } catch (e) { setStatus({error:true, message:errorText(e)}) }
        }}>Вернуть галерею сайта</button>}
        </>}
      </fieldset>}
    </div>
  </dialog>
}
