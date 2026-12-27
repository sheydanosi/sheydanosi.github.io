import { useState } from 'react'
import { ChevronDown, ChevronUp, Copy, ReceiptText, X } from 'lucide-react'
import { ATELIER_CONTACTS } from '../data/atelierData'
import type { PriceItem } from '../types/atelier'
import './order.css'

export type OrderLine = PriceItem & { id: string, category: string }
type Props = {
  lines: OrderLine[]
  urgent: boolean
  setUrgent: (value: boolean) => void
  collapsed: boolean
  setCollapsed: (value: boolean) => void
  remove: (id: string) => void
  clear: () => void
}

const rubles = (amount: number) => amount.toLocaleString('ru-RU', {minimumIntegerDigits:1}) + ' ₽'

export function OrderEstimate({lines, urgent, setUrgent, remove, clear, collapsed, setCollapsed}: Props) {
  const [feedback, setFeedback] = useState<{text: string, copied: boolean}>()
  // У диапазона берём первую цену. Процентная строка меняет только флаг срочности.
  const subtotal = lines.reduce((sum, line) =>
    sum + Number(line.price.replace(/\s/g, '').match(/\d+/)?.[0]), 0)
  const extra = urgent ? Math.round(subtotal * 0.5) : 0
  const total = 'от ' + rubles(subtotal + extra)
  const message = [
    'Здравствуйте, Татьяна! Хочу уточнить стоимость и сроки заказа.',
    ...lines.map(line => '• ' + line.category + ' — ' + line.title + ' — ' + line.price),
    urgent ? 'Срочность за 24 часа (+50%) — от ' + rubles(extra) : 'Без срочности',
    'Предварительный расчёт за работу — ' + total + '. Ткань и фурнитура отдельно.',
  ].join('\n')

  async function share() {
    // Начинаем копирование до открытия новой вкладки, пока активна страница ателье.
    let copying: Promise<void> | undefined
    try { copying = navigator.clipboard?.writeText(message) } catch { copying = undefined }
    window.open(ATELIER_CONTACTS.vkUrl, '_blank', 'noopener,noreferrer')
    try {
      if (!copying) throw new Error()
      await copying
      setFeedback({text:message, copied:true})
    } catch {
      setFeedback({text:message, copied:false})
    }
  }

  return <aside className="receipt" aria-label="Предварительный расчёт заказа">
    <button className="receipt-heading" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed}>
      <ReceiptText size={21}/>
      <span>{collapsed ? 'Расчёт заказа' : 'Предварительный расчёт заказа'}</span>
      {collapsed && subtotal > 0 && <strong>{total}</strong>}
      {collapsed ? <ChevronUp size={19}/> : <ChevronDown size={19}/>}
    </button>
    {!collapsed && <div className="receipt-body">
      {lines.length ? <ul>{lines.map(line => <li key={line.id}>
        <span><small>{line.category}</small>{line.title}</span>
        <b>{line.price}</b>
        <button aria-label={'Удалить из расчёта — ' + line.title} onClick={() => remove(line.id)}><X size={17}/></button>
      </li>)}</ul> : <p>Выберите услугу, чтобы рассчитать стоимость со срочностью.</p>}
      <label className="rush">
        <input type="checkbox" role="switch" checked={urgent} onChange={e => setUrgent(e.target.checked)}/>
        Срочность за 24 часа (+50%)
      </label>
      {subtotal > 0 && <>
        <div className="receipt-total" aria-live="polite">Итого за работу <strong>{total}</strong></div>
        <p>По минимальным ценам, без ткани и фурнитуры. Точную сумму Татьяна назовёт после осмотра.</p>
        <button className="btn solid" onClick={share}><Copy size={17}/>Скопировать расчёт и написать во ВКонтакте</button>
        {feedback?.text === message && <div role="status" className="receipt-feedback">
          {feedback.copied ? 'Расчёт скопирован. Вставьте его в сообщение.' :
            <><p>Скопируйте текст вручную и вставьте в сообщение.</p>
              <textarea readOnly aria-label="Текст расчёта" value={message} onFocus={e => e.target.select()}/></>}
          <a href={ATELIER_CONTACTS.vkUrl} target="_blank" rel="noreferrer">Открыть группу ВКонтакте</a>
        </div>}
      </>}
      <button className="link" onClick={clear}>Очистить расчёт</button>
    </div>}
  </aside>
}
