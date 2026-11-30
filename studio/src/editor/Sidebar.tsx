import { useState, type DragEvent, type FormEvent } from 'react'
import { FileText, GripVertical, Layers3, Plus, Search, Shapes, X } from 'lucide-react'
import { BLOCK_TYPES, library, type BlockType, type Page } from '../model'
import { blockIcons } from './icons'

interface Props {
  pages: Page[]
  page: Page
  selectedId: string | undefined
  onPage: (id: string) => void
  onNewPage: (title: string) => void
  onSelect: (id: string) => void
  onAdd: (type: BlockType) => void
  onDrag: (event: DragEvent, type: BlockType) => void
  onDragEnd: () => void
}

export default function Sidebar({ pages, page, selectedId, onPage, onNewPage, onSelect, onAdd, onDrag, onDragEnd }: Props) {
  const [tab, setTab] = useState<'blocks' | 'layers'>('blocks')
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState('')
  const results = BLOCK_TYPES.filter(type => `${type} ${library[type].label} ${library[type].description}`.toLowerCase().includes(query.trim().toLowerCase()))

  function createPage(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return
    onNewPage(title.trim())
    setTitle('')
    setCreating(false)
  }

  return (
    <aside className="left-panel" aria-label="Страницы и блоки">
      <section className="pages-section">
        <div className="section-heading">
          <h2>Страницы</h2>
          <button type="button" className="icon-btn" aria-label={creating ? 'Отменить создание страницы' : 'Новая страница'} title={creating ? 'Отменить' : 'Новая страница'} onClick={() => setCreating(!creating)}>
            {creating ? <X size={16} /> : <Plus size={17} />}
          </button>
        </div>
        <div className="page-list">
          {pages.map(item => <button type="button" className={item.id === page.id ? 'page-link is-current' : 'page-link'} key={item.id} aria-current={item.id === page.id ? 'page' : undefined} onClick={() => onPage(item.id)}>
            <FileText size={15} /><span>{item.title}</span>{item.id === page.id && <i />}
          </button>)}
        </div>
        {creating && <form className="new-page-form" onSubmit={createPage}>
          <input aria-label="Название страницы" placeholder="Название страницы" value={title} onChange={event => setTitle(event.target.value)} maxLength={60} required autoFocus />
          <button type="submit" className="icon-btn" title="Добавить страницу" aria-label="Добавить страницу"><Plus size={17} /></button>
        </form>}
      </section>
      <section className="blocks-section">
        <div className="library-tabs" role="group" aria-label="Раздел боковой панели">
          <button type="button" aria-pressed={tab === 'blocks'} onClick={() => setTab('blocks')}><Shapes size={16} /> Блоки</button>
          <button type="button" aria-pressed={tab === 'layers'} onClick={() => setTab('layers')}><Layers3 size={16} /> Слои <span>{page.blocks.length}</span></button>
        </div>
        {tab === 'blocks' ? <>
          <label className="search">
            <Search size={16} />
            <input aria-label="Поиск блоков" placeholder="Найти блок…" value={query} onChange={event => setQuery(event.target.value)} />
            {query && <button type="button" className="icon-btn" aria-label="Очистить поиск" onClick={() => setQuery('')}><X size={14} /></button>}
          </label>
          <div className="library-list">
            {results.map(type => {
              const Icon = blockIcons[type]
              const item = library[type]
              return <button type="button" className="library-card" key={type} draggable onDragStart={event => onDrag(event, type)} onDragEnd={onDragEnd} onClick={() => onAdd(type)} aria-label={`Добавить блок «${item.label}»`}>
                <span className="library-icon"><Icon size={17} /></span>
                <span className="library-text"><b>{item.label}</b><small>{item.description}</small></span>
                <GripVertical className="library-grip" size={15} />
              </button>
            })}
            {!results.length && <p className="sidebar-hint">Блоки с таким названием не найдены.</p>}
          </div>
          <p className="library-hint"><GripVertical size={13} /> Перетащите блок на холст</p>
        </> : <div className="layer-list">
          {page.blocks.map(block => {
            const Icon = blockIcons[block.type]
            return <button type="button" className={block.id === selectedId ? 'layer-link is-current' : 'layer-link'} aria-pressed={block.id === selectedId} key={block.id} onClick={() => onSelect(block.id)}>
              <Icon size={16} /><span>{block.props.title || library[block.type].label}</span>
            </button>
          })}
          {!page.blocks.length && <p className="sidebar-hint">Добавьте блок на холст.</p>}
        </div>}
      </section>
    </aside>
  )
}
