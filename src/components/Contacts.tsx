import { useState } from 'react'
import { Copy, Clock, MapPin, ArrowUpRight } from 'lucide-react'
import { ATELIER_CONTACTS as c } from '../data/atelierData'
import { VK } from './Common'

export function Contacts() {
  const [message, setMessage] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(c.phoneRaw)
      setMessage('Номер скопирован')
    } catch {
      setMessage('Скопируйте номер вручную ' + c.phoneRaw)
    }
    setTimeout(() => setMessage(''), 3200)
  }
  return <section className="wrap block-space" id="contacts">
    <h2>Контакты</h2>
    <div className="contacts">
      <div>
        <h3>Мастер {c.masterName}</h3>
        <div className="phone-row"><a href={'tel:' + c.phoneRaw}>{c.phoneDisplay}</a>
          <button className="circle" aria-label="Скопировать номер" title="Скопировать номер" onClick={copy}><Copy size={18}/></button>
          {message && <span className="toast" role="status">{message}</span>}
        </div>
        <VK label={c.vkGroupName}/>
      </div>
      <div><MapPin/><h3>Адрес ателье</h3><p>{c.fullAddress.replace('1 этаж', '1\u00a0этаж')}</p>
        <p className="entrance">{c.entrance}</p>
        <div className="map-actions">
          <a href={c.gisUrl} className="btn outline-btn" target="_blank" rel="noreferrer">Открыть в 2ГИС <ArrowUpRight size={16}/></a>
          <a href={c.yandexMapsUrl} className="btn outline-btn" target="_blank" rel="noreferrer">Яндекс Карты <ArrowUpRight size={16}/></a>
        </div>
      </div>
      <div><Clock/><h3>График работы</h3>
        {c.schedule.split(', ').map(row => <p key={row}>{row}</p>)}
      </div>
    </div>
  </section>
}
