import type { Geluid } from '@/lib/3d/geluid/maakGeluid';
import { afstandTot, dichtstbij } from '@/lib/3d/geluid/mix/plaatsing';
import type { Kortsoort } from '@/lib/3d/geluid/typen';
import type { Plaats } from '@/lib/3d/wereld/typen';

/** Wat er met een tram of metro gebeurt. */
export type Railklank = 'tramdeur' | 'trambel' | 'wissel' | 'metrodeur' | 'metrowind';

export interface Railvoertuig {
  plek: Plaats;
  /** Meters per seconde. */
  snelheid: number;
  /** Rijdt hij door een krappe bocht? Dan zingen de wielen. */
  inBocht?: boolean;
  /** Zit jij erin? Dan klinkt hij om je heen. */
  binnen?: boolean;
}

/** Midden van het water, als een lijn van punten. */
export type Waterlijn = readonly Plaats[];

/** Zo ver moet je lopen voordat we opnieuw kijken waar het water het dichtst bij is. */
const OPNIEUW_M = 0.5;
const BOCHT_MS = 1.5;

/** Een gracht is lang: je hoort het stuk dat het dichtst bij je is. */
function maakDichtstbij(lijnen: readonly Waterlijn[], ik: () => Plaats) {
  let vorige: { ik: Plaats; plek: Plaats } | null = null;
  return (): Plaats => {
    const { x, y, z } = ik();
    if (vorige && Math.hypot(x - vorige.ik.x, z - vorige.ik.z) < OPNIEUW_M) return vorige.plek;
    const oor = { plek: { x, y, z }, hoek: 0 };
    let [beste, afstand]: [Plaats, number] = [{ x, y: y - 1000, z }, Infinity];
    for (const lijn of lijnen) {
      lijn.forEach((punt, i) => {
        const bij = dichtstbij(oor, punt, lijn[i + 1] ?? punt);
        const ver = afstandTot(oor, bij);
        if (ver < afstand) [beste, afstand] = [bij, ver];
      });
    }
    vorige = { ik: oor.plek, plek: beste };
    return beste;
  };
}

/** Trams, metro's en grachten. Elke `volg` en `voeg` geeft terug hoe je het weghaalt. */
export function maakSpoorEnWater(geluid: Pick<Geluid, 'speel' | 'voegToe'>, ik: () => Plaats) {
  const volg = (soort: 'tram' | 'metro') => (wie: string | number, stand: () => Railvoertuig) => {
    const deel = (binnen: boolean) => {
      const [zone, volume] = [binnen ? 'trein' : 'station', () => Number((stand().binnen ?? false) === binnen)] as const;
      const plek = () => stand().plek;
      const zingt = () => Number(stand().inBocht && stand().snelheid > BOCHT_MS);
      return [
        geluid.voegToe({ soort, wie, zone, plek, volume, sterkte: () => stand().snelheid }),
        geluid.voegToe({ soort: 'boogpiep', wie, zone, plek, volume, sterkte: zingt }),
      ];
    };
    const weg = [...deel(false), ...deel(true)];
    return () => weg.forEach((stop) => stop());
  };
  return {
    volgTram: volg('tram'),
    volgMetro: volg('metro'),
    rails: (wat: Railklank, plek: Plaats, binnen = false) => geluid.speel(wat satisfies Kortsoort, plek, binnen ? 'trein' : 'station'),
    /** Kabbelend water langs de hele gracht, met eenden als je zegt waar die zwemmen. */
    voegGrachtToe(lijnen: readonly Waterlijn[], eenden: readonly Plaats[] = []) {
      const weg = [
        geluid.voegToe({ soort: 'gracht', plek: maakDichtstbij(lijnen, ik), sterkte: 1 }),
        ...eenden.map((plek) => geluid.voegToe({ soort: 'eenden', plek, sterkte: 1 })),
      ];
      return () => weg.forEach((stop) => stop());
    },
    /** Een eend landt op het water. */
    eendLandt: (plek: Plaats) => geluid.speel('plons', plek),
  };
}
