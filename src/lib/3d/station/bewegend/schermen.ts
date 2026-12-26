import * as THREE from 'three';
import { tekenHalbord, tekenPerronscherm, type Schermregel } from '../../borden/tekenVertrekscherm';
import { plak, schermmateriaal, Vel, type Uitsnede } from '../basis/bordenvel';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { Oppervlak } from '../basis/oppervlak';
import { rechthoek } from '../basis/stelsel';
import type { Stift } from '../basis/tekenvel';
import { laatSneeuwen } from '../winter/schermsneeuw';

const PERRON_PX = [960, 288] as const;
const HAL_PX = [960, 560] as const;

interface Scherm {
  plek: Uitsnede;
  spoor: string | null;
}

/** Het vel waar alle schermen op getekend worden. */
class Schermvel {
  readonly vel: Vel;
  readonly beeld: THREE.CanvasTexture;
  private readonly canvas = document.createElement('canvas');
  private readonly schermen = new Map<string, Scherm>();
  private readonly fijn: number;
  /** Zolang er niets is doorgegeven weten we het niet; dat is iets anders dan een lege lijst. */
  private regels: readonly Schermregel[] | null = null;

  constructor(aantalSporen: number) {
    // Bij veel sporen krijgt elk scherm minder beeldpunten, zodat het vel even groot blijft.
    this.fijn = aantalSporen <= 10 ? 1 : aantalSporen <= 12 ? 0.7 : 0.5;
    const [breed, hoog] = [PERRON_PX[0] * this.fijn + 4, PERRON_PX[1] * this.fijn + 4];
    const rijen = Math.ceil((aantalSporen + 1) / Math.floor(2048 / breed));
    this.vel = new Vel(2048, Math.min(4096, THREE.MathUtils.ceilPowerOfTwo(HAL_PX[1] + 8 + rijen * hoog)));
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
      const [b, h] = spoor ? [PERRON_PX[0] * this.fijn, PERRON_PX[1] * this.fijn] : HAL_PX;
      this.schermen.set(sleutel, (deel = { plek: this.vel.leg(Math.floor(b), Math.floor(h)), spoor }));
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
      // Onder het bord loop je door; alleen de poten staan in de weg.
      const vlak = (langs: number, half: number, diep: number) =>
        (graden % 180 === 0 ? rechthoek(v + langs - half, u - diep, v + langs + half, u + diep)
          : rechthoek(v - diep, u + langs - half, v + diep, u + langs + half));
      for (const poot of [-1.35, 1.35]) plaats.hindernis(vlak(poot, 0.15, 0.2), y, y + 2.1);
      plaats.hindernis(vlak(0, 1.75, 0.15), y + 2.05, y + 4.12);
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
