import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './styles/public.css';
import './styles/auth.css';
import './styles/portal.css';
import './styles/project.css';
import './styles/admin.css';
import './styles/home.css';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);