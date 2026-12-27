import { expect, it } from 'vitest';
import { maakLoopdeel, PERRON_HOOGTE, TREINSTELSEL } from '../../trein/loopvlakken';
import { proefdeel } from '../../trein/plan/proeftrein';
import { maakCellen } from '../cellen';
import { maakLooppunten, type Looppunt } from '../looppunten';
import { maakRolstoel } from '../rolstoel/rolstoel';
import { maakStaan } from '../staan';
import { maakVloergraaf, zoekVooruit } from '../vloergraaf';
import { voltooi } from '../werk';
import { maakRoutezoeker } from '../zoekRoute';
import { vierkant, vloer } from './hulp';

it('kent een trein al van binnen voor de eerste reiziger instapt', () => {
  const { plan } = proefdeel('sng_3');
  const indeling = { vloeren: plan.vloeren, deuren: plan.deuren, stoelen: plan.stoelen, bakken: plan.prullenbakken };
  const trein = maakLoopdeel(TREINSTELSEL, indeling, { kant: 1, naam: 'trein', open: () => true });
  const cellen = maakCellen<Looppunt>();
  cellen.voegVloerToe(vloer('perron', 'perron', vierkant(-5, 1.62, plan.lengte + 5, 6), PERRON_HOOGTE), false);
  for (const deel of trein.vloeren) cellen.voegVloerToe(deel, true);
  for (const hindernis of trein.hindernissen) cellen.voegHindernisToe(hindernis);
  const staan = maakStaan(cellen);
  const punten = maakLooppunten(cellen, staan);
  voltooi(zoekVooruit(cellen, punten, () => 0));
  // Vanaf hier telt elke stap in de trein die nog gemeten moet worden.
  let gemeten = 0;
  const kan: typeof punten.kan = (punt, buur) => {
    if (buur.kan === null && punt.deel.inTrein) gemeten++;
    return punten.kan(punt, buur);
  };
  const teller = { ...punten, kan };
  const zoek = maakRoutezoeker(teller, maakVloergraaf(cellen, teller), maakRolstoel(cellen, staan), () => {});
  const van = { x: 20, y: PERRON_HOOGTE, z: 4 };
  for (const { gang } of trein.zitplekken) expect(voltooi(zoek(van, gang, {}, 'direct'))).not.toBeNull();
  expect(gemeten).toBe(0);
});
