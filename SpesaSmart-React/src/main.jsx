import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { LinguaProvider } from './utils/i18n.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LinguaProvider>
      <App />
    </LinguaProvider>
  </React.StrictMode>,
)
