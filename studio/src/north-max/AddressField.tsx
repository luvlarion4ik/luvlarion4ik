import { useId, useState, type KeyboardEvent } from 'react'
import { MapPin, X } from 'lucide-react'
import { cityPlaces } from './city-routes'
import './flows.css'

const suggestions = [
  ...cityPlaces,
  'ул. Маячная, 12',
  'ул. Речная, 7',
  'проспект Полярный, 24',
]

export const normalizeAddress = (value: string) => value.trim().replace(/\s+/g, ' ')

export function isAddress(value: string) {
  return normalizeAddress(value).length >= 5
}

export default function AddressField({ label, value, onChange, required = false }: {
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
}) {
  const id = useId()
  const listId = `${id}-addresses`
  const [focused, setFocused] = useState(false)
  const [active, setActive] = useState(-1)
  const query = normalizeAddress(value).toLocaleLowerCase('ru')
  const matches = suggestions.filter(address =>
    (query.length < 2 || address.toLocaleLowerCase('ru').includes(query)) &&
    address.toLocaleLowerCase('ru') !== query,
  ).slice(0, 5)
  const expanded = focused && matches.length > 0

  function close() {
    setFocused(false)
    setActive(-1)
  }

  function choose(address: string) {
    onChange(address)
    close()
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      close()
    }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && matches.length) {
      event.preventDefault()
      setFocused(true)
      setActive(index => event.key === 'ArrowDown'
        ? (index + 1) % matches.length
        : index <= 0 ? matches.length - 1 : index - 1)
    }
    if (event.key === 'Enter' && expanded && matches[active]) {
      event.preventDefault()
      choose(matches[active])
    }
  }

  return <div className="nm-address" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) close()
  }}>
    <label className="nm-address-label" htmlFor={id}>{label}</label>
    <div className="nm-address-control">
      <MapPin size={17} aria-hidden="true" />
      <input id={id} role="combobox" value={value} onChange={event => {
        onChange(event.target.value)
        setFocused(true)
        setActive(-1)
      }} onFocus={() => setFocused(true)} onKeyDown={onKeyDown} placeholder="Улица и номер дома"
        autoComplete="off" enterKeyHint="next" spellCheck={false} required={required} minLength={required ? 5 : undefined}
        maxLength={120} aria-autocomplete="list" aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-activedescendant={expanded && matches[active] ? `${listId}-${active}` : undefined} />
      {value && <button type="button" className="nm-address-clear" aria-label={`Очистить поле «${label}»`}
        onPointerDown={event => event.preventDefault()} onClick={() => {
          onChange('')
          setFocused(true)
          setActive(-1)
          document.getElementById(id)?.focus()
        }}><X size={16} aria-hidden="true" /></button>}
    </div>
    {expanded && <ul className="nm-address-list" id={listId} role="listbox" aria-label={`Подсказки для поля «${label}»`}>
      {matches.map((address, index) => <li key={address} id={`${listId}-${index}`} role="option" aria-selected={active === index}
        onPointerDown={event => event.preventDefault()} onClick={() => choose(address)}>
        <MapPin size={16} aria-hidden="true" /><span>{address}</span>
      </li>)}
    </ul>}
  </div>
}
