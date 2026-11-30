import { useEffect, useLayoutEffect, useRef, useState, type DragEvent } from 'react'
import {
  ArrowLeft, ArrowUpRight, Braces, Check, ChevronDown, Cloud, CloudOff, Eye, GripVertical,
  Layers3, LayoutGrid, Maximize2, Monitor, MousePointer2, Redo2, Settings2, Smartphone, Tablet, Undo2,
} from 'lucide-react'
import { devices, encodeProject, library, makeBlock, type Block, type BlockProps, type BlockType, type Device, type Project } from '../model'
import BlockContent from '../preview/BlockContent'
import Inspector from './Inspector'
import Sidebar from './Sidebar'
import { useProjectHistory } from './history'

type DragItem = { type: BlockType } | { id: string }
type CartItem = { name: string; price: number; quantity: number }
const deviceIcons = { desktop: Monitor, tablet: Tablet, mobile: Smartphone }
const defaultSelected = (blocks: Block[]) => blocks.find(block => block.type === 'Hero')?.id ?? blocks[0]?.id
const dragMime = 'application/x-sborka-block'
const viewportDevice = (): Device => window.innerWidth <= 540 ? 'mobile' : window.innerWidth <= 820 ? 'tablet' : 'desktop'
const isInput = (target: EventTarget | null) => target instanceof HTMLElement &&
  Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))

interface Props {
  active: boolean
  standalone: boolean
  seed: Project
  projects: Project[]
  onProject: (id: string) => void
}

export default function Workspace({ active, standalone, seed, projects, onProject }: Props) {
  const [stored, setStored] = useState(true)
  const history = useProjectHistory(seed, setStored)
  const { project } = history
  const [pageId, setPageId] = useState(() => {
    const requested = standalone ? new URLSearchParams(window.location.search).get('page') : null
    return project.pages.find(page => page.id === requested)?.id ?? project.pages[0].id
  })
  const [selected, setSelected] = useState<string | undefined>(() => defaultSelected(project.pages[0].blocks))
  const [device, setDevice] = useState<Device>(viewportDevice)
  const [demo, setDemo] = useState(standalone)
  const [applicationTopic, setApplicationTopic] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [ordered, setOrdered] = useState(false)
  const [mobilePanel, setMobilePanel] = useState<'library' | 'inspector'>()
  const [dragging, setDragging] = useState<DragItem>()
  const [dropIndex, setDropIndex] = useState<number>()
  const [anchor, setAnchor] = useState('')
  const [status, setStatus] = useState('')
  const stage = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const picker = useRef<HTMLDetailsElement>(null)
  const page = project.pages.find(item => item.id === pageId) ?? project.pages[0]
  const selectedBlock = page.blocks.find(block => block.id === selected)
  const selectedIndex = page.blocks.findIndex(block => block.id === selected)
  const demoUrl = `?project=${encodeURIComponent(project.id)}&view=demo&page=${encodeURIComponent(page.id)}`

  useLayoutEffect(() => {
    if (active) stage.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [active, page.id, demo])

  useLayoutEffect(() => {
    if (!active) return
    if (anchor) {
      const block = [...(frame.current?.querySelectorAll<HTMLElement>('[data-block-id]') ?? [])].find(item => item.dataset.blockId === anchor)
      block?.scrollIntoView({ block: 'start' })
      setAnchor('')
    }
  }, [active, anchor, page.id])

  useEffect(() => {
    if (active) document.title = standalone ? `${page.title} — ${project.name}` : 'Сборка — визуальный конструктор'
  }, [active, standalone, page.title, project.name])

  useEffect(() => {
    if (!standalone) return
    const resize = () => setDevice(viewportDevice())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [standalone])

  useEffect(() => {
    if (!active || standalone) return
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (picker.current?.open) picker.current.open = false
        else if (demo) setDemo(false)
        else setMobilePanel(undefined)
      }
      if (demo || isInput(event.target) || !(event.metaKey || event.ctrlKey)) return
      if (event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) history.redo()
        else history.undo()
      }
      if (event.key.toLowerCase() === 'y') {
        event.preventDefault()
        history.redo()
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [active, demo, history, standalone])

  useEffect(() => {
    if (!status) return
    const timeout = window.setTimeout(() => setStatus(''), 2200)
    return () => window.clearTimeout(timeout)
  }, [status])

  function updateBlocks(update: (blocks: Block[]) => Block[], editKey?: string) {
    history.edit(current => {
      const destination = current.pages.find(item => item.id === page.id)
      if (!destination) return current
      const nextBlocks = update(destination.blocks)
      if (nextBlocks === destination.blocks) return current
      return { ...current, pages: current.pages.map(item => item.id === page.id ? { ...item, blocks: nextBlocks } : item) }
    }, editKey)
  }

  function openPage(id: string, topic = '') {
    const destination = project.pages.find(item => item.id === id)
    if (!destination) return
    setPageId(id)
    setApplicationTopic(topic)
    setSelected(defaultSelected(destination.blocks))
    setMobilePanel(undefined)
  }

  function navigate(value: string, topic?: string) {
    if (/^https?:\/\//i.test(value)) {
      window.open(value, '_blank', 'noopener,noreferrer')
      return
    }
    const [route, hash] = value.split('#', 2)
    const destination = route ? project.pages.find(item => item.id === route || item.path === route) : page
    if (!destination) return
    if (destination.id !== page.id) openPage(destination.id, topic)
    if (hash) setAnchor(hash)
    else stage.current?.scrollTo({ top: 0, behavior: 'instant' })
  }

  function newPage(title: string) {
    let pageNumber = 2
    while (project.pages.some(item => item.id === `page-${pageNumber}`)) pageNumber += 1
    const id = `page-${pageNumber}`
    history.edit(current => ({ ...current, pages: [...current.pages, { id, title, path: `/${id}`, blocks: [] }] }))
    setPageId(id)
    setSelected(undefined)
    setMobilePanel(undefined)
  }

  function addBlock(type: BlockType, index = page.blocks.length) {
    const block = makeBlock(type)
    updateBlocks(blocks => [...blocks.slice(0, index), block, ...blocks.slice(index)])
    setSelected(block.id)
    setMobilePanel(undefined)
    setStatus(`Блок «${library[type].label}» добавлен`)
  }

  function change<K extends keyof BlockProps>(key: K, value: BlockProps[K]) {
    if (!selectedBlock) return
    updateBlocks(blocks => {
      const block = blocks.find(item => item.id === selectedBlock.id)
      if (!block || block.props[key] === value) return blocks
      return blocks.map(item => item === block ? { ...block, props: { ...block.props, [key]: value } } : item)
    }, `${page.id}:${selectedBlock.id}:${key}`)
  }

  function moveBlock(id: string, slot: number) {
    updateBlocks(blocks => {
      const index = blocks.findIndex(item => item.id === id)
      if (index < 0 || slot === index || slot === index + 1) return blocks
      const remaining = blocks.filter(item => item.id !== id)
      const target = slot > index ? slot - 1 : slot
      return [...remaining.slice(0, target), blocks[index], ...remaining.slice(target)]
    })
  }

  function duplicateBlock() {
    if (!selectedBlock) return
    const copy: Block = { ...selectedBlock, id: crypto.randomUUID() }
    updateBlocks(blocks => [...blocks.slice(0, selectedIndex + 1), copy, ...blocks.slice(selectedIndex + 1)])
    setSelected(copy.id)
  }

  function removeBlock() {
    if (!selectedBlock) return
    updateBlocks(blocks => blocks.filter(item => item.id !== selectedBlock.id))
    setSelected(page.blocks[selectedIndex + 1]?.id ?? page.blocks[selectedIndex - 1]?.id)
  }

  function dragStart(event: DragEvent, item: DragItem) {
    event.dataTransfer.setData(dragMime, JSON.stringify(item))
    event.dataTransfer.effectAllowed = 'id' in item ? 'move' : 'copy'
    setDragging(item)
  }

  function dragOver(event: DragEvent, index: number) {
    if (!dragging) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'id' in dragging ? 'move' : 'copy'
    setDropIndex(index)
  }

  function endDrag() {
    setDragging(undefined)
    setDropIndex(undefined)
  }

  function drop(event: DragEvent, index: number) {
    if (!dragging) return
    event.preventDefault()
    event.stopPropagation()
    if ('type' in dragging) addBlock(dragging.type, index)
    else moveBlock(dragging.id, index)
    endDrag()
  }

  function exportJson() {
    const url = URL.createObjectURL(new Blob([encodeProject(project)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${project.id}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus('JSON проекта выгружен')
  }

  function addToCart(item: Omit<CartItem, 'quantity'>) {
    setOrdered(false)
    setCart(current => current.some(entry => entry.name === item.name)
      ? current.map(entry => entry.name === item.name ? { ...entry, quantity: entry.quantity + 1 } : entry)
      : [...current, { ...item, quantity: 1 }])
    setStatus(`Добавлено в корзину: ${item.name}`)
  }

  function removeFromCart(name: string) {
    setCart(current => current.flatMap(item => item.name !== name ? [item] : item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : []))
  }

  return (
    <div className={`workspace ${demo ? 'demo-mode' : ''} ${standalone ? 'standalone' : ''}`} hidden={!active}>
      {!standalone && <>
        <header className="topbar">
          <div className="brand"><span className="brand-icon"><Layers3 size={20} strokeWidth={2.1} /></span><span>Сборка<span className="brand-dot">.</span></span></div>
          <div className="brand-divider" />
          <details className="project-picker" ref={picker} onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false }}>
            <summary aria-label={`Проект: ${project.name}. Переключить проект`}>
              <span className="project-name">{project.name}</span><ChevronDown size={15} />
            </summary>
            <div className="project-menu">
              <p>Проекты</p>
              {projects.map(option => <button type="button" key={option.id} className={option.id === project.id ? 'project-option is-current' : 'project-option'} onClick={() => { if (picker.current) picker.current.open = false; onProject(option.id) }}>
                <span className="project-letter">{option.name[0]}</span>
                <span><b>{option.name}</b><small>{option.id === 'north-max' ? 'Городские технологии · Андрей' : 'Сайт студии и ресторанное демо'}</small></span>
                {option.id === project.id && <Check size={16} />}
              </button>)}
            </div>
          </details>
          <div className="top-actions">
            {import.meta.env.VITE_DEVLARION_SITE_URL && <a className="toolbar-button site-link" href={import.meta.env.VITE_DEVLARION_SITE_URL} title="Сайт студии Devlarion"><ArrowLeft size={16} /><span>Devlarion</span></a>}
            <span className={stored ? 'save-state' : 'save-state has-error'} title={stored ? 'Проект сохранён в этом браузере' : 'Хранилище недоступно. Выгрузите JSON.'}>
              {stored ? <Cloud size={17} /> : <CloudOff size={17} />}<span>{stored ? 'Сохранено' : 'Не сохранено'}</span>
            </span>
            <button type="button" className="toolbar-button preview-button" onClick={() => { setDemo(!demo); setMobilePanel(undefined) }}>
              {demo ? <ArrowLeft size={16} /> : <Eye size={17} />}<span>{demo ? 'В редактор' : 'Предпросмотр'}</span>
            </button>
            <button type="button" className="toolbar-button primary-button" onClick={exportJson}><Braces size={17} /><span>Экспорт JSON</span></button>
          </div>
        </header>

        <div className="viewbar">
          <div className="history-controls">
            <button className="icon-btn mobile-side-toggle" type="button" aria-label="Страницы и блоки" aria-expanded={mobilePanel === 'library'} onClick={() => setMobilePanel(mobilePanel === 'library' ? undefined : 'library')}><LayoutGrid size={18} /></button>
            {!demo && <>
              <button type="button" className="icon-btn" aria-label="Отменить" title="Отменить (Ctrl/⌘+Z)" disabled={!history.canUndo} onClick={history.undo}><Undo2 size={19} /></button>
              <button type="button" className="icon-btn" aria-label="Повторить" title="Повторить (Ctrl/⌘+Shift+Z)" disabled={!history.canRedo} onClick={history.redo}><Redo2 size={19} /></button>
      
      </>}
          {demo && <label className="demo-page"><span>Страница</span><select value={page.id} onChange={event => openPage(event.target.value)}>{project.pages.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
        </div>
        <div className="device-controls" role="group" aria-label="Адаптивный просмотр">
          {(Object.keys(devices) as Device[]).map(id => {
            const Icon = deviceIcons[id]
            return <button type="button" key={id} aria-pressed={device === id} className={device === id ? 'is-current' : ''} title={devices[id].label} aria-label={devices[id].label} onClick={() => setDevice(id)}><Icon size={16} /><span>{devices[id].label}</span></button>
          })}
        </div>
        <div className="canvas-mode">
          {demo ? <><Maximize2 size={14} /> Демо-режим</> : <><MousePointer2 size={14} /> Редактор</>}
          {!demo && <button className="icon-btn mobile-side-toggle" type="button" aria-label="Открыть инспектор" aria-expanded={mobilePanel === 'inspector'} onClick={() => setMobilePanel(mobilePanel === 'inspector' ? undefined : 'inspector')}><Settings2 size={18} /></button>}
        </div>
      </div>

      </>}

      <main className={`work-area ${mobilePanel ? `show-${mobilePanel}` : ''}`}>
        {!demo && <Sidebar pages={project.pages} page={page} selectedId={selected} onPage={openPage} onNewPage={newPage} onSelect={id => { setSelected(id); setMobilePanel(undefined) }} onAdd={addBlock} onDrag={(event, type) => dragStart(event, { type })} onDragEnd={endDrag} />}
        <div className="stage" ref={stage} aria-label={demo ? 'Демонстрация сайта' : 'Холст предпросмотра'}>
          <div className="canvas-wrap" style={{ maxWidth: standalone ? 1440 : devices[device].width }}>
            <div className="canvas-label">
              <span><Monitor size={14} /> {page.title}</span><span>до {devices[device].width} px</span>
            </div>
            <div className="frame">
              <div className="frame-bar">
                <div className="frame-dots" aria-hidden="true"><i /><i /><i /></div>
                <div className="frame-address">{page.path}</div>
                <a className="open-demo" href={demoUrl} target="_blank" rel="noopener noreferrer" title="Открыть демо отдельно" aria-label="Открыть демо отдельно"><ArrowUpRight size={14} /></a>
              </div>
              <div ref={frame} className={`site site--${page.theme ?? project.theme ?? 'restaurant'} ${dragging ? 'is-dragging' : ''}`}
                onDragOver={event => dragOver(event, page.blocks.length)} onDrop={event => drop(event, dropIndex ?? page.blocks.length)}>
                {page.blocks.map((block, index) => {
                  const mobileHidden = device === 'mobile' && block.props.hideOnMobile
                  if (demo && mobileHidden) return null
                  const marked = !demo && selected === block.id
                  const label = library[block.type].label
                  const insertion = (event: DragEvent<HTMLElement>) => {
                    const bounds = event.currentTarget.getBoundingClientRect()
                    return index + Number(event.clientY > bounds.top + bounds.height / 2)
                  }

                  return <section key={block.id} data-block-id={block.id}
                    className={`canvas-block ${marked ? 'block-selected' : ''} ${block.type === 'Header' && block.props.sticky ? 'block-sticky' : ''} ${dropIndex === index ? 'drop-before' : ''}`}
                    onDragOver={event => dragOver(event, insertion(event))} onDrop={event => drop(event, insertion(event))}>
                    {!demo && <button type="button" className="block-select" aria-label={`Выбрать блок «${label}»`} aria-pressed={marked} onClick={() => { setSelected(block.id); if (window.matchMedia('(max-width: 780px)').matches) setMobilePanel('inspector') }} />}
                    {marked && <button type="button" className="block-tab" draggable aria-label={`Перетащить блок «${label}»`} onDragStart={event => dragStart(event, { id: block.id })} onDragEnd={endDrag}><GripVertical size={13} />{label}</button>}
                    {mobileHidden ? <div className="block-hidden"><Eye size={15} /> {label} скрыт на телефонах</div> :
                      <BlockContent block={block} device={device} interactive={demo} initialTopic={applicationTopic} onNavigate={navigate} onAdd={addToCart} cart={cart} onRemove={removeFromCart} ordered={ordered} onOrder={() => { setOrdered(true); setCart([]) }} />}
                  </section>
                })}
                {!page.blocks.length && <div className="empty-canvas"><LayoutGrid size={28} /><strong>Пустая страница</strong><p>{demo ? 'На этой странице пока нет блоков.' : 'Выберите блок в библиотеке или перетащите его сюда.'}</p></div>}
                {!demo && <div className={`canvas-end ${dropIndex === page.blocks.length ? 'drop-before' : ''}`} aria-hidden="true" />}
              </div>
            </div>
          </div>
        </div>
        {!demo && <Inspector block={selectedBlock} index={selectedIndex} count={page.blocks.length} pages={project.pages} onChange={change} onBlur={history.breakHistory}
          onMove={offset => selectedBlock && moveBlock(selectedBlock.id, selectedIndex + (offset > 0 ? 2 : -1))} onDuplicate={duplicateBlock} onRemove={removeBlock} />}
      </main>
      <div aria-live="polite" className={status ? 'toast visible' : 'toast'}>{status && <><Check size={16} />{status}</>} </div>
    </div>
  )
}
