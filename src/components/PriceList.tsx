import { useEffect, useRef, useState } from 'react'
import { Check, Info, Plus, Search } from 'lucide-react'
import { OrderEstimate, type OrderLine } from './OrderEstimate'
import { PRICE_CATEGORIES, PRICE_INTRO_NOTE, WORK_CONDITIONS } from '../data/atelierData'

type Props = {
  category: string
  select: (id: string) => void
  query: string
  search: (value: string) => void
}

// Ищем и падежные формы, например «молния» → «молнии».
function normalize(value: string) {
  return value.toLowerCase().replaceAll('ё', 'е')
}

export function PriceList({ category, select, query, search }: Props) {
  const [order, setOrder] = useState<OrderLine[]>([])
  const [urgent, setUrgent] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  function remove(id: string) {
    const rest = order.filter(line => line.id !== id)
    setOrder(rest)
    if (!rest.length) setUrgent(false)
  }
  function toggle(line: OrderLine, chosen: boolean, surcharge: boolean) {
    if (surcharge) setUrgent(!urgent)
    else if (chosen) remove(line.id)
    else setOrder(prev => [...prev, line])
    if (!chosen) setCollapsed(false)
  }
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = bar.current
    const selected = el?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (el && selected) el.scrollLeft = selected.offsetLeft - (el.clientWidth - selected.offsetWidth) / 2
  }, [category])
  const words = normalize(query).trim().split(/\s+/).map(word =>
    word.length > 3 ? word.replace(/(ая|ые|ое|ой|а|е|и|ы|у|я|ь|ю)$/, '') : word)
  const groups = PRICE_CATEGORIES.filter(g => !category || category === g.id)
    .map(g => ({...g, items: g.items.filter(item => words.every(w => normalize(item.title + ' ' + g.title).includes(w)))}))
    .filter(g => g.items.length)
  return <section className="sand" id="prices"><div className="wrap block-space">
    <div className="price-heading">
      <h2>Прайс-лист</h2>
      <button type="button" className="link show-prices" aria-pressed={!query.trim() && !category}
        onClick={() => select('')}>Показать весь прайс</button>
      <label className="search"><Search size={20}/>
        <input type="search" aria-label="Поиск по услуге" value={query} placeholder="Найти услугу, например «молния»"
          onChange={e => search(e.target.value)}/>
      </label>
    </div>
    <div className="note"><Info size={21}/><div>{PRICE_INTRO_NOTE.map(line => <p key={line}>{line}</p>)}</div></div>
    <div className="filters" ref={bar} role="group" aria-label="Категории прайс-листа">
      {PRICE_CATEGORIES.map(g =>
        <button key={g.id} aria-pressed={!query.trim() && category === g.id} onClick={() => select(g.id)}>{g.title}</button>)}
    </div>
    {groups.map(g => <article className="card price" key={g.id}>
      <h3>{g.title}</h3>
      <dl>{g.items.map(item => {
        const id = g.id + ':' + item.title
        const surcharge = item.price.includes('%')
        const chosen = surcharge ? urgent : order.some(line => line.id === id)
        const line = { ...item, id, category: g.title }
        const label = chosen ? 'Убрать из расчёта' : 'В расчёт'
        return <div key={id}>
          <dt>{item.title}</dt>
          <dd><span>{item.price}</span>
            <button className="add-order" type="button" aria-pressed={chosen} title={label}
              aria-label={label + ' — ' + item.title} onClick={() => toggle(line, chosen, surcharge)}>
              {chosen ? <Check size={18}/> : <Plus size={18}/>}
            </button>
          </dd>
        </div>
      })}</dl>
      {g.note && <p className="special">{g.note}</p>}
    </article>)}
    {!groups.length && <div className="empty" role="status">Услуг по этому запросу не найдено.
      <button className="link" onClick={() => search('')}>Сбросить поиск</button></div>}
    {(order.length > 0 || urgent) && <OrderEstimate lines={order} urgent={urgent} setUrgent={setUrgent}
      remove={remove} collapsed={collapsed} setCollapsed={setCollapsed}
      clear={() => { setOrder([]); setUrgent(false) }}/>}
    <article className="card terms"><h3>Условия работы</h3>
      <ul>{WORK_CONDITIONS.map(text => <li key={text}><Check size={19}/>{text}</li>)}</ul>
    </article>
  </div></section>
}
