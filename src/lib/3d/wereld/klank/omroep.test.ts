import { expect, test, vi } from 'vitest';
import type { Omroep } from '@/lib/3d/geluid/omroep/stationsomroep';
import type { Vertrek } from '@/services/ov/types';
import { maakHalteomroep, type Omroeptrein } from './omroep';

const PERRON = { x: 0, y: -8, z: 4 };
const OM = '2026-12-26T15:10:00+01:00';
const VERTREK: Vertrek = {
  rit: '1', naam: 'Sprinter', vervoerder: 'NS', bestemming: 'Dordrecht', via: [], richting: null, gepland: OM, verwacht: OM, spoor: '4',
  spoorGewijzigd: false, vervalt: false, meldingen: [], reden: null, opStation: true,
};

function opzet() {
  const stand = { rit: '1', fase: 'komt', langs: -400, nog: Infinity, ikBinnen: false } as Omroeptrein;
  // De trein rijdt langs de x-as en stopt met zijn neus op 50 meter.
  Object.assign(stand, { kop: () => ({ x: 50 + stand.langs, y: -6.5, z: 0 }), staart: () => ({ x: stand.langs - 50, y: -6.5, z: 0 }) });
  const [roepOm, treinen] = [vi.fn<(omroep: Omroep) => void>(), [stand]];
  const omroep = maakHalteomroep(roepOm, () => treinen, () => 0);
  omroep.zetVertrekken([VERTREK]);
  const op = (nieuw: Partial<Omroeptrein>, ik = PERRON) => {
    Object.assign(stand, nieuw);
    omroep.ververs(1, ik);
    omroep.ververs(1, ik);
    return roepOm.mock.calls.splice(0).map(([{ tekst }]) => tekst);
  };
  return { op, treinen, stand };
}

test('een trein wordt één keer omgeroepen als hij binnenrijdt en één keer voor het vertrek', () => {
  const { op } = opzet();
  expect(op({})).toEqual([]);
  expect(op({ langs: -270 })).toEqual([expect.stringContaining('Op spoor 4 komt de Sprinter naar Dordrecht binnen')]);
  expect(op({ langs: -20 })).toEqual([]);
  expect(op({ fase: 'staat', langs: 0, nog: 70 })).toEqual([]);
  expect(op({ nog: 31 })).toEqual([expect.stringContaining('vertrekt zo van spoor 4')]);
  expect(op({ nog: 25 })).toEqual([]);
  expect(op({ fase: 'weg', langs: 30, nog: 0 })).toEqual([]);
});

test('kom je later aan, dan hoor je welke trein er staat; boven, ver weg en binnen hoor je niets', () => {
  const { op } = opzet();
  const staat = { fase: 'staat', langs: 0, nog: 60 } as const;
  expect(op(staat, { ...PERRON, y: 0 })).toEqual([]);
  expect(op(staat, { ...PERRON, z: 60 })).toEqual([]);
  expect(op({ ikBinnen: true })).toEqual([]);
  expect(op({ ikBinnen: false })).toEqual(['De trein op spoor 4 is de Sprinter naar Dordrecht.']);
  expect(op({ nog: 18 })).toEqual([]);
});

test('van een trein die niet op het bord staat, weten we niets te zeggen', () => {
  const { op } = opzet();
  expect(op({ rit: '9', langs: -100 })).toEqual([]);
});
