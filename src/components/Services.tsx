import { ArrowUpRight } from 'lucide-react'
import { SERVICES } from '../data/atelierData'

export function Services({ select }: {select: (id: string) => void}) {
  return <section id="services" className="wrap block-space">
    <h2>Услуги ателье</h2>
    <div className="service-grid">{SERVICES.map(({id, title, description, icon: Icon}) =>
      <a className="card service" key={id} href="#prices" onClick={() => select(id)}>
        <Icon size={33} strokeWidth={1.3}/><h3>{title}</h3><p>{description}</p>
        <span className="link">Посмотреть цены <ArrowUpRight size={18}/></span>
      </a>)}</div>
  </section>
}
