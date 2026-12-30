import type { Loopwensen, Navigatie, Plaats } from '../wereld/typen';
import { maakCellen } from './cellen';
import { maakLooppunten, type Looppunt } from './looppunten';
import { maakRolstoel } from './rolstoel/rolstoel';
import { maakStaan } from './staan';
import { maakStap } from './stap';
import { maakTreden, type Traptreden } from './treden';
import { maakVloergraaf, zoekVooruit } from './vloergraaf';
import { maakWerkrij, voltooi, type Wereldstand } from './werk';
import { eerstOpStraat } from './vloeren/overGrond';
import { maakRoutezoeker } from './zoekRoute';

export interface RustigeNavigatie extends Navigatie {
  /** Zelfde als `route`, maar verdeeld over beelden. Roep dan wel elk beeld `werk` aan. */
  vraagRoute: (van: Plaats, naar: Plaats, wensen?: Loopwensen) => Promise<Plaats[] | null>;
  /** Zoekt ongeveer `ms` milliseconden verder aan de gevraagde routes; komen de beelden traag, dan iets langer per beeld. */
  werk: (ms: number) => void;
  /**
   * Hoeveel routes niet lukten terwijl er een dicht poortje in de weg stond en `metKaart` niet was meegegeven.
   * Hoort in een proef 0 te zijn: anders is iemand zijn kaart vergeten.
   */
  zonderKaart: () => number;
  /** Staat er op deze plek iets in de weg, zoals een paal of een muur? */
  botst: (plek: Plaats, straal: number) => boolean;
  /** De treden onder je voeten, ook vlak voor en na een trap; null als er geen trap met bekende treden is. */
  trapBij: (plek: Plaats) => Traptreden | null;
}

/**
 * Eén navigatie voor de speler en alle reizigers. Lopen kan alleen op een vloer; sporen zijn geen vloer,
 * dus daar komt niemand. Alles is in wereldhoogte, zie `docs/wereld.md`.
 * `ookBinnen`: zoek in rustige momenten ook hallen en treinen uit. `tussendoor`: hoort tijdens `route` steeds dat we nog bezig zijn.
 */
export function maakNavigatie(
  deel: Parameters<Navigatie['voegToe']>[0] = { vloeren: [] },
  { ookBinnen = true, tussendoor }: { ookBinnen?: boolean; tussendoor?: () => void } = {},
): RustigeNavigatie {
  const cellen = maakCellen<Looppunt>();
  const staan = maakStaan(cellen);
  const treden = maakTreden(staan);
  const punten = maakLooppunten(cellen, staan);
  let vergeten = 0;
  const graaf = maakVloergraaf(cellen, punten);
  const zoek = eerstOpStraat(punten, maakRoutezoeker(punten, graaf, maakRolstoel(cellen, staan), () => void vergeten++));
  const stand: Wereldstand = { anders: 0, erbij: 0 };
  const rij = maakWerkrij<Plaats[]>(stand, () => zoekVooruit(cellen, punten, graaf.stukVan, ookBinnen));
  const voegToe: Navigatie['voegToe'] = ({ vloeren, hindernissen = [] }) => {
    const alleenStraat = hindernissen.length === 0 && vloeren.every(({ soort, open }) => soort === 'straat' && !open);
    stand[alleenStraat ? 'erbij' : 'anders']++;
    const inTrein = vloeren.some(({ soort }) => soort === 'trein');
    const weghalen = cellen.bundel(() => [
      ...vloeren.map((vloer) => cellen.voegVloerToe(vloer, inTrein)),
      ...hindernissen.map(cellen.voegHindernisToe),
      treden.voegToe(vloeren),
    ]);
    return () => {
      stand.anders++;
      cellen.bundel(() => weghalen.splice(0).forEach((haalWeg) => haalWeg()));
    };
  };
  voegToe(deel);
  return {
    voegToe,
    vloerBij: ({ x, y, z }) => staan.ondergrond(x, z, y)?.deel.vloer ?? null,
    deurBij: staan.deurBij,
    stap: maakStap(staan),
    route: (van, naar, wensen = {}) => voltooi(zoek(van, naar, wensen, 'direct'), tussendoor),
    vraagRoute: (van, naar, wensen = {}) => rij.vraag(() => zoek(van, naar, wensen, 'rustig')),
    werk: rij.werk,
    zonderKaart: () => vergeten,
    botst: staan.botst,
    trapBij: treden.trapBij,
  };
}
