import { createRoot } from 'react-dom/client'
import NorthMaxApp from './NorthMaxApp'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')
createRoot(root).render(<NorthMaxApp standalone />)
