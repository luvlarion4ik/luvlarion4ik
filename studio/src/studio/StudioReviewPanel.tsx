import { ArrowRight, Check, CircleHelp, MessageSquarePlus, Sparkles, Trash2, Undo2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { blockLabels, productLabels, type StudioBlock, type StudioNote, type StudioProduct } from './workflow'

const productBlocks: Record<StudioProduct, StudioBlock[]> = {
  site: ['hero', 'offer', 'contact', 'promo'],
  bot: ['welcome', 'actions', 'handoff'],
  mini: ['hero', 'offer', 'contact', 'promo'],
}

export type StudioCommentTarget = { product: StudioProduct; block: StudioBlock }

export function StudioCommentComposer({ target, onSave, onClose }: {
  target: StudioCommentTarget
  onSave: (target: StudioCommentTarget, text: string) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const [block, setBlock] = useState(target.block)
  const [text, setText] = useState('')

  useEffect(() => {
    dialog.current?.showModal()
    input.current?.focus()
  }, [])

  return (
    <dialog ref={dialog} className="sx-dialog sx-comment-dialog" aria-labelledby="sx-comment-title" onCancel={event => { event.preventDefault(); onClose() }}>
      <div className="sx-dialog-top">
        <span className="sx-symbol"><MessageSquarePlus size={21} /></span>
        <button type="button" className="sx-icon" aria-label="Закрыть комментарий" onClick={onClose}><X size={20} /></button>
      </div>
      <h2 id="sx-comment-title">Что изменить?</h2>
      <p>{productLabels[target.product]}. Опишите правку своими словами.</p>
      <form className="sx-comment-form" onSubmit={event => {
        event.preventDefault()
        const request = text.trim()
        if (request) onSave({ ...target, block }, request)
      }}>
        <label className="sx-field">
          <span>Блок</span>
          <select value={block} onChange={event => setBlock(event.target.value as StudioBlock)}>
            {productBlocks[target.product].map(value => <option key={value} value={value}>{blockLabels[value]}</option>)}
          </select>
        </label>
        <label className="sx-field">
          <span>Комментарий</span>
          <textarea ref={input} required rows={4} maxLength={500} value={text} onChange={event => setText(event.target.value)} placeholder="Например, сократите текст и добавьте упоминание доставки" />
        </label>
        <div className="sx-comment-form-actions">
          <button type="button" className="sx-button sx-button-quiet" onClick={onClose}>Отмена</button>
          <button type="submit" className="sx-button sx-button-accent" disabled={!text.trim()}>Сохранить комментарий <ArrowRight size={16} /></button>
        </div>
      </form>
    </dialog>
  )
}

export default function StudioReviewPanel({ notes, product, busy, canUndo, message, error, onAdd, onRemove, onRun, onUndo }: {
  notes: StudioNote[]
  product: StudioProduct
  busy: boolean
  canUndo: boolean
  message: string
  error: boolean
  onAdd: (target: StudioCommentTarget) => void
  onRemove: (id: string) => void
  onRun: () => void
  onUndo: () => void
}) {
  const pending = notes.filter(note => note.status === 'open').length

  return (
    <section className="sx-review-panel" aria-label="Комментарии к проекту" aria-busy={busy}>
      <div className="sx-review-intro">
        <div>
          <h2>Комментарии</h2>
          <p>Отметьте нужные блоки, затем запустите все правки.</p>
        </div>
        <button type="button" className="sx-icon" title="Добавить комментарий" aria-label="Добавить комментарий к продукту" disabled={busy} onClick={() => onAdd({ product, block: productBlocks[product][0] })}><MessageSquarePlus size={19} /></button>
      </div>
      {notes.length ? (
        <ul className="sx-review-list">
          {notes.map(note => (
            <li key={note.id} data-status={note.status}>
              <div>
                <div className="sx-note-meta">
                  <span>{productLabels[note.product]} · {blockLabels[note.block]}</span>
                  {note.status === 'applied' && <span className="sx-note-done"><Check size={13} /> Внесено</span>}
                </div>
                <p>{note.text}</p>
              </div>
              <button type="button" className="sx-note-remove" aria-label={`Удалить комментарий: ${note.text}`} disabled={busy} onClick={() => onRemove(note.id)}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="sx-review-hint"><CircleHelp size={16} /> Чтобы добавить новый блок, нажмите плюс и выберите его в списке.</p>}
      {message && <p className={`sx-review-message${error ? ' sx-review-error' : ''}`} role={error ? 'alert' : 'status'}>{message}</p>}
      <div className="sx-review-actions">
        <button type="button" className="sx-button sx-button-accent sx-review-run" disabled={busy || !pending} onClick={onRun}>
          <Sparkles size={17} /> {busy ? 'Готовим правки…' : 'Применить правки'} {!busy && pending > 0 && <span>{pending}</span>}
        </button>
        {canUndo && <button className="sx-button sx-button-quiet" type="button" disabled={busy} onClick={onUndo}><Undo2 size={16} /> Отменить последнюю правку</button>}
      </div>
    </section>
  )
}
