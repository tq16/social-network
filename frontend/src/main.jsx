import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Global/base + shared rules first, then feature stylesheets, auth last so its
// redesign overrides win (matches the original single-file cascade order).
import './styles/global.css'
import './styles/home.css'
import './styles/profile.css'
import './styles/groups.css'
import './styles/chat.css'
import './styles/notifications.css'
import './styles/floating-action.css'
import './styles/layout.css'
import './styles/drawer.css'
import './styles/auth.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
