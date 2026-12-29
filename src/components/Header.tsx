import { useState } from 'react'
import { Clock, Menu, X } from 'lucide-react'
import { ATELIER_CONTACTS as c, NAV } from '../data/atelierData'
import { Brand, Call } from './Common'

export function Header() {
  const [open, setOpen] = useState(false)
  const [hours, setHours] = useState(false)
  return <header onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); setHours(false) } }}>
    <div className="wrap header-row">
      <Brand/>
      <nav id="menu" className={open ? 'is-open' : ''} aria-label="Разделы сайта">
        {NAV.map(([id, title]) => <a href={'#' + id} key={id} onClick={() => setOpen(false)}>{title}</a>)}
      </nav>
      <div className="header-actions">
        <div className="header-contact" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setHours(false) }}>
          <a className="number" href={'tel:' + c.phoneRaw}>{c.phoneDisplay}</a>
          <button className="hours-toggle" aria-label="График работы" aria-expanded={hours} aria-controls="hours"
            onClick={() => {setOpen(false); setHours(!hours)}}><Clock size={15}/><span>График работы</span></button>
          <div className="hours-card card" id="hours" hidden={!hours}>
            {c.schedule.split(', ').map(row => <p key={row}>{row}</p>)}
          </div>
        </div>
        <Call/>
        <button className="menu-toggle circle" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Закрыть меню' : 'Открыть меню'} onClick={() => {setHours(false); setOpen(!open)}}>
          {open ? <X/> : <Menu/>}
        </button>
      </div>
    </div>
    {open && <button className="menu-shade" aria-label="Свернуть навигацию" onClick={() => setOpen(false)}/>}
  </header>
}
