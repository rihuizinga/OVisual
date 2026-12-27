import * as THREE from 'three';
import { open, type V3, type Veld } from './veld';
import { rekVan, type Gewicht, type Weger } from './skelet';

/** Een gebogen lap: `punt` geeft de plek bij u (rond) en v (van boven naar onder), allebei van 0 tot 1. */
interface Lap {
  kolommen: number;
  rijen: number;
  punt: (u: number, v: number) => V3;
  /** Een lap die niet rond is, zoals een zonneklep. */
  plat?: boolean;
  /** Maakt van een losse lap juist de binnenkant zichtbaar. */
  keer?: boolean;
}

interface Afwerking {
  stof: number | ((u: number, v: number, p: V3) => number);
  weeg: Weger;
  /** Welk onderdeel dit is; onderdelen die iemand niet draagt, vallen weg. 0 is altijd zichtbaar. */
  deel?: number;
  /** Vormen in de buurt, voor zachte schaduw in plooien. */
  buurt?: Veld;
  /** Hoe sterk dit meegroeit met de bouw. */
  groei?: number | ((p: V3) => number);
  /** Ook aan de andere kant van het lijf. */
  beide?: boolean;
  /** Hoe sterk de stof wappert, 0 tot 1; of een van `AANLIGGEN`. */
  wapper?: (p: V3) => number;
}

/**
 * Hoe iets los op de kleren ligt: schouderbanden zoeken zonder jas het lijf op, knopen en dassen schuiven naar voren in
 * plaats van op te zwellen, een capuchon zit onder een jas weg,
 * en de slip van een sjaal zakt zonder jas terug tot op de trui.
 * `openVoor` is de trui in een open jas van een afstand: een strook die over de dichte jas heen ligt.
 * `rug` is de trui achter een schort van een afstand.
 */
export const AANLIGGEN = { band: -1, voorop: -2, onderJas: -3, slip: -4, openVoor: -2.2, rug: -2.7 } as const;

/** Zoveel hoeken doen we tussen twee adempauzes. */
const PER_STAP = 40;

const min3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kruis = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Kijken de driehoeken naar buiten? Dichte vormen vanuit hun midden, losse lappen vanaf de as van het lijf. */
function buitenom(plekken: V3[], index: number[], plat: boolean): boolean {
  const midden = [0, 1, 2].map((k) => plekken.reduce((som, p) => som + p[k]!, 0) / plekken.length) as unknown as V3;
  let som = 0;
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [plekken[index[i]!]!, plekken[index[i + 1]!]!, plekken[index[i + 2]!]!];
    const n = kruis(min3(b, a), min3(c, a));
    const van = min3(a, plat ? [0, a[1], 0.01] : midden);
    som += n[0] * van[0] + n[1] * van[1] + n[2] * van[2];
  }
  return som >= 0;
}

/** Telt de richting van elk vlakje op bij zijn hoeken; plekken die samenvallen, delen dezelfde richting. */
function* normalen(plekken: V3[], index: number[]): Generator<void, V3[]> {
  const som = new Map<string, [number, number, number]>();
  const sleutels = plekken.map(([x, y, z]) => `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`);
  for (let i = 0; i < index.length; i += 3) {
    if (i % (PER_STAP * 6) === 0) yield;
    const [a, b, c] = [index[i]!, index[i + 1]!, index[i + 2]!];
    const n = kruis(min3(plekken[b]!, plekken[a]!), min3(plekken[c]!, plekken[a]!));
    for (const k of new Set([sleutels[a]!, sleutels[b]!, sleutels[c]!])) {
      const tot = som.get(k) ?? [0, 0, 0];
      som.set(k, [tot[0] + n[0], tot[1] + n[1], tot[2] + n[2]]);
    }
  }
  yield;
  return sleutels.map((k) => {
    const [x, y, z] = som.get(k) ?? [0, 1, 0];
    const lengte = Math.hypot(x, y, z) || 1;
    return [x / lengte, y / lengte, z / lengte];
  });
}

/** Aandelen in stapjes van 1/255 die samen precies 255 zijn; één stapje te weinig is ver van het midden al centimeters. */
function heleDelen(gewicht: Gewicht): number[] {
  const delen = gewicht.map(([, deel]) => Math.round(deel * 255));
  delen[delen.indexOf(Math.max(...delen))]! += 255 - delen.reduce((som, deel) => som + deel, 0);
  return delen;
}

/**
 * Welke rijen of kolommen een grovere lap overhoudt. `eind` en `begin` zijn randen die heel blijven: daar slaat een zoom om, en
 * zonder die rij zakt de stof naar binnen. Rondom doen voor, achter en beide schouders altijd mee, anders steekt een trui door de jas.
 */
function grover(aantal: number, eind: number, begin = 1, half = 16): number[] {
  const delen = aantal < 6 ? aantal : aantal < half ? Math.ceil(aantal / 2) : 4 * Math.round(aantal / 11);
  const stap = aantal < half ? Math.ceil(aantal / delen) : aantal / delen;
  const vast = new Set(Array.from({ length: delen + 1 }, (_, k) => Math.min(aantal, Math.round(k * stap))));
  return Array.from({ length: aantal + 1 }, (_, i) => i).filter((i) => i < begin || vast.has(i) || i > aantal - eind);
}

/** Driehoeken tussen de gekozen rijen en kolommen van een rooster. */
function weefsel(rijen: number[], kolommen: number[], breed: number, keer: boolean): number[] {
  const index: number[] = [];
  for (let j = 1; j < rijen.length; j++) {
    for (let i = 1; i < kolommen.length; i++) {
      const [boven, onder] = [rijen[j - 1]! * breed, rijen[j]! * breed];
      const [links, rechts] = [kolommen[i - 1]!, kolommen[i]!];
      const [a, b, c, d] = [boven + links, boven + rechts, onder + links, onder + rechts];
      index.push(...(keer ? [b, a, c, d, b, c] : [a, b, c, b, d, c]));
    }
  }
  return index;
}

/** Doet werk in stapjes in één keer. */
export function rondAf<T>(werk: Generator<void, T>): T {
  for (;;) {
    const stap = werk.next();
    if (stap.done) return stap.value;
  }
}

/**
 * Verzamelt lappen tot één vorm, met per hoek de stof, de botten en de zachte schaduw. Het rekenwerk gebeurt pas bij `maak`, of
 * verdeeld over meer beelden met `inStapjes`.
 */
export class Bouwsel {
  private wacht: [Lap, Afwerking][] = [];
  private plek: number[] = [];
  private normaal: number[] = [];
  private uv: number[] = [];
  private bot: number[] = [];
  private deel: number[] = [];
  private soort: number[] = [];
  private rek: number[] = [];
  private index: number[] = [];
  private grof: number[] = [];

  lap(lap: Lap, afwerking: Afwerking): this {
    this.wacht.push([lap, afwerking]);
    return this;
  }

  private *naai({ kolommen, rijen, punt, plat, keer = false }: Lap, afwerking: Afwerking, kant: 1 | -1): Generator<void> {
    const [plekken, uvs]: [V3[], [number, number][]] = [[], []];
    for (let j = 0; j <= rijen; j++) {
      for (let i = 0; i <= kolommen; i++) {
        const [u, v] = [i / kolommen, j / rijen];
        const [x, y, z] = punt(!plat && i === kolommen ? 0 : u, v);
        plekken.push([x * kant, y, z]);
        uvs.push([u, v]);
        if (plekken.length % PER_STAP === 0) yield;
      }
    }
    const alle = (aantal: number) => Array.from({ length: aantal + 1 }, (_, i) => i);
    const los = weefsel(alle(rijen), alle(kolommen), kolommen + 1, false);
    yield;
    const omgekeerd = buitenom(plekken, los, plat ?? false) === keer;
    const index = omgekeerd ? weefsel(alle(rijen), alle(kolommen), kolommen + 1, true) : los;
    yield;
    const begin = this.plek.length / 3;
    const lang = rijen > 18;
    const rij = grover(rijen, lang ? 3 : 2, 1, lang ? 99 : 16);
    const kolom = plat && kolommen > 18 ? grover(kolommen, 2, 2) : grover(kolommen, 1);
    for (const i of weefsel(rij, kolom, kolommen + 1, omgekeerd)) this.grof.push(begin + i);
    yield;
    yield* this.werkAf(plekken, uvs, index, afwerking);
  }

  private *werkAf(plekken: V3[], uvs: [number, number][], index: number[], afwerking: Afwerking): Generator<void> {
    const { stof, weeg, deel = 0, buurt, groei: mee = 1, wapper } = afwerking;
    const begin = this.plek.length / 3;
    const richting = yield* normalen(plekken, index);
    for (const [i, p] of plekken.entries()) {
      if (i % PER_STAP === 0) yield;
      const n = richting[i]!;
      const [u, v] = uvs[i]!;
      this.plek.push(...p);
      this.normaal.push(...n);
      this.uv.push(u, v);
      const gewicht = weeg(p);
      const delen = heleDelen(gewicht);
      for (let k = 0; k < 4; k++) {
        this.bot.push(gewicht[k]?.[0] ?? 0);
        this.deel.push(delen[k] ?? 0);
      }
      const nr = typeof stof === 'function' ? stof(u, v, p) : stof;
      this.soort.push(nr, deel, buurt ? open(buurt, p, n) : 1, wapper?.(p) ?? 0);
      const [buik, borst, heup, dik] = rekVan(p);
      const groei = typeof mee === 'function' ? mee(p) : mee;
      // Een borst groeit naar voren, niet opzij.
      this.rek.push(buik * groei, borst * groei * Math.max(0, -n[2]) ** 1.5, heup * groei, dik * groei);
    }
    for (const i of index) this.index.push(begin + i);
  }

  maak(): THREE.BufferGeometry {
    return rondAf(this.inStapjes());
  }

  /** Hetzelfde als `maak`, met steeds een adempauze na een klein stukje werk. */
  *inStapjes(): Generator<void, THREE.BufferGeometry> {
    for (const [lap, afwerking] of this.wacht.splice(0)) {
      yield* this.naai(lap, afwerking, 1);
      if (afwerking.beide) yield* this.naai(lap, afwerking, -1);
    }
    return this.vorm();
  }

  private vorm(): THREE.BufferGeometry {
    const vorm = new THREE.BufferGeometry();
    const zet = (naam: string, waarden: number[], maat: number) =>
      vorm.setAttribute(naam, new THREE.BufferAttribute(new Float32Array(waarden), maat));
    zet('position', this.plek, 3);
    zet('normal', this.normaal, 3);
    zet('uv', this.uv, 2);
    zet('soort', this.soort, 4);
    zet('rek', this.rek, 4);
    vorm.setAttribute('bot', new THREE.BufferAttribute(new Uint8Array(this.bot), 4));
    vorm.setAttribute('gewicht', new THREE.BufferAttribute(new Uint8Array(this.deel), 4, true));
    vorm.setIndex(this.index);
    // Dezelfde hoeken met veel minder driehoeken, voor een paar meter verderop.
    vorm.userData.grof = new Uint32Array(this.grof);
    return vorm;
  }
}
