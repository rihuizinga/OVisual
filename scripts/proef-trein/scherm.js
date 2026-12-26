// Het echte scherm van Meerijden in de proefpagina, voor vertrek.cjs
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MeerijdenScherm } from '@/features/meerijden';

export const toon = (houder, etappe) => createRoot(houder).render(createElement(MeerijdenScherm, { etappe, onTerug() {} }));
