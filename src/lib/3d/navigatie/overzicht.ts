import type { Punt } from '../spoor/spoorpad';
import { maakRaster, vulVlak, type Raster } from '../spoor/vulVlak';
import { maakRij } from './rij';
import { maakWerkrij, type Werk } from './werk';

/** Zo groot is een vakje; vier meetpunten per vakje. */
const VAK_M = 2;
const MEET_M = VAK_M / 2;
/** Zoveel keer zo ver mag je omlopen om op de stoep te blijven. */
const RIJBAAN_KOST = 4;
/** Over gras, een erf of de trambaan gaat een verre weg alleen als het anders heel ver om is. */
const OPEN_KOST = 10;
/** Zoveel van de vier meetpunten moeten open zijn: door een kier tussen twee huizen kom je niet. */
const OPEN_GENOEG = 4;
/** Een vakje telt zijn meetpunten in drie groepjes van vier bits: stoep, rijbaan en open grond. */
const [RIJBAAN_BIT, OPEN_BIT] = [4, 8];
type Telling = Uint16Array;
/** Een vakje dat maar half begaanbaar is, sluit misschien niet aan. */
const HALF_KOST = 1.5;
/** Zo ver van een begin of doel zoeken we een vakje op straat. */
const DICHTBIJ = 6;
/** Na zoveel vakjes mag het volgende beeld. */
const HAP = 400;
const BUREN = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]] as const;

export interface Overzichtsvlak {
  ringen: readonly (readonly Punt[])[];
  stoep: boolean;
  open?: boolean;
  /** Hier kun je nooit komen, wat er ook ligt. Geef deze vlakken als laatste. */
  dicht?: boolean;
}

/** Per vakje hoeveel van de vier meetpunten op de stoep en op de rijbaan liggen. */
function* vulKaart(vlakken: Iterable<Overzichtsvlak>, meet: Raster, breed: number, tel: Telling): Werk<void> {
  for (const { ringen, stoep, open, dicht } of vlakken) {
    vulVlak(ringen, meet, (i, k) => {
      const plek = (k >> 1) * breed + (i >> 1);
      const nu = tel[plek]!;
      if (dicht) return void (tel[plek] = 0);
      const bit = open ? OPEN_BIT : stoep ? 0 : RIJBAAN_BIT;
      if (((nu >> bit) & 15) < 4) tel[plek] = nu + (1 << bit);
    });
    yield;
  }
}

function kost(tel: number): number {
  const [stoep, rijbaan, open] = [tel & 15, (tel >> RIJBAAN_BIT) & 15, tel >> OPEN_BIT];
  if (stoep + rijbaan === 0) return open >= OPEN_GENOEG ? OPEN_KOST : Infinity;
  return (stoep >= 2 ? 1 : RIJBAAN_KOST) + (stoep + rijbaan < 4 ? HALF_KOST : 0);
}

/** Geen straat, alleen open grond. */
const isGras = (tel: number) => (tel & 255) === 0;

/** Het vakje op straat waar je begint of eindigt; liefst op de stoep. */
function dichtstbij(tel: Telling, { breed, hoog }: Raster, [i, k]: readonly [number, number]): number {
  let [beste, ver] = [-1, Infinity];
  for (let dk = Math.max(-DICHTBIJ, -k); dk <= Math.min(DICHTBIJ, hoog - 1 - k); dk++) {
    for (let di = Math.max(-DICHTBIJ, -i); di <= Math.min(DICHTBIJ, breed - 1 - i); di++) {
      const n = (k + dk) * breed + i + di;
      const nu = Math.hypot(di, dk) + kost(tel[n]!);
      if (nu < ver) [beste, ver] = [n, nu];
    }
  }
  return beste;
}

/**
 * Tussen twee stukken gras die elkaar alleen met de punt raken, loopt vaak een smalle sloot. Rechtdoor zijn `opzij` en `langs` hetzelfde
 * als het begin en het eind, dus dan is er altijd een vrij.
 */
const overSloot = (tel: Telling, van: number, naar: number, opzij: number, langs: number) =>
  (isGras(tel[van]!) || isGras(tel[naar]!)) && kost(tel[opzij]!) === Infinity && kost(tel[langs]!) === Infinity;

/** De buren van een vakje waar straat ligt, met de afstand in vakjes. */
function bezoekBuren(tel: Telling, { breed, hoog }: Raster, nu: number, bezoek: (n: number, ver: number) => void) {
  const [i, k] = [nu % breed, Math.floor(nu / breed)];
  for (const [di, dk, ver] of BUREN) {
    if (i + di < 0 || k + dk < 0 || i + di >= breed || k + dk >= hoog) continue;
    const n = nu + dk * breed + di;
    if (kost(tel[n]!) < Infinity && !overSloot(tel, nu, n, nu + di, nu + dk * breed)) bezoek(n, ver);
  }
}

/** De stap tussen twee vakjes, beide kanten op hetzelfde nummer. */
const overgang = (a: number, b: number) => Math.min(a, b) * 2 ** 24 + Math.max(a, b);

/** Zoveel vakjes straat aan elkaar is een hele buurt, ook als we niet weten hoe je er vanaf het begin komt. */
const BUURT = 2500;
const [ONBEKEND, VAST, LOS] = [0, 1, 2];

/** Alle vakjes die aan elkaar vastzitten met het begin, krijgen `VAST`. Geeft ze terug. */
function* zoekVast(tel: Telling, raster: Raster, dicht: ReadonlySet<number>, begin: number, vast: Uint8Array): Werk<number[]> {
  const wacht = begin < 0 ? [] : [begin];
  const alle = [...wacht];
  for (const n of wacht) vast[n] = VAST;
  for (let keer = 1; wacht.length > 0; keer++) {
    const nu = wacht.pop()!;
    bezoekBuren(tel, raster, nu, (n) => {
      if (vast[n] || dicht.has(overgang(nu, n))) return;
      vast[n] = VAST;
      wacht.push(n);
      alle.push(n);
    });
    if (keer % HAP === 0) yield;
  }
  return alle;
}

/** Ook elke buurt die groot genoeg is om in rond te lopen, telt als vast; kleine losse stukjes niet. */
function* zoekBuurten(tel: Telling, raster: Raster, dicht: ReadonlySet<number>, vast: Uint8Array): Werk<void> {
  for (let n = 0; n < tel.length; n++) {
    if (n % (HAP * 25) === 0) yield;
    if (vast[n] !== ONBEKEND || kost(tel[n]!) === Infinity) continue;
    const buurt = yield* zoekVast(tel, raster, dicht, n, vast);
    if (buurt.length < BUURT) for (const vakje of buurt) vast[vakje] = LOS;
  }
}

/** De kortste reeks vakjes (A*), of null als er geen weg is. */
function* zoekVakjes(tel: Telling, raster: Raster, dicht: ReadonlySet<number>, begin: number, eind: number): Werk<number[] | null> {
  if (begin < 0 || eind < 0) return null;
  const { breed } = raster;
  const [ei, ek] = [eind % breed, Math.floor(eind / breed)];
  const meters = new Float32Array(tel.length).fill(Infinity);
  const vorige = new Int32Array(tel.length).fill(-1);
  const klaar = new Uint8Array(tel.length);
  const wacht = maakRij<number>();
  meters[begin] = 0;
  wacht.voegToe(begin, 0);
  for (let keer = 1; !wacht.leeg(); keer++) {
    const nu = wacht.neem();
    if (nu === eind) break;
    if (klaar[nu]) continue;
    klaar[nu] = 1;
    bezoekBuren(tel, raster, nu, (n, ver) => {
      // Even grof afgerond als `meters`: anders lijkt dezelfde weg telkens een fractie korter, en blijven we rekenen.
      const totaal = Math.fround(meters[nu]! + ver * kost(tel[n]!));
      if (totaal >= meters[n]! || dicht.has(overgang(nu, n))) return;
      [meters[n], vorige[n]] = [totaal, nu];
      wacht.voegToe(n, totaal + Math.hypot(ei - (n % breed), ek - Math.floor(n / breed)));
    });
    if (keer % HAP === 0) yield;
  }
  if (meters[eind] === Infinity) return null;
  const uit: number[] = [];
  for (let n = eind; n >= 0; n = vorige[n]!) uit.unshift(n);
  return uit;
}

/**
 * Een grove kaart van alle straten, om te weten welke kant je op moet als het doel ver weg is. Klein genoeg om altijd te bewaren.
 * Of je er echt kunt lopen, bepaalt de gewone navigatie; klopt het ergens niet, meld dat dan met `blokkeer`.
 */
export function maakOverzicht(gebied: Parameters<typeof maakRaster>[0], vlakken: () => Iterable<Overzichtsvlak>) {
  const raster = maakRaster(gebied, VAK_M);
  const { breed, hoog } = raster;
  let tel: Telling | null = null;
  let vast: Uint8Array | null = null;
  /** Hier bleek je niet van het ene vakje naar het andere te kunnen. */
  const dicht = new Set<number>();
  const rij = maakWerkrij<Punt[]>({ anders: 0, erbij: 0 });
  const vakje = ([x, z]: Punt) => [Math.floor((x - raster.x) / VAK_M), Math.floor((z - raster.z) / VAK_M)] as const;
  const midden = (n: number): Punt => [raster.x + ((n % breed) + 0.5) * VAK_M, raster.z + (Math.floor(n / breed) + 0.5) * VAK_M];
  const opStraat = (kaart: Telling, plek: Punt) => dichtstbij(kaart, raster, vakje(plek));

  function* leesKaart(): Werk<Telling> {
    if (tel) return tel;
    const nieuw: Telling = new Uint16Array(breed * hoog);
    yield* vulKaart(vlakken(), maakRaster(gebied, MEET_M), breed, nieuw);
    return (tel = nieuw);
  }
  function* zoek(van: Punt, naar: Punt): Werk<Punt[] | null> {
    const kaart = yield* leesKaart();
    const vakjes = yield* zoekVakjes(kaart, raster, dicht, opStraat(kaart, van), opStraat(kaart, naar));
    return vakjes && vakjes.map(midden);
  }
  function* meetVast(van: Punt, ookBuurten: boolean): Werk<null> {
    const kaart = yield* leesKaart();
    const nieuw = new Uint8Array(kaart.length);
    yield* zoekVast(kaart, raster, dicht, opStraat(kaart, van), nieuw);
    if (ookBuurten) yield* zoekBuurten(kaart, raster, dicht, nieuw);
    vast = nieuw;
    return null;
  }

  return {
    /** Punten van 2 tot 3 meter uit elkaar; ze liggen soms net naast de stoep. */
    zoek: (van: Punt, naar: Punt) => rij.vraag(() => zoek(van, naar)),
    werk: rij.werk,
    /** Zoek vast uit waar je vanaf deze plek kunt komen; daarna weet `zitVast` het. Met `ookBuurten` telt elke grote buurt mee. */
    meetVast: (van: Punt, ookBuurten = false) => rij.vraag(() => meetVast(van, ookBuurten)),
    /** Zit deze plek met straat vast aan de plek van `meetVast`? Null zolang we dat niet weten. */
    zitVast(plek: Punt): boolean | null {
      const [i, k] = vakje(plek);
      return vast && i >= 0 && k >= 0 && i < breed && k < hoog && vast[k * breed + i] === VAST;
    },
    /** Langs deze punten bleek je toch niet te kunnen; een volgende weg gaat eromheen. De straat aan beide kanten blijft open. */
    blokkeer(punten: readonly Punt[]) {
      const nummers = punten.map(vakje).map(([i, k]) => k * breed + i);
      nummers.slice(1).forEach((n, i) => dicht.add(overgang(nummers[i]!, n)));
    },
  };
}

export type Overzicht = ReturnType<typeof maakOverzicht>;
