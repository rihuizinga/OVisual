import { beforeAll, expect, test } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { pakUit } from '@/lib/wegen/inpakken';
import kaart from '@/services/omgeving/kaarten/GVC.json';
import type { Plattegrond } from '@/services/ov/types';
import { beginRoute, volgRoute } from '../../navigatie';
import { maakSpoorruimte } from '../../navigatie/vloeren/spoorruimte';
import { KOPGEBOUWEN } from '../../station/algemeen/kophal/gebouw';
import { meetKaart } from '../../station/algemeen/meetKaart';
import type { Plaats } from '../typen';
import { krijgtStraten } from './metStraten';
import { bouwStationsplaats } from './stationsplaats';

/** Hoog in de lucht, zodat de straat meteen mag wisselen. */
const LUCHT = {
  stand: () => ({ x: 0, y: 400, z: 0, hoek: 0 }), bezig: () => 'vliegen' as const, onderweg: () => false, verplaats: () => {},
};
const plattegrond = kaart.plattegrond as unknown as Plattegrond;
const voorzieningen = kaart.voorzieningen as never;
const GEBOUW = KOPGEBOUWEN.GVC!;

const { stelsel } = meetKaart(plattegrond, undefined, GEBOUW)!;
const op = (v: number, u: number): Plaats => {
  const [x, z] = stelsel.naarWereld(v, u);
  return { x, y: 0, z };
};
/**
 * Op straat: voor de naam, bij beide hoeken van die gevel, en langs de twee zijkanten van de glazen hal. Langs de gevel aan het plein ligt
 * een voetpad; de rest van het plein noemt de kaart "erf", en daar loop je nog niet.
 */
const BUITEN: Record<string, Plaats> = {
  'onder de naam': op(15.5, -182.5), 'linkerhoek': op(-45, -183), 'rechterhoek': op(66, -182.5),
  'westkant': op(-52, -115), 'oostkant': op(82, -105),
};

let plaats: ReturnType<typeof bouwStationsplaats>;
beforeAll(() => {
  plaats = bouwStationsplaats({ code: 'GVC', naam: 'Den Haag Centraal', plattegrond, voorzieningen });
  plaats.straat.leg(pakUit(kaart.grond as never) as Grond);
  for (let i = 0; i < 100_000 && !plaats.straat.ligt(); i++) plaats.straat.ververs(LUCHT);
  // Het plein ligt net voorbij de straat rond het station; dat stuk komt erbij als je er loopt.
  const wie = { ...LUCHT, stand: () => ({ ...op(15.5, -170), hoek: 0 }), bezig: () => 'lopen' as const };
  for (let i = 0; i < 20_000 && !Object.values(BUITEN).every((plek) => plaats.navigatie.vloerBij(plek)); i++) plaats.straat.ververs(wie);
}, 180_000);

test('rond Den Haag Centraal liggen echte straten', () => {
  expect(krijgtStraten('GVC', { vervangt: [] })).toBe(true);
  expect(plaats.straat.ligt()).toBe(true);
  for (const [naam, plek] of Object.entries(BUITEN)) expect(plaats.navigatie.vloerBij(plek)?.soort, naam).toBe('straat');
});

test('van elke kant kom je op elk perron en terug, ook zonder trappen, en nooit over het spoor', { timeout: 240_000 }, () => {
  const { navigatie, wereld } = plaats;
  const { tot } = maakSpoorruimte(wereld.sporen);
  const wachtplekken = wereld.plekken.filter(({ soort }) => soort === 'wachtplek');
  const perrons = wereld.perrons.flatMap(({ id }) => wachtplekken.find(({ vloer }) => vloer === id) ?? []);
  expect(perrons.length).toBeGreaterThan(4);
  for (const [naam, buiten] of Object.entries(BUITEN)) for (const perron of perrons) {
    for (const [van, naar] of [[buiten, perron], [perron, buiten]] as const) {
      const route = navigatie.route(van, naar, { zonderTrappen: true, metKaart: true });
      expect(route, `${naam} en ${perron.vloer}`).not.toBeNull();
      for (const { x, z } of route!) expect(tot(x, z), `${naam} en ${perron.vloer}`).toBeGreaterThan(1.3);
    }
  }
});

test('je loopt echt van het plein naar een perron en weer naar buiten', { timeout: 120_000 }, () => {
  const { navigatie, wereld } = plaats;
  const perron = wereld.plekken.find(({ soort, vloer }) => soort === 'wachtplek' && vloer === wereld.perrons[0]!.id)!;
  for (const [van, naar] of [[BUITEN['onder de naam']!, perron], [perron, BUITEN.westkant!], [BUITEN.oostkant!, perron]] as const) {
    const loper = beginRoute(van, navigatie.route(van, naar, { metKaart: true })!);
    let stand = 'onderweg';
    for (let i = 0; i < 20 * 600 && stand === 'onderweg'; i++) stand = volgRoute(navigatie, loper, 1 / 20);
    expect(stand).toBe('klaar');
  }
});
