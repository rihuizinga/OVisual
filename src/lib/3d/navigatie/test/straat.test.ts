import { expect, it } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import type { Terreindeel, Wegdeel } from '../../../wegen/grond';
import { maakProjectie, maakTerugprojectie } from '../../spoor/wereld';
import type { Loopwensen, Vloer } from '../../wereld/typen';
import { isOpenGrond, maakNavigatie, straatStukken, straatVloeren, TRAMOVERSTEEK, voegRustigToe } from '../index';
import { voltooi } from '../werk';
import { maakToeval, vierkant } from './hulp';

const station = { lat: 52, lng: 4.35 };
const terug = maakTerugprojectie(station);
const graden = (x: number, z: number): [number, number] => [terug([x, z]).lat, terug([x, z]).lng];
const rand = (x1: number, z1: number, x2: number, z2: number) =>
  [...vierkant(x1, z1, x2, z2), [x1, z1] as const].map(([x, z]) => graden(x, z));
const weg = (functie: string, x1: number, z1: number, x2: number, z2: number, hoogte = 0): Wegdeel =>
  ({ soort: 'straat', verharding: null, functie, oppervlak: 'tegels', hoogte, randen: [rand(x1, z1, x2, z2)] });

/** Van west naar oost: stoep, rijbaan, stoep, trambaan, stoep. Een looppad steekt alles over op z = 0. */
const wegdelen = [
  weg('voetpad', -20, -30, 0, 30), weg('rijbaan lokale weg', 0, -30, 7, 30), weg('voetpad', 7, -30, 20, 30),
  weg('OV-baan', 20, -30, 27, 30), weg('voetpad', 27, -30, 40, 30),
];
const water: Terreindeel = { laag: 'water', functie: 'waterloop', oppervlak: null, hoogte: 0, randen: [rand(-60, -30, -20, 30)] };
const paden = [{ soort: 'pad', punten: [[...graden(-10, 0), 0], [...graden(35, 0), 0]] }];
const plattegrond = { station, sporen: [], perrons: [], paden } as unknown as Plattegrond;
const kaart = { wegdelen, terrein: [water], plattegrond, naar: maakProjectie(station) };
const straat = (x: number, z: number, y = 0) => ({ x, y, z });

it('legt de stoep op straathoogte, de rijbaan en de trambaan lager, en niets op water', () => {
  const navigatie = maakNavigatie({ vloeren: straatVloeren(kaart) });
  const hoogte = (x: number, z: number) => navigatie.vloerBij(straat(x, z))?.hoogte(x, z);
  expect([hoogte(-5, 20), hoogte(3, 20), hoogte(10, 20)]).toEqual([0, -0.08, 0]);
  expect([hoogte(23, 5), hoogte(23, 20), hoogte(-30, 0)]).toEqual([-0.085, -0.085, undefined]);
  expect(navigatie.vloerBij(straat(3, 0))?.id).toMatch(/^oversteek:/);
  expect(navigatie.vloerBij(straat(-5, 20))?.laag).toBe('tegel');
});

it.each([
  ['gebakken klinkers', 'klinker'], ['betonstraatstenen', 'klinker'], ['grasklinkers', 'klinker'], ['asfalt', 'asfalt'], ['gras', 'gras'],
])(
  'klinkt op %s als %s', (oppervlak, laag) => {
    const stoep = { ...weg('voetpad', -20, -30, 0, 30), oppervlak };
    const navigatie = maakNavigatie({ vloeren: straatVloeren({ ...kaart, wegdelen: [stoep] }) });
    expect(navigatie.vloerBij(straat(-5, 20))?.laag).toBe(laag);
  },
);

it('steekt over bij de oversteekplaats', () => {
  const navigatie = maakNavigatie({ vloeren: straatVloeren(kaart) });
  const route = navigatie.route(straat(-3, 20), straat(12, 20))!;
  const opWeg = route.filter(({ x }) => x > 0.5 && x < 6.5);
  expect(route.length).toBeGreaterThan(2);
  expect(opWeg.every(({ z }) => Math.abs(z) < 1.6)).toBe(true);
});

/** Loopt duizenden stappen kriskras en geeft elke plek op de trambaan terug. */
function plekkenOpTram(alle: Vloer[], begin: number): { z: number; id: string }[] {
  // Zelf mag je ook over de rest van de trambaan; die telt hier niet mee.
  const navigatie = maakNavigatie({ vloeren: alle.filter((vloer) => !isOpenGrond({ vloer })) });
  const toeval = maakToeval(5);
  const uit: { z: number; id: string }[] = [];
  let [plek, hoek] = [straat(begin, 0), 0];
  for (let i = 0; i < 20000; i++) {
    if (i % 25 === 0) hoek = toeval() * Math.PI * 2;
    plek = navigatie.stap(plek, Math.cos(hoek) * 0.3, Math.sin(hoek) * 0.3);
    if (plek.x > 20.1 && plek.x < 26.9) uit.push({ z: plek.z, id: navigatie.vloerBij(plek)!.id });
  }
  return uit;
}

it('een gewone route komt alleen op de trambaan waar een looppad erover gaat', () => {
  const opTram = plekkenOpTram(straatVloeren(kaart), 15);
  expect(opTram.length).toBeGreaterThan(20);
  expect(opTram.every(({ z, id }) => id.startsWith(TRAMOVERSTEEK) && Math.abs(z) <= 1.01)).toBe(true);
  const navigatie = maakNavigatie({ vloeren: straatVloeren(kaart) });
  const route = navigatie.route(straat(12, 20), straat(33, 20))!;
  expect(route.filter(({ x }) => x > 20.1 && x < 26.9).every(({ z }) => Math.abs(z) <= 1.01)).toBe(true);
});

it('loopt niet langs de trambaan, en steekt een treinspoor nooit over', () => {
  const pad = (...punten: [number, number][]) =>
    ({ ...plattegrond, paden: [{ soort: 'pad', punten: punten.map(([x, z]) => [...graden(x, z), 0]) }] }) as unknown as Plattegrond;
  expect(plekkenOpTram(straatVloeren({ ...kaart, plattegrond: pad([15, -25], [23, -20], [23, 20], [33, 25]) }), 15)).toEqual([]);
  expect(plekkenOpTram(straatVloeren({ ...kaart, plattegrond: pad([15, 0], [23, 0]) }), 15)).toEqual([]);
  const spoor: Terreindeel = { ...water, laag: 'weg', functie: 'spoorbaan', randen: [rand(20, -30, 27, 30)] };
  const metSpoor = { ...kaart, wegdelen: wegdelen.filter(({ functie }) => functie !== 'OV-baan'), terrein: [water, spoor] };
  expect(plekkenOpTram(straatVloeren(metSpoor), 15)).toEqual([]);
  // Tram en trein naast elkaar: alleen over de tram loopt iets, dus je komt er niet overheen.
  const naastElkaar = { ...kaart, terrein: [water, { ...spoor, randen: [rand(23.5, -30, 27, 30)] }] };
  expect(plekkenOpTram(straatVloeren(naastElkaar), 15).filter(({ id }) => !id.startsWith(TRAMOVERSTEEK))).toEqual([]);
  expect(maakNavigatie({ vloeren: straatVloeren(naastElkaar) }).route(straat(12, 0), straat(33, 0))).toBeNull();
});

it('neemt de rijbaan alleen als er geen oversteek is', () => {
  const navigatie = maakNavigatie({ vloeren: straatVloeren({ ...kaart, plattegrond: { ...plattegrond, paden: [] } }) });
  const route = navigatie.route(straat(-3, 20), straat(12, -20))!;
  expect(route).not.toBeNull();
  const rijdend = route.slice(1).reduce((som, b, i) => {
    const a = route[i]!;
    return a.x > -0.5 && b.x > -0.5 && a.x < 7.5 && b.x < 7.5 ? som + Math.hypot(a.x - b.x, a.z - b.z) : som;
  }, 0);
  expect(rijdend).toBeLessThan(11);
});

it('neemt een brug over water mee, een viaduct niet, en laat het station open', () => {
  const brug = weg('voetpad', -60, -3, -20, 3, 1);
  const viaduct = weg('voetpad', 60, -3, 90, 3, 1);
  const vloeren = straatVloeren({ ...kaart, wegdelen: [...wegdelen, brug, viaduct], openingen: [vierkant(-12, -5, -6, 5)] });
  const navigatie = maakNavigatie({ vloeren });
  expect(navigatie.route(straat(-50, 0), straat(-3, 0))).not.toBeNull();
  expect(navigatie.vloerBij(straat(75, 0))).toBeNull();
  expect(navigatie.vloerBij(straat(-9, 0))).toBeNull();
});

it('komt er in stukjes bij, ook onder iemand die nog op een ouder pad staat, en gaat weer weg', () => {
  const navigatie = maakNavigatie();
  const { werk, weg: haalWeg } = voegRustigToe(navigatie, straatVloeren(kaart));
  let beelden = 0;
  while (!werk(0.01)) beelden++;
  expect(beelden).toBeGreaterThan(0);
  const na = navigatie.stap(straat(3, 20, 0), 0.02, 0);
  expect(na.y).toBeCloseTo(-0.08);
  haalWeg();
  expect(navigatie.vloerBij(straat(-5, 20))).toBeNull();
});

it('knipt een lange stoep ver van het station in tegels waar je zonder kier overheen loopt', () => {
  const lang = [weg('voetpad', 100, -4, 420, 4), weg('voetpad', 0, -40, 20, 40), weg('rijbaan lokale weg', 300, 4, 306, 90)];
  const stukken = voltooi(straatStukken({ ...kaart, wegdelen: lang, terrein: [], straal: 180 }));
  // De stoep bij het station ligt er altijd al; verderop is geen tegel groter dan vijftig meter.
  expect(stukken.every(({ kader: [x1, x2, z1, z2] }) => x2 > 180 && x2 - x1 < 51 && z2 - z1 < 51)).toBe(true);
  const vloeren = stukken.flatMap(({ maak }) => maak());
  expect(new Set(vloeren.map(({ id }) => id)).size).toBe(vloeren.length);
  const navigatie = maakNavigatie({ vloeren });
  let plek = straat(200, 0);
  for (let i = 0; i < 1200 && plek.x < 410; i++) plek = navigatie.stap(plek, 0.2, 0);
  expect(plek.x).toBeGreaterThan(409);
  expect(navigatie.route(straat(200, 0), straat(303, 80))).not.toBeNull();
});

it('laat je over een bolle brug lopen op de hoogte van het dek, en sluit aan beide kanten aan', () => {
  // De brug is veertig meter lang en in het midden een halve meter hoger; hij gaat over het water in het westen.
  const bolling = (x: number) => (x > -60 && x < -20 ? 0.5 * (1 - ((x + 40) / 20) ** 2) : 0);
  const delen = [...wegdelen, weg('voetpad', -61, 4, -19.9, 8, 1), weg('voetpad', -80, -30, -60, 30)];
  const navigatie = maakNavigatie({ vloeren: straatVloeren({ ...kaart, wegdelen: delen, ophoging: bolling }) });
  expect(navigatie.route(straat(-10, 0), straat(-70, 0))).not.toBeNull();
  let plek = straat(-10, 6);
  let hoogst = 0;
  for (let i = 0; i < 400 && plek.x > -70; i++) {
    plek = navigatie.stap(plek, -0.2, 0);
    hoogst = Math.max(hoogst, plek.y);
    expect(plek.y).toBeCloseTo(bolling(plek.x), 5);
  }
  expect(plek.x).toBeLessThan(-69);
  expect(hoogst).toBeGreaterThan(0.49);
});

it('maakt ver van het station alleen een oversteek waar de kaart een looppad kent, ook over de trambaan', () => {
  const [x, z] = [600, 0];
  const delen = wegdelen.map((deel) => ({ ...deel, randen: deel.randen.map((r) => r.map(([lat, lng]): [number, number] => {
    const [px, pz] = kaart.naar([lat, lng]);
    return graden(px + x, pz + z);
  })) }));
  const pad = [{ soort: 'pad' as const, punten: [[...graden(590, 0), 0], [...graden(635, 0), 0]] as [number, number, number][] }];
  const leg = (paden?: typeof pad) => maakNavigatie({
    vloeren: voltooi(straatStukken({ ...kaart, wegdelen: delen, terrein: [], paden })).flatMap(({ maak }) => maak()),
  });
  expect(leg().route(straat(590, 20), straat(632, 20))).toBeNull();
  const met = leg(pad);
  expect(met.vloerBij(straat(623, 0))?.id).toMatch(new RegExp(`^${TRAMOVERSTEEK}ver`));
  const route = met.route(straat(590, 20), straat(632, 20))!;
  expect(route.filter(({ x: nu }) => nu > 620.5 && nu < 626.5).every(({ z: nu }) => Math.abs(nu) < 1.6)).toBe(true);
});

it('telt bestrating die aan de stoep vastzit mee als stoep, maar nooit langs het spoor of in een tuin', () => {
  const plein = (x1: number, z1: number, x2: number, z2: number, oppervlak = 'open verharding'): Terreindeel =>
    ({ laag: 'onbegroeid', functie: null, oppervlak, hoogte: 0, randen: [rand(x1, z1, x2, z2)] });
  const spoor = { soort: 'trein', hoogte: 0, lijn: [graden(40, 50), graden(40, 90)] };
  const terrein = [water, plein(-20, 30, 0, 45), plein(7, 30, 20, 45, 'erf'), plein(27, 30, 40, 60), plein(-20, 60, 0, 70)];
  const metSpoor = { ...plattegrond, sporen: [spoor] } as Plattegrond;
  const stoepen = straatVloeren({ ...kaart, terrein, plattegrond: metSpoor }).filter((vloer) => !isOpenGrond({ vloer }));
  const navigatie = maakNavigatie({ vloeren: stoepen });
  expect(navigatie.route(straat(-10, 0), straat(-10, 40))).not.toBeNull();
  // Een erf, een stuk waar het spoor langs loopt, en een los stuk verderop.
  for (const [x, z] of [[14, 40], [34, 40], [-10, 65]] as const) expect(navigatie.vloerBij(straat(x, z))).toBeNull();
});

it('over gras en trambaan loop je zelf overal, maar een route alleen als het niet anders kan', () => {
  const gras: Terreindeel = { laag: 'begroeid', functie: null, oppervlak: 'groenvoorziening', hoogte: 0, randen: [rand(40, -30, 60, 30)] };
  const eiland = { ...gras, laag: 'onbegroeid' as const, oppervlak: 'erf', randen: [rand(70, -30, 80, 30)] };
  const vloeren = straatVloeren({ ...kaart, terrein: [water, gras, eiland] });
  const navigatie = maakNavigatie({ vloeren });
  expect(navigatie.vloerBij(straat(50, 0))).toMatchObject({ laag: 'gras' });
  let ik = straat(12, 20);
  for (let i = 0; i < 100; i++) ik = navigatie.stap(ik, 0.45, 0);
  expect(ik.x).toBeGreaterThan(55);
  // Een reiziger vraagt er niet om, dus die blijft op de stoep; vanaf het gras mag iedereen terug.
  expect(navigatie.route(straat(33, 0), straat(50, 0))).toBeNull();
  expect(navigatie.route(straat(50, 0), straat(33, 0))).not.toBeNull();
  expect(navigatie.route(straat(33, 0), straat(50, 0), { overGrond: true })!.at(-1)).toMatchObject({ x: 50, z: 0 });
  expect(navigatie.route(straat(33, 0), straat(75, 0), { overGrond: true })).toBeNull();
  const over = navigatie.route(straat(12, 20), straat(33, 20), { overGrond: true })!;
  expect(over.filter(({ x }) => x > 20.1 && x < 26.9).every(({ z }) => Math.abs(z) <= 1.01)).toBe(true);
});

it('is de weg over de straat veel te ver om, dan mag je door de middenberm', () => {
  // Twee stoepen naast elkaar met gras ertussen; pas honderd meter verder zitten ze aan elkaar vast.
  const gras: Terreindeel = { laag: 'begroeid', functie: null, oppervlak: 'groenvoorziening', hoogte: 0, randen: [rand(4, 0, 10, 95)] };
  const wegdelen = [weg('voetpad', 0, 0, 4, 100), weg('voetpad', 10, 0, 14, 100), weg('voetpad', 0, 95, 14, 100)];
  const plattegrond = { ...kaart.plattegrond, paden: [] };
  const navigatie = maakNavigatie({ vloeren: straatVloeren({ ...kaart, wegdelen, terrein: [gras], plattegrond }) });
  const verst = (wensen: Loopwensen) => Math.max(...navigatie.route(straat(2, 10), straat(12, 10), wensen)!.map(({ z }) => z));
  expect(verst({ overGrond: true })).toBeGreaterThan(90);
  expect(verst({ overGrond: true, hoogstens: 50 })).toBeLessThan(15);
  expect(verst({ hoogstens: 50 })).toBeGreaterThan(90);
});

it('waar een trein op straat rijdt ligt nooit een vloer, ook niet waar de kaart een weg of gras tekent', () => {
  const gras: Terreindeel = { laag: 'begroeid', functie: null, oppervlak: 'groenvoorziening', hoogte: 0, randen: [rand(40, -30, 90, 30)] };
  const spoorbaan: Terreindeel = { ...gras, laag: 'weg', functie: 'spoorbaan', randen: [rand(90, -30, 95, 30)] };
  const lijn = ([[-40, 60], [120, 60]] as const).map(([x, z]) => graden(x, z));
  const spoor = { soort: 'trein' as const, hoogte: 1, lijn: ([[60, -40], [60, 40]] as const).map(([x, z]) => graden(x, z)) };
  const plattegrond = { ...kaart.plattegrond, sporen: [spoor, { ...spoor, lijn }] };
  const navigatie = maakNavigatie({ vloeren: straatVloeren({ ...kaart, terrein: [gras, spoorbaan], plattegrond }) });
  expect([50, 58, 62, 80].map((x) => navigatie.vloerBij(straat(x, 0)) !== null)).toEqual([true, true, true, true]);
  expect([59, 60, 61, 92].map((x) => navigatie.vloerBij(straat(x, 0)))).toEqual([null, null, null, null]);
  let ik = straat(50, 0);
  for (let i = 0; i < 80; i++) ik = navigatie.stap(ik, 0.45, 0);
  expect(ik.x).toBeLessThan(59);
  expect(navigatie.route(straat(50, 0), straat(80, 0), { overGrond: true })).toBeNull();
});
