import type { PadPlek } from '../../spoor/spoorpad';
import type { Plaats } from '../../wereld/typen';
import type { Stelsel } from '../loopvlakken';
import type { Treinwereld } from '../treinwereld';

/** Zo ver kijken we vooruit en achteruit voor de richting; zo draait het beeld rustig, ook als de lijn uit rechte stukjes bestaat. */
const ROND_M = 12;

/** Plek op de baan met een rustige richting. */
export function richtingBij(plekOp: (langs: number) => PadPlek, langs: number): PadPlek {
  const [voor, achter, { x, z }] = [plekOp(langs + ROND_M), plekOp(langs - ROND_M), plekOp(langs)];
  const [dx, dz] = [voor.x - achter.x, voor.z - achter.z];
  const lang = Math.hypot(dx, dz) || 1;
  return { x, z, dx: dx / lang, dz: dz / lang };
}

export interface Rechtstelsel extends Stelsel {
  /** Van de neus naar achter. */
  richting: { dx: number; dz: number };
}

/** De trein als rechte, stilstaande doos: `langs` meter achter de neus klopt hij precies met hoe de trein er nu bij ligt. */
export function recht({ x, y, z }: Plaats, trein: Pick<Treinwereld, 'naarTrein' | 'hoekInWereld'>, langs: number): Rechtstelsel {
  const { opzij } = trein.naarTrein({ x, y, z });
  // Hoek 0 in de trein is naar links; een kwartslag verder kijk je naar achter.
  const hoek = trein.hoekInWereld(langs, Math.PI / 2);
  const [dx, dz] = [Math.sin(hoek), -Math.cos(hoek)];
  const [x0, z0] = [x + dz * opzij, z - dx * opzij];
  return {
    richting: { dx, dz },
    spoorhoogte: y,
    naar: (l, o, hoogte) => ({ x: x0 + dx * (l - langs) - dz * o, y: y + hoogte, z: z0 + dz * (l - langs) + dx * o }),
    terug: (px, pz) => ({ langs: langs + (px - x0) * dx + (pz - z0) * dz, opzij: (pz - z0) * dx - (px - x0) * dz }),
    hoek: (_, [vooruit, zij]) => Math.atan2(dx * vooruit - dz * zij, -(dz * vooruit + dx * zij)),
  };
}

/**
 * Hoe de baan moet liggen zodat `plek` precies onder dit punt van de stilstaande trein komt: eerst draaien (als `rotation.y`), dan
 * schuiven. `om` rekent een plek op de baan om, met de richting van de neus naar achter.
 */
export function schuifOnder(plek: PadPlek, { naar, richting }: Rechtstelsel, langs: number) {
  const doel = naar(langs, 0, 0);
  // De baan loopt met de trein mee, de trein telt van voor naar achter.
  const [ax, az] = [-plek.dx, -plek.dz];
  const [c, s] = [ax * richting.dx + az * richting.dz, ax * richting.dz - az * richting.dx];
  const [x, z] = [doel.x - (c * plek.x - s * plek.z), doel.z - (s * plek.x + c * plek.z)];
  return {
    draai: -Math.atan2(s, c), x, z,
    om: (punt: PadPlek): PadPlek => ({
      x: x + c * punt.x - s * punt.z, z: z + s * punt.x + c * punt.z,
      dx: -(c * punt.dx - s * punt.dz), dz: -(s * punt.dx + c * punt.dz),
    }),
  };
}
