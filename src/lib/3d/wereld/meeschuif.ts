import type { Plaats, Stand } from './typen';

/** Verplaatst iets dat met jou in de trein zit: je stoel, je route, de plek waar je heen loopt. */
export type Meeschuif = <T extends Plaats>(plek: T) => T;

/** Stond je op `oud` en nu op `nieuw`, `draai` radialen rechtsom gedraaid, dan gaat alles om je heen even ver mee. */
export function maakMeeschuif(oud: Plaats, nieuw: Plaats, draai: number): Meeschuif {
  const [s, c] = [Math.sin(draai), Math.cos(draai)];
  return (plek) => {
    const [dx, dz] = [plek.x - oud.x, plek.z - oud.z];
    const na = { ...plek, x: nieuw.x + dx * c - dz * s, y: nieuw.y + plek.y - oud.y, z: nieuw.z + dx * s + dz * c };
    const { hoek } = plek as Partial<Stand>;
    return hoek === undefined ? na : { ...na, hoek: hoek + draai };
  };
}
