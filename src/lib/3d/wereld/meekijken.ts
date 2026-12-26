import type { Stand } from './typen';
import type { Kijkrichting } from './volgcamera';
import { begrens } from './zoom';

/** Heb je zelf rondgekeken, dan blijft de camera zo lang staan voordat hij weer achter je komt. */
const EIGEN_BLIK_S = 1.8;
/** Langzamer dan dit sta je stil; dan blijft de camera waar hij is. */
const STIL_MS = 0.3;
/** Zo ver kijk je gewoonlijk naar beneden. */
export const HELLING = 0.16;
/** Hoeveel je langs een trap kijkt: naar beneden meer dan naar boven, anders zie je alleen treden. */
const [LANGS_OMLAAG, LANGS_OMHOOG] = [0.5, 0.3];
/** Stuur je zelf, dan is dit de hoogste draaisnelheid bij wandelen, en wat er per meter per seconde bij komt. */
const [BOCHT, BOCHT_PER_MS] = [0.48, 0.15];
/** Houd je opzij vast, dan loopt de bocht uit: na ruim een halve draai ga je rechtdoor. */
const BOCHT_TOT = 3.9;
/** Even achteruit is een stapje terug; daarna draait de camera pas mee als je loslaat. */
const TERUG_S = 1.5;
const [RUSTIG, SNEL] = [1.6, 9];

export const kortste = (hoek: number) => Math.atan2(Math.sin(hoek), Math.cos(hoek));
const zacht = (van: number, tot: number, x: number) => {
  const t = begrens((x - van) / (tot - van), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Rechtdoor niets, opzij het meest, en recht naar de camera toe weer niets: dan zou het beeld omklappen. */
const opzijdeel = (schuin: number) => zacht(0.08, 1.2, schuin) * (1 - zacht(1.75, 2.35, schuin));

export interface Gang extends Stand {
  snelheid: number;
  /** Waar je heen stuurt, gezien vanuit de camera; null als je niet stuurt. */
  stuurhoek: number | null;
  /** Loopt je personage zelf een route? */
  opRoute: boolean;
}

/**
 * Houdt de camera rustig achter je personage. Sturen gaat vanuit de camera, dus wie zelf stuurt krijgt een
 * begrensde bocht. `beweegt` is onwaar voor wie minder beweging wil: dan draait er niets uit zichzelf.
 */
export function maakMeekijker(kijk: Kijkrichting, beweegt: () => boolean) {
  let sindsBlik = EIGEN_BLIK_S;
  let doel: { hoek: number; tempo: number } | null = null;
  let [vaart, bocht, terug, trap] = [0, 0, 0, 0];
  let vorige: Stand | null = null;
  let liep = false;

  function naarDoel(sec: number) {
    if (!doel) return;
    const over = kortste(doel.hoek - kijk.hoek);
    kijk.hoek += beweegt() ? over * (1 - Math.exp(-sec * doel.tempo)) : over;
    if (doel.tempo === SNEL) kijk.helling += (HELLING - kijk.helling) * (beweegt() ? 1 - Math.exp(-sec * SNEL) : 1);
    if (Math.abs(over) < 0.01) doel = null;
  }

  function gewenst({ hoek, snelheid, stuurhoek, opRoute }: Gang, sec: number): number {
    if (opRoute || stuurhoek === null) {
      const rent = zacht(1.9, 3, snelheid);
      return begrens(kortste(hoek - kijk.hoek) * (1.8 + rent), -1.6 - rent, 1.6 + rent);
    }
    const schuin = Math.abs(stuurhoek);
    terug = schuin > 2.2 ? terug + sec : 0;
    if (schuin < 0.6) bocht = 0;
    const op = schuin > 1 ? Math.max(0, 1 - bocht / BOCHT_TOT) : 1;
    return Math.sign(stuurhoek) * (BOCHT + BOCHT_PER_MS * snelheid) * opzijdeel(schuin) * op;
  }

  function meetTrap({ x, y, z, snelheid }: Gang, sec: number) {
    const weg = vorige ? Math.hypot(x - vorige.x, z - vorige.z) : 0;
    const steil = vorige && weg > 0.001 && snelheid > STIL_MS ? begrens((vorige.y - y) / weg, -0.7, 0.7) : 0;
    trap += (steil - trap) * (1 - Math.exp(-sec * 3));
  }

  /** Je staat stil: alleen op een route, zoals bij een lift, en na een stuk achteruit komt de camera nog achter je. */
  function rust({ hoek, stuurhoek, opRoute }: Gang) {
    const mag = beweegt() && sindsBlik > EIGEN_BLIK_S && stuurhoek === null;
    if (mag && (opRoute || (!doel && (liep || terug > TERUG_S)))) doel = { hoek, tempo: RUSTIG };
    [vaart, bocht, liep] = [0, 0, false];
    if (stuurhoek === null) terug = 0;
  }

  return {
    /** Je kijkt zelf rond; dat gaat voor. */
    eigenBlik: () => void ([sindsBlik, doel, vaart] = [0, null, 0]),
    /** Draait rustig naar iets toe, zoals een bord. */
    kijkNaar: (hoek: number) => void (doel = { hoek, tempo: RUSTIG }),
    /** Meteen achter je personage. */
    achter: (hoek: number) => void ([doel, sindsBlik, vaart] = [{ hoek, tempo: SNEL }, EIGEN_BLIK_S, 0]),
    /** Elk beeld; `gang` is null als je vliegt of zit. */
    ververs(sec: number, gang: Gang | null) {
      sindsBlik += sec;
      if (gang) meetTrap(gang, sec);
      if (gang && gang.snelheid > STIL_MS) {
        // Alleen een tik op de knop maakt zijn draai af terwijl je loopt.
        if (doel?.tempo !== SNEL) doel = null;
        liep = gang.opRoute;
        const wil = gewenst(gang, sec);
        const mag = !doel && beweegt() && sindsBlik > EIGEN_BLIK_S;
        vaart = mag ? vaart + (wil - vaart) * (1 - Math.exp(-sec * 5)) : 0;
        kijk.hoek += vaart * sec;
        bocht += Math.abs(vaart) * sec;
        const helling = HELLING + Math.atan(trap) * (trap > 0 ? LANGS_OMLAAG : LANGS_OMHOOG);
        if (mag) kijk.helling += (helling - kijk.helling) * (1 - Math.exp(-sec * 1.4));
      } else if (gang) rust(gang);
      naarDoel(sec);
      vorige = gang;
    },
  };
}
