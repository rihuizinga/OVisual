import { expect, test } from 'vitest';
import { maakNavigatie } from '../navigatie';
import { STIL } from './bediening';
import { REN_MS } from './benen';
import { maakSpeler, type Spelerwereld } from './speler';
import type { Navigatie, Plaats, Vloer } from './typen';

/** Een perron van 10 meter breed langs de x-as; ernaast ligt het spoor. */
const navigatie: Navigatie = {
  voegToe: () => () => undefined,
  vloerBij: () => null,
  stap: ({ x, y, z }, dx, dz) => ({ x: x + dx, y, z: Math.max(-5, Math.min(5, z + dz)) }),
  route: () => null,
};
const wereld: Spelerwereld = { navigatie, landing: () => ({ x: 0, y: 1, z: 0 }), zweefhoogte: 12 };
const vooruit = { opzij: 0, vooruit: 1, rennen: false };
const begin = { x: 0, y: 1, z: 0, hoek: 0 };

function speel(speler: ReturnType<typeof maakSpeler>, sec: number, stuur = STIL, zoom = 5, in_ = wereld) {
  let houding = speler.ververs(0, stuur, 0, zoom, in_);
  for (let t = 0; t < sec; t += 0.05) houding = speler.ververs(0.05, stuur, 0, zoom, in_);
  return houding;
}

test('loopt in de kijkrichting en stopt aan de rand', () => {
  const speler = maakSpeler(begin);
  const onderweg = speel(speler, 0.5, vooruit);
  expect(onderweg.gebaar).toBe('rennen');
  expect(onderweg.snelheid).toBeGreaterThan(REN_MS - 0.5);
  const { z, gebaar } = speel(speler, 5, vooruit);
  expect(z).toBe(-5);
  expect(gebaar).toBe('staan');
});

test('volgt een route, en stopt daarmee zodra je zelf stuurt', () => {
  const speler = maakSpeler(begin);
  speler.volg([{ x: 3, y: 1, z: 0 }]);
  expect(speel(speler, 3).x).toBeCloseTo(3, 0);
  expect(speler.onderweg()).toBe(false);
  speler.volg([{ x: 30, y: 1, z: 0 }]);
  speel(speler, 0.2, vooruit);
  expect(speler.onderweg()).toBe(false);
});

test('draait zich in stilstand naar een bord', () => {
  const speler = maakSpeler(begin);
  speler.kijkNaar(1.5);
  expect(speel(speler, 2).hoek).toBeCloseTo(1.5);
});

test('geeft een route op als er een muur staat', () => {
  const speler = maakSpeler(begin);
  speler.volg([{ x: 0, y: 1, z: 40 }, { x: 5, y: 1, z: 40 }]);
  speel(speler, 20);
  expect(speler.onderweg()).toBe(false);
});

test('neemt de lift op een route zonder trappen', () => {
  const vlak = (x: number): Vloer['vlak'] => [[x, 0], [x + 6, 0], [x + 6, 6], [x, 6]];
  const vloer = (id: string, soort: Vloer['soort'], hoogte: number, x: number): Vloer =>
    ({ id, soort, hoogte: () => hoogte, vlak: vlak(x) });
  const cabine: Vloer['vlak'] = [[6, 2], [8, 2], [8, 4], [6, 4]];
  const metLift = maakNavigatie({
    vloeren: [
      vloer('beneden', 'hal', 0, 0), vloer('boven', 'hal', 6, 8),
      { ...vloer('lift:a:0', 'lift', 0, 0), vlak: cabine }, { ...vloer('lift:a:1', 'lift', 6, 0), vlak: cabine },
    ],
  });
  const speler = maakSpeler({ x: 2, y: 0, z: 3, hoek: 0 });
  const route = metLift.route(speler.stand(), { x: 12, y: 6, z: 3 }, { zonderTrappen: true });
  expect(route).not.toBeNull();
  speler.volg(route!);
  const { x, y } = speel(speler, 25, STIL, 5, { ...wereld, navigatie: metLift });
  expect(y).toBeCloseTo(6);
  expect(x).toBeCloseTo(12, 0);
});

test('uitzoomen laat je opstijgen, inzoomen zet je weer veilig neer', () => {
  const speler = maakSpeler(begin);
  expect(speel(speler, 4, STIL, 200)).toMatchObject({ gebaar: 'vliegen' });
  expect(speler.stand().y).toBeGreaterThan(100);
  speel(speler, 1, vooruit, 60);
  const { x, y, z, gebaar } = speel(speler, 6, STIL, 5);
  expect([x, y, z]).toEqual([0, 1, 0]);
  expect(gebaar).toBe('staan');
});

test('zonder bekende landingsplek blijf je zweven', () => {
  const speler = maakSpeler(begin);
  const nergens = { ...wereld, landing: (): Plaats | null => null };
  speel(speler, 3, STIL, 200, nergens);
  expect(speel(speler, 6, STIL, 5, nergens)).toMatchObject({ gebaar: 'vliegen' });
  expect(speler.stand().y).toBeCloseTo(12, 0);
});

test('wie laag vliegt en loslaat, blijft hangen waar hij is en schiet niet terug', () => {
  const speler = maakSpeler(begin);
  speel(speler, 3, STIL, 40);
  speel(speler, 4, vooruit, 40);
  const { x, y, z } = speler.stand();
  expect(z).toBeLessThan(-25);
  speel(speler, 5, STIL, 40);
  expect(speler.stand().x).toBeCloseTo(x);
  expect(speler.stand().z).toBeCloseTo(z);
  expect(speler.stand().y).toBeCloseTo(y, 0);
});

test('wie daalt en dan weer vooruit vliegt, gaat niet omhoog', () => {
  const speler = maakSpeler(begin);
  const hoog = { ...wereld, zweefhoogte: 45, landing: () => ({ x: 0, y: 1, z: 200 }) };
  speel(speler, 3, STIL, 40, hoog);
  for (const zoom of [40, 25, 5]) {
    speel(speler, 0.5, STIL, zoom, hoog);
    let vorig = speler.stand().y;
    for (let t = 0; t < 3; t += 0.05) {
      const { y } = speler.ververs(0.05, vooruit, 0, zoom, hoog);
      expect(y).toBeLessThan(vorig + 0.05);
      vorig = y;
    }
  }
});

test('voor een gebouw stijg je rustig over het dak heen, en daarna zak je weer', () => {
  const speler = maakSpeler(begin);
  const huis = { ...wereld, zweefhoogte: 45, dicht: (_: number, y: number, z: number) => z < -40 && z > -60 && y < 20 };
  speel(speler, 3, STIL, 25, huis);
  const laag = speler.stand().y;
  let vorig = laag;
  let hoogst = 0;
  for (let t = 0; t < 14; t += 0.05) {
    const { y, z } = speler.ververs(0.05, vooruit, 0, 25, huis);
    expect(y - vorig).toBeLessThanOrEqual(14 * 0.05 + 1e-6);
    if (z < -44 && z > -58) expect(y).toBeGreaterThan(17);
    [vorig, hoogst] = [y, Math.max(hoogst, y)];
  }
  expect(hoogst).toBeLessThan(26);
  expect(speler.stand().y).toBeCloseTo(laag, 0);
});

test('zitten en weer opstaan', () => {
  const speler = maakSpeler(begin);
  speler.gaZitten({ id: 'bank', x: 2, y: 1, z: 1, hoek: 1 });
  expect(speel(speler, 1, vooruit)).toMatchObject({ gebaar: 'zitten', x: 2 });
  speler.staOp({ x: 2, y: 1, z: 0 });
  expect(speel(speler, 0.1)).toMatchObject({ gebaar: 'staan', z: 0 });
});

test('rijdt de trein met je weg, dan blijf je op dezelfde stoel zitten en sta je er ook weer naast op', () => {
  const speler = maakSpeler(begin);
  speler.gaZitten({ id: 'stoel', x: 0, y: 1.4, z: -1, hoek: 1 });
  speel(speler, 1);
  // Een kwartslag rechtsom: wat ten zuiden van je lag, ligt nu ten westen.
  speler.gaMee({ x: 600, y: 5, z: 20 }, Math.PI / 2);
  expect(speel(speler, 0.1)).toMatchObject({ gebaar: 'zitten', x: 600, y: 5, z: 20, hoek: 1 + Math.PI / 2 });
  speler.staOp();
  const { x, y, z } = speler.stand();
  expect(speler.bezig()).toBe('lopen');
  expect([x, y, z].map((getal) => Math.round(getal * 100) / 100)).toEqual([599, 4.6, 20]);
});

test('op een trede of een tuinrand zit je zo laag als die is, en op een gewone stoel niet', () => {
  const speler = maakSpeler(begin);
  speler.gaZitten({ id: 'rand', x: 0, y: 1, z: -1, hoek: 0, zitvlak: { hoog: 0.3 } });
  expect(speel(speler, 0.1)).toMatchObject({ gebaar: 'zitten', y: 1, zitvlak: { hoog: 0.3 } });
  speler.staOp();
  expect(speel(speler, 0.1).zitvlak).toBeUndefined();
  speler.gaZitten({ id: 'stoel', x: 0, y: 1, z: -1, hoek: 0 });
  expect(speel(speler, 0.1).zitvlak).toBeUndefined();
});

test('het raam en het gangpad van je stoel rijden met je mee, anders kijk je na een bocht de verkeerde kant op', () => {
  const speler = maakSpeler(begin);
  const stoel = { id: 'stoel', x: 0, y: 1.4, z: -1, hoek: 1, gang: { x: 1, y: 1, z: -1 }, raam: { x: -1, y: 2, z: -2 } };
  speler.gaZitten(stoel);
  speel(speler, 1);
  speler.gaMee({ x: 600, y: 5, z: 20 }, Math.PI / 2);
  const na = speler.stoel() as typeof stoel;
  const rond = ({ x, y, z }: Plaats) =>
    [x - na.x, y - na.y, z - na.z].map((getal) => Math.round(getal * 10) / 10 + 0);
  expect(rond(na.gang)).toEqual([0, -0.4, 1]);
  expect(rond(na.raam)).toEqual([1, 0.6, -1]);
});

test('loop je door een trein die gaat rijden, dan loop je gewoon door naar je stoel', () => {
  const speler = maakSpeler(begin);
  speler.volg([{ x: 6, y: 1, z: 0 }]);
  for (let t = 0; t < 3; t += 0.05) {
    speler.ververs(0.05, STIL, 0, 5, wereld);
    const { x, y, z } = speler.stand();
    speler.gaMee({ x: x + 0.4, y, z }, 0);
  }
  expect(speler.onderweg()).toBe(false);
  // 60 keer 0,4 meter met de trein mee, en 6 meter zelf gelopen.
  expect(speler.stand().x).toBeCloseTo(30, 0);
});

/** Een rij huizen van twaalf meter hoog, dwars op je weg. */
const huizenrij = (_: number, y: number, z: number) => z < -40 && z > -52 && y < 12;

test('laag vliegend ga je nooit door een huis: je wacht bij de gevel en gaat eroverheen', () => {
  const speler = maakSpeler(begin);
  const straat = { ...wereld, zweefhoogte: 45, dicht: huizenrij };
  speel(speler, 3, STIL, 22, straat);
  expect(speler.stand().y).toBeLessThan(6);
  for (let t = 0; t < 20; t += 0.05) {
    const { x, y, z } = speler.ververs(0.05, { ...vooruit, rennen: true }, 0, 22, straat);
    expect(huizenrij(x, y, z), `${y.toFixed(1)} m hoog, ${z.toFixed(1)}`).toBe(false);
  }
  expect(speler.stand().z).toBeLessThan(-60);
});

test('vlieg je schuin tegen een hoge toren, dan glijd je erlangs', () => {
  const speler = maakSpeler(begin);
  const toren = (x: number, y: number, z: number) => z < -30 && z > -60 && x > -30 && x < 6 && y < 100;
  speel(speler, 3, STIL, 22, { ...wereld, dicht: toren });
  for (let t = 0; t < 4; t += 0.05) {
    const { x, y, z } = speler.ververs(0.05, vooruit, 0.5, 22, { ...wereld, dicht: toren });
    expect(toren(x, y, z)).toBe(false);
  }
  expect(speler.stand().x).toBeGreaterThan(6);
});

test('landen gaat over een huis heen, niet erdoorheen', () => {
  const speler = maakSpeler(begin);
  const achter = { ...wereld, zweefhoogte: 45, dicht: huizenrij, landing: () => ({ x: 0, y: 0, z: -60 }) };
  speel(speler, 3, STIL, 30, achter);
  for (let t = 0; t < 14 && speler.bezig() === 'vliegen'; t += 0.05) {
    const { x, y, z } = speler.ververs(0.05, STIL, 0, 5, achter);
    expect(huizenrij(x, y, z), `${y.toFixed(1)} m hoog, ${z.toFixed(1)}`).toBe(false);
  }
  expect(speler.stand().z).toBeCloseTo(-60, 0);
  expect(speler.bezig()).toBe('lopen');
});
