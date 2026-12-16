import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './global.css';
import './ui/theme.css';
import './ui/pixel-ui.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
