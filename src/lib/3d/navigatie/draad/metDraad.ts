import type { Loopwensen, Navigatie, Plaats } from '../../wereld/typen';
import type { RustigeNavigatie } from '../maakNavigatie';
import { maakBewaker } from './bewaker';
import { BEZIG, deurnaam, type Antwoord, type Opdracht } from './routewerk';
import { pakVloer } from './vloerpost';

export type Routewerker = Pick<Worker, 'postMessage' | 'terminate' | 'onmessage' | 'onerror' | 'onmessageerror'>;

function startWerker(): Routewerker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    return new Worker(new URL('./werker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
}

type Deel = Parameters<Navigatie['voegToe']>[0];

interface Vraag {
  van: Plaats;
  naar: Plaats;
  wensen: Loopwensen;
  klaar: (route: Plaats[] | null) => void;
  mislukt: (fout: unknown) => void;
  /** Hoe de wereld was toen we het vroegen: wat er wegging of in de weg kwam, en hoeveel straat erbij. */
  weg: number;
  erbij: number;
}

/** Vertelt de rekendraad wat er in de wereld bij komt en weggaat, en welke deuren er nu dicht zijn. */
function maakMelder(stuur: (opdracht: Opdracht) => void) {
  let nummer = 0;
  const deuren = new Map<string, () => boolean>();
  return {
    dicht: () => [...deuren].flatMap(([naam, isOpen]) => (isOpen() ? [] : [naam])),
    meld({ vloeren, hindernissen = [] }: Deel): () => void {
      const deel = ++nummer;
      vloeren.forEach(({ open }, i) => open && deuren.set(deurnaam(deel, i), open));
      stuur({ soort: 'erbij', deel, vloeren: vloeren.map(pakVloer), hindernissen });
      return () => {
        vloeren.forEach((_, i) => deuren.delete(deurnaam(deel, i)));
        stuur({ soort: 'weg', deel });
      };
    },
  };
}

const alleenStraat = ({ vloeren, hindernissen = [] }: Deel) =>
  hindernissen.length === 0 && vloeren.every(({ soort, open }) => soort === 'straat' && !open);
const alleenPlek = ({ x, y, z }: Plaats): Plaats => ({ x, y, z });

/**
 * Zoekt gevraagde routes in een eigen rekendraad: het beeld hapert niet, en het zoeken krijgt een hele kern. Alles wat meteen
 * antwoord moet geven, zoals een stap, blijft hier. Start de draad niet of valt hij uit, dan zoekt `navigatie` zelf verder.
 */
export function metDraad(
  navigatie: RustigeNavigatie, begin: Deel, start: () => Routewerker | null = startWerker,
): RustigeNavigatie & { stopDraad: () => void } {
  let werker = start();
  let nummer = 0;
  let zonderKaart = 0;
  const wereld = { weg: 0, erbij: 0 };
  const open = new Map<number, Vraag>();
  const { dicht, meld } = maakMelder((opdracht) => werker?.postMessage(opdracht));

  function vraagDraad(vraag: Vraag) {
    Object.assign(vraag, wereld);
    open.set(++nummer, vraag);
    bewaker.let();
    const { van, naar, wensen } = vraag;
    const opdracht: Opdracht = { soort: 'vraag', vraag: nummer, van, naar, wensen, dicht: dicht() };
    werker?.postMessage(opdracht);
  }
  function stop() {
    bewaker.stop();
    werker?.terminate();
    werker = null;
    for (const { van, naar, wensen, klaar, mislukt } of open.values()) navigatie.vraagRoute(van, naar, wensen).then(klaar, mislukt);
    open.clear();
  }

  const bewaker = maakBewaker(() => open.size > 0, stop);

  if (werker) {
    werker.onmessage = ({ data }: MessageEvent<Antwoord | typeof BEZIG>) => {
      bewaker.leeft();
      if (data === BEZIG) return;
      const vraag = open.get(data.vraag);
      if (!vraag) return;
      open.delete(data.vraag);
      // Is er intussen iets weg of in de weg gekomen, dan klopt het antwoord misschien niet meer.
      if (vraag.weg !== wereld.weg || (!data.route && vraag.erbij !== wereld.erbij)) return vraagDraad(vraag);
      if (data.zonderKaart) zonderKaart++;
      vraag.klaar(data.route);
    };
    [werker.onerror, werker.onmessageerror] = [stop, stop];
    meld(begin);
  }

  return {
    ...navigatie,
    voegToe(deel) {
      wereld[alleenStraat(deel) ? 'erbij' : 'weg']++;
      const [haalWeg, meldWeg] = [navigatie.voegToe(deel), werker && meld(deel)];
      return () => {
        wereld.weg++;
        haalWeg();
        meldWeg?.();
      };
    },
    vraagRoute(van, naar, wensen = {}) {
      if (!werker) return navigatie.vraagRoute(van, naar, wensen);
      const [begint, eindigt] = [alleenPlek(van), alleenPlek(naar)];
      return new Promise((klaar, mislukt) => vraagDraad({ van: begint, naar: eindigt, wensen, klaar, mislukt, ...wereld }));
    },
    /** Zolang de draad het doet, zoekt de pagina niets vooruit: zo staat de loopkaart maar één keer uitgewerkt in het geheugen. */
    werk: (ms) => void (werker ?? navigatie.werk(ms)),
    zonderKaart: () => navigatie.zonderKaart() + zonderKaart,
    stopDraad: stop,
  };
}
