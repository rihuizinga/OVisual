import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import type { Stand } from './typen.ts';

export interface Scherm {
  script: string;
  stijl: string;
}

/** Bouwt het scherm in het geheugen tot één script en één stijl. Er komt niets in `dist`. */
export async function bouwScherm(): Promise<Scherm> {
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

/**
 * De levende kamer mag niets van buiten laden, ook niet per ongeluk. De gedeelde pagina krijgt zo'n beleid
 * van claude.ai zelf; een eigen beleid zou daar de verbinding met de database kunnen blokkeren.
 */
const REGELS = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'";
const BELEID = `<meta http-equiv="Content-Security-Policy" content="${REGELS}">`;

export function maakPagina({ script, stijl }: Scherm, stand: Stand): string {
  return `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${stand.bron === 'live' ? BELEID : ''}
<meta name="referrer" content="no-referrer">
<title>Huiskamer OVisual</title>
<meta name="claude:search"
  content="Interactieve huiskamer die laat zien hoe ver het werk aan OVisual is: wie waaraan werkt, wat klaar is en wat nog rommelig is.">
<style>${stijl}</style>
</head>
<body>
<main>
<h1 hidden>Huiskamer OVisual</h1>
<div id="zaal"><svg id="kamer" xmlns="http://www.w3.org/2000/svg" aria-label="De huiskamer met agents, kast en vertrekbord"></svg>
<div id="bordlijst" tabindex="0" role="group" aria-label="Vertrekbord: wie doet wat. Schuif voor meer."></div>
<button id="bordvoet" type="button"></button></div>
<section class="kaart" id="doen" hidden><h2>Zelf iets doen</h2>
<p><button type="button" data-actie="controle">Draai alle controles</button>
<button type="button" data-actie="toetsen">Draai de tests</button>
<button type="button" data-actie="meten">Meet opnieuw</button></p><p id="melding" role="status"></p>
<form id="verzoek"><label for="verzoektekst">Verzoek aan de hoofdarchitect</label>
<textarea id="verzoektekst" maxlength="500" rows="3" required></textarea>
<p class="leeg">Dit legt een briefje neer. De hoofdarchitect leest het; een agent begint er niet vanzelf aan.</p>
<button>Leg het briefje neer</button></form><ul id="briefjes"></ul></section>
<section class="kaart"><h2>Wat jij vroeg</h2><div id="wensen"></div></section>
<section class="kaart"><h2>Hoe opgeruimd is de code?</h2><div id="grafiek"></div></section>
<section class="kaart"><h2>Dagboek</h2><ol id="verhalen"></ol>
<details><summary>Voor ontwikkelaars: alle handelingen</summary><ol id="dagboek"></ol></details></section>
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
