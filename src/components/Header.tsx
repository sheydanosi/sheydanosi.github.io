import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { ATELIER_CONTACTS as c, NAV } from '../data/atelierData'
import { Brand, Call } from './Common'

export function Header() {
  const [open, setOpen] = useState(false)
  return <header onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
    <div className="wrap header-row">
      <Brand/>
      <nav id="menu" className={open ? 'is-open' : ''} aria-label="Разделы сайта">
        {NAV.map(([id, title]) => <a href={'#' + id} key={id} onClick={() => setOpen(false)}>{title}</a>)}
      </nav>
      <div className="header-actions">
        <a className="number" href={'tel:' + c.phoneRaw}>{c.phoneDisplay}</a>
        <Call/>
        <button className="menu-toggle circle" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Закрыть меню' : 'Открыть меню'} onClick={() => setOpen(!open)}>
          {open ? <X/> : <Menu/>}
        </button>
      </div>
    </div>
    {open && <button className="menu-shade" aria-label="Свернуть навигацию" onClick={() => setOpen(false)}/>}
  </header>
}
