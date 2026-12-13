import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@xyflow/react/dist/style.css';
import './index.css';
import { App } from './App';
import { demarrer } from './fichiers/demarrage';

// Relit les usines enregistrées dans le navigateur avant le premier affichage.
demarrer();

createRoot(document.getElementById('racine')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
