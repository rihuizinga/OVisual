import type { Hindernis, Navigatie, Vloer } from '../wereld/typen';
import { maakCellen } from './cellen';
import { maakLooppunten, type Looppunt } from './looppunten';
import { maakStaan } from './staan';
import { maakStap } from './stap';
import { maakVloergraaf } from './vloergraaf';
import { maakRoutezoeker } from './zoekRoute';

/**
 * Eén navigatie voor de speler en alle reizigers. Lopen kan alleen op een vloer; sporen zijn geen vloer,
 * dus daar komt niemand. Alles is in wereldhoogte, zie `docs/wereld.md`.
 */
export function maakNavigatie(deel: { vloeren: readonly Vloer[]; hindernissen?: readonly Hindernis[] } = { vloeren: [] }): Navigatie {
  const cellen = maakCellen<Looppunt>();
  const staan = maakStaan(cellen);
  const punten = maakLooppunten(cellen, staan);
  const voegToe: Navigatie['voegToe'] = ({ vloeren, hindernissen = [] }) => {
    const weghalen = [...vloeren.map(cellen.voegVloerToe), ...hindernissen.map(cellen.voegHindernisToe)];
    return () => {
      for (const haalWeg of weghalen.splice(0)) haalWeg();
    };
  };
  voegToe(deel);
  return {
    voegToe,
    vloerBij: ({ x, y, z }) => staan.ondergrond(x, z, y)?.deel.vloer ?? null,
    stap: maakStap(staan),
    route: maakRoutezoeker(punten, maakVloergraaf(cellen, punten)),
  };
}
