import type { Punt } from '../../spoor/spoorpad';
import type { Bedienbaar, Hindernis, Plaats, Stand, Vloer } from '../../wereld/typen';
import type { Rijdbaar } from '../typen';
import type { Stalling } from './bouwStalling';

const BIJ_M = 3;

/** Rekent van een stalling naar de wereld en terug. Bij hoek 0 loop je naar het noorden naar binnen. */
export function maakVerplaatser({ x, y, z, hoek }: Stand) {
  const [sin, cos] = [Math.sin(hoek), Math.cos(hoek)];
  const naarWereld = (punt: Plaats): Plaats => ({
    x: x + punt.x * cos - punt.z * sin, y: y + punt.y, z: z + punt.x * sin + punt.z * cos,
  });
  return {
    naarWereld,
    naarBinnen(punt: Plaats): Plaats {
      const [dx, dz] = [punt.x - x, punt.z - z];
      return { x: dx * cos + dz * sin, y: punt.y - y, z: -dx * sin + dz * cos };
    },
    stand: (binnen: Stand): Stand => ({ ...naarWereld(binnen), hoek: binnen.hoek + hoek }),
  };
}

/** Zet een stalling ergens neer en geeft alles terug in wereldmaten. */
export function plaatsStalling(stalling: Stalling, plek: Stand) {
  const { naarWereld, naarBinnen, stand } = maakVerplaatser(plek);
  const vlak = (punten: readonly Punt[]) => punten.map(([x, z]): Punt => {
    const na = naarWereld({ x, y: 0, z });
    return [na.x, na.z];
  });
  stalling.groep.position.set(plek.x, plek.y, plek.z);
  stalling.groep.rotation.y = -plek.hoek;
  const rijdbaar: Rijdbaar = (punt) => {
    const grond = stalling.rijdbaar(naarBinnen(punt));
    return grond && { ...grond, hoogte: grond.hoogte + plek.y };
  };
  return {
    stalling,
    rijdbaar,
    naarWereld: stand,
    naarBinnen,
    vloeren: stalling.vloeren.map((vloer): Vloer => ({
      ...vloer, vlak: vlak(vloer.vlak), ...(vloer.gaten && { gaten: vloer.gaten.map(vlak) }),
      hoogte(x, z) {
        const binnen = naarBinnen({ x, y: 0, z });
        return plek.y + vloer.hoogte(binnen.x, binnen.z);
      },
      ...(vloer.trede && {
        trede(x: number, z: number) {
          const binnen = naarBinnen({ x, y: 0, z });
          const trede = vloer.trede!(binnen.x, binnen.z);
          return { ...trede, hoogte: plek.y + trede.hoogte };
        },
      }),
    })),
    hindernissen: stalling.hindernissen.map((deel): Hindernis => (
      { vlak: vlak(deel.vlak), van: deel.van + plek.y, tot: deel.tot + plek.y }
    )),
    bedienbaar: stalling.bedienbaar.map((ding): Bedienbaar => ({
      ...ding, plek: () => naarWereld(ding.plek()), ...(ding.sta && { sta: () => stand(ding.sta!()) }),
    })),
    /** Fietsen van anderen vlak bij jou, en of ze in een rek staan. */
    vanAnderen(ik: Plaats) {
      const { x, y, z } = naarBinnen(ik);
      if (Math.abs(y) > 2) return [];
      // Losse fietsen, zoals in de winkel, hebben geen rek; hun plek onthouden we dan zelf.
      const inRek = (id: string) => stalling.plekken.some((plek) => plek.id === id);
      return stalling.vanAnderen().filter(({ houding }) => Math.hypot(houding.x - x, houding.z - z) < BIJ_M)
        .map(({ id, type, kleur, houding }) => ({
          id, type, kleur, stand: stand({ x: houding.x, y: houding.y, z: houding.z, hoek: houding.hoek }),
          rek: !inRek(id) ? null : houding.y > 0.8 ? 'boven' as const : 'onder' as const,
        }));
    },
    ververs: (sec: number, ik: Plaats) => stalling.ververs(sec, naarBinnen(ik)),
  };
}

export type GeplaatsteStalling = ReturnType<typeof plaatsStalling>;
