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
  groei?: number;
  /** Ook aan de andere kant van het lijf. */
  beide?: boolean;
  /** Hoe sterk de stof wappert, 0 tot 1; of een van `AANLIGGEN`. */
  wapper?: (p: V3) => number;
}

/** Schouderbanden zoeken zonder jas het lijf op; knopen en dassen schuiven naar voren in plaats van op te zwellen. */
export const AANLIGGEN = { band: -1, voorop: -2 } as const;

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
function normalen(plekken: V3[], index: number[]): V3[] {
  const som = new Map<string, [number, number, number]>();
  const sleutels = plekken.map(([x, y, z]) => `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`);
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i]!, index[i + 1]!, index[i + 2]!];
    const n = kruis(min3(plekken[b]!, plekken[a]!), min3(plekken[c]!, plekken[a]!));
    for (const k of new Set([sleutels[a]!, sleutels[b]!, sleutels[c]!])) {
      const tot = som.get(k) ?? [0, 0, 0];
      som.set(k, [tot[0] + n[0], tot[1] + n[1], tot[2] + n[2]]);
    }
  }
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

/** Verzamelt lappen tot één vorm, met per hoek de stof, de botten en de zachte schaduw. */
export class Bouwsel {
  private plek: number[] = [];
  private normaal: number[] = [];
  private uv: number[] = [];
  private bot: number[] = [];
  private deel: number[] = [];
  private soort: number[] = [];
  private rek: number[] = [];
  private index: number[] = [];

  lap(lap: Lap, afwerking: Afwerking): this {
    this.naai(lap, afwerking, 1);
    if (afwerking.beide) this.naai(lap, afwerking, -1);
    return this;
  }

  private naai({ kolommen, rijen, punt, plat, keer = false }: Lap, afwerking: Afwerking, kant: 1 | -1) {
    const [plekken, uvs, index]: [V3[], [number, number][], number[]] = [[], [], []];
    for (let j = 0; j <= rijen; j++) {
      for (let i = 0; i <= kolommen; i++) {
        const [u, v] = [i / kolommen, j / rijen];
        const [x, y, z] = punt(!plat && i === kolommen ? 0 : u, v);
        plekken.push([x * kant, y, z]);
        uvs.push([u, v]);
      }
    }
    const rij = kolommen + 1;
    for (let j = 0; j < rijen; j++) {
      for (let i = 0; i < kolommen; i++) {
        const [a, b] = [j * rij + i, (j + 1) * rij + i];
        index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    if (buitenom(plekken, index, plat ?? false) === keer) {
      for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1]!, index[i]!];
    }
    this.werkAf(plekken, uvs, index, afwerking);
  }

  private werkAf(plekken: V3[], uvs: [number, number][], index: number[], { stof, weeg, deel = 0, buurt, groei = 1, wapper }: Afwerking) {
    const begin = this.plek.length / 3;
    const richting = normalen(plekken, index);
    plekken.forEach((p, i) => {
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
      // Een borst groeit naar voren, niet opzij.
      this.rek.push(buik * groei, borst * groei * Math.max(0, -n[2]) ** 1.5, heup * groei, dik * groei);
    });
    for (const i of index) this.index.push(begin + i);
  }

  maak(): THREE.BufferGeometry {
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
    return vorm;
  }
}
