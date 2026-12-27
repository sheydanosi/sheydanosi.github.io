import { KeyRound } from 'lucide-react'
import { Brand } from './Common'
import { ATELIER_CONTACTS as c } from '../data/atelierData'

export function Footer() {
  return <footer><div className="wrap"><Brand/><span>{c.tagline}</span>
    <a className="link" href="?admin=1"><KeyRound size={15}/>Вход для мастера</a>
  </div></footer>
}
