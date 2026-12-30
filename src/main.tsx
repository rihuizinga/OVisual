import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { zetOfflineKlaar } from '@/lib/offline';
import { serverAdres } from '@/services/ov/api/adres';
import { letOpStoringen } from '@/services/storing';
import '@/styles/basis.css';

letOpStoringen();

// De gratis server slaapt na een kwartier; zo is hij wakker als je een reis zoekt.
void fetch(serverAdres('status')).catch(() => undefined);

void zetOfflineKlaar();

const root = document.getElementById('root');
if (!root) throw new Error('Element #root ontbreekt in index.html');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
