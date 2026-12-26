import type { Winkelsoort } from '../../winkel/indeling/typen';
import { bouwWinkel, type Winkelopties } from '../../winkel/bouwWinkel';
import { plaatsWinkel } from '../../winkel/plaatsWinkel';
import type { Bouwplaats } from '../basis/bouwplaats';
import { maakToeval } from '../basis/tekenvel';
import type { Pandmaat, Winkelpand } from './pand';
import type { Inrichting, Zaak } from './zaak';

/** Wat de wereld over de speler weet en de winkels nodig hebben. Zonder dit kun je kijken en pakken, maar komt niets in je tas. */
export type Winkelregels = Pick<Winkelopties, 'bijGekocht' | 'tasruimte' | 'bijKlank' | 'bijMelding'> & {
  afval?: Parameters<typeof plaatsWinkel>[3];
};

export type GeplaatsteWinkel = ReturnType<typeof plaatsWinkel>;

/** Zaken die van binnen echt werken; voor de rest zetten we zelf herkenbare spullen neer. */
export const WERKENDE_WINKEL: Partial<Record<Inrichting, Winkelsoort>> = {
  supermarkt: 'supermarkt',
  kiosk: 'kiosk',
  koffie: 'koffie',
  automatiek: 'snacks',
  winkel: 'winkel',
};

/** Net boven de halvloer die eronder doorloopt; dat verschil voel en zie je niet. */
const OP_DE_VLOER = 0.032;
/** Ruimte voor de stijlen aan weerszijden. */
const STIJL_M = 0.16;

/** Zet een werkende winkel achter de pui. Gesloten kun je er niet in. */
export function zetWinkelIn(
  plaats: Bouwplaats,
  pand: Winkelpand,
  { op }: Pandmaat,
  zaak: Zaak,
  { soort, id, open }: { soort: Winkelsoort; id: string; open: () => boolean },
): GeplaatsteWinkel {
  const { afval, ...regels } = plaats.winkelregels;
  const { breed, diep, hoog, y, graden } = pand;
  const toeval = maakToeval(1 + Math.round((pand.v + 100) * 100 + pand.u * 7));
  const gebouwd = bouwWinkel({ ...regels, breed: breed - STIJL_M, diep, hoog, soort, naam: zaak.naam, tint: zaak.vlak, toeval });
  const [x, z] = plaats.stelsel.naarWereld(...op(0, 0));
  const hoek = plaats.stelsel.hoek(((graden + 180) * Math.PI) / 180);
  const winkel = plaatsWinkel(gebouwd, { x, y: y + OP_DE_VLOER, z, hoek }, id, afval);
  plaats.vloeren.push(...winkel.vloeren.map((vloer) => ({ ...vloer, open: () => open() && (vloer.open?.() ?? true) })));
  plaats.hindernissen.push(...winkel.hindernissen);
  plaats.zitplekken.push(...winkel.zitplekken);
  plaats.bedienbaar.push(...winkel.bedienbaar);
  plaats.bakken.push(...winkel.bakken);
  return winkel;
}
