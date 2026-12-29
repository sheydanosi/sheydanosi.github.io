import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Expand, X } from 'lucide-react'
import { PHOTO_CATEGORIES, SHOW, SHOW_CATEGORY } from '../data/atelierData'
import { readGallery, DEMO_KEY, GALLERY_UPDATED, TOKEN_KEY } from '../utils/gallery'
import type { PhotoItem } from '../types/atelier'
import { Photo } from './Common'

function Lightbox({ items, start, close }: {items: PhotoItem[], start: number, close: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(start)
  const item = items[index]
  const change = (delta: number) => setIndex(i => (i + delta + items.length) % items.length)
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => { el.close(); document.body.style.overflow = '' }
  }, [])
  return <dialog ref={dialog} className="viewer" aria-label="Просмотр работ" onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close() }}
    onKeyDown={e => { if (e.key === 'ArrowRight') change(1); if (e.key === 'ArrowLeft') change(-1) }}>
    <button className="circle exit" onClick={close} aria-label="Закрыть"><X/></button>
    <Photo src={item.src} alt={item.title}/>
    <div className="viewer-caption" aria-live="polite">
      <button className="circle" onClick={() => change(-1)} aria-label="Предыдущее фото"><ArrowLeft/></button>
      <div><small>{index + 1} / {items.length}</small><h3>{item.title}</h3><p>{item.description}</p></div>
      <button className="circle" onClick={() => change(1)} aria-label="Следующее фото"><ArrowRight/></button>
    </div>
  </dialog>
}

export function Gallery({ filter, select }: {filter: string, select: (value: string) => void}) {
  const [catalog, setCatalog] = useState<{items: PhotoItem[], demo: boolean}>()
  const [error, setError] = useState(false)
  const [opened, setOpened] = useState<number>()
  const version = useRef(0)
  function load() {
    const request = ++version.current
    setError(false)
    readGallery().then(data => {
      if (request === version.current) setCatalog(data)
    }).catch(() => { if (request === version.current) setError(true) })
  }
  useEffect(() => {
    load()
    function updated(event: Event) {
      version.current++
      setOpened(undefined)
      setError(false)
      setCatalog((event as CustomEvent).detail)
    }
    window.addEventListener(GALLERY_UPDATED, updated)
    function refresh(e: StorageEvent) { if (e.key === DEMO_KEY || e.key === TOKEN_KEY) { setOpened(undefined); load() } }
    window.addEventListener('storage', refresh)
    function restore(e: PageTransitionEvent) { if (e.persisted) load() }
    window.addEventListener('pageshow', restore)
    return () => {
      window.removeEventListener(GALLERY_UPDATED, updated)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', restore)
    }
  }, [])
  const items = catalog?.items.filter(item => !filter || item.category === filter) ?? []
  return <section className="wrap block-space" id="gallery">
    <h2>Работы ателье</h2>
    {catalog?.demo && <p className="note">Локальные изменения видны только в этом браузере.</p>}
    <div className="filters" role="group" aria-label="Фильтры галереи">
      {['', ...PHOTO_CATEGORIES].map(cat => <button key={cat} aria-pressed={filter === cat}
        onClick={() => select(cat)}>{cat || 'Все работы'}</button>)}
    </div>
    {error ? <div className="empty">Не удалось загрузить работы. <button className="link" onClick={load}>Повторить</button></div>
      : !catalog ? <p>Загружаем фотографии…</p>
      : !items.length ? <div className="empty">
        {filter === SHOW_CATEGORY ? SHOW.empty : 'В этом разделе пока нет фотографий.'}
        {filter && <button className="link" onClick={() => select('')}>Все работы <ArrowRight size={18}/></button>}
      </div>
      : <div className="gallery-grid">
        {items.map((item, i) => <button className="work" key={item.id} onClick={() => setOpened(i)}>
          <span className="work-image"><Photo src={item.src} loading="lazy" alt={item.title}/>
            <span className="circle"><Expand size={17}/></span></span>
          <span className="work-title">{item.title}</span>
        </button>)}
      </div>}
    {opened !== undefined && <Lightbox items={items} start={opened} close={() => setOpened(undefined)}/>}
  </section>
}
