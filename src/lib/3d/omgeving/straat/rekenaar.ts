import { isZuinig } from '../../licht/zuinig';
import type { Punt } from '../../spoor/spoorpad';
import { bereidStraatVoor, type Straatuitkomst, type Straatvraag } from './rekenStraat';
import { vraagBeurt } from './beurt';
import type { Inleg } from './typen';
import type { Straatopdracht } from './werker';

/** Een pixel is dan zo'n 40 centimeter: genoeg voor de kleur van een straat. Een telefoon krijgt een kwart van de pixels. */
const fotoPx = () => (isZuinig() ? 1024 : 2048);

function startWerker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    return new Worker(new URL('./werker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
}

async function verklein(beeld: HTMLImageElement | null, maat: number) {
  if (!beeld?.width || typeof OffscreenCanvas === 'undefined') return null;
  const px = fotoPx();
  try {
    const klein = await createImageBitmap(beeld, { resizeWidth: px, resizeHeight: px, resizeQuality: 'medium' });
    return { beeld: klein, maat };
  } catch {
    return null;
  }
}

/** Eén plek tegelijk. Is de werker nog bezig, dan wacht alleen de laatste: wie hard rijdt, heeft aan de plekken ertussen niets. */
function maakLoket(stuur: () => void) {
  let [bezig, wacht] = [false, false];
  function vraag() {
    wacht = bezig;
    if (bezig) return;
    bezig = true;
    stuur();
  }
  return {
    vraag,
    klaar() {
      bezig = false;
      if (wacht) vraag();
    },
  };
}

/** Rekent de straten uit op de achtergrond, zodat het beeld niet hapert. Lukt dat niet, dan hier en zonder tint uit de foto. */
export function maakStraatrekenaar(
  vraag: Straatvraag, beeld: HTMLImageElement | null, bijStraat: (uit: Straatuitkomst) => void,
  start: () => Worker | null = startWerker,
) {
  let werker = start();
  let hier: ReturnType<typeof bereidStraatVoor> | null = null;
  let laatste: Punt | null = null;
  let inleg: readonly Inleg[] = [];
  let gestopt = false;
  const rekenHier = (midden: Punt) => bijStraat((hier ??= bereidStraatVoor(vraag, null)).rond(midden, inleg));
  // Een hele wijk voorbereiden duurt soms langer dan een gewone verschuiving.
  // Geef de werker op mobiel extra tijd zolang hij voortgang meldt.
  const mobiel = isZuinig();
  let timer: ReturnType<typeof setTimeout> | undefined;
  function wachtOpAntwoord() {
    clearTimeout(timer);
    timer = setTimeout(valTerug, mobiel ? 20000 : 10000);
  }
  function valTerug() {
    if (gestopt || !werker) return;
    clearTimeout(timer);
    beurt?.klaar();
    werker.terminate();
    werker = null;
    if (laatste) rekenHier(laatste);
  }
  function stuur(opdracht: Straatopdracht, overdracht: Transferable[] = []) {
    if (!werker || gestopt) return;
    try {
      werker.postMessage(opdracht, overdracht);
      // Alleen een plek levert antwoord op. Tel de tijd in de wachtrij niet mee.
      if (opdracht.soort === 'plek') wachtOpAntwoord();
    } catch {
      if (opdracht.soort !== 'plek') opdracht.foto?.beeld.close();
      valTerug();
    }
  }
  let nieuwInleg = false;
  const loket = maakLoket(() => {
    if (!laatste) return;
    stuur({ soort: 'plek', midden: laatste, ...(nieuwInleg && { inleg }) });
    nieuwInleg = false;
  });
  const beurt = werker ? vraagBeurt() : null;
  const klaar = beurt && beurt.begin.then(() => gestopt || !werker ? null : verklein(beeld, vraag.straal * 2)).then((foto) => {
    if (gestopt || !werker) foto?.beeld.close();
    else stuur({ soort: 'buurt', vraag, foto }, foto ? [foto.beeld] : []);
  });
  if (werker) {
    werker.onmessage = ({ data }: MessageEvent<Straatuitkomst | 'voorbereid'>) => {
      if (gestopt || !werker) return;
      if (data === 'voorbereid') {
        if (timer !== undefined && mobiel) wachtOpAntwoord();
        return;
      }
      clearTimeout(timer);
      timer = undefined;
      beurt?.klaar();
      bijStraat(data);
      loket.klaar();
    };
    werker.onerror = valTerug;
    werker.onmessageerror = valTerug;
  }
  let gepland = false;
  const legRond = (midden: Punt) => {
    if (gestopt) return;
    laatste = midden;
    if (!klaar) return rekenHier(midden);
    if (gepland) return;
    gepland = true;
    void klaar.then(() => {
      gepland = false;
      if (werker && !gestopt) loket.vraag();
      else if (!gestopt && laatste) rekenHier(laatste);
    });
  };
  return {
    legRond,
    /** Komt de luchtfoto pas na de straat, dan krijgt de straat alsnog de kleuren ervan. */
    async zetFoto(nieuw: HTMLImageElement | null) {
      const foto = werker && await verklein(nieuw, vraag.straal * 2);
      await klaar;
      if (!foto) return;
      if (gestopt || !werker) return foto.beeld.close();
      stuur({ soort: 'foto', foto }, [foto.beeld]);
      if (laatste) legRond(laatste);
    },
    /** Putten, kolken en boomspiegels. Mag later komen dan de straat. */
    zetInleg(nieuw: readonly Inleg[]) {
      inleg = nieuw;
      nieuwInleg = true;
      if (laatste) legRond(laatste);
    },
    stop() {
      gestopt = true;
      hier = laatste = null;
      inleg = [];
      clearTimeout(timer);
      beurt?.klaar();
      werker?.terminate();
    },
  };
}
