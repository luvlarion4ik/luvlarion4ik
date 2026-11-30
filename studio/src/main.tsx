import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import './editor/editor.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')

const params = new URLSearchParams(window.location.search)
const publicLanding = window.location.pathname === '/' && !['view', 'project', 'page', 'trial', 'guide', 'shop'].some(key => params.has(key))

if (!publicLanding) document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex')

if (publicLanding && root.dataset.prerendered === 'true') hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
