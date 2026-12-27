import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Stand } from './typen';
import type { Kijkrichting } from './volgcamera';
import { begrens } from './zoom';

/** Heb je zelf omhoog of omlaag gekeken, dan blijft dat zo lang staan. */
const EIGEN_BLIK_S = 1.8;
/** Kijk je opzij terwijl je vanzelf loopt, dan kijkt de camera zo snel na het loslaten weer vooruit. */
const LOSLATEN_S = 0.25;
/** Verder opzij kan niet: je gezicht zie je alleen bij het omkleden. */
const OPZIJ_MAX = 1.2;
/** Langzamer dan dit sta je stil. */
export const STIL_MS = 0.3;
/** Ga je lopen terwijl je los rondkijkt, dan komt de camera hooguit zo rustig vanzelf terug. */
const TERUG = 0.6;
/** Op een route maakt je personage kleine correcties; die hoef je niet te zien. */
const ROUTE_VOLGT = 16;
/** Zo ver kijk je gewoonlijk naar beneden. */
export const HELLING = 0.16;
/** Hoeveel je langs een trap kijkt: naar beneden meer dan naar boven, anders zie je alleen treden. */
const [LANGS_OMLAAG, LANGS_OMHOOG] = [0.5, 0.3];

export interface Gang extends Stand {
  snelheid: number;
  /** Loopt je personage zelf een route? */
  opRoute: boolean;
  /** Zo lang blijf je kijken waar je zelf heen keek, in seconden. Oneindig: helemaal rond, en het blijft zo. */
  rondkijken?: number;
}

/** Houdt de camera precies achter je personage: draait het, dan draait het beeld in hetzelfde moment mee. */
export function maakMeekijker(kijk: Kijkrichting) {
  let sindsBlik = EIGEN_BLIK_S;
  /** Hoe ver je op een route zelf opzij kijkt. */
  let opzij = 0;
  let opRoute = false;
  let blijft = LOSLATEN_S;
  let trap = 0;
  let vorige: Stand | null = null;

  function meetTrap({ x, y, z, snelheid }: Gang, sec: number) {
    const weg = vorige ? Math.hypot(x - vorige.x, z - vorige.z) : 0;
    const steil = vorige && weg > 0.001 && snelheid > STIL_MS ? begrens((vorige.y - y) / weg, -0.7, 0.7) : 0;
    trap += (steil - trap) * (1 - Math.exp(-sec * 3));
  }

  /** Alleen op een route of met een fiets kijk je los van je personage; anders draait het zelf mee met je vinger. */
  function kijkLos({ hoek, snelheid }: Gang, sec: number) {
    if (!opRoute) opzij = 0;
    else if (blijft === Infinity) {
      // Draait je personage naar waar je kijkt, dan blijft het beeld staan tot hij zover is.
      const gedraaid = vorige ? kortsteDraai(hoek - vorige.hoek) : 0;
      if (gedraaid * opzij > 0) opzij -= Math.sign(opzij) * Math.min(Math.abs(gedraaid), Math.abs(opzij));
      if (snelheid > STIL_MS && sindsBlik > EIGEN_BLIK_S) opzij *= Math.exp(-sec * TERUG);
    } else if (sindsBlik > blijft) opzij *= Math.exp(-sec * 8);
  }

  function draaiMee({ hoek }: Gang, sec: number) {
    const over = kortsteDraai(hoek + opzij - kijk.hoek);
    kijk.hoek += opRoute ? over * (1 - Math.exp(-sec * ROUTE_VOLGT)) : over;
  }

  return {
    /** Je kijkt zelf rond. Op een route is dat even opzij; anders draait alles mee. */
    draai(hoek: number) {
      sindsBlik = 0;
      if (opRoute && blijft === Infinity) opzij = kortsteDraai(opzij + hoek);
      else if (opRoute) opzij = begrens(opzij + hoek, -OPZIJ_MAX, OPZIJ_MAX);
      else kijk.hoek += hoek;
    },
    /** Hoe ver je naast je personage kijkt, in radialen naar rechts. */
    opzij: () => opzij,
    /** Elk beeld; `gang` is null als je vliegt of zit. */
    ververs(sec: number, gang: Gang | null) {
      sindsBlik += sec;
      opRoute = gang?.opRoute ?? false;
      blijft = gang?.rondkijken ?? LOSLATEN_S;
      if (gang) {
        meetTrap(gang, sec);
        kijkLos(gang, sec);
        draaiMee(gang, sec);
        const helling = HELLING + Math.atan(trap) * (trap > 0 ? LANGS_OMLAAG : LANGS_OMHOOG);
        if (gang.snelheid > STIL_MS && sindsBlik > EIGEN_BLIK_S) kijk.helling += (helling - kijk.helling) * (1 - Math.exp(-sec * 1.4));
      } else opzij = 0;
      vorige = gang;
    },
  };
}
