import { useState, type ImgHTMLAttributes } from 'react'
import { Phone, Scissors } from 'lucide-react'
import { ATELIER_CONTACTS as contact } from '../data/atelierData'

export function Brand() {
  return <a className="brand" href="./" aria-label={contact.name + ' — главная'}>
    <img src="./needle.svg" alt="" width="52" height="52" />{contact.name}
  </a>
}

export function Call({ label = 'Позвонить' }) {
  return <a className="btn solid" href={'tel:' + contact.phoneRaw}><Phone size={18}/>{label}</a>
}

export function VK({ label = 'ВКонтакте' }) {
  return <a className="btn outline-btn" href={contact.vkUrl} target="_blank" rel="noopener noreferrer">
    <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true">
      <rect width="24" height="24" rx="7"/>
      <path fill="var(--vk-paper, #FAF7F2)" d="M3.2 7h3C6.5 11 8 13.2 10 13.6V7h2.8v3.8c1.8-.2 3.4-2 4-3.8h2.9a8 8 0 0 1-3.8 5c1.7.6 3.6 2.2 4.4 5H17c-.7-2-2-3.4-4.2-3.6V17h-.5C6.8 17 3.7 13.4 3.2 7Z"/>
    </svg>{label}
  </a>
}

export function Photo(props: ImgHTMLAttributes<HTMLImageElement>) {
  const [missing, setMissing] = useState<string>()
  return missing === props.src
    ? <span role="img" aria-label={props.alt} className="missing"><Scissors size={46} strokeWidth={1.15}/>{contact.name}</span>
    : <img {...props} alt={props.alt || ''} onError={() => setMissing(props.src)}/>
}
