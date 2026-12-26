import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import type { Stand } from './typen.ts';

/** Bouwt het scherm in het geheugen tot één script en één stijl. Er komt niets in `dist`. */
export async function bouwScherm(): Promise<{ script: string; stijl: string }> {
  const uitkomst = await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    root: fileURLToPath(new URL('./scherm', import.meta.url)),
    build: {
      write: false,
      cssCodeSplit: false,
      target: 'es2022',
      lib: { entry: fileURLToPath(new URL('./scherm/begin.ts', import.meta.url)), formats: ['iife'], name: 'kamer', fileName: 'kamer' },
    },
  });
  const delen = [uitkomst].flat().flatMap((deel) => ('output' in deel ? deel.output : []));
  const script = delen.find((deel) => deel.type === 'chunk')?.code ?? '';
  const stijl = delen.find((deel) => deel.type === 'asset' && deel.fileName.endsWith('.css'));
  return { script, stijl: stijl?.type === 'asset' ? String(stijl.source) : '' };
}

/** JSON in een pagina mag geen `</script>` bevatten. */
const inPagina = (inhoud: unknown) => JSON.stringify(inhoud).replace(/</g, '\\u003c');

export function maakPagina({ script, stijl }: { script: string; stijl: string }, stand: Stand): string {
  return `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<title>Huiskamer OVisual</title>
<style>${stijl}</style>
</head>
<body>
<main>
<h1 hidden>Huiskamer OVisual</h1>
<svg id="kamer" xmlns="http://www.w3.org/2000/svg" aria-label="De huiskamer met agents, kast en vertrekbord"></svg>
<section class="kaart"><h2>Dagboek</h2><ol id="dagboek"></ol></section>
</main>
<div class="balk"><div>
<output id="moment"></output>
<button id="speel" type="button">Speel af</button><button id="nu" type="button">Nu</button>
<input id="schuif" type="range" min="0" max="1" step="1" aria-label="Tijdlijn van alle handelingen">
</div></div>
<dialog id="paneel" aria-labelledby="paneelkop"><header><h2 id="paneelkop"></h2>
<form method="dialog"><button>Sluit</button></form></header><div class="inhoud"></div></dialog>
<script type="application/json" id="stand">${inPagina(stand)}</script>
<script>${script.replace(/<\/script/g, '<\\/script')}</script>
</body>
</html>`;
}
