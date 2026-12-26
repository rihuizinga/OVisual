import { beginRoute, volgRoute, type Loper } from '@/lib/3d/navigatie';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import type { Houding, Navigatie, Plaats, Stand } from '@/lib/3d/wereld/typen';

export interface Reiziger {
  houding: () => Houding;
  bezig: () => boolean;
  zetNeer: (plaats: Plaats, draai: number) => void;
  verhuis: (nieuw: Navigatie, plaats: Plaats, draai: number) => Reiziger;
  loopNaar: (doel: Plaats, zit: Stand | null) => boolean;
  stap: (sec: number) => void;
}

/** Een proefreiziger: wacht op het perron en loopt daarna over echte vloeren door een open deur naar een stoel. */
export function maakReiziger(navigatie: Navigatie, begin: Plaats, stand: Partial<Houding> = {}): Reiziger {
  let houding: Houding = { hoek: 0, gebaar: 'staan', snelheid: 0, ...stand, ...begin };
  let loper: Loper | null = null;
  let stoel: Stand | null = null;
  return {
    houding: () => houding,
    bezig: () => loper !== null || houding.gebaar === 'zitten',
    /** De trein rijdt en neemt je mee. Wie nog liep, blijft staan: zijn route gold voor het perron. */
    zetNeer(plaats: Plaats, draai: number) {
      if (loper) houding = { ...houding, gebaar: 'staan', snelheid: 0 };
      loper = null;
      houding = { ...houding, ...plaats, hoek: houding.hoek + draai };
    },
    /** Dezelfde reiziger in een andere wereld, in dezelfde houding. */
    verhuis: (nieuw: Navigatie, { x, y, z }: Plaats, draai: number): Reiziger =>
      maakReiziger(nieuw, { x, y, z }, { gebaar: houding.gebaar, hoek: houding.hoek + draai }),
    /** False als er geen weg is. */
    loopNaar(doel: Plaats, zit: Stand | null): boolean {
      const route = navigatie.route(houding, doel);
      if (!route) return false;
      [loper, stoel] = [beginRoute(houding, route, 1.5, houding.hoek), zit];
      return true;
    },
    stap(sec: number) {
      if (!loper) return;
      const voortgang = volgRoute(navigatie, loper, sec);
      houding = { ...loper.plek, hoek: loper.hoek, gebaar: 'lopen', snelheid: Math.hypot(loper.vx, loper.vz) };
      if (voortgang === 'onderweg') return;
      loper = null;
      const zit = voortgang === 'klaar' ? stoel : null;
      houding = { ...houding, ...zit, gebaar: zit ? 'zitten' : 'staan', snelheid: 0 };
    },
  };
}

/** Laat de reiziger naar een stoel vlak bij de deur lopen zodra dat mag. */
export function stapIn(ik: Reiziger, { trein, instappen }: Haltetrein) {
  if (ik.bezig() || !instappen || trein.deuren.stand < 0.95) return;
  const hier = ik.houding();
  const ver = ({ x, z }: Plaats) => Math.hypot(x - hier.x, z - hier.z);
  [...trein.zitplekken].sort((a, b) => ver(a) - ver(b)).slice(2, 8).some((stoel) => ik.loopNaar(stoel.gang, stoel));
}

/** Staat de trein met open deuren aan het perron waar je moet zijn, dan loop je naar buiten. */
export function stapUit(ik: Reiziger, { trein, fase }: Haltetrein) {
  if (ik.houding().gebaar === 'lopen' || fase !== 'staat') return;
  const deur = dichtsteDeur(trein, ik.houding());
  if (!deur || !trein.zitplekken[0]) return;
  const hier = ik.houding();
  if (hier.gebaar === 'zitten') {
    const ver = ({ x, z }: Plaats) => Math.hypot(x - hier.x, z - hier.z);
    ik.zetNeer(trein.zitplekken.reduce((een, twee) => (ver(twee) < ver(een) ? twee : een)).gang, 0);
  }
  ik.loopNaar(deur.buiten, null);
}
