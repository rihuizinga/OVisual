import type { Bouwplaats } from '../../basis/bouwplaats';
import { rechthoek } from '../../basis/stelsel';
import { doos, type Drie, type Verf } from '../../basis/vormen';
import type { Identiteit } from '../../identiteit';
import { licht } from '../../onderdelen/verven';
import { hangGevelnaam } from '../hal/gevel';
import type { Kopgebouw } from './gebouw';
import { zetGlaswand } from './wanden';

const DIK_M = 0.2;
/** Afstand tussen de lichtlijnen in het lage plafond. */
const LICHT_M = 5;

/**
 * De lage hal onder het kantoor aan de stadskant: dichte zijwanden, een wit plafond met lichtlijnen en een glazen pui met de deuren naar
 * het plein. Dat het gebouw er staat en winkels heeft komt uit de BAG; de hoogte en de afwerking zijn geschat.
 */
export function* bouwVoorhuis(
  plaats: Bouwplaats, { u: [glas], voorhuis }: Kopgebouw, deuren: readonly (readonly [number, number])[], { lamp, staal, naam }: Identiteit,
) {
  const { v: [van, tot], u, hoog } = voorhuis;
  const [breed, diep, midden]: Drie = [tot - van, glas - u, (u + glas) / 2];
  const wit: Verf = { kleur: '#e6e6e2', ruw: 0.8 };
  plaats.laag = 'boven';
  plaats.lak(doos([breed, DIK_M, diep], [(van + tot) / 2, hoog, midden], wit));
  for (const v of [van, tot]) {
    plaats.lak(doos([DIK_M, hoog, diep], [v, 0, midden], wit));
    plaats.hindernis(rechthoek(v - DIK_M / 2, u, v + DIK_M / 2, glas), 0, hoog);
  }
  const lijnen = Math.floor(diep / LICHT_M);
  for (let i = 0; i < lijnen; i++) {
    plaats.lak(doos([breed - 2, 0.03, 0.14], [(van + tot) / 2, hoog - 0.03, u + (diep * (i + 0.5)) / lijnen], licht(lamp, 1)));
  }
  yield* zetGlaswand(plaats, { graden: 0, lang: [van, tot], op: (m) => [m, u], deuren, onder: 0 }, hoog, staal);
  if (!naam) return;
  hangGevelnaam(plaats, {
    laag: 'boven', v: (van + tot) / 2, u: u - 0.2, y: 0, graden: 0, breed: 0, diep: 0, hoog: 0, vloer: '',
  }, naam, () => hoog + 2.4);
}
