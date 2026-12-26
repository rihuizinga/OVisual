import { describe, expect, it } from 'vitest';
import type { Hindernis, Plaats, Vloer } from '../../wereld/typen';
import { maakNavigatie } from '../index';
import { maakToeval, vierkant, vloer } from './hulp';

const REN_MPS = 7;
/** Overal ligt aan de overkant ook vloer, dus alleen wat ertussen staat houdt je tegen. De grens is z = 5. */
const dun = (dik: number): Hindernis => ({ vlak: vierkant(0, 5 - dik / 2, 20, 5 + dik / 2), van: 0, tot: 2.5 });
const hal = (gaten: Vloer['gaten'] = []) => vloer('hal', 'hal', vierkant(0, 0, 20, 10), 0, { gaten });
const deur = (diep: number, rest: Partial<Vloer> = {}) => {
  const vlak = vierkant(9.5, 5 - diep / 2, 10.5, 5 + diep / 2);
  const wand = (a: number, b: number): Hindernis => ({ vlak: vierkant(a, 5 - diep / 2, b, 5 + diep / 2), van: 0, tot: 2.5 });
  const dicht = vloer('deur', 'deur', vlak, 0, { open: () => false, ...rest });
  return { vloeren: [hal([vlak]), dicht], hindernissen: [wand(0, 9.45), wand(10.55, 20)] };
};
const MUREN = {
  'glas van een centimeter': { vloeren: [hal()], hindernissen: [dun(0.01)] },
  'een wand van tien centimeter': { vloeren: [hal()], hindernissen: [dun(0.1)] },
  'een dichte deur van tien centimeter': deur(0.1),
  'een dicht poortje': deur(2.2, { poort: { richting: [0, 1] } }),
  'een perronrand met een trein ernaast': {
    vloeren: [vloer('perron', 'perron', vierkant(0, 0, 20, 5)), vloer('verderop', 'perron', vierkant(0, 5.4, 20, 10))], hindernissen: [],
  },
};

describe.each(Object.entries(MUREN))('door %s', (_, wereld) => {
  it.each([0.05, 0.1, 0.25])('kom je niet, ook niet rennend met beelden van %s seconde', (sec) => {
    const navigatie = maakNavigatie(wereld);
    const mis: string[] = [];
    const grens = 5 - (wereld.vloeren[1]?.poort ? 1.1 : 0.05);
    for (let zaad = 1; zaad <= 60; zaad++) {
      const toeval = maakToeval(zaad);
      // Soms begint iemand al klem tegen de wand, bijvoorbeeld doordat er net een deur dichtging.
      let plek: Plaats = { x: 10 + (toeval() - 0.5) * 0.8, y: 0, z: zaad % 3 === 0 ? grens - 0.06 - toeval() * 0.15 : 2 + toeval() };
      for (let i = 0; i < 120; i++) {
        const hoek = Math.PI / 2 + (toeval() - 0.5) * (i % 4 === 0 ? 6 : 2.6);
        const straal = i % 5 === 0 ? 0.15 : undefined;
        const van = plek;
        plek = navigatie.stap(plek, Math.cos(hoek) * REN_MPS * sec, Math.sin(hoek) * REN_MPS * sec, straal);
        if (!navigatie.vloerBij(plek)) mis.push(`${zaad}: van de vloer`);
        if (plek.z < 5) continue;
        mis.push(`${zaad}: van ${van.z.toFixed(3)} naar ${plek.z.toFixed(3)} bij ${plek.x.toFixed(2)}`);
        break;
      }
    }
    expect(mis).toEqual([]);
  });
});

it('gaat een deur dicht terwijl je erin staat, dan stap je naar buiten en nooit door de stijl ernaast', () => {
  const vlak = vierkant(9.5, 4.5, 10.5, 5.5);
  const stijl = (x: number): Hindernis => ({ vlak: vierkant(x - 0.03, 4.5, x + 0.03, 5.5), van: 0, tot: 2.5 });
  const navigatie = maakNavigatie({
    vloeren: [
      vloer('hal', 'hal', vierkant(0, 0, 20, 4.5)), vloer('zij', 'hal', vierkant(10.5, 4.5, 20, 5.5)),
      vloer('deur', 'deur', vlak, 0, { open: () => false }),
    ],
    hindernissen: [stijl(9.5), stijl(10.5)],
  });
  const midden = { x: 10.2, y: 0, z: 5 };
  expect(navigatie.stap(midden, 0.7, 0)).toEqual(midden);
  expect(navigatie.vloerBij(navigatie.stap(midden, 0, -0.7))?.id).toBe('hal');
});
