import { expect, test } from 'vitest';
import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Plaats } from '../../wereld/typen';
import { maakGids } from './gids';

const STAP_S = 1 / 60;
const graden = (hoek: number) => (Math.abs(kortsteDraai(hoek)) * 180) / Math.PI;
const vlak = {
  stap: ({ x, y, z }: Plaats, dx: number, dz: number) => ({ x: x + dx, y, z: z + dz }),
  vloerBij: () => ({ id: 'plein', soort: 'straat' }), trapBij: () => null,
};

/** Wandelt over een straat met bochten, met dezelfde kleine schokjes in het tempo als in de app. */
function wandel(tempo: number, sec: number) {
  const ik = { plek: { x: 0, y: 0, z: 0 }, vx: 0, vz: 0, straal: 0.35 };
  const hoekOp = (meter: number) => Math.sin(meter / 12) * 1.2;
  let gelopen = 0;
  const vooruit = (meters: number) => {
    const punt = { ...ik.plek };
    for (let m = 0; m < meters; m += 0.1) {
      punt.x += Math.sin(hoekOp(gelopen + m)) * 0.1;
      punt.z -= Math.cos(hoekOp(gelopen + m)) * 0.1;
    }
    return punt;
  };
  const gids = maakGids({
    nr: 0, wereld: { navigatie: vlak, poortjes: { lezer: () => null } } as never,
    speler: ik, teken: () => false, spraak: () => undefined, rustig: false,
  });
  gids.zet({ soort: 'mee', vooruit });
  const speel = (tel: number, hard: number, elke?: () => void) => {
    for (let t = 0; t < tel; t += STAP_S) {
      const nu = hard && hard * (1 + 0.15 * Math.sin(t * 40));
      const hoek = hoekOp(gelopen);
      [ik.vx, ik.vz] = [Math.sin(hoek) * nu, -Math.cos(hoek) * nu];
      ik.plek = vlak.stap(ik.plek, ik.vx * STAP_S, ik.vz * STAP_S);
      gelopen += nu * STAP_S;
      gids.ververs(STAP_S, { zet: () => {} } as never);
      elke?.();
    }
  };
  speel(4, tempo);
  const lopers = gids.alle.map(({ loper }) => ({ loper, was: { ...loper }, gedraaid: 0, stil: 0, scheef: 0 }));
  let beelden = 0;
  speel(sec, tempo, () => {
    beelden++;
    for (const wie of lopers) {
      const { hoek, vx, vz } = wie.loper;
      wie.gedraaid += graden(hoek - wie.was.hoek);
      if (Math.hypot(vx, vz) < 0.3) wie.stil++;
      if (graden(Math.atan2(vx, -vz) - hoek) > 40) wie.scheef++;
      wie.was = { ...wie.loper };
    }
  });
  return { gids, ik, lopers, beelden, speel };
}

test.each([[1.4], [2.3], [4.5]])('op %d m/s loopt het groepje vloeiend mee, zonder te draaien of te stoppen', (tempo) => {
  const { lopers, beelden, ik } = wandel(tempo, 40);
  for (const { loper, gedraaid, stil, scheef } of lopers) {
    // De weg zelf draait al: hooguit anderhalf keer zoveel als jij, plus een beetje.
    expect(gedraaid / 40).toBeLessThan(((tempo / 12) * 1.2 * 57.3 * 0.64) * 1.5 + 4);
    expect(stil).toBe(0);
    expect(scheef / beelden).toBeLessThan(0.02);
    expect(Math.hypot(loper.plek.x - ik.plek.x, loper.plek.z - ik.plek.z)).toBeLessThan(6);
  }
});

test('sta je even stil, dan draait niemand zich om; blijf je staan, dan kijken ze naar je', () => {
  const { lopers, ik, speel } = wandel(2.3, 5);
  const was = lopers.map(({ loper }) => loper.hoek);
  speel(0.8, 0);
  lopers.forEach(({ loper }, i) => expect(graden(loper.hoek - was[i]!)).toBeLessThan(35));
  speel(6, 0);
  for (const { loper: { plek, hoek, vx, vz } } of lopers) {
    expect(Math.hypot(vx, vz)).toBeLessThan(0.05);
    expect(graden(Math.atan2(ik.plek.x - plek.x, plek.z - ik.plek.z) - hoek)).toBeLessThan(25);
  }
});
