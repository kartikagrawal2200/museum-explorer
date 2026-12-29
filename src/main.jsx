import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/variables.css';
import './styles/base.css';
import './styles/pages.css';
import './styles/landing.css';
import './styles/story.css';
import './styles/cinematic.css';
import './styles/editorial-pages.css';
import './styles/ivory-theme.css';
import './styles/hero-fan.css';
import './styles/glass-shatter.css';
import './styles/custom-select.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
