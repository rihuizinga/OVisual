import { maakNavigatie, type RustigeNavigatie } from '../../navigatie';
import type { Plaats, Vloer } from '../../wereld/typen';
import type { Treinwereld } from '../treinwereld';
import { inTrein } from './binnen';

/** Wat we van een trein aan het perron moeten weten. */
export interface Treinstand {
  fase: string;
  trein: Pick<Treinwereld, 'lokaal' | 'lengte' | 'naarTrein' | 'naarWereld'> & { deuren: { dicht: boolean } };
}

/** Staan er deuren open, dan ligt de vloer van de trein vast aan het perron en hoeft hier niets. */
const ligtVast = ({ fase, trein }: Treinstand) => fase === 'staat' && !trein.deuren.dicht;

/** Rekent alles om naar meters in de trein, waar de vloer stilligt, en het antwoord weer terug. */
function binnenIn(trein: Treinstand['trein']) {
  const { vloeren, hindernissen } = trein.lokaal;
  const vast = maakNavigatie({ vloeren, hindernissen });
  const erin = (plek: Plaats): Plaats => {
    const { langs, hoogte, opzij } = trein.naarTrein(plek);
    return { x: langs, y: hoogte, z: opzij };
  };
  const eruit = ({ x, y, z }: Plaats): Plaats => trein.naarWereld({ langs: x, hoogte: y, opzij: z });
  const inWereld = (vloer: Vloer): Vloer => ({
    ...vloer,
    vlak: vloer.vlak.map(([x, z]) => {
      const plek = eruit({ x, y: 0, z });
      return [plek.x, plek.z] as const;
    }),
    hoogte(x, z) {
      const { langs, opzij } = trein.naarTrein({ x, y: 0, z });
      return eruit({ x: langs, y: vloer.hoogte(langs, opzij), z: opzij }).y;
    },
  });
  return { vast, erin, eruit, inWereld };
}

/**
 * De navigatie van het station, ook als je in een trein zit die rijdt of waarvan de deuren dicht zijn. Zonder dit is er dan geen vloer: je
 * staat vast en geen stoel is te bereiken. `mijn` is de trein waar je in bent, of null.
 */
export function metTreinvloer(navigatie: RustigeNavigatie, mijn: () => Treinstand | null): RustigeNavigatie {
  let [van, deel]: [Treinstand['trein']['lokaal'] | null, ReturnType<typeof binnenIn> | null] = [null, null];

  /** De vloer in deze trein, in zijn eigen meters. Keert de trein, dan krijgt hij een nieuwe. */
  function vloerIn(trein: Treinstand['trein']) {
    if (van !== trein.lokaal) [van, deel] = [trein.lokaal, null];
    return (deel ??= binnenIn(trein));
  }

  /** De plek binnen mijn trein, of null als het station zelf het antwoord weet. */
  function binnen(plek: Plaats) {
    const eigen = mijn();
    if (!eigen) [van, deel] = [null, null];
    if (!eigen || ligtVast(eigen)) return null;
    if (!inTrein(eigen.trein, plek)) return null;
    const binnenin = vloerIn(eigen.trein);
    return { ...binnenin, plek: binnenin.erin(plek) };
  }

  const route: RustigeNavigatie['route'] = (begin, eind, wensen) => {
    const hier = binnen(begin);
    if (!hier) return navigatie.route(begin, eind, wensen);
    // Naar buiten is er geen vloer, dus uit een rijdende trein is er geen weg.
    return hier.vast.route(hier.plek, hier.erin(eind), wensen)?.map(hier.eruit) ?? null;
  };

  return {
    ...navigatie,
    route,
    vraagRoute: (begin, eind, wensen) =>
      (binnen(begin) ? Promise.resolve(route(begin, eind, wensen)) : navigatie.vraagRoute(begin, eind, wensen)),
    vloerBij(plek) {
      const hier = binnen(plek);
      const vloer = hier && hier.vast.vloerBij(hier.plek);
      return hier ? vloer && hier.inWereld(vloer) : navigatie.vloerBij(plek);
    },
    stap(plek, dx, dz, straal) {
      const hier = binnen(plek);
      if (!hier) return navigatie.stap(plek, dx, dz, straal);
      const doel = hier.erin({ x: plek.x + dx, y: plek.y, z: plek.z + dz });
      return hier.eruit(hier.vast.stap(hier.plek, doel.x - hier.plek.x, doel.z - hier.plek.z, straal));
    },
    botst(plek, straal) {
      const hier = binnen(plek);
      return hier ? hier.vast.botst(hier.plek, straal) : navigatie.botst(plek, straal);
    },
    /** Zoekt zolang je in een trein bent alvast uit hoe je erin loopt. Dan is je eerste tik na het sluiten van de deuren ook snel. */
    werk(ms) {
      const eigen = mijn();
      (eigen ? vloerIn(eigen.trein).vast : navigatie).werk(ms);
    },
    trapBij: (plek) => (binnen(plek) ? null : navigatie.trapBij(plek)),
  };
}
