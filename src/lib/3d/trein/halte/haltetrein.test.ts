import { expect, test, vi } from 'vitest';
import type { Plaats } from '../../wereld/typen';
import type { Treinwereld } from '../treinwereld';
import { maakConducteur } from './conducteur';
import type { Dienststand } from './haltedienst';
import { maakHaltetrein } from './haltetrein';

const deur = {
  deur: 0,
  binnen: { x: 0, y: 1, z: -1, hoek: 0 },
  deuropening: { x: 0, y: 1, z: 0, hoek: 0 },
  perron: { x: 0, y: 1, z: 2, hoek: 0 },
};

/** Een trein van 100 meter langs de x-as, met de neus op `neus`. */
function nepTrein() {
  let neus = 0;
  const ververs = vi.fn();
  const trein = {
    groep: { visible: true }, lengte: 100, kant: 1, deuren: { dicht: true }, conducteursdeur: deur, ververs,
    zetOp: (_: unknown, nieuw: number) => void (neus = nieuw),
    zetRichting: () => {}, volgVertrek: vi.fn(), hoekInWereld: () => 0,
    naarTrein: ({ x, y, z }: Plaats) => ({ langs: neus - x, opzij: z, hoogte: y }),
    naarWereld: ({ langs, opzij, hoogte }: { langs: number; opzij: number; hoogte: number }) => ({ x: neus - langs, y: hoogte, z: opzij }),
  };
  return { trein: trein as unknown as Treinwereld, ververs };
}

function maak(standen: Dienststand[], stap = vi.fn(() => standen.shift()!)) {
  const { trein, ververs } = nepTrein();
  const halte = maakHaltetrein({
    trein,
    rit: '1', spoor: '1', naam: 'Intercity naar Venlo',
    baan: { plekOp: () => ({ x: 0, z: 0, dx: 1, dz: 0 }), stop: 0, eind: 100 },
    dienst: { stap }, type: 'VIRM', magMee: () => false,
  });
  return { halte, trein, ververs, stap };
}

const STAAT: Dienststand = { fase: 'staat', langs: 0, nog: 60 };
const ik = { x: -20, y: 1.1, z: 0.5 };
const buiten = { x: -20, y: 1.1, z: 3, wie: 'op-het-perron' };

test('een vertrekkende trein neemt mee wie binnen is en laat het perron met rust', () => {
  const { halte, ververs } = maak([STAAT, { fase: 'weg', langs: 5, nog: 0 }]);
  expect(halte.stap(0.1, 0, 0, ik, [buiten])).toEqual([]);
  expect(halte.stand).toMatchObject({ instappen: true, ikBinnen: true, naam: 'Intercity naar Venlo', familie: 'virm' });
  expect(halte.stap(0.1, 0, 0, ik, [buiten])).toEqual([{ wie: null, plaats: { x: -15, y: 1.1, z: 0.5 }, draai: 0 }]);
  expect(ververs).toHaveBeenLastCalledWith(0.1, { x: -15, y: 1.1, z: 0.5 }, [buiten]);
  expect(halte.stand).toMatchObject({ instappen: false, ikBinnen: true, conducteur: null });
});

test('ook het laatste stukje tot stilstand ga je mee, zodat je recht voor je eigen raam blijft', () => {
  const { halte, trein } = maak([{ fase: 'komt', langs: -9, nog: Infinity }, { fase: 'komt', langs: -0.8, nog: Infinity }, STAAT, STAAT]);
  let plek: Plaats = { x: -29, y: 1.1, z: 0.5 };
  halte.leg(0);
  const zit = trein.naarTrein(plek).langs;
  for (let i = 0; i < 2; i++) {
    plek = halte.stap(1, 0, 0, plek, [])[0]!.plaats;
    expect(trein.naarTrein(plek).langs).toBeCloseTo(zit);
  }
  expect(halte.stand.fase).toBe('staat');
  // Staat hij eenmaal, dan loop je zelf.
  expect(halte.stap(1, 0, 0, plek, [])).toEqual([]);
});

test('ook bij het wegrijden weten de deuren dat hij vertrekt', () => {
  const { halte, trein } = maak([STAAT, { fase: 'weg', langs: 0.01, nog: 0 }]);
  halte.stap(0.1, 0, 0, buiten, []);
  expect(trein.volgVertrek).toHaveBeenLastCalledWith(60, expect.anything());
  halte.stap(0.1, 0, 0, buiten, []);
  expect(trein.volgVertrek).toHaveBeenLastCalledWith(0, expect.anything());
});

test('met de speler erin vraagt de trein om te wachten', () => {
  const { halte, stap } = maak([STAAT, STAAT, STAAT]);
  halte.stap(0.1, 0, 0, ik, []);
  halte.stap(0.1, 1, 2, buiten, []);
  expect(stap).toHaveBeenLastCalledWith(1, 2, true, true);
  halte.stap(0.1, 3, 4, buiten, []);
  expect(stap).toHaveBeenLastCalledWith(3, 4, true, false);
});

test('na het fluitje mag je niet meer instappen', () => {
  const { halte } = maak([{ ...STAAT, nog: 11 }]);
  halte.stap(0.1, 0, 0, buiten, []);
  expect(halte.stand).toMatchObject({ instappen: false, ikBinnen: false });
});

test('de conducteur stapt uit, geeft het sein en is binnen voor zijn deur sluit', () => {
  const conducteur = maakConducteur();
  const gezien = new Set<string>();
  let vorige: Plaats = deur.binnen;
  for (let nog = 60; nog > 0; nog -= 0.1) {
    const houding = conducteur.stap(0.1, nog, deur);
    expect(Math.hypot(houding.x - vorige.x, houding.z - vorige.z)).toBeLessThan(0.13);
    if (houding.z === deur.perron.z) gezien.add(houding.gebaar);
    if (nog < 5) expect(houding.z).toBeLessThanOrEqual(0);
    vorige = houding;
  }
  expect([...gezien]).toEqual(expect.arrayContaining(['kijken', 'zwaaien', 'fluiten']));
});
