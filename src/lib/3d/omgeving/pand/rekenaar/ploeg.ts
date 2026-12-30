import { isZuinig } from '../../../licht/zuinig';
import type { Ingepakt } from '../pakIn';
import type { Tegelvorm } from '../typen';
import { maakPandrekenaar, type Pandrekenaar } from './rekenaar';

/** Twee rekenen bijna twee keer zo snel als één. Op een telefoon past dat er niet bij: elk kost bij het laden zo'n honderd megabyte. */
const rekenaarsNodig = () => (isZuinig() ? 1 : 2);

export interface Klus {
  /** Leest de tegel pas als hij aan de beurt is, zodat er nooit een stapel kopieën ligt te wachten. */
  lees: () => Tegelvorm | null;
  /** Hoe ver hij van de camera staat, in meters. */
  ver: () => number;
  /** Staat hij er nog niet, dan gaat hij voor alles wat alleen een betere kleur krijgt. */
  nieuw: boolean;
}

interface Wachtende {
  klus: Klus;
  klaar: (uit: Ingepakt | null) => void;
}

/** Verdeelt het werk over de rekenaars: eerst wat er nog niet staat, en daarvan het dichtste bij. */
export function maakPloeg(rekenaars: readonly Pandrekenaar[] = Array.from({ length: rekenaarsNodig() }, () => maakPandrekenaar())) {
  const wachtend = new Set<Wachtende>();
  const vrij = [...rekenaars];
  let gestopt = false;

  function kies(): Wachtende | null {
    let beste: Wachtende | null = null;
    let [kortst, nieuw] = [Infinity, false];
    for (const een of wachtend) {
      const ver = een.klus.ver();
      if (beste && (nieuw === een.klus.nieuw ? ver >= kortst : nieuw)) continue;
      [beste, kortst, nieuw] = [een, ver, een.klus.nieuw];
    }
    return beste;
  }

  async function doe(rekenaar: Pandrekenaar, { klus, klaar }: Wachtende) {
    const tegel = klus.lees();
    const uit = tegel && await rekenaar.verwerk(tegel);
    vrij.push(rekenaar);
    klaar(uit);
    verdeel();
  }

  function verdeel() {
    while (vrij.length > 0) {
      const beurt = kies();
      if (!beurt) return;
      wachtend.delete(beurt);
      void doe(vrij.pop()!, beurt);
    }
  }

  return {
    /** Geeft null als er niets te tekenen is of als er intussen gestopt is. */
    verwerk: (klus: Klus) => new Promise<Ingepakt | null>((klaar) => {
      if (gestopt) return klaar(null);
      wachtend.add({ klus, klaar });
      // Tegels komen vaak samen binnen; dan kiezen we pas als ze er allemaal zijn.
      queueMicrotask(verdeel);
    }),
    zetFoto: (...foto: Parameters<Pandrekenaar['zetFoto']>) => Promise.all(rekenaars.map((een) => een.zetFoto(...foto))),
    zetBuurt: (deel: Parameters<Pandrekenaar['zetBuurt']>[0]) => rekenaars.forEach((een) => een.zetBuurt(deel)),
    stop() {
      gestopt = true;
      rekenaars.forEach((een) => een.stop());
      for (const { klaar } of wachtend) klaar(null);
      wachtend.clear();
    },
  };
}

export type Ploeg = ReturnType<typeof maakPloeg>;
