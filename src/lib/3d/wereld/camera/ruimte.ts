import type { Vrij } from '../plaats/muren';
import type { Hindernis, Plaats } from '../typen';
import { tast, vrijVan } from './tasten';

export interface Kijkrichting {
  /** Waar de camera heen kijkt; 0 is noord. */
  hoek: number;
  /** Omlaag is positief. */
  helling: number;
}

/** Waar de camera niet mag komen. */
export interface Omgeving {
  /** Losse dingen zoals schappen en automaten. */
  dicht: readonly Hindernis[];
  /** Waar hij overheen kan kijken, maar wat je personage wel verstopt, zoals een plantenbak. */
  laag?: readonly Hindernis[];
  /** Hoe ver je ergens vandaan komt voor de eerste muur. */
  vrij?: Vrij;
  /** Laagste en hoogste punt op een plek, voor een ruimte zonder eigen muren. */
  hoogtes?: (plek: Plaats) => [laag: number, hoog: number];
}

/** Zo ver blijft de camera voor een muur hangen. */
export const MARGE_M = 0.22;
/** De camera is zo breed: zo schraapt hij niet langs een wand of plafond waar hij evenwijdig aan hangt. */
const DIKTE_M = 0.12;

/** Een lijn van je hoofd naar de camera, bij deze kijkrichting. */
export const richtingVan = (hoek: number, helling: number): Plaats =>
  ({ x: -Math.sin(hoek) * Math.cos(helling), y: Math.sin(helling), z: Math.cos(hoek) * Math.cos(helling) });

/** Alles wat de camera tegenhoudt, in één vraag. */
export function maakZicht({ dicht, vrij, hoogtes }: Omgeving): Vrij {
  const dingen = vrijVan(dicht);
  const lagen = hoogtes && tast((x, y, z) => {
    const [laag, hoog] = hoogtes({ x, y, z });
    return y < laag || y > hoog;
  });
  return (van, richting, ver) => {
    let rest = dicht.length ? dingen(van, richting, ver) : ver;
    if (vrij) rest = vrij(van, richting, rest);
    return lagen ? lagen(van, richting, rest) : rest;
  };
}

/** Hoe ver de camera achter je kan hangen: alleen de lijn zelf, voor een snelle blik vooruit. */
export const lijnAchter = (zicht: Vrij, van: Plaats, richting: Plaats, gewenst: number): number =>
  Math.max(0, Math.min(gewenst, zicht(van, richting, gewenst + MARGE_M) - MARGE_M));

/** Hetzelfde, maar met de dikte van de camera erbij: links, rechts, boven en onder. */
export function ruimteAchter(zicht: Vrij, van: Plaats, richting: Plaats, gewenst: number): number {
  const plat = Math.hypot(richting.x, richting.z) || 1;
  const [zx, zz] = [(-richting.z / plat) * DIKTE_M, (richting.x / plat) * DIKTE_M];
  let ver = lijnAchter(zicht, van, richting, gewenst);
  for (const [x, y, z] of [[zx, 0, zz], [-zx, 0, -zz], [0, DIKTE_M, 0], [0, -DIKTE_M, 0]] as const) {
    ver = lijnAchter(zicht, { x: van.x + x, y: van.y + y, z: van.z + z }, richting, ver);
  }
  return ver;
}
