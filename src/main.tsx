import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { VotingProvider } from './lib/VotingContext'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <VotingProvider>
      <App />
    </VotingProvider>
  </StrictMode>,
)
