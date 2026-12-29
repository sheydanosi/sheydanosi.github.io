import { KeyRound } from 'lucide-react'
import { Brand } from './Common'
import { ATELIER_CONTACTS as c } from '../data/atelierData'

export function Footer({ open }: { open: () => void }) {
  return <footer><div className="wrap"><Brand/><div className="footer-info"><span>{c.tagline}</span><p>{c.schedule}</p></div>
    <button className="link" onClick={open} aria-haspopup="dialog"><KeyRound size={15}/>Для мастера</button>
  </div></footer>
}
