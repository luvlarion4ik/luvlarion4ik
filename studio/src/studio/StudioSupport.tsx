import { ArrowUpRight, Clipboard, LifeBuoy, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { developerContactUrl, type useStudioAccount } from './cabinet'
import './studio-support.css'

const topics = ['Бриф и черновик', 'Правки в редакторе', 'Публикация и домен', 'Оплата и ЮKassa', 'Вопрос после запуска']

export default function StudioSupport({ account, name, product, stage, initialTopic, onClose }: {
  account: ReturnType<typeof useStudioAccount>
  name: string
  product: string
  stage: string
  initialTopic: number
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const fallback = useRef<HTMLTextAreaElement>(null)
  const [topic, setTopic] = useState(topics[initialTopic])
  const [question, setQuestion] = useState('')
  const [copyStatus, setCopyStatus] = useState<'copied' | 'manual' | ''>('')
  const message = [
    'Здравствуйте! Нужна помощь с проектом в DevLarion Studio.',
    `Проект: ${name.trim().replace(/\s+/g, ' ') || 'Без названия'}`,
    `Формат: ${product}`,
    `Этап: ${stage}`,
    `Тема: ${topic}`,
    question.trim(),
  ].filter(Boolean).join('\n')

  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement
    element?.showModal()
    return () => {
      element?.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])

  useEffect(() => {
    if (copyStatus === 'manual') {
      fallback.current?.focus()
      fallback.current?.select()
    }
  }, [copyStatus])

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('manual')
    }
  }

  return <dialog ref={dialog} className="sx-dialog sx-support" aria-labelledby="sx-support-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="sx-dialog-top"><span className="sx-symbol"><LifeBuoy size={21} aria-hidden="true" /></span><button type="button" className="sx-icon" onClick={onClose} aria-label="Закрыть помощь"><X size={21} /></button></div>
    <h2 id="sx-support-title">Помощь разработчика</h2>
    <p>Опишите, где нужна помощь. Скопируйте сообщение с данными проекта и отправьте его разработчику{account.supportUrl ? ' в кабинете или Telegram' : ' в Telegram'}.</p>
    <div className="sx-support-project"><strong>{name || 'Проект без названия'}</strong><span>{product} · {stage}</span></div>
    <label className="sx-support-field">Тема вопроса<select value={topic} onChange={event => { setTopic(event.target.value); setCopyStatus('') }}>{topics.map(item => <option key={item}>{item}</option>)}</select></label>
    <label className="sx-support-field">Что хотите сделать?<textarea rows={3} maxLength={1000} value={question} onChange={event => { setQuestion(event.target.value); setCopyStatus('') }} placeholder="Например, не получается добавить цену в карточку товара" /></label>
    <div className="sx-support-actions">
      <button type="button" className="sx-button" onClick={() => void copyMessage()}><Clipboard size={16} /> Скопировать</button>
      <a className="sx-button sx-button-accent" href={developerContactUrl} target="_blank" rel="noreferrer">Открыть Telegram <ArrowUpRight size={17} /></a>
    </div>
    {copyStatus === 'manual' && <textarea ref={fallback} className="sx-support-fallback" aria-label="Сообщение для разработчика" readOnly rows={5} value={message} />}
    <div className="sx-support-status" role="status">{copyStatus === 'copied' ? 'Сообщение скопировано. Вставьте его в Telegram.' : copyStatus === 'manual' ? 'Скопируйте выделенный текст.' : ''}</div>
    <a className="sx-support-cabinet" href={account.supportUrl || account.href} target="_blank" rel="noreferrer">{account.supportUrl ? 'Переписка по проектам в кабинете' : account.label} <ArrowUpRight size={15} /></a>
  </dialog>
}
