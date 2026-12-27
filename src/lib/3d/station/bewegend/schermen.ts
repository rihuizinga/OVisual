import * as THREE from 'three';
import { tekenHalbord, tekenPerronscherm, type Schermregel } from '../../borden/tekenVertrekscherm';
import { plak, schermmateriaal, type Uitsnede } from '../basis/bordenvel';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { Oppervlak } from '../basis/oppervlak';
import { rechthoek } from '../basis/stelsel';
import type { Stift } from '../basis/tekenvel';
import { doos } from '../basis/vormen';
import { STAAL, ZWART } from '../onderdelen/verven';
import { laatSneeuwen } from '../winter/schermsneeuw';

const PERRON_PX = [960, 288] as const;
const HAL_PX = [960, 560] as const;
const [KOLOM_PX, TUSSEN_PX] = [964, 4];

/** Legt het grote bord en de perronschermen in kolommen, zodat het vel niet groter is dan nodig. */
export function verdeelSchermen(aantal: number, fijn: number): { breed: number; hoog: number; hal: Uitsnede; perrons: Uitsnede[] } {
  const [b, h] = [Math.floor(PERRON_PX[0] * fijn), Math.floor(PERRON_PX[1] * fijn)];
  const stap = b + TUSSEN_PX;
  const kolommen = Array<number>(Math.floor((2 * KOLOM_PX) / stap)).fill(0);
  // Het grote bord houdt zijn volle maat en ligt over de eerste kolommen heen.
  kolommen.fill(HAL_PX[1] + TUSSEN_PX, 0, Math.ceil(HAL_PX[0] / stap));
  const perrons = Array.from({ length: aantal }, () => {
    const y = Math.min(...kolommen);
    const kolom = kolommen.indexOf(y);
    kolommen[kolom] = y + h + TUSSEN_PX;
    return { x: kolom * stap, y, b, h };
  });
  return { breed: 2 * KOLOM_PX, hoog: Math.max(...kolommen), hal: { x: 0, y: 0, b: HAL_PX[0], h: HAL_PX[1] }, perrons };
}

interface Scherm {
  plek: Uitsnede;
  spoor: string | null;
}

/** Het vel waar alle schermen op getekend worden. */
class Schermvel {
  readonly vel: ReturnType<typeof verdeelSchermen>;
  readonly beeld: THREE.CanvasTexture;
  private readonly canvas = document.createElement('canvas');
  private readonly schermen = new Map<string, Scherm>();
  private readonly fijn: number;
  /** Zolang er niets is doorgegeven weten we het niet; dat is iets anders dan een lege lijst. */
  private regels: readonly Schermregel[] | null = null;

  constructor(aantalSporen: number) {
    // Bij veel sporen krijgt elk scherm minder beeldpunten, zodat het vel even groot blijft.
    this.fijn = aantalSporen <= 10 ? 1 : aantalSporen <= 12 ? 0.7 : 0.5;
    this.vel = verdeelSchermen(aantalSporen, this.fijn);
    [this.canvas.width, this.canvas.height] = [this.vel.breed, this.vel.hoog];
    this.beeld = new THREE.CanvasTexture(this.canvas);
    this.beeld.colorSpace = THREE.SRGBColorSpace;
    this.beeld.anisotropy = 8;
  }

  /** Plek van het scherm van dit spoor; null is het grote bord met alle treinen. */
  scherm(spoor: string | null): Uitsnede {
    const sleutel = spoor ?? 'hal';
    let deel = this.schermen.get(sleutel);
    if (!deel) {
      const plek = spoor ? this.vel.perrons.shift() : this.vel.hal;
      if (!plek) throw new Error('Meer schermen dan sporen');
      this.schermen.set(sleutel, (deel = { plek, spoor }));
    }
    return deel.plek;
  }

  zet(regels: readonly Schermregel[]) {
    this.regels = [...regels].sort((a, b) => a.gepland.localeCompare(b.gepland));
    this.teken();
  }

  teken() {
    const stift: Stift | null = this.canvas.getContext('2d');
    if (!stift) return;
    const nu = Date.now();
    for (const { plek, spoor } of this.schermen.values()) {
      stift.save();
      stift.translate(plek.x, plek.y);
      if (spoor) {
        stift.scale(this.fijn, this.fijn);
        tekenPerronscherm(stift, spoor, this.regels, nu);
      } else tekenHalbord(stift, this.regels, nu);
      stift.restore();
    }
    this.beeld.needsUpdate = true;
  }
}

type Plek = readonly [v: number, y: number, u: number];

/** Grondvlak van een deel van een bord, `langs` meter uit het midden. */
const bordvlak = ([v, , u]: Plek, graden: number) => (langs: number, half: number, diep: number) =>
  (graden % 180 === 0 ? rechthoek(v + langs - half, u - diep, v + langs + half, u + diep)
    : rechthoek(v - diep, u + langs - half, v + diep, u + langs + half));

/** Onder het bord loop je door; alleen de poten staan in de weg. */
function houdPotenVrij(plaats: Bouwplaats, plek: Plek, graden: number) {
  const [vlak, y] = [bordvlak(plek, graden), plek[1]];
  for (const poot of [-1.35, 1.35]) plaats.hindernis(vlak(poot, 0.15, 0.2), y, y + 2.1);
  plaats.hindernis(vlak(0, 1.75, 0.15), y + 2.05, y + 4.12);
}

/** Blauwe kast aan twee stangen uit het plafond. */
function hangKast(plaats: Bouwplaats, [v, y, u]: Plek, graden: number, tot: number) {
  const hoek = THREE.MathUtils.degToRad(graden);
  plaats.lak(doos([2.7, 1.6, 0.2], [v, y, u], { kleur: '#0b3b91', ruw: 0.35 }, { draai: [0, 180 - graden, 0] }));
  for (const kant of [-1, 1]) {
    const [sv, su] = [v + Math.cos(hoek) * kant, u + Math.sin(hoek) * kant];
    plaats.lak(doos([0.05, tot - y - 0.7, 0.05], [sv, y + 0.7, su], STAAL));
  }
  // Je loopt eronderdoor, maar de camera kan er niet doorheen.
  plaats.hindernis(bordvlak([v, y, u], graden)(0, 1.35, 0.12), y - 0.8, y + 0.8);
}

/** Alle vertrekschermen samen. Tekent alleen opnieuw als de minuut of de gegevens veranderen. */
export function maakSchermen(plaats: Bouwplaats, aantalSporen: number) {
  const blad = new Schermvel(aantalSporen);
  const vlakken: Record<Laag, Oppervlak> = { boven: new Oppervlak(), onder: new Oppervlak() };
  let minuut = -1;

  /** Plakt hetzelfde beeld op de voor- en achterkant van een kast. */
  function tweezijdig(laag: Laag, spoor: string | null, [v, y, u]: Plek, graden: number, diep: number, maat: [number, number]) {
    const hoek = THREE.MathUtils.degToRad(graden);
    for (const kant of [1, -1]) {
      const [x, z] = [v + Math.sin(hoek) * diep * kant, u - Math.cos(hoek) * diep * kant];
      plak(vlakken[laag], blad.vel, blad.scherm(spoor), maat, { x, y, z, graden: kant > 0 ? graden : graden + 180 });
    }
  }

  return {
    /** Tweezijdig scherm boven het perron; `y` is de bovenkant van de kast. */
    perronscherm(laag: Laag, spoor: string, [v, y, u]: Plek, graden: number) {
      plaats.laag = laag;
      plaats.plaats('schermkast', v, y, u, graden);
      tweezijdig(laag, spoor, [v, y - 0.4, u], graden, 0.116, [2.4, 0.72]);
    },
    /** Groot bord met alle treinen, aan twee kanten te lezen. */
    halbord(laag: Laag, [v, y, u]: Plek, graden: number) {
      plaats.laag = laag;
      plaats.plaats('halbordkast', v, y, u, graden);
      tweezijdig(laag, null, [v, y + 3.08, u], graden, 0.156, [3.36, 1.96]);
      houdPotenVrij(plaats, [v, y, u], graden);
    },
    /** Hetzelfde grote bord, maar aan stangen uit het plafond; `y` is het midden en `tot` het plafond. */
    hangbord(laag: Laag, [v, y, u]: Plek, graden: number, tot: number) {
      plaats.laag = laag;
      hangKast(plaats, [v, y, u], graden, tot);
      tweezijdig(laag, null, [v, y, u], graden, 0.106, [2.58, 1.505]);
    },
    /** Twee kleinere schermen naast elkaar aan twee grijze stangen uit het plafond, schuin naar je toe; `y` is het plafond. */
    plafondschermen(laag: Laag, [v, y, u]: Plek, graden: number) {
      plaats.laag = laag;
      const [breed, hoog, onder] = [1.52, 0.887, y - 1.5];
      const hoek = THREE.MathUtils.degToRad(graden);
      for (const kant of [-1, 1]) {
        const [mv, mu] = [v + Math.cos(hoek) * kant * 0.8, u + Math.sin(hoek) * kant * 0.8];
        plaats.lak(doos([0.07, 1.1, 0.07], [mv, y - 0.55, mu], STAAL));
        plaats.lak(doos([breed + 0.05, hoog + 0.05, 0.14], [mv, onder, mu], ZWART, { draai: [0, 180 - graden, 0] }));
        tweezijdig(laag, null, [mv, onder, mu], graden, 0.078, [breed, hoog]);
      }
    },
    zetVertrekken: (regels: readonly Schermregel[]) => blad.zet(regels),
    /** Maakt de vlakken en houdt de klok op de schermen bij. In de winter valt er sneeuw over. */
    bouw(sneeuw: { rustig: boolean } | null = null) {
      const materiaal = schermmateriaal(blad.beeld, 0.85);
      const val = sneeuw ? laatSneeuwen(materiaal, [blad.vel.breed, blad.vel.hoog]) : null;
      const ververs = (sec: number) => {
        if (val && !sneeuw?.rustig) val.value += sec;
        const nu = Math.floor(Date.now() / 60_000);
        if (nu !== minuut) blad.teken();
        minuut = nu;
      };
      // Meteen tekenen: anders is het bord zwart tot de wereld het station voor het eerst ververst.
      ververs(0);
      for (const laag of ['boven', 'onder'] as const) {
        if (vlakken[laag].leeg) continue;
        plaats.bewegers.push({ laag, groep: new THREE.Mesh(vlakken[laag].bouw(), materiaal), vanBuiten: 24, ververs });
      }
    },
  };
}

export type Schermen = ReturnType<typeof maakSchermen>;
