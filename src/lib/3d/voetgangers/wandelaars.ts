import type { Toeval } from '@/lib/rekenen/toeval';
import { beginRoute, volgRoute, type Drukte, type RustigeNavigatie } from '../navigatie';
import { letOp } from '../reizigers/gang/aandacht';
import { kiesGebaar } from '../reizigers/gang/gebaren';
import type { Reiziger } from '../reizigers/typen';
import type { Houding, Plaats } from '../wereld/typen';
import type { Stoepkaart } from './stoepkaart';
import type { Zitters } from './zitters';
import { staptOpWeg } from './wandelroute';

/** Zo ver kijkt iemand vooruit naar de stoeprand, en zo lang wacht die daar hooguit. */
const [STOEPRAND_M, WACHT_S] = [0.9, 9];
/** Een fiets die binnen zoveel tellen hier is, laat je eerst voorbij. */
const [KOMT_ERAAN_S, NAAST_M, RIJDT_MS] = [3, 2.5, 1];
/** Een andere weg zoeken we zelf, verdeeld over beelden; `volgRoute` zou dat in één keer doen. */
const GEEN_EIGEN_OMWEG = 99;
const HIER = { gebaren: ['staan', 'telefoon', 'wachten', 'kijken'] as const };

/** Rijdt dit voertuig zo langs deze plek? */
export function komtEraan({ x, z, hoek, snelheid }: Houding, plek: Plaats): boolean {
  if (snelheid < RIJDT_MS) return false;
  const [dx, dz] = [plek.x - x, plek.z - z];
  const langs = dx * Math.sin(hoek) - dz * Math.cos(hoek);
  const naast = Math.abs(dx * Math.cos(hoek) + dz * Math.sin(hoek));
  return langs > -1 && langs < snelheid * KOMT_ERAAN_S && naast < NAAST_M;
}

interface Opzet {
  navigatie: RustigeNavigatie;
  kaart: Stoepkaart;
  /** Wie er om iemand heen is, zonder zijn eigen hond of kinderwagen. */
  drukteVoor: (r: Reiziger) => Drukte;
  toeval: Toeval;
  /** Fietsers en ander verkeer. */
  verkeer: () => readonly Houding[];
  zitters: Pick<Zitters, 'leef'>;
  /** Weinig beweging: iedereen blijft staan of zitten. */
  rustig: boolean;
}

/** Laat iemand zijn route lopen, bij de stoeprand uitkijken, en op zijn doel even blijven staan. */
export function maakWandelaars({ navigatie, kaart, drukteVoor, toeval, verkeer, zitters, rustig }: Opzet) {
  function kijktUit(r: Reiziger, sec: number): boolean {
    const { plek, route, volgende } = r.loper;
    const doel = route[volgende];
    if (!doel) return false;
    const ver = Math.hypot(doel.x - plek.x, doel.z - plek.z) || 1;
    const deel = Math.min(1, STOEPRAND_M / ver);
    const straks = { x: plek.x + (doel.x - plek.x) * deel, y: plek.y, z: plek.z + (doel.z - plek.z) * deel };
    const wacht = staptOpWeg(kaart, plek, straks) && verkeer().some((een) => komtEraan(een, straks));
    r.kwijt = wacht ? r.kwijt + sec : 0;
    return wacht && r.kwijt < WACHT_S;
  }

  /** De een kijkt even rond, de ander staat er een halve minuut. */
  const blijf = () => 3 + toeval() ** 2 * 32;

  return {
    /** Iemand krijgt een weg om te lopen. */
    stuur(r: Reiziger, route: readonly Plaats[]) {
      const { plek, hoek } = r.loper;
      Object.assign(r.loper, beginRoute(plek, route, r.tempo, hoek), { omwegen: GEEN_EIGEN_OMWEG });
      [r.fase, r.gebaar, r.kwijt] = ['loopt', 'staan', 0];
    },
    /** Eén stapje verder. Wie er is of vastloopt, blijft even staan tot er een nieuwe weg is. */
    leef(r: Reiziger, sec: number) {
      const { loper } = r;
      if (letOp([r], sec) || zitters.leef(r, sec, rustig)) return;
      if (r.fase === 'loopt' && !kijktUit(r, sec)) {
        const voortgang = volgRoute(navigatie, loper, sec, drukteVoor(r));
        if (voortgang === 'onderweg') return;
        [r.fase, r.nog, r.gebaarNog] = ['is er', voortgang === 'klaar' ? blijf() : 1, 0];
      }
      loper.vx = loper.vz = 0;
      if (rustig || r.fase !== 'is er') return;
      r.nog -= sec;
      kiesGebaar(r, HIER, true, sec, toeval);
    },
  };
}

export type Wandelaars = ReturnType<typeof maakWandelaars>;
