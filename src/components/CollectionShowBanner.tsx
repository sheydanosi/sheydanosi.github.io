import { CalendarDays, ArrowDownRight } from 'lucide-react'
import { SHOW } from '../data/atelierData'
import { Photo, VK } from './Common'

export function CollectionShowBanner({ onShow }: {onShow: () => void}) {
  return <section id="show" className="show">
    <div className="wrap show-layout">
      <div className="show-copy">
        <span className="eyebrow"><CalendarDays size={17}/>{SHOW.badge}</span>
        <h2>{SHOW.title}</h2><p>{SHOW.description}</p>
        <div className="actions">
          <a href="#gallery" className="btn light" onClick={onShow}>Смотреть фото с показа <ArrowDownRight size={19}/></a>
          <VK label="Следить во ВКонтакте"/>
        </div>
      </div>
      <div className="runway"><Photo src="./images/show-jan9.jpg" alt="Белая блуза и брюки на подиуме Волжского фестиваля моды" loading="lazy"/></div>
    </div>
  </section>
}
