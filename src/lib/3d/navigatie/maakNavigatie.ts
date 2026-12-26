import type { Loopwensen, Navigatie, Plaats } from '../wereld/typen';
import { maakCellen } from './cellen';
import { maakLooppunten, type Looppunt } from './looppunten';
import { maakStaan } from './staan';
import { maakStap } from './stap';
import { maakVloergraaf } from './vloergraaf';
import { maakWerkrij, voltooi } from './werk';
import { maakRoutezoeker } from './zoekRoute';

export interface RustigeNavigatie extends Navigatie {
  /** Zelfde als `route`, maar verdeeld over beelden. Roep dan wel elk beeld `werk` aan. */
  vraagRoute: (van: Plaats, naar: Plaats, wensen?: Loopwensen) => Promise<Plaats[] | null>;
  /** Zoekt hoogstens ongeveer `ms` milliseconden verder aan de gevraagde routes. */
  werk: (ms: number) => void;
}

/**
 * Eén navigatie voor de speler en alle reizigers. Lopen kan alleen op een vloer; sporen zijn geen vloer,
 * dus daar komt niemand. Alles is in wereldhoogte, zie `docs/wereld.md`.
 */
export function maakNavigatie(deel: Parameters<Navigatie['voegToe']>[0] = { vloeren: [] }): RustigeNavigatie {
  const cellen = maakCellen<Looppunt>();
  const staan = maakStaan(cellen);
  const punten = maakLooppunten(cellen, staan);
  const zoek = maakRoutezoeker(punten, maakVloergraaf(cellen, punten));
  let versie = 0;
  const rij = maakWerkrij<Plaats[] | null>(() => versie);
  const voegToe: Navigatie['voegToe'] = ({ vloeren, hindernissen = [] }) => {
    versie++;
    const inTrein = vloeren.some(({ soort }) => soort === 'trein');
    const weghalen = [...vloeren.map((vloer) => cellen.voegVloerToe(vloer, inTrein)), ...hindernissen.map(cellen.voegHindernisToe)];
    return () => {
      versie++;
      for (const haalWeg of weghalen.splice(0)) haalWeg();
    };
  };
  voegToe(deel);
  return {
    voegToe,
    vloerBij: ({ x, y, z }) => staan.ondergrond(x, z, y)?.deel.vloer ?? null,
    stap: maakStap(staan),
    route: (van, naar, wensen = {}) => voltooi(zoek(van, naar, wensen, 'direct')),
    vraagRoute: (van, naar, wensen = {}) => rij.vraag(() => zoek(van, naar, wensen, 'rustig')),
    werk: rij.werk,
  };
}
