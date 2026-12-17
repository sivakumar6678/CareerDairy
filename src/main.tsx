import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { applyTheme, readTheme } from './ui/theme'
import './ui/styles.css'

applyTheme(readTheme())

createRoot(document.getElementById('root')!).render(<App />)
