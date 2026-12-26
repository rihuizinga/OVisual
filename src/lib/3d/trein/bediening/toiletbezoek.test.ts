import { describe, expect, test } from 'vitest';
import type { Plaats } from '../../wereld/typen';
import { omtrekVan } from '../plan/maakPlan';
import { proefdeel, PROEFTREINEN } from '../plan/proeftrein';
import { maakBediening } from './bediening';
import type { Gebeurtenis } from './toiletstand';
import { maakCabine } from './cabine';
import { LEEG } from './coupe';

/** Trein die recht ligt: x is langs, z is opzij. */
function bouw(beeld: string) {
  const { plan, romp } = proefdeel(beeld);
  const cabines = plan.toiletten.map((wc) => maakCabine(wc, omtrekVan(romp)));
  const bediening = maakBediening({
    naam: 't', cabines, coupe: LEEG, vloeren: plan.vloeren,
    deuren: { kant: () => null, rijdt: () => true, vrij: () => false, isOpen: () => false, open: () => {} },
    om: { plek: ({ langs, hoogte, opzij }) => ({ x: langs, y: hoogte, z: opzij }), hoek: (_, [voor, zij]) => Math.atan2(voor, -zij) },
    naarTrein: ({ x, y, z }) => ({ langs: x, hoogte: y, opzij: z }),
  });
  const gehoord: Gebeurtenis[] = [];
  bediening.bijGebeurtenis((wat) => void gehoord.push(wat));
  let ik: Plaats = { x: -50, y: 0, z: 0 };
  return {
    plan, bediening, kamer: bediening.toiletten[0]!, gehoord,
    ga: (plek: Plaats) => void (ik = plek),
    wacht(sec: number, elke: () => void = () => {}) {
      for (let t = 0; t < sec; t += 0.05) {
        bediening.stap(0.05, ik);
        elke();
      }
    },
  };
}

describe.each(PROEFTREINEN)('toiletbezoek in %s', (beeld) => {
  test('een reiziger loopt over de vloer naar binnen, doet de deur op slot en laat alles netjes achter', () => {
    const { plan, bediening, kamer, gehoord, wacht } = bouw(beeld);
    const bezoek = kamer.bezoek('r1', 'reiziger', 5)!;
    expect(kamer.bezoek('r2')).toBeNull();
    let binnenGezien = false;
    wacht(60, () => {
      if (bezoek.klaar()) return;
      const { x, z, gebaar } = bezoek.houding();
      const opVloer = plan.vloeren.some(({ van, tot, links, rechts }) =>
        x > van - 0.01 && x < tot + 0.01 && z > links - 0.01 && z < rechts + 0.01);
      expect(opVloer, `${x.toFixed(2)} ${z.toFixed(2)}`).toBe(true);
      if (kamer.isBinnen(bezoek.houding()) && gebaar === 'staan') {
        binnenGezien = true;
        expect(bezoek.verborgen()).toBe(true);
        expect(kamer.deurOpen()).toBe(false);
      }
    });
    expect([binnenGezien, bezoek.klaar(), kamer.bezet(), kamer.deurOpen()]).toEqual([true, true, false, false]);
    expect(gehoord.filter((wat) => ['papier', 'spoelen', 'zeep', 'kraan', 'droger'].includes(wat)))
      .toEqual(['papier', 'spoelen', 'zeep', 'kraan', 'droger']);
    expect(kamer.vellen()).toBe(39);
    expect(bediening.bezig()).toBe(false);
  });
});

test('een schoonmaker laat de deur open en vult alles aan', () => {
  const { kamer, wacht } = bouw('icng_5');
  kamer.pakPapier();
  kamer.gooiWeg();
  wacht(2);
  expect([kamer.vellen(), kamer.vulling()]).toEqual([39, 0.125]);
  const bezoek = kamer.bezoek('s1', 'schoonmaker', 8)!;
  let opSlot = false;
  wacht(40, () => void (opSlot ||= bezoek.verborgen()));
  expect([opSlot, bezoek.klaar(), kamer.vellen(), kamer.vulling()]).toEqual([false, true, 40, 0]);
});

test('sta jij binnen, dan gaat niemand erbij; en wie mee naar binnen glipt stuurt de reiziger weg', () => {
  const { kamer, ga, wacht } = bouw('slt_4');
  ga(kamer.binnen());
  wacht(0.1);
  expect(kamer.bezoek('r1')).toBeNull();
  ga({ x: -50, y: 0, z: 0 });
  wacht(0.1);
  const bezoek = kamer.bezoek('r1')!;
  wacht(2);
  ga(kamer.binnen());
  let samenOpSlot = false;
  wacht(20, () => void (samenOpSlot ||= bezoek.verborgen()));
  expect([samenOpSlot, bezoek.klaar(), kamer.bezet()]).toEqual([false, true, false]);
});

test('de wereld mag de bezoeker zelf ook als mens melden, en kan het bezoek afbreken', () => {
  const { bediening, kamer, wacht } = bouw('virm_4');
  const bezoek = kamer.bezoek('r1')!;
  wacht(12, () => bediening.zetMensen([bezoek.houding()]));
  expect(bezoek.verborgen()).toBe(true);
  bezoek.breekAf();
  expect([bezoek.klaar(), kamer.bezet()]).toEqual([true, false]);
});

test('gaan zitten kan alleen achter slot, en het beeld blijft in de gang', () => {
  const { bediening, kamer, ga, wacht } = bouw('sng_3');
  const kan = () => bediening.bedienbaar.find(({ id }) => id === 't-toilet-0-deksel')!.handelingen().map(({ id }) => id);
  const verzoeken: { camera: Plaats }[] = [];
  ga(kamer.binnen());
  wacht(0.1);
  const stop = bediening.bijZitten((verzoek) => void verzoeken.push(verzoek));
  expect(kan()).toEqual(['op']);
  kamer.zetSlot(true);
  wacht(0.5);
  expect(kan()).toEqual(['op', 'zit']);
  bediening.bedienbaar.find(({ id }) => id === 't-toilet-0-deksel')!.handelingen()[1]!.doe();
  expect(verzoeken).toHaveLength(1);
  expect(kamer.isBinnen(verzoeken[0]!.camera)).toBe(false);
  stop();
  expect(kan()).toEqual(['op']);
});
