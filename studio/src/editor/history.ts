import { useEffect, useReducer } from 'react'
import type { Page, Project } from '../model'

const storageKey = (id: string) => `sborka.project.v1.${id}`
const HISTORY_LIMIT = 60
const MERGE_WINDOW = 700

interface History {
  past: Project[]
  present: Project
  future: Project[]
  lastEdit?: { key: string; time: number }
}

type Action =
  | { type: 'edit'; update: (project: Project) => Project; key?: string; time: number }
  | { type: 'undo' | 'redo' | 'break' }

function reducer(state: History, action: Action): History {
  const { past, present, future, lastEdit } = state
  switch (action.type) {
    case 'edit': {
      const next = action.update(present)
      if (next === present) return state
      const merge = lastEdit && action.key === lastEdit.key && action.time - lastEdit.time < MERGE_WINDOW
      return {
        past: merge ? past : [...past.slice(1 - HISTORY_LIMIT), present],
        present: next,
        future: [],
        lastEdit: action.key ? { key: action.key, time: action.time } : undefined,
      }
    }
    case 'undo':
      return past.length ? { past: past.slice(0, -1), present: past[past.length - 1], future: [present, ...future] } : state
    case 'redo':
      return future.length ? { past: [...past, present], present: future[0], future: future.slice(1) } : state
    case 'break':
      return lastEdit ? { ...state, lastEdit: undefined } : state
  }
}

function restore(seed: Project): History {
  try {
    const saved = localStorage.getItem(storageKey(seed.id))
    if (saved) {
      const project = JSON.parse(saved) as Project
      if (project.schemaVersion === seed.schemaVersion && project.id === seed.id &&
          Array.isArray(project.pages) && project.pages.length && project.pages.every(page => Array.isArray(page.blocks))) {
        const pages: Page[] = project.pages.map(page => ({
          ...page,
          theme: page.theme ?? seed.pages.find(initial => initial.id === page.id)?.theme,
        }))
        const newAppPage = seed.pages.find(page => page.id === 'app' && page.blocks.some(block => block.type === 'CityApp'))
        if (newAppPage && !pages.some(page => page.id === newAppPage.id)) pages.unshift(newAppPage)
        return { past: [], present: { ...project, theme: project.theme ?? seed.theme, pages }, future: [] }
      }
    }
  } catch {
    // Storage may be disabled or the saved project may be unreadable.
  }
  return { past: [], present: seed, future: [] }
}

export function useProjectHistory(seed: Project, onStorage: (saved: boolean) => void) {
  const [history, dispatch] = useReducer(reducer, seed, restore)
  useEffect(() => {
    try {
      localStorage.setItem(storageKey(seed.id), JSON.stringify(history.present))
      onStorage(true)
    } catch {
      onStorage(false)
    }
  }, [history.present, onStorage, seed.id])
  return {
    project: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    edit: (update: (project: Project) => Project, key?: string) => dispatch({ type: 'edit', update, key, time: Date.now() }),
    undo: () => dispatch({ type: 'undo' }),
    redo: () => dispatch({ type: 'redo' }),
    breakHistory: () => dispatch({ type: 'break' }),
  }
}
