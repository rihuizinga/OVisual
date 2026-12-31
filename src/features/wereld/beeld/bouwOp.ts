import { afgeslotenNa, isAfgesloten, meldOpen } from '@/lib/3d/herstel/afgesloten';
import { bewaarPlek, neemLaatstePlek } from '@/lib/3d/herstel/laatstePlek';
import { wachtOpAdem } from '@/lib/3d/herstel/uitval';
import { meldKrap } from '@/lib/3d/licht/zuinig';
import type { Beginkeuze, Plekbriefje } from '@/lib/3d/wereld/bouw/herstel';
import type { Luisteraars } from '@/lib/3d/wereld/bouw/luisteraars';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakWereld, type Wereld } from '@/lib/3d/wereld/spel/maakWereld';
import { meldStoring } from '@/services/storing';

// Een vers canvas per keer: een opgeruimd canvas kan niet opnieuw 3D tonen.
function maakCanvas(houder: HTMLElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', 'Ren rond met de pijltjes. Draai met Q en E, zoom met plus en min.');
  houder.append(canvas);
  return canvas;
}

interface Opzet {
  houder: HTMLElement;
  gegevens: Stationsgegevens;
  begin: Beginkeuze | null;
  briefje: Plekbriefje;
  /** Het beeld viel net weg; geef het toestel eerst even rust. */
  naUitval: boolean;
  luister: Luisteraars;
  /** De wereld is gebouwd, maar hoort nog achter het laadscherm. */
  bijWereld: (wereld: Wereld) => void;
  /** Alles staat er: je mag erin. `berichten` zijn wat je intussen niet kon lezen. */
  bijKlaar: (berichten: string) => void;
  bijUitval: () => void;
  bijFout: (fout: unknown) => void;
}

/** Bouwt de wereld in een nieuw beeld. Geeft terug hoe je alles weer weghaalt; je plek staat dan op het briefje. */
export function bouwOp(opzet: Opzet): () => void {
  const { houder, gegevens, begin, briefje, naUitval, luister, bijWereld, bijKlaar, bijUitval, bijFout } = opzet;
  if (isAfgesloten()) {
    // Koos je zelf een plek, dan telt die.
    if (!briefje.plek && !begin) briefje.plek = neemLaatstePlek(gegevens);
    meldKrap();
    meldStoring({ soort: 'afgesloten', na: afgeslotenNa() });
  }
  const sinds = Date.now();
  const nietMeerOpen = meldOpen();
  const canvas = maakCanvas(houder);
  let [open, klaar, bericht]: [boolean, boolean, string] = [true, false, ''];
  let wereld: Wereld | null = null;
  const nietMeerBewaren = bewaarPlek(() => (open && klaar && wereld ? wereld.plek() : null));
  canvas.addEventListener('webglcontextlost', () => {
    if (!open) return;
    open = false;
    // Stond je er nog niet, dan geldt nog waar je naartoe ging.
    if (wereld && klaar) Object.assign(briefje, { plek: wereld.plek(), wegdoel: wereld.wegdoel() });
    delete briefje.actief;
    meldKrap();
    meldStoring({ soort: 'beeld weg', na: (Date.now() - sinds) / 1000 });
    bijUitval();
  });
  function bouw() {
    try {
      const nieuw = maakWereld(canvas, gegevens, {
        ...luister,
        bijBericht: (tekst) => (klaar ? luister.bijBericht(tekst) : void (bericht = tekst)),
      }, { terug: briefje.plek, begin });
      wereld = nieuw;
      bijWereld(nieuw);
      void nieuw.klaar.then(() => {
        if (!open) return;
        klaar = true;
        briefje.plek = null;
        briefje.actief = { plek: nieuw.plek, wijsWeg: nieuw.wijsWeg };
        nieuw.wijsWeg(briefje.wegdoel ?? null);
        bijKlaar(bericht);
      });
    } catch (fout) {
      bijFout(fout);
    }
  }
  // Eerst het laadscherm tekenen, dan pas bouwen: dat houdt de telefoon even bezig.
  const klok = naUitval ? undefined : setTimeout(bouw, 30);
  const stop = naUitval ? wachtOpAdem(bouw) : () => clearTimeout(klok);
  return () => {
    if (open && klaar && wereld) Object.assign(briefje, { plek: { ...wereld.plek(), zelfWeg: true }, wegdoel: wereld.wegdoel() });
    open = false;
    delete briefje.actief;
    stop();
    nietMeerOpen();
    nietMeerBewaren();
    wereld?.opruimen();
    canvas.remove();
  };
}
