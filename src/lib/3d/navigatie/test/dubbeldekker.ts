import { dichtstOpLijn, maakPadzoeker, middenVanTrein, padLengte, type Punt } from '../../spoor/spoorpad';
import { maakLoopdeel, wereldstelsel } from '../../trein/loopvlakken';
import { proefdeel } from '../../trein/plan/proeftrein';
import { Spoorbocht } from '../../trein/vorm/spoorbocht';
import { laadStation } from './hulp';

/** Zet een echte dubbeldekker langs het perron van Delft, op het spoor dat het dichtst bij `plek` ligt. */
export function zetTrein(open: () => boolean, soort = 'virm_4') {
  const { plan, romp } = proefdeel(soort);
  const indeling = { vloeren: plan.vloeren, deuren: plan.deuren, stoelen: plan.stoelen, bakken: plan.prullenbakken };
  const delft = laadStation('delft');
  const { plek } = delft.perrons[0]!;
  const afstand = (spoor: readonly Punt[]) => dichtstOpLijn(spoor, [plek.x, plek.z]).afstand;
  const punten = delft.station.treinsporen.filter((spoor) => padLengte(spoor) > plan.lengte).sort((a, b) => afstand(a) - afstand(b))[0]!;
  const pad = { punten, lengte: padLengte(punten), stop: 0 };
  pad.stop = Array.from({ length: Math.floor(pad.lengte) }, (_, i) => i)
    .map((i) => ({ i, ver: Math.hypot(maakPadzoeker(punten)(i).x - plek.x, maakPadzoeker(punten)(i).z - plek.z) }))
    .sort((a, b) => a.ver - b.ver)[0]!.i;
  const midden = middenVanTrein(pad, plan.lengte);
  const bocht = new Spoorbocht(plan.lengte);
  bocht.leg((meter) => maakPadzoeker(punten)(midden - plan.lengte / 2 + meter), delft.station.railhoogte);
  const kant = bocht.naarTrein(plek).opzij > 0 ? 1 : -1;
  const trein = maakLoopdeel(wereldstelsel(bocht), indeling, { kant, naam: 'trein', open });
  return { ...delft, plek, trein, bocht, plan, romp };
}
