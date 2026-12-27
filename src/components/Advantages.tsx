import { STEPS } from '../data/atelierData'

export function Advantages() {
  return <section className="sand"><div className="wrap block-space">
    <h2>Как проходит заказ</h2>
    <ol className="service-grid steps">{STEPS.map(([title, text], i) =>
      <li key={title}><em>0{i+1}</em><h3>{title}</h3><p>{text}</p></li>)}</ol>
  </div></section>
}
