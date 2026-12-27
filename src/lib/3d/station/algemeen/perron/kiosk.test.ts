import { describe, expect, it } from 'vitest';
import type { Voorziening } from '@/services/ov/types';
import { PERRONKIOSK } from '../../../winkel/indeling/perronkiosk';
import { laad, type Proefcode } from '../proef/laad';
import { leesKioskwensen, NAAST_M, RIJ_M } from './kiosk';

const kiosk = (omschrijving: string, naam = 'Kiosk', plek: Voorziening['plek'] = { lat: 1, lng: 2 }) =>
  ({ id: omschrijving, naam, omschrijving, plek, soort: 'eten', kleur: null, uren: [] }) as Voorziening;

it('leest de sporen uit de lijst van NS, en laat de rest liggen', () => {
  const sporen = (...lijst: Voorziening[]) => leesKioskwensen(lijst, (plek) => plek).map((wens) => wens.sporen);
  const goed = [kiosk('Spoor 3/4'), kiosk('Spoor 11/12b'), kiosk('Perron 11a/12a'), kiosk('Spoor 2')];
  expect(sporen(...goed)).toEqual([[3, 4], [11, 12], [11, 12], [2]]);
  expect(sporen(kiosk('Stationshal'), kiosk('Spoor 3/4', 'Starbucks'), kiosk('Spoor 3/4 zuid', 'Kiosk', null))).toEqual([]);
});

const VERWACHT: [Proefcode, string[]][] = [
  ['RTD', ['3/4', '6/7', '8/9', '11/12', '13/14']], ['UT', ['8/9', '8/9', '11/12', '11/12', '18/19']], ['GV', ['3/4', '5/6']],
];

describe.each(VERWACHT)('kiosken op de perrons van %s', (code, sporen) => {
  const { station, navigatie, perrons } = laad(code);
  const kiosken = station.winkels.filter(({ soort }) => soort === 'perronkiosk');
  const bij = kiosken.map((winkel) => ({ winkel, klant: station.plekken.find(({ id }) => id === winkel.id)! }));

  it('staat bij elk spoor dat NS noemt', () => {
    const nummers = (vloer: string) => new Set(perrons.find(({ id }) => id === vloer)!.sporen.map((spoor) => parseInt(spoor, 10)));
    const waar = bij.map(({ klant }) => [...nummers(klant.vloer)].toSorted((a, b) => a - b).join('/'));
    expect(waar.toSorted((a, b) => parseInt(a, 10) - parseInt(b, 10))).toEqual(sporen);
  });

  it('staat nergens dubbel', () => {
    const ids = station.winkels.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('laat aan elke kant en voor het luik genoeg vloer vrij', () => {
    for (const { winkel, klant } of bij) {
      const { plek } = winkel.pand;
      const [s, c] = [Math.sin(plek.hoek), Math.cos(plek.hoek)];
      // `opzij` dwars op het perron, `voor` vanaf het luik naar de rij toe.
      const op = (opzij: number, voor: number) => ({ x: plek.x + c * opzij - s * voor, y: plek.y, z: plek.z + s * opzij + c * voor });
      const half = PERRONKIOSK.breed / 2;
      const loop = [
        ...[-1, 1].flatMap((kant) => [0.1, NAAST_M / 2, NAAST_M - 0.1].flatMap((ver) =>
          [-PERRONKIOSK.diep, -1.8, 0, 2, RIJ_M].map((voor) => op(kant * (half + ver), voor)))),
        ...[0.9, 2, 3, RIJ_M].map((voor) => op(0, voor)),
      ];
      for (const plaats of loop) {
        expect(navigatie.vloerBij(plaats)?.id, winkel.id).toBe(klant.vloer);
        const stap = navigatie.stap(plaats, 0.05, 0.05);
        expect(Math.hypot(stap.x - plaats.x, stap.z - plaats.z), `${winkel.id} vrij`).toBeGreaterThan(0.04);
      }
    }
  });

  it('is te bereiken vanaf elk ander perron', () => {
    for (const { klant } of bij) {
      for (const { id, plek } of perrons) expect(navigatie.route(plek, klant), `${id} naar ${klant.id}`).not.toBeNull();
    }
  });
});

it('zegt eerlijk dat de plek bij spoor 6/7 geschat is: NS geeft daar die van 3/4', () => {
  const { station } = laad('RTD');
  const geschat = station.winkels.filter(({ soort, geschat: gok }) => soort === 'perronkiosk' && gok);
  expect(geschat).toHaveLength(1);
});
