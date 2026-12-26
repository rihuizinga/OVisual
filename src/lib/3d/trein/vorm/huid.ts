import * as THREE from 'three';
import type { Omtrek, Treinplan } from '../plan/typen';
import type { Romp } from '../treinGeometrie';
import { PIXELS_PER_METER, type Treinvorm } from '../treinvorm';
import { kleur, type Kleur } from './bouwer';

/** Onderkant van een verlaagd dek, in meters boven het spoor. */
const LAAG = 0.28;
/** Vloer van het onderste dek, voor de wand naast de trap. */
const ONDERSTE_DEK = 0.42;
/** Twee vlakken per blad, met de ruit ertussen. */
const BLAD = { buiten: -0.012, binnen: -0.05 };
/** Zoveel komt een deur naar buiten voordat hij langs de wand schuift. */
const UITSLAG = 0.085;

/** Zo ver vanaf elk uiteinde sluiten we de inham tussen koppeling en neus. */
const NEUS_M = 2.5;

/** Zo lang is het schort onder de neus. */
const SCHORT_M = 1.7;

/** Vult inhammen in de onderrand bij de neus: van opzij zie je daar lucht, maar van voren zou er een gat in de trein zitten. */
function dichteNeus(onder: number[], diep: number): number[] {
  const laagste = (van: number, tot: number) => Math.max(...onder.slice(van, tot));
  return onder.map((y, x) => {
    if (x < diep) return Math.max(y, Math.min(laagste(0, x + 1), laagste(x, diep)));
    const begin = onder.length - diep;
    return x < begin ? y : Math.max(y, Math.min(laagste(begin, x + 1), laagste(x, onder.length)));
  });
}

/** Laat de bak zakken waar het onderste dek zit; de tekening houdt daar op voor de wielen, maar daar zijn er geen. */
export function verdiep(vorm: Treinvorm, { verdiept, instap, binnen }: Treinplan): Treinvorm {
  const rij = (hoogte: number) => Math.round(vorm.hoogte - 1 - hoogte * PIXELS_PER_METER);
  const [laag, gewoon] = [rij(LAAG), rij(instap - 0.22)];
  // Bij een balg houdt de tekening hoger op dan de vloer van de doorgang; daar trekken we de bak door.
  const isBinnen = (langs: number) => langs > binnen[0] && langs < binnen[1];
  const isDiep = (langs: number) => verdiept.some(([van, tot]) => langs > van && langs < tot);
  const onder = vorm.onder.map((y, x) => (isDiep(x / PIXELS_PER_METER) ? laag : isBinnen(x / PIXELS_PER_METER) ? Math.max(y, gewoon) : y));
  // Voor de eerste wielen loopt de neus door tot vlak boven het spoor.
  const isSchort = (langs: number) => Math.min(langs, vorm.breedte / PIXELS_PER_METER - langs) < SCHORT_M;
  const metSchort = dichteNeus(onder, Math.round(NEUS_M * PIXELS_PER_METER)).map((y, x) => (isSchort(x / PIXELS_PER_METER) ? laag : y));
  return { ...vorm, onder: metSchort };
}

/** Zoveel meter kijken we om ons heen om het dak zelf te vinden. */
const DAKVENSTER = 4;

/**
 * Haalt kasten op het dak uit de omtrek; die staan als losse vlakken op het dak. Een dak dat over een langer stuk
 * echt hoger ligt, zoals bij een dubbeldekker, blijft zo.
 */
export function vlakDak(vorm: Treinvorm, van: number, tot: number): Treinvorm {
  const venster = Math.round(DAKVENSTER * PIXELS_PER_METER);
  const gewoon = [...vorm.boven].sort((a, b) => a - b)[Math.floor(vorm.breedte / 2)]!;
  // Een cabine die hoger is en vloeiend afloopt, zoals bij de oudste intercity, hoort bij het dak; een kast begint met een sprong.
  const isBult = (x: number, stap: 1 | -1) => vorm.boven[x]! < gewoon - 1 && Math.abs(vorm.boven[x]! - vorm.boven[x - stap]!) <= 2;
  let [begin, eind] = [Math.round(van * PIXELS_PER_METER), Math.round(tot * PIXELS_PER_METER)];
  while (begin < eind && isBult(begin, 1)) begin++;
  while (eind > begin && isBult(eind - 1, -1)) eind--;
  const boven = vorm.boven.map((y, x) => {
    if (x < begin || x >= eind) return y;
    const buurt = vorm.boven.slice(Math.max(begin, x - venster), Math.min(eind, x + venster)).sort((a, b) => a - b);
    return Math.max(y, buurt[Math.floor(buurt.length * 0.7)]!);
  });
  return { ...vorm, boven };
}

/** Verzamelt punten met de tekening als bekleding: `uv` is de plek in lak en masker. */
class Huidvorm {
  private readonly posities: number[] = [];
  private readonly uv: number[] = [];
  private readonly bewegingen: number[] = [];
  private readonly index: number[] = [];
  private readonly kleuren: number[] = [];
  private readonly lengte: number;
  private readonly hoogte: number;

  constructor(vorm: Treinvorm) {
    this.lengte = vorm.breedte / PIXELS_PER_METER;
    this.hoogte = vorm.hoogte / PIXELS_PER_METER;
  }

  get aantal() {
    return this.posities.length / 3;
  }

  punt(langs: number, opzij: number, hoogte: number, beweeg: readonly number[] = [0, 0, 0]) {
    this.posities.push(langs, hoogte, opzij);
    this.uv.push(Math.max(0.3, Math.min(this.lengte - 0.3, langs)) / this.lengte, hoogte / this.hoogte);
    this.bewegingen.push(...beweeg);
  }

  /** Geeft het laatste punt een eigen kleur, voor de bekleding. */
  verf([r, g, b]: Kleur) {
    this.kleuren.push(r, g, b);
  }

  hoekpunten(...hoeken: number[]) {
    this.index.push(...hoeken);
  }

  /** Raster van `rijen` bij `kolommen` punten, al toegevoegd vanaf `eerste`. */
  raster(eerste: number, rijen: number, kolommen: number) {
    for (let r = 0; r < rijen - 1; r++) {
      for (let k = 0; k < kolommen - 1; k++) {
        const a = eerste + r * kolommen + k;
        this.index.push(a, a + 1, a + kolommen, a + 1, a + kolommen + 1, a + kolommen);
      }
    }
  }

  maak(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    for (const [naam, waarden, maat] of [
      ['position', this.posities, 3], ['uv', this.uv, 2], ['beweeg', this.bewegingen, 3],
    ] as const) vorm.setAttribute(naam, new THREE.Float32BufferAttribute(waarden, maat));
    if (this.kleuren.length) vorm.setAttribute('color', new THREE.Float32BufferAttribute(this.kleuren, 3));
    vorm.setIndex(this.index);
    vorm.computeVertexNormals();
    return vorm;
  }
}

/** Hoogtes waarop de wand een knik maakt; genoeg om de ronding te volgen. */
const verdeel = (van: number, tot: number, stap: number) => {
  const aantal = Math.max(1, Math.ceil((tot - van) / stap));
  return Array.from({ length: aantal + 1 }, (_, i) => van + ((tot - van) * i) / aantal);
};

/** Eén deurblad: buitenvlak, binnenvlak en de twee staande randen. */
function deurblad(huid: Huidvorm, romp: Romp, [van, tot]: [number, number], rijen: number[], kant: number, beweeg: readonly number[]) {
  const punt = (langs: number, hoogte: number, diep: number) =>
    huid.punt(langs, kant * (romp.breedteOp(langs, hoogte) + diep), hoogte, beweeg);
  for (const diep of [BLAD.buiten, BLAD.binnen]) {
    const eerste = huid.aantal;
    for (const hoogte of rijen) for (const langs of [van, tot]) punt(langs, hoogte, diep);
    huid.raster(eerste, rijen.length, 2);
  }
  for (const langs of [van, tot]) {
    const eerste = huid.aantal;
    for (const hoogte of rijen) for (const diep of [BLAD.buiten, BLAD.binnen]) punt(langs, hoogte, diep);
    huid.raster(eerste, rijen.length, 2);
  }
}

function deurbladen(huid: Huidvorm, romp: Romp, plan: Treinplan) {
  for (const [nummer, deur] of plan.deuren.entries()) {
    const breed = (deur.tot - deur.van) / deur.bladen;
    const rijen = verdeel(deur.onder - 0.01, deur.boven + 0.01, 0.2);
    for (const kant of [-1, 1]) {
      for (let blad = 0; blad < deur.bladen; blad++) {
        const van = deur.van + blad * breed;
        const beweeg = [(blad === 0 ? -1 : 1) * breed * 0.97, kant * UITSLAG, kant * (1 + nummer)];
        // Aan de buitenkant valt het blad achter de wand, zodat er geen kier overblijft.
        const [voor, achter] = [blad === 0 ? 0.012 : 0.001, blad === deur.bladen - 1 ? 0.012 : 0.001];
        deurblad(huid, romp, [van - voor, van + breed + achter], rijen, kant, beweeg);
      }
    }
  }
}

/** Buitenkant met deurbladen. De openingen voor ramen en deuren snijdt het masker eruit. */
export function bouwHuid(romp: Romp, vorm: Treinvorm, plan: Treinplan): THREE.BufferGeometry {
  const huid = new Huidvorm(vorm);
  const sneden = romp.sneden();
  const breed = romp.ring(0).length;
  for (const langs of sneden) for (const { opzij, hoogte } of romp.ring(langs)) huid.punt(langs, opzij, hoogte);
  huid.raster(0, sneden.length, breed);
  for (const langs of [0, romp.lengte]) {
    const [eerste, ring] = [huid.aantal, romp.ring(langs)];
    for (const { opzij, hoogte } of ring) huid.punt(langs, opzij, hoogte);
    for (let i = 0; i < breed / 2 - 1; i++) {
      const [a, b, c, d] = [eerste + i, eerste + i + 1, eerste + breed - 1 - i, eerste + breed - 2 - i];
      huid.hoekpunten(a, b, c, b, d, c);
    }
  }
  deurbladen(huid, romp, plan);
  return huid.maak();
}

export const PLINT = kleur('#4c4a47');
export const PANEEL = kleur('#bbb8b0');
const WAND = kleur('#dcd9d0');
const SIERLIJST = kleur('#878d92');
/** Boven de vloer: een donkere plint, een grijs paneel tot de ramen en daarboven licht. */
const BANEN = [[0, PLINT], [0.1, PLINT], [0.1, PANEEL], [0.62, PANEEL], [0.62, SIERLIJST],
  [0.65, SIERLIJST], [0.65, WAND], [1.1, WAND], [1.5, WAND]] as const;

/** Hoogtes en kleuren van de bekleding boven elkaar, voor één of twee dekken. */
function wandbanen(vloeren: number[], top: number): (readonly [number, Kleur])[] {
  return [
    ...vloeren.flatMap((vloer) => BANEN.map(([hoog, tint]) => [vloer + hoog, tint] as const)),
    ...verdeel(vloeren.at(-1)! + 1.8, top, 0.12).map((hoogte) => [hoogte, WAND] as const),
  ];
}

/** De wand tussen twee sneden, aan beide kanten van de trein. */
function wandstuk(huid: Huidvorm, romp: Romp, omtrek: Omtrek, plan: Treinplan, [van, tot]: [number, number]) {
  const midden = (van + tot) / 2;
  const vloeren = plan.dekken.filter((dek) => dek.soort === 'zit' && dek.van < midden && dek.tot > midden).map(({ vloer }) => vloer);
  const laagste = plan.verdiept.some(([a, b]) => tot > a && van < b) ? ONDERSTE_DEK : plan.instap;
  const sneden = verdeel(van, tot, 1);
  const top = Math.min(...sneden.map((langs) => romp.dak(langs))) - 0.2;
  const banen = wandbanen(vloeren.length ? vloeren.sort((a, b) => a - b) : [laagste], top);
  for (const kant of [-1, 1]) {
    const eerste = huid.aantal;
    for (const langs of sneden) {
      for (const [hoogte, tint] of banen) {
        huid.punt(langs, kant * omtrek.breedte(langs, hoogte), hoogte);
        huid.verf(vloeren.length || laagste === plan.instap ? tint : WAND);
      }
    }
    huid.raster(eerste, sneden.length, banen.length);
  }
}

/** Binnenkant van de wand, zeven centimeter erachter, met dezelfde openingen. */
export function bouwBekleding(vorm: Treinvorm, romp: Romp, omtrek: Omtrek, plan: Treinplan): THREE.BufferGeometry {
  const huid = new Huidvorm(vorm);
  const [voor, achter] = plan.binnen;
  const dekgrenzen = plan.dekken.filter(({ soort }) => soort === 'zit').flatMap(({ van, tot }) => [van, tot]);
  const randen = [voor, ...plan.balgen.flatMap((grens) => [grens - 0.5, grens + 0.5]), achter];
  for (let i = 0; i < randen.length; i += 2) {
    const [begin, eind] = [randen[i]!, randen[i + 1]!];
    const knip = [...new Set([begin, ...dekgrenzen.filter((langs) => langs > begin && langs < eind), eind])].sort((a, b) => a - b);
    for (let k = 1; k < knip.length; k++) wandstuk(huid, romp, omtrek, plan, [knip[k - 1]!, knip[k]!]);
  }
  return huid.maak();
}

/** Wielen en draaistellen: vlakken met de tekening, twee achter elkaar voor diepte. Onder een verlaagd dek zijn er geen. */
export function bouwOnderstel(vorm: Treinvorm, romp: Romp, plan: Treinplan): THREE.BufferGeometry {
  const huid = new Huidvorm(vorm);
  const randen = [SCHORT_M, ...plan.verdiept.flat(), romp.lengte - SCHORT_M];
  for (let i = 0; i < randen.length; i += 2) {
    const sneden = verdeel(randen[i]!, randen[i + 1]!, 1.5);
    for (const opzij of [-1.12, -0.7, 0.7, 1.12]) {
      const eerste = huid.aantal;
      const top = (vorm.hoogte - vorm.vloer) / PIXELS_PER_METER + 0.08;
      for (const langs of sneden) for (const hoogte of [0, top]) huid.punt(langs, opzij, hoogte);
      huid.raster(eerste, sneden.length, 2);
    }
  }
  bouwDakspullen(huid, vorm, romp);
  return huid.maak();
}

/** Stroomafnemer en kasten op het dak, uit dezelfde tekening. */
function bouwDakspullen(huid: Huidvorm, vorm: Treinvorm, romp: Romp) {
  const sneden = verdeel(2, romp.lengte - 2, 1.5);
  for (const opzij of [-0.55, 0.55]) {
    const eerste = huid.aantal;
    for (const langs of sneden) {
      // De tekening houdt een rand boven zich vrij, dus de bovenste pixels slaan we over.
      for (const hoogte of [romp.dak(langs) - 0.12, (vorm.hoogte - 1) / PIXELS_PER_METER]) huid.punt(langs, opzij, hoogte);
    }
    huid.raster(eerste, sneden.length, 2);
  }
}

