import { expect, it } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import type { Terreindeel } from '../../../wegen/grond';
import { maakNavigatie } from '../../navigatie';
import { vierkant } from '../../navigatie/test/hulp';
import type { Vloer } from '../typen';
import { zoekReden } from './omsloten';

/** Een groot plein, en een klein stukje grond ernaast. */
const vloer = (id: string, vlak: Vloer['vlak']): Vloer => ({ id, soort: 'straat', vlak, hoogte: () => 0 });
const vloeren = [vloer('stoep:plein', vierkant(-60, -60, 0, 60)), vloer('open:tuin', vierkant(20, 0, 30, 10))];
const navigatie = maakNavigatie({ vloeren });
const [plein, tuin] = [{ x: -10, y: 0, z: 5 }, { x: 25, y: 0, z: 5 }];

const rondom = (laag: Terreindeel['laag'], functie: string | null = null): Terreindeel[] =>
  ([[10, -20, 20, 30], [30, -20, 40, 30], [20, -20, 30, 0], [20, 10, 30, 30]] as const).map(([x1, z1, x2, z2]) => ({
    laag, functie, oppervlak: null, hoogte: 0,
    randen: [vierkant(x1, z1, x2, z2).map(([x, z]): [number, number] => [x, z])],
  }));
const kaart = (terrein: Terreindeel[], sporen: unknown[] = []) => ({
  naar: ([a, b]: readonly [number, number]): [number, number] => [a, b],
  terrein, plattegrond: { sporen, perrons: [] } as unknown as Plattegrond,
});
const reden = (terrein: Terreindeel[], van = plein, naar = tuin) => zoekReden(kaart(terrein), navigatie, van, naar);

it.each([
  ['huizen', rondom('pand'), 'Daar kom je niet: er staan huizen omheen.'],
  ['water', rondom('water'), 'Daar kom je niet: er ligt water omheen.'],
  ['spoor', rondom('weg', 'spoorbaan'), 'Daar kom je niet: er ligt spoor langs.'],
  ['iets dat niet op de kaart staat', [], 'Daar kom je niet: er staat iets in de weg.'],
])('zegt waarom je er niet komt: %s', (_, terrein, tekst) => expect(reden(terrein)).toBe(tekst));

it('zegt het ook als je zelf op een afgesloten plek staat', () => {
  expect(reden(rondom('pand'), tuin, plein)).toBe('Hier kom je lopend niet weg: er staan huizen omheen.');
});

it('verzint geen reden als de plek niet afgesloten is', () => expect(reden(rondom('pand'), plein, plein)).toBeNull());

it('noemt het spoor als dat twee grote stukken stad van elkaar scheidt', () => {
  const sporen = [{ soort: 'trein', hoogte: 0, lijn: [[5, -60], [5, 60]] }];
  const stad = maakNavigatie({ vloeren: [vloer('stoep:west', vierkant(-60, -60, 0, 60)), vloer('stoep:oost', vierkant(10, -60, 70, 60))] });
  expect(zoekReden(kaart([], sporen), stad, plein, tuin)).toBe('Daar kom je niet: het spoor ligt ertussen.');
});
