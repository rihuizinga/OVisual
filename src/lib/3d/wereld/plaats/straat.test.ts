import * as THREE from 'three';
import { beforeAll, expect, test, vi } from 'vitest';
import { vloerenVanPlattegrond } from '../../navigatie';
import { maakBuitengrond } from '../../omgeving/straat';
import { ligtIn, maakProjectie } from '../../spoor/wereld';
import { STIL } from '../bediening';
import { maakOndergrond } from '../fiets/ondergrond';
import { maakSpeler, type Speler } from '../speler';
import type { Plaats, Stand } from '../typen';
import { leesDelft } from './delftseStraat';
import { bouwStationsplaats, type Stationsplaats } from './stationsplaats';

const { plattegrond, ...kaart } = await leesDelft();
const naar = maakProjectie(plattegrond.station);
let delft: Stationsplaats;
let speler: Speler;

const nieuw = () => bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });

/** Laat beelden voorbijgaan, met tussendoor tijd voor beloftes. */
async function beelden(plaats: Stationsplaats, wie: Speler, aantal: number) {
  for (let i = 0; i < aantal; i++) {
    plaats.straat.ververs(wie);
    await Promise.resolve();
  }
}

const MET_KAART = { metKaart: true };

/** Middens van de oude smalle paden waar je bij het laden zou kunnen staan. */
function oudePlekken(plaats: Stationsplaats): Plaats[] {
  const paden = vloerenVanPlattegrond(plattegrond, naar).vloeren.filter(({ soort }) => soort === 'straat');
  return paden.flatMap(({ vlak, hoogte }) => {
    const x = vlak.reduce((som, punt) => som + punt[0], 0) / vlak.length;
    const z = vlak.reduce((som, punt) => som + punt[1], 0) / vlak.length;
    const plek = { x, y: hoogte(x, z) + plaats.grond(x, z), z };
    return Math.hypot(x, z) < 170 && plaats.navigatie.vloerBij(plek) ? [plek] : [];
  });
}

/**
 * Kun je hiervandaan naar het begin? Vanaf elk punt van een gevonden weg kan dat ook, dus is een weg naar zo'n punt
 * genoeg; dat zoekt veel sneller dan elke keer de hele weg. Met kaart, want elke weg door het station gaat door poortjes.
 */
function maakTerugzoeker({ navigatie, begin }: Stationsplaats) {
  const bewezen: Plaats[] = [];
  const ver = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  return (plek: Plaats): boolean => {
    if (!navigatie.vloerBij(plek)) return false;
    const dichtbij = bewezen.reduce<Plaats | null>((beste, punt) => (beste && ver(beste, plek) <= ver(punt, plek) ? beste : punt), null);
    const route = (dichtbij && navigatie.route(plek, dichtbij, MET_KAART)) ?? navigatie.route(plek, begin, MET_KAART);
    if (route) bewezen.push(plek, ...route);
    return route !== null;
  };
}

const sta = (plek: Plaats): Speler => maakSpeler({ ...plek, hoek: 0 });

beforeAll(async () => {
  delft = nieuw();
  speler = maakSpeler(delft.begin);
  delft.straat.leg(kaart);
  await beelden(delft, speler, 1500);
}, 60_000);

test('na het leggen loop je op stoepen in plaats van op smalle paden', () => {
  const ids = new Set<string>();
  for (let x = -170; x < 170; x += 2) for (let z = -170; z < 170; z += 2) {
    const vloer = delft.navigatie.vloerBij({ x, y: 0, z });
    if (vloer?.soort === 'straat') ids.add(vloer.id.split(/[:\d]/)[0]!);
  }
  expect([...ids].sort()).toEqual(['open', 'oversteek', 'plein', 'rijbaan', 'stoep', 'tramoversteek', 'tuinhelling']);
});

test('de vloer ligt even hoog als de straat die je ziet', () => {
  const beeld = maakBuitengrond({
    grond: { foto: new THREE.Texture(), cirkel: { value: new THREE.Vector3() }, zetCirkel: () => {} },
    midden: plattegrond.station, openingen: delft.wereld.vervangt, vraagBeeld: () => {},
    kaart: [...kaart.wegdelen, ...kaart.terrein],
  });
  const anders: string[] = [];
  let gelijk = 0;
  for (let x = -170; x < 170; x += 1.7) for (let z = -170; z < 170; z += 1.7) {
    const vloer = delft.navigatie.vloerBij({ x, y: 0, z });
    if (vloer?.soort !== 'straat') continue;
    if (Math.abs(vloer.hoogte(x, z) - beeld.hoogteOp(x, z)) < 0.03) gelijk++;
    else anders.push(`${vloer.id} ${x.toFixed(0)},${z.toFixed(0)}`);
  }
  beeld.opruimen();
  expect(gelijk).toBeGreaterThan(5000);
  expect(anders.length / gelijk, anders.slice(0, 12).join(' | ')).toBeLessThan(0.01);
});

test('de oude paden gaan pas weg als je daarna terug kunt naar het station', { timeout: 60_000 }, async () => {
  const vers = nieuw();
  const plekken = oudePlekken(vers);
  const kanTerug = maakTerugzoeker(delft);
  // Onder de hoge tuin word je op de tuin gezet, zie `straat/wissel.test.ts`.
  const onderTuin = ({ x, y, z }: Plaats) => [0.6, 1.1].some((op) => /^tuin/.test(delft.navigatie.vloerBij({ x, y: y + op, z })?.id ?? ''));
  const los = plekken.filter((plek) => !kanTerug(plek) && !onderTuin(plek));
  expect(plekken.length).toBeGreaterThan(140);
  expect(los.length).toBeLessThan(20);
  let wie = sta(plekken[0]!);
  const ik = {
    stand: () => wie.stand(), bezig: () => wie.bezig(), onderweg: () => wie.onderweg(), verplaats: (nu) => wie.verplaats(nu),
  } as Speler;
  vers.straat.leg(kaart);
  const vast: string[] = [];
  for (const plek of los) {
    wie = sta(plek);
    await beelden(vers, ik, 400);
    if (!vers.navigatie.route(plek, vers.begin, MET_KAART)) vast.push(`${plek.x.toFixed(0)},${plek.z.toFixed(0)}`);
  }
  expect(vast).toEqual([]);
  // Eenmaal op straat verdwijnen ze wel: een los pad heeft dan geen vloer meer.
  wie = sta(vers.begin);
  await beelden(vers, ik, 400);
  expect(los.filter((plek) => vers.navigatie.vloerBij(plek) && vers.navigatie.route(plek, vers.begin, MET_KAART))).toEqual([]);
});

test('boven een trap of helling naar beneden ligt geen vloer op straathoogte', () => {
  // De vide, de twee hellingen van de fietsenstalling, de trap van stalling 2, een waar de lage hal van de gemeente ligt,
  // en drie boven de lage kade.
  expect(delft.wereld.gaten).toHaveLength(8);
  for (const gat of delft.wereld.gaten) {
    const [x, z] = [0, 1].map((as) => gat.reduce((som, punt) => som + punt[as]!, 0) / gat.length) as [number, number];
    expect(ligtIn([x, z], gat)).toBe(true);
    expect(delft.navigatie.vloerBij({ x, y: 0.1, z })?.id ?? '').not.toMatch(/^(stoep|plein|rijbaan|oversteek)/);
  }
});

test('je landt op de stoep, vlak bij waar je boven hangt', () => {
  const plek = delft.straat.landing({ x: -60, y: 40, z: -60 })!;
  expect(Math.hypot(plek.x + 60, plek.z + 60)).toBeLessThan(15);
  expect(delft.navigatie.vloerBij(plek)?.id).toMatch(/^(stoep:|plein)/);
});

test('vanaf de Coenderstraat loop je de helling af, de fietsenstalling in', () => {
  const stalling = delft.wereld.stalling!;
  const boven = delft.wereld.plekken.find(({ id }) => id === 'stalling-west')!;
  const onder = stalling.naarWereld({ x: 0, y: 0, z: -34, hoek: 0 });
  const [dx, dz] = [boven.x - onder.x, boven.z - onder.z];
  const ver = Math.hypot(dx, dz);
  const straat = delft.straat.landing({ x: boven.x + (dx / ver) * 8, y: 0, z: boven.z + (dz / ver) * 8 })!;
  for (const [van, naar] of [[straat, onder], [onder, straat]] as const) {
    const route = delft.navigatie.route(van, naar, { overGrond: true })!;
    expect(route).not.toBeNull();
    expect(route.some((punt) => delft.navigatie.vloerBij(punt)?.id === 'stallinguitgang')).toBe(true);
    const wie = sta(van);
    wie.volg(route);
    for (let t = 0; t < 200 && wie.onderweg(); t += 0.1) {
      wie.ververs(0.1, STIL, 0, 5, { navigatie: delft.navigatie, landing: () => null, zweefhoogte: 45, liften: delft.wereld.liften });
    }
    const na = wie.stand();
    expect(Math.hypot(na.x - naar.x, na.z - naar.z)).toBeLessThan(1);
    expect(Math.abs(na.y - naar.y)).toBeLessThan(0.3);
  }
});

test('vanaf de Coenderstraat fiets je zonder gat of sprong door tot op de oranje route', () => {
  const stalling = delft.wereld.stalling!;
  const { rijdbaar } = maakOndergrond({ navigatie: delft.navigatie, stalling });
  const boven = delft.wereld.plekken.find(({ id }) => id === 'stalling-west')!;
  const deur = stalling.naarWereld({ x: -14.4, y: 0, z: -51, hoek: 0 });
  const [dx, dz] = [boven.x - deur.x, boven.z - deur.z];
  const lang = Math.hypot(dx, dz);
  let y = 0;
  for (let weg = lang + 4; weg > 0; weg -= 0.2) {
    const plek = { x: deur.x + (dx / lang) * weg, y, z: deur.z + (dz / lang) * weg };
    const grond = rijdbaar(plek);
    expect(grond, `${weg.toFixed(1)} m`).not.toBeNull();
    if (weg < lang - 1) expect(grond!.soort, `${weg.toFixed(1)} m`).toBe('fietspad');
    expect(Math.abs(grond!.hoogte - y)).toBeLessThan(0.15);
    y = grond!.hoogte;
  }
  expect(y).toBeCloseTo(-4.2, 1);
});

test('vanaf overal op straat loop je echt terug naar de ingang', { timeout: 60_000 }, () => {
  const doel: Stand = delft.begin;
  const mislukt = [[-60, -60], [-130, 60], [100, -100], [60, 100], [-150, -40], [0, -150]].flatMap(([x, z]) => {
    const plek = delft.straat.landing({ x: x!, y: 0, z: z! });
    if (!plek) return [`${x},${z}: geen landing`];
    const wie = sta(plek);
    const route = delft.navigatie.route(plek, doel, { overGrond: true });
    if (!route) return [`${x},${z}: geen weg`];
    wie.volg(route);
    for (let t = 0; t < 500 && wie.onderweg(); t += 0.1) {
      wie.ververs(0.1, STIL, 0, 5, { navigatie: delft.navigatie, landing: () => null, zweefhoogte: 45, liften: delft.wereld.liften });
    }
    const na = wie.stand();
    const over = Math.hypot(na.x - doel.x, na.z - doel.z);
    return over < 1.5 ? [] : [`${x},${z}: nog ${over.toFixed(1)} m`];
  });
  expect(mislukt).toEqual([]);
});

test('vraag je de weg terwijl de straat nog wordt neergelegd, dan gaat jouw vraag voor en komt de straat daarna af', async () => {
  const vers = nieuw();
  const wie = maakSpeler(vers.begin);
  vers.straat.leg(kaart);
  await beelden(vers, wie, 5);
  const [perron] = vers.wereld.plekken.filter(({ soort }) => soort === 'wachtplek');
  const weg = vi.fn();
  const leg = vi.spyOn(vers.navigatie, 'voegToe');
  void vers.straat.zoekTocht(vers.begin, perron!, { metKaart: true }).then(weg);
  // In het beeld waarin de weg gevonden is, mag het leggen al weer verder.
  let gelegd = 0;
  for (let i = 0; i < 3000 && weg.mock.calls.length === 0; i++) {
    gelegd = leg.mock.calls.length;
    await beelden(vers, wie, 1);
  }
  expect(weg.mock.lastCall?.[0].route).toBeInstanceOf(Array);
  // Elk nieuw stuk vloer laat het zoeken opnieuw beginnen.
  expect(gelegd).toBe(0);
  await beelden(vers, wie, 1500);
  expect(vers.navigatie.vloerBij(vers.straat.landing({ x: -60, y: 0, z: -60 })!)?.id).toMatch(/^stoep/);
});

test('bomen en bankjes staan er in één keer, nooit op jouw plek, en je kunt nog overal komen', { timeout: 60_000 }, async () => {
  const plein = delft.straat.landing({ x: 60, y: 0, z: -60 })!;
  const paal = (x: number, z: number) => ({
    vlak: [[x - 0.2, z - 0.2], [x + 0.2, z - 0.2], [x + 0.2, z + 0.2], [x - 0.2, z + 0.2]] as const, van: 0, tot: 3,
  });
  const leg = vi.spyOn(delft.navigatie, 'voegToe');
  const wie = sta(plein);
  delft.straat.zetSpullen([paal(plein.x, plein.z), paal(plein.x + 3, plein.z)]);
  // Wat verder weg staat komt later, en blijft ook staan.
  delft.straat.zetSpullen([paal(400, 0)]);
  await beelden(delft, wie, 600);
  // Verder van het station komt er intussen gewoon straat bij.
  const spullen = leg.mock.calls.flatMap(([{ hindernissen }]) => (hindernissen ? [hindernissen] : []));
  expect(spullen).toEqual([[expect.anything(), expect.anything()]]);
  expect(delft.navigatie.vloerBij(plein)).not.toBeNull();
  const landing = delft.straat.landing({ x: plein.x + 3, y: 0, z: plein.z })!;
  expect(Math.hypot(landing.x - plein.x - 3, landing.z - plein.z)).toBeGreaterThan(0.3);
  expect(delft.navigatie.route(landing, delft.begin)).not.toBeNull();
});
