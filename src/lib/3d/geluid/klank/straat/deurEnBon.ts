import { band, laagdoor, maakGolf, maakLus, maakToeval, opPiek, opSterkte, rozeRuis, sinus, witteRuis, zacht, type Golf } from '../dsp';
import { rond } from '../winkel';

/** Draaideur: lucht die zoeft, borstels over de vloer en een zachte aandrijving. Per vleugel zwelt het even aan. */
export function draaideur(rate: number): Golf {
  const toeval = maakToeval(660);
  const [roze, wit] = [rozeRuis(toeval), witteRuis(toeval)];
  const [zoef, borstel, haren] = [laagdoor(420, rate), band(2300, rate, 0.8), laagdoor(4200, rate)];
  return opSterkte(maakLus(maakGolf(5.4, rate, (t) => {
    const vleugel = 0.7 + 0.3 * sinus(0.6, t);
    return zoef(roze()) * 1.1 * vleugel + haren(borstel(wit())) * 0.22 * (0.8 + 0.2 * sinus(1.8, t)) + sinus(118, t) * 0.03;
  }), rate, 0.4), 0.07);
}

/** Zo lang schuift het papier; daarna scheurt iemand het af. */
const PAPIER_S = 0.95;

/** Bonnetje: de printer zoemt regel voor regel, en dan scheurt het papier. */
export function bonnetje(rate: number, zaad: number): Golf {
  const toeval = maakToeval(670 + zaad);
  const ruis = witteRuis(toeval);
  const [druk, papier, scheur] = [band(1450 * rond(toeval), rate, 1.6), band(3600, rate, 0.8), band(4300 * rond(toeval), rate, 0.7)];
  const begin = PAPIER_S + 0.25 * rond(toeval, 0.3);
  return opPiek(maakGolf(1.7, rate, (t) => {
    const [wit, u] = [ruis(), t - begin];
    const regel = zacht(0, 0.2, (t * 13) % 1) * zacht(1, 0.7, (t * 13) % 1) * zacht(PAPIER_S, PAPIER_S - 0.05, t);
    const vezels = 0.6 + 0.4 * sinus(90, t);
    return (druk(wit) * 0.7 + sinus(310, t) * 0.08 + papier(wit) * 0.2) * regel
      + (u > 0 ? scheur(wit) * zacht(0, 0.16, u) * zacht(0.24, 0.18, u) * vezels * 1.5 : 0);
  }), rate, 0.36);
}

/** Scanner bij het uitgangspoortje: twee korte tonen, lager dan die van de kassa. */
export function bonscan(rate: number): Golf {
  const toon = (hz: number, u: number) => (sinus(hz, u) + 0.15 * sinus(hz * 2, u)) * zacht(0, 0.005, u) * zacht(0.08, 0.055, u);
  return opPiek(maakGolf(0.2, rate, (t) => toon(1174.66, t) + toon(1567.98, t - 0.1)), rate, 0.34);
}
