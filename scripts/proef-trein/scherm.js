// Het echte scherm van Meerijden in de proefpagina, voor vertrek.cjs
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { MeerijdenScherm } from '@/features/meerijden';

// `globalThis.vers` is een etappe met nieuwere tijden, als de proef die klaarzet
const haalVers = async () => globalThis.vers ?? null;

export const toon = (houder, etappe) => createRoot(houder).render(createElement(MeerijdenScherm, { etappe, haalVers, onTerug() {} }));
