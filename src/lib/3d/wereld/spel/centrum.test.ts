import { expect, test } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { pakUit, type IngepakteGrond } from '@/lib/wegen/inpakken';
import type { Centrumbestand } from '@/services/omgeving/centrum';
import type { Plattegrond } from '@/services/ov/types';
import station from '@/services/omgeving/kaarten/DT.json';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import borden from '@/services/omgeving/straatbeeld/DT.json';
import verder from '@/services/omgeving/centrum/DT.json';
import { STIL } from '../bediening';
import { maakSpeler } from '../speler';
import { stadsdoelen, stadsplek } from '../waar/stadsdoelen';
import { maakWandeling } from './wandeling';
import type { Plaats } from '../typen';
import { marktHindernissen } from '../../omgeving/bijzonder/markt/hindernissen';
import { toonbankVan } from '../../omgeving/bijzonder/markt/kramen/kopen';
import { verkoopplekken } from '../../omgeving/bijzonder/markt/kramen/verkoopplekken';
import { kadezitjes, kiesKades } from '../../omgeving/bijzonder/stationsplein/kade';
import { naarHoek } from '../../omgeving/bijzonder/stationsplein/kies';
import { maakHindernissen } from '../../omgeving/spullen/hindernissen';
import { zetNeer } from '../../omgeving/spullen/plaats';
import { bordhindernissen, type Straatbeeld } from '../../omgeving/straatbeeld';
import type { Buitenspullen } from '../../omgeving/spullen/typen';
import { leesKaart } from '../../omgeving/straat/kaart/leesKaart';
import { ligtOp, maakZoeker } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie, ligtIn } from '../../spoor/wereld';
import { bouwStationsplaats } from '../plaats/stationsplaats';

const plattegrond = station.plattegrond as unknown as Plattegrond;
const [dichtbij, ver] = [station, centrum].map(({ grond }) => pakUit(grond as unknown as IngepakteGrond)) as [Grond, Grond];
const kaart: Grond = {
  wegdelen: [...dichtbij.wegdelen, ...ver.wegdelen],
  terrein: [...dichtbij.terrein, ...ver.terrein],
  paden: (verder as unknown as Centrumbestand).paden,
};
const naar = maakProjectie(plattegrond.station);
const delft = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
const { navigatie, straat, wereld, begin } = delft;
delft.straat.leg(kaart);
// Alle bomen, lantaarns, bankjes en paaltjes staan er ook, zoals in de app.
const delen = leesKaart([...kaart.wegdelen, ...kaart.terrein], plattegrond.station);
const zoekGrond = maakZoeker(delen);
const { kades } = kiesKades(delen, naarHoek(plattegrond.station));
/** Op de treden staan onze eigen ligstoelen al, en niet die van de kaart. */
const vrij = (plek: Punt) => !kades.some(({ treden }) => treden.some(({ ringen }) => ligtOp(plek, ringen)));
for (const { spullen } of [station, verder] as unknown as { spullen: Buitenspullen }[]) {
  straat.zetSpullen(maakHindernissen(zetNeer(spullen, plattegrond.station, zoekGrond, vrij), zoekGrond));
}
straat.zetSpullen(bordhindernissen(borden as unknown as Straatbeeld, plattegrond.station));
// En de terrassen, het standbeeld en de trappen op de Markt, op een donderdag in de zomer: dan staan ook de marktkramen er.
straat.zetSpullen(marktHindernissen(plattegrond.station, Date.parse('2026-07-02T11:00:00Z')));

const inMeters = (delen: readonly Pick<Grond['terrein'][number], 'randen'>[]) =>
  delen.map(({ randen }) => randen.map((rand) => rand.map(([lat, lng]) => naar([lat, lng]))));
const op = (vlakken: ReturnType<typeof inMeters>, { x, z }: Plaats) =>
  vlakken.some(([buiten, ...gaten]) => ligtIn([x, z], buiten!) && !gaten.some((gat) => ligtIn([x, z], gat)));
const water = inMeters(kaart.terrein.filter(({ laag, hoogte }) => laag === 'water' && hoogte === 0));
const bruggen = inMeters(kaart.wegdelen.filter(({ hoogte }) => hoogte > 0));

const STAP_S = 0.1;
/** Bij zestig beelden per seconde: een seconde vanaf het station, en drie vanaf elke andere plek. */
const [SNEL, VLOT] = [60, 180];
/** Loopt zoals in de app, beeld voor beeld, en geeft terug waar het misging. */
async function loop(van: Plaats, doel: Plaats) {
  const speler = maakSpeler({ ...van, hoek: 0 });
  const wandeling = maakWandeling(speler, () => {}, () => {});
  const wacht = async (klaar: () => boolean, beelden: number) => {
    for (let i = 0; i < beelden && !klaar(); i++) {
      straat.ververs(speler);
      await Promise.resolve();
    }
  };
  let tocht: Awaited<ReturnType<typeof straat.zoekTocht>> | undefined;
  await wacht(() => straat.ligt(), 5000);
  let beelden = 0;
  void straat.zoekTocht(van, doel, { metKaart: true }).then((uit) => (tocht = uit));
  await wacht(() => tocht !== undefined || ++beelden < 0, 5000);
  if (!tocht) return { fout: 'geen weg', meters: 0, nat: 0, los: 0, beelden };
  wandeling.begin(tocht, { plek: { ...doel, hoek: 0 }, doel: { naam: 'doel' }, zonderTrappen: false });
  let [meters, nat, los] = [0, 0, 0];
  for (let sec = 0; sec < 400 && wandeling.doel() !== null; sec += STAP_S) {
    const was = speler.stand();
    straat.ververs(speler);
    speler.ververs(STAP_S, STIL, 0, 5, { navigatie, landing: () => null, zweefhoogte: 45, liften: wereld.liften });
    wandeling.ververs(STIL);
    await Promise.resolve();
    const nu = speler.stand();
    meters += Math.hypot(nu.x - was.x, nu.z - was.z);
    if (!navigatie.vloerBij(nu)) los++;
    if (op(water, nu) && !op(bruggen, nu)) nat++;
  }
  const over = Math.hypot(speler.stand().x - doel.x, speler.stand().z - doel.z);
  return { fout: over < 1.5 ? '' : `nog ${over.toFixed(0)} m`, meters, nat, los, beelden };
}

const doelen = stadsdoelen(plattegrond.station, 'DT', () => 'klaar').flatMap(({ bestemmingen }) => bestemmingen);

test('de stad staat meteen in de lijst, en zegt eerlijk dat de weg er nog niet is', () => {
  const [groep] = stadsdoelen(plattegrond.station, 'DT', () => 'bezig');
  expect(groep!.uitleg).toBe('De weg erheen wordt nog gelegd.');
  expect(groep!.bestemmingen).toHaveLength(3);
  expect(groep!.bestemmingen.every(({ wacht }) => wacht)).toBe(true);
  expect(stadsdoelen(plattegrond.station, 'DT', () => 'klaar')[0]).not.toHaveProperty('uitleg');
  // Staat een plek niet op de kaart die we hebben, dan beloven we niets.
  expect(stadsdoelen(plattegrond.station, 'DT', () => null)).toEqual([]);
  expect(stadsdoelen(plattegrond.station, 'UT', () => 'klaar')).toEqual([]);
});

test('weet bij welke bekende plek je staat', () => {
  const bij = stadsplek(plattegrond.station, 'DT');
  expect(doelen.map(({ plekken }) => bij(plekken[0]!))).toEqual(['op de Markt', 'bij de Nieuwe Kerk', 'bij de Oude Kerk']);
  expect(bij(begin)).toBeNull();
});

test('zodra je ze kunt kiezen, is de weg erheen er binnen een seconde', { timeout: 60_000 }, async () => {
  const speler = maakSpeler({ ...begin, hoek: 0 });
  const [{ plekken: [markt] }] = doelen as [(typeof doelen)[number]];
  expect(straat.weg(markt!)).toBe('bezig');
  for (let i = 0; i < 20_000 && straat.weg(markt!) !== 'klaar'; i++) {
    straat.ververs(speler);
    await Promise.resolve();
  }
  expect(straat.weg(markt!)).toBe('klaar');
  expect((await loop(begin, markt!)).beelden).toBeLessThan(SNEL);
});

test.each(doelen.map(({ naam, plekken }) => [naam, plekken[0]!] as const))(
  'van het station naar de %s en terug: nooit door water of van de straat af', { timeout: 60_000 }, async (_, plek) => {
    const heen = await loop(begin, plek);
    const terug = await loop(plek, begin);
    expect(heen.beelden).toBeLessThan(SNEL);
    expect(terug.beelden).toBeLessThan(VLOT);
    for (const { fout, los, nat, meters } of [heen, terug]) {
      expect({ fout, los, nat }).toEqual({ fout: '', los: 0, nat: 0 });
      expect(meters).toBeLessThan(1000);
    }
  },
);

test('je loopt over de treden naar het water, voor elke plek om te zitten, en weer terug', { timeout: 60_000 }, async () => {
  const zitjes = kadezitjes(kades);
  const voor = zitjes.map(({ x, y, z, hoek }) => ({ x: x + Math.sin(hoek) * 0.6, y, z: z - Math.cos(hoek) * 0.6 }));
  // De laagste trede ligt het diepst; daar moet je ook weer vandaan kunnen.
  const laagst = voor.reduce((een, twee) => (twee.y < een.y ? twee : een));
  expect(laagst.y).toBeLessThan(-1);
  const goed = { fout: '', los: 0, nat: 0 };
  expect(await loop(begin, laagst)).toMatchObject(goed);
  // De straat ligt hier nu; dan is er vanaf de ene plek ook een weg naar elke andere.
  for (const plek of voor.filter(({ x, z }) => Math.hypot(x - laagst.x, z - laagst.z) < 60)) {
    expect(navigatie.vloerBij(plek)?.hoogte(plek.x, plek.z)).toBeCloseTo(plek.y, 1);
    expect(navigatie.route(laagst, plek)).not.toBeNull();
  }
  expect(await loop(laagst, begin)).toMatchObject(goed);
});

/** Een kade die doodloopt; de grove kaart denkt dat je er het water over kunt. */
const KADE: Plaats = { x: 86, y: 0, z: -545 };
const plekken = [...doelen.map(({ naam, plekken: [plek] }) => [naam, plek!] as const), ['een doodlopende kade', KADE] as const];
const paren = plekken.flatMap(([van, a]) => plekken.filter(([doel]) => doel !== van).map(([doel, b]) => [van, doel, a, b] as const));
test.each([...paren, ['een doodlopende kade', 'het station', KADE, begin] as const])(
  'van %s naar %s: je komt er altijd', { timeout: 60_000 }, async (_, __, van, doel) => {
    const { beelden, fout, los, nat, meters } = await loop(van, doel);
    expect({ fout, los, nat }).toEqual({ fout: '', los: 0, nat: 0 });
    expect(beelden).toBeLessThan(VLOT);
    expect(meters).toBeLessThan(1000);
  },
);

test('van het midden van de Markt loop je op marktdag naar elke kraam, en van de laatste terug', { timeout: 60_000 }, async () => {
  const midden = doelen[0]!.plekken[0]!;
  const plekken = verkoopplekken(plattegrond.station).map(toonbankVan)
    .map(({ x, z, hoek }) => ({ x: x - Math.sin(hoek) * 0.42, y: 0, z: z + Math.cos(hoek) * 0.42 }));
  const goed = { fout: '', los: 0, nat: 0 };
  for (const plek of plekken) expect(await loop(midden, plek)).toMatchObject(goed);
  expect(await loop(plekken.at(-1)!, begin)).toMatchObject(goed);
});

test('een binnenterrein dat alleen met bestrating aan de straat vastzit, kun je ook uit', { timeout: 60_000 }, async () => {
  expect(await loop({ x: -74, y: 0, z: -446 }, begin)).toMatchObject({ fout: '', los: 0, nat: 0 });
});

test('blijkt een binnenterrein aan alle kanten dicht, dan land je er daarna niet meer', { timeout: 60_000 }, async () => {
  const dicht = { x: -74, y: 0, z: -446 };
  // Een hek eromheen: van zichzelf is er in dit stuk stad geen plek die dicht zit.
  const [x1, x2, z1, z2] = [dicht.x - 6, dicht.x + 6, dicht.z - 6, dicht.z + 6];
  straat.zetSpullen([[x1, z1, x2, z1], [x2, z1, x2, z2], [x1, z2, x2, z2], [x1, z1, x1, z2]].map(([a, b, c, d]) =>
    ({ vlak: [[a! - 0.1, b! - 0.1], [c! + 0.1, b! - 0.1], [c! + 0.1, d! + 0.1], [a! - 0.1, d! + 0.1]] as Punt[], van: 0, tot: 3 })));
  expect((await loop(dicht, begin)).fout).toBe('geen weg');
  const plek = straat.landing({ ...dicht, y: 30 })!;
  expect(Math.hypot(plek.x - dicht.x, plek.z - dicht.z)).toBeGreaterThan(5);
  expect((await loop(plek, begin)).fout).toBe('');
});

test('over de brug bij het Huis van Delft, over de kademuur heen', { timeout: 60_000 }, async () => {
  const [zuid, noord] = [{ x: -49, y: 0, z: -254 }, { x: -63, y: 0, z: -276 }];
  for (const { fout, los, nat, meters } of [await loop(zuid, noord), await loop(noord, zuid)]) {
    expect({ fout, los, nat }).toEqual({ fout: '', los: 0, nat: 0 });
    expect(meters).toBeLessThan(40);
  }
});

test('over de treden naar het water en terug, maar er nooit in', { timeout: 60_000 }, async () => {
  const laag = { x: -39.2, y: -1.4, z: -249.4 };
  expect(navigatie.vloerBij(laag)?.id).toMatch(/^kade-1/);
  for (const { fout, los, nat } of [await loop(begin, laag), await loop(laag, begin)]) {
    expect({ fout, los, nat }).toEqual({ fout: '', los: 0, nat: 0 });
  }
  const speler = maakSpeler({ ...laag, hoek: 0 });
  for (let hoek = 0; hoek < Math.PI * 2; hoek += Math.PI / 8) {
    let plek: Plaats = speler.stand();
    for (let i = 0; i < 100; i++) plek = navigatie.stap(plek, Math.sin(hoek) * 0.12, Math.cos(hoek) * 0.12);
    expect(op(water, plek) && !op(bruggen, plek)).toBe(false);
    expect(navigatie.vloerBij(plek)).not.toBeNull();
  }
});
