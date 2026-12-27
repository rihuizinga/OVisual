import type { Plattegrond } from '@/services/ov/types';
import type { Terreindeel, Wegdeel } from '../../../wegen/grond';
import type { Punt } from '../../spoor/spoorpad';
import type { maakProjectie } from '../../spoor/wereld';
import type { Looplaag, Vloer } from '../../wereld/typen';
import { maakVlakvraag } from '../rand';
import { voltooi, type Werk } from '../werk';
import { RIJBAAN } from '../zoektocht';
import { brughoofden, MUUR_M } from './brughoofd';
import { hoogteOpen, isOpen, OPEN, openGrond } from './open';
import { werkOversteken } from './oversteken';
import { spoorstroken } from './spoorstrook';
import { werkVerhard } from './verhard';

export interface Straatkaart {
  /** Antwoorden van `/api/wegdelen` en `/api/terrein`. */
  wegdelen: readonly Wegdeel[];
  terrein: readonly Terreindeel[];
  /** Voor de oversteekplaatsen: die staan niet op de grondkaart, wel bij de looppaden. */
  plattegrond: Plattegrond;
  /** Looppaden verder weg, voor de oversteekplaatsen daar. */
  paden?: Plattegrond['paden'];
  naar: ReturnType<typeof maakProjectie>;
  /** Hier gelden de vloeren van het station zelf. */
  openingen?: readonly (readonly Punt[])[];
  /** Hoeveel meter de straat hier hoger of lager ligt, zoals op een bolle brug of waar de grond afloopt. */
  ophoging?: (x: number, z: number) => number;
  /** Hoe ver vanaf het midden van het station. */
  straal?: number;
}

/**
 * De stoep ligt op straathoogte, de rijbaan een stoeprand lager, net als in `omgeving/straat`.
 * Een oversteek ligt een haar hoger dan de rijbaan, zodat die voorgaat.
 */
const RIJBAAN_Y = -0.08;
const OVERSTEEK_Y = RIJBAAN_Y + 0.01;

const STOEP = new Set(['voetpad', 'voetgangersgebied', 'inrit', 'woonerf']);
/** Hier loop je alleen als het niet anders kan. Snelweg en spoor staan er niet bij, en over de trambaan ga je alleen bij een oversteek. */
const RIJDEN = /^(rijbaan (lokale|regionale) weg|fietspad|parkeervlak|ruiterpad)$/;

/** Mag je hier te voet komen? Snelweg, spoor en trambaan niet. */
export const magTeVoet = (functie: string | null): boolean => STOEP.has(functie ?? '') || RIJDEN.test(functie ?? '');

const LAGEN: readonly [RegExp, Looplaag][] = [
  [/tegel/, 'tegel'], [/klinkers|straatstenen/, 'klinker'], [/asfalt|gesloten verharding|kunststof/, 'asfalt'],
  [/grind|gravel|schelpen|puin|half verhard/, 'grind'], [/zand|onverhard|boomschors/, 'zand'], 
  [/gras|groen|heesters|plant|struik|rozen|bodembedekkers/, 'gras'],
];
const laagVan = (oppervlak: string | null): Looplaag => LAGEN.find(([woord]) => woord.test(oppervlak ?? ''))?.[1] ?? 'steen';

type Kader = readonly [x1: number, x2: number, z1: number, z2: number];

/** Houdt van een ring over wat binnen een rechthoek ligt. */
function knipBij(ring: readonly Punt[], [x1, x2, z1, z2]: Kader): Punt[] {
  let uit = [...ring];
  for (const [as, kant, grens] of [[0, 1, x2], [0, -1, -x1], [1, 1, z2], [1, -1, -z1]] as const) {
    const over = (punt: Punt) => punt[as] * kant - grens;
    uit = uit.flatMap((a, i): Punt[] => {
      const b = uit[(i + 1) % uit.length]!;
      const [da, db] = [over(a), over(b)];
      const t = da / (da - db);
      const snede: Punt[] = da * db < 0 ? [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]] : [];
      return da <= 0 ? [a, ...snede] : snede;
    });
  }
  return uit;
}

type Vlak = Wegdeel & { ringen: Punt[][] };
type Meters = (randen: Wegdeel['randen']) => Punt[][];

/** Leest wegdek in meters. Van een viaduct is de hoogte onbekend; alleen bruggen over water gaan mee. */
function maakLezer(terrein: readonly Terreindeel[], meters: Meters): (deel: Wegdeel) => Vlak[] {
  const op = (soort: Terreindeel['laag']) => {
    const delen = terrein.filter(({ laag, hoogte }) => laag === soort && hoogte === 0).map(({ randen }) => meters(randen));
    return { ruw: maakVlakvraag(delen.map(([buiten]) => buiten!)), precies: vraag(delen.map((ringen) => ({ ringen }))) };
  };
  const [{ ruw: opWater, precies: inWater }, { precies: opMuur }] = [op('water'), op('muur')];
  return (deel) => {
    const [buiten, ...gaten] = meters(deel.randen);
    if (!buiten || buiten.length < 3) return [];
    const midden = buiten.reduce(([x, z], [a, b]): Punt => [x + a / buiten.length, z + b / buiten.length], [0, 0]);
    if (deel.hoogte > 0 && !opWater(...midden)) return [];
    const hoofden = deel.hoogte > 0 ? brughoofden(buiten, opMuur, inWater) : [];
    return [[buiten, ...gaten.filter((gat) => gat.length > 2)], ...hoofden.map((hoofd) => [hoofd])].map((ringen) => ({ ...deel, ringen }));
  };
}

/** Na zoveel stukken weg mag het volgende beeld. */
const HAP = 60;

/** In hapjes: wegdek binnen bereik van het station. */
function* leesVlakken({ wegdelen, terrein, naar, straal = 180 }: Straatkaart): Werk<Vlak[]> {
  const lees = maakLezer(terrein, (randen) =>
    randen.map((rand) => knipBij(rand.slice(1).map(([lat, lng]) => naar([lat, lng])), [-straal, straal, -straal, straal])));
  const uit: Vlak[] = [];
  for (const [i, deel] of wegdelen.entries()) {
    if (i % HAP === 0) yield;
    uit.push(...lees(deel));
  }
  return uit;
}

/** Een stad heeft duizenden vlakken: per vak onthouden we welke er in de buurt liggen. */
const VAK_M = 40;

/** Ligt een plek op een van deze vlakken, en niet in een gat ervan? Een halte ligt vaak als eiland in de trambaan. */
function vraag(vlakken: readonly { ringen: Punt[][] }[]): (x: number, z: number) => boolean {
  const vakken = new Map<string, ((x: number, z: number) => boolean)[]>();
  for (const { ringen: [buiten, ...gaten] } of vlakken) {
    const [op, gat] = [maakVlakvraag([buiten!]), maakVlakvraag(gaten)];
    const erop = (x: number, z: number) => op(x, z) && !gat(x, z);
    const [x1, x2, z1, z2] = kader(buiten!).map((maat) => Math.floor(maat / VAK_M)) as [number, number, number, number];
    for (let i = x1; i <= x2; i++) {
      for (let k = z1; k <= z2; k++) {
        const vak = vakken.get(`${i}/${k}`);
        if (vak) vak.push(erop);
        else vakken.set(`${i}/${k}`, [erop]);
      }
    }
  }
  return (x, z) => vakken.get(`${Math.floor(x / VAK_M)}/${Math.floor(z / VAK_M)}`)?.some((erop) => erop(x, z)) ?? false;
}

function* oversteken({ plattegrond, terrein, naar, straal = 180 }: Straatkaart, vlakken: Vlak[], rijbanen: Vlak[]): Werk<Vloer[]> {
  const meters = (delen: readonly Terreindeel[]) =>
    delen.map(({ randen }) => ({ ringen: randen.map((rand) => rand.map(([lat, lng]) => naar([lat, lng]))) }));
  const opStraat = terrein.filter(({ hoogte }) => hoogte === 0);
  const opWater = vraag(meters(opStraat.filter(({ laag }) => laag === 'water')));
  yield;
  // Spoorbaan, overweg en snelweg.
  const dicht = vraag(meters(opStraat.filter(({ laag, functie }) => laag === 'weg' && functie !== 'voetpad op trap')));
  const opBrug = vraag(vlakken.filter(({ hoogte }) => hoogte > 0));
  yield;
  return yield* werkOversteken({
    plattegrond, naar, y: OVERSTEEK_Y,
    binnen: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < straal,
    opRijbaan: vraag(rijbanen),
    opTram: vraag(vlakken.filter(({ functie }) => functie === 'OV-baan')),
    dicht: (x, z) => dicht(x, z) || (opWater(x, z) && !opBrug(x, z)),
  });
}

function kader(ring: readonly Punt[]): Kader {
  let [x1, x2, z1, z2] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, z] of ring) [x1, x2, z1, z2] = [Math.min(x1, x), Math.max(x2, x), Math.min(z1, z), Math.max(z2, z)];
  return [x1, x2, z1, z2];
}

/** Maakt een gat in een vloer waar het station zijn eigen vloer heeft. */
function maakGatenzoeker(openingen: Straatkaart['openingen'] = []): (vloer: Vloer) => Vloer {
  const randen = openingen.map((vlak) => ({ vlak, rand: kader(vlak) }));
  return (vloer) => {
    const [x1, x2, z1, z2] = kader(vloer.vlak);
    const erin = randen.filter(({ rand }) => rand[0] < x2 && rand[1] > x1 && rand[2] < z2 && rand[3] > z1);
    return { ...vloer, gaten: [...(vloer.gaten ?? []), ...erin.map(({ vlak }) => vlak)] };
  };
}

const isStoep = ({ functie }: Wegdeel) => STOEP.has(functie ?? '');
const isRijden = ({ functie }: Wegdeel) => RIJDEN.test(functie ?? '');

const maakVloer = (naam: string, y: number) => ({ ringen: [vlak, ...gaten], oppervlak }: Vlak, i: number | string): Vloer =>
  ({ id: `${naam}${i}`, soort: 'straat', vlak: vlak!, gaten, laag: laagVan(oppervlak), hoogte: () => y });
const [stoepvloer, rijvloer] = [maakVloer('stoep:', 0), maakVloer(RIJBAAN, RIJBAAN_Y)];
const openvloer = (vlak: Vlak, i: number | string) => maakVloer(OPEN, hoogteOpen(vlak, RIJBAAN_Y))(vlak, i);

/** Laat een vloer op straat meegaan met de grond, of met de brug waar hij op ligt. */
export const metOphoging = (ophoging: Straatkaart['ophoging']) => (vloer: Vloer): Vloer =>
  (ophoging ? { ...vloer, hoogte: (x, z) => vloer.hoogte(x, z) + ophoging(x, z) } : vloer);

/**
 * De straat rond een station als vloer: stoepen, pleinen en voetgangersgebied, met de rijbaan als laatste keus.
 * Spoor, water en gebouwen krijgen geen vloer. Gras, erven en de trambaan zijn open grond, zie `open.ts`.
 */
export function* werkStraatVloeren(kaart: Straatkaart): Werk<Vloer[]> {
  const wegdelen = [...kaart.wegdelen, ...(yield* werkVerhard(kaart, isStoep))];
  const vlakken = yield* leesVlakken({ ...kaart, wegdelen });
  const open = yield* leesVlakken({ ...kaart, wegdelen: openGrond(kaart, wegdelen) });
  const rijbanen = vlakken.filter(isRijden);
  yield;
  const over = yield* oversteken(kaart, vlakken, rijbanen);
  return [...vlakken.filter(isStoep).map(stoepvloer), ...rijbanen.map(rijvloer), ...over, ...open.map(openvloer)]
    .map(maakGatenzoeker([...(kaart.openingen ?? []), ...spoorstroken(kaart)]))
    .map(metOphoging(kaart.ophoging));
}

export const straatVloeren = (kaart: Straatkaart): Vloer[] => voltooi(werkStraatVloeren(kaart));

/** Een stoep van honderden meters in één keer neerleggen zie je haperen; daarom gaat hij in tegels. */
const TEGEL_M = 50;
/** Zo ver liggen twee tegels over elkaar, zodat er geen kier is. */
const LAS_M = 0.05;

function tegelsVan([x1, x2, z1, z2]: Kader): Kader[] {
  const uit: Kader[] = [];
  for (let x = Math.floor(x1 / TEGEL_M) * TEGEL_M; x < x2; x += TEGEL_M) {
    for (let z = Math.floor(z1 / TEGEL_M) * TEGEL_M; z < z2; z += TEGEL_M) {
      uit.push([Math.max(x1, x - LAS_M), Math.min(x2, x + TEGEL_M + LAS_M), Math.max(z1, z - LAS_M), Math.min(z2, z + TEGEL_M + LAS_M)]);
    }
  }
  return uit;
}

/** Het deel van een vlak op één tegel; niets als het daar niet komt. */
function snij(vlak: Vlak, tegel: Kader): Vlak[] {
  const [buiten, ...gaten] = vlak.ringen.map((ring) => knipBij(ring, tegel));
  return buiten && buiten.length > 2 ? [{ ...vlak, ringen: [buiten, ...gaten.filter((gat) => gat.length > 2)] }] : [];
}

/** Een stuk straat verder weg, dat pas een vloer wordt als je in de buurt komt. */
export interface Straatstuk {
  kader: Kader;
  stoep: boolean;
  /** Niets als de kaart de hoogte niet weet, zoals bij een viaduct. */
  maak: () => Vloer[];
}

const buitenVierkant = ([x1, x2, z1, z2]: Kader, straal: number) => Math.max(-x1, x2, -z1, z2) > straal + LAS_M;

/** Zo ver kijken we voor oversteekplaatsen buiten het station; verder weg is geen kaart. */
const VER_M = 2000;

/** Oversteekplaatsen verder weg, met namen die niet botsen met die bij het station. */
function* verreOversteken(kaart: Straatkaart, naam: string): Werk<Vloer[]> {
  if (!kaart.paden) return [];
  const paden = [...(kaart.plattegrond.paden ?? []), ...kaart.paden];
  const wijd = { ...kaart, straal: VER_M, plattegrond: { ...kaart.plattegrond, paden } };
  const vlakken = yield* leesVlakken(wijd);
  const over = yield* oversteken(wijd, vlakken, vlakken.filter(isRijden));
  return over.map((vloer) => ({ ...vloer, id: vloer.id.replace(':', `:${naam}`) }));
}

/**
 * In hapjes: alle stoepen, rijbanen en oversteekplaatsen die buiten het vierkant rond het station uitsteken.
 * Komen er stukken van twee kaarten, geef die dan elk een eigen `naam`.
 * Een stuk op de grens ligt er voor een deel dubbel: precies op dezelfde hoogte, dus daar merk je niets van.
 */
export function* straatStukken(kaart: Straatkaart, naam = 'ver'): Werk<Straatstuk[]> {
  const { terrein, naar, openingen, ophoging, straal = 180 } = kaart;
  const wegen = [...kaart.wegdelen, ...(yield* werkVerhard(kaart, isStoep))];
  const wegdelen = [...wegen, ...openGrond(kaart, wegen)];
  const meters: Meters = (randen) => randen.map((rand) => rand.slice(1).map(([lat, lng]) => naar([lat, lng])));
  const lees = maakLezer(terrein, meters);
  const [metGaten, bol] = [maakGatenzoeker([...(openingen ?? []), ...spoorstroken(kaart)]), metOphoging(ophoging)];
  const uit: Straatstuk[] = [];
  for (const [i, deel] of wegdelen.entries()) {
    if (i % HAP === 0) yield;
    const [stoep, [buiten = []]] = [isStoep(deel), meters(deel.randen.slice(0, 1))];
    const vloer = stoep ? stoepvloer : isRijden(deel) ? rijvloer : isOpen(deel) ? openvloer : null;
    if (!vloer || buiten.length < 3) continue;
    const [x1, x2, z1, z2] = kader(buiten);
    // Een brug loopt nog een stukje door over de kademuur.
    const extra = deel.hoogte > 0 ? MUUR_M + 1 : 0;
    const id = (n: number, k: number) => (k ? `${naam}${i}.${n}.${k}` : `${naam}${i}.${n}`);
    const tegels = tegelsVan([x1 - extra, x2 + extra, z1 - extra, z2 + extra]).filter((tegel) => buitenVierkant(tegel, straal));
    tegels.forEach((tegel, n) => uit.push({
      kader: tegel,
      stoep,
      maak: () => lees(deel).flatMap((vlak) => snij(vlak, tegel)).map((vlak, k) => bol(metGaten(vloer(vlak, id(n, k))))),
    }));
  }
  for (const vloer of yield* verreOversteken(kaart, naam)) {
    const rand = kader(vloer.vlak);
    if (buitenVierkant(rand, straal)) uit.push({ kader: rand, stoep: true, maak: () => [bol(metGaten(vloer))] });
  }
  return uit;
}
