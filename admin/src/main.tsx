import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div className="min-h-screen flex items-center justify-center p-6 text-sm text-zinc-600 dark:text-zinc-400">
      Admin Control Center V2 — Phase 01 scaffold ready. Complete Phase 02 to mount UI.
    </div>
  </StrictMode>
);
