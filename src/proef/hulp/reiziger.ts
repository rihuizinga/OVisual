import { beginRoute, volgRoute, type Loper } from '@/lib/3d/navigatie';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import type { Houding, Navigatie, Plaats, Stand } from '@/lib/3d/wereld/typen';

/** Een proefreiziger: wacht op het perron en loopt daarna over echte vloeren door een open deur naar een stoel. */
export function maakReiziger(navigatie: Navigatie, begin: Plaats) {
  let houding: Houding = { ...begin, hoek: 0, gebaar: 'staan', snelheid: 0 };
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

export type Reiziger = ReturnType<typeof maakReiziger>;

/** Laat de reiziger naar een stoel vlak bij de deur lopen zodra dat mag. */
export function stapIn(ik: Reiziger, { trein, instappen }: Haltetrein) {
  if (ik.bezig() || !instappen || trein.deuren.stand < 0.95) return;
  const hier = ik.houding();
  const ver = ({ x, z }: Plaats) => Math.hypot(x - hier.x, z - hier.z);
  [...trein.zitplekken].sort((a, b) => ver(a) - ver(b)).slice(2, 8).some((stoel) => ik.loopNaar(stoel.gang, stoel));
}
