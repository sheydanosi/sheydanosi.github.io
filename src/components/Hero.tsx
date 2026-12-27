import { useState } from 'react'
import { ArrowLeft, ArrowRight, MapPin, Scissors } from 'lucide-react'
import { ATELIER_CONTACTS as c, HERO } from '../data/atelierData'
import { Call, VK, Photo } from './Common'

function Seal() {
  return <div className="seal" aria-hidden="true">
    <svg viewBox="0 0 120 120">
      <defs>
        <path id="topArc" d="M15 60a45 45 0 0 1 90 0"/>
        <path id="baseArc" d="M11 60a49 49 0 0 0 98 0"/>
      </defs>
      <circle cx="60" cy="60" r="56" stroke="currentColor" fill="none" strokeDasharray="2.6 2.6"/>
      <circle cx="60" cy="60" r="36" stroke="currentColor" strokeWidth=".65" fill="none"/>
      <text><textPath href="#topArc" startOffset="50%">РУЧНАЯ РАБОТА</textPath></text>
      <text><textPath href="#baseArc" startOffset="50%">ШЕЙ ДА НОСИ</textPath></text>
      <circle cx="14" cy="63" r="2"/><circle cx="106" cy="63" r="2"/>
    </svg>
    <Scissors strokeWidth={1.1}/>
  </div>
}

export function Hero() {
  const [index, setIndex] = useState(0)
  const [image, title, position] = HERO.photos[index]
  const change = (by: number) => setIndex((index + by + HERO.photos.length) % HERO.photos.length)
  return <section className="hero wrap" aria-labelledby="hero-heading">
    <div className="hero-copy">
      <a className="location" target="_blank" rel="noreferrer" href={c.yandexMapsUrl}>
        <MapPin size={17}/>{c.city.split(',')[0]}<span>•</span>{c.address}
      </a>
      <h1 id="hero-heading">{HERO.lines.slice(0, 3).map(line => <span key={line}>{line} </span>)}
        <em>{HERO.lines[3]}
          <svg viewBox="0 0 440 24" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 18Q120 -4 303 7Q380 11 430 19Q344 8 229 8Q97 8 2 18Z" fill="currentColor"/>
          </svg>
        </em>
      </h1>
      <div className="actions"><Call label="Позвонить Татьяне"/><VK label="Написать во ВКонтакте"/></div>
      <ul className="qualities">{HERO.qualities.map(({icon: Icon, title}) =>
        <li key={title}><Icon size={33} strokeWidth={1.35}/><span>{title}</span></li>
      )}</ul>
    </div>
    <figure className="hero-art">
      <div className="portrait">
        <Photo src={'./images/' + image} alt={title} style={{objectPosition:position}} fetchPriority="high"/>
        <figcaption>
          <span aria-live="polite"><small>Работы ателье</small>{title}</span>
          <span className="flex gap-2">
            <button className="circle" onClick={() => change(-1)} aria-label="Предыдущая работа"><ArrowLeft/></button>
            <button className="circle" onClick={() => change(1)} aria-label="Следующая работа"><ArrowRight/></button>
          </span>
        </figcaption>
      </div>
      <Seal/>
    </figure>
  </section>
}
