import { band, laagdoor, maakGolf, maakToeval, opPiek, sinus, witteRuis, zacht, type Golf } from '../dsp';
import { rond, slag } from '../winkel';

/** Terras: een paar tikken van glas, een kopje op een schotel of een lepeltje. */
export function servies(rate: number, zaad: number): Golf {
  const toeval = maakToeval(630 + zaad);
  const ruis = witteRuis(toeval);
  const tik = band(3400, rate, 1.5);
  const slagen = Array.from({ length: 2 + Math.floor(toeval() * 4) }, (_, nr) => ({
    begin: 0.02 + nr * 0.19 * rond(toeval, 0.6), hz: 1500 + toeval() * 2300, uit: 0.03 + toeval() * 0.12, hard: 0.3 + toeval() * 0.7,
  }));
  return opPiek(maakGolf(1.5, rate, (t) => slagen.reduce((som, { begin, hz, uit, hard }) => {
    const u = t - begin;
    return u < 0 ? som : som + (sinus(hz, u) + 0.45 * sinus(hz * 2.32, u) * Math.exp(-u / 0.02)) * slag(u, uit) * hard;
  }, 0) * 0.5 + tik(ruis()) * slagen.reduce((som, { begin, hard }) => som + slag(t - begin, 0.005) * hard, 0)), rate, 0.36);
}

/** Duif die koert: "roe-koe, koe", laag en rollend. */
export function koeren(rate: number, zaad: number): Golf {
  const toeval = maakToeval(640 + zaad);
  const toon = 390 * rond(toeval, 0.1);
  const tempo = rond(toeval, 0.12);
  const halen = [[0, 0.3, 0.9], [0.36, 0.55, 1.12], [1.02, 0.4, 0.96]] as const;
  const borst = laagdoor(1100, rate);
  let fase = 0;
  return opPiek(maakGolf(1.6 * tempo, rate, (t) => {
    const nu = t / tempo;
    const haal = halen.find(([begin, duur]) => nu >= begin && nu < begin + duur);
    if (!haal) return borst(0);
    const [begin, duur, hoog] = haal;
    const deel = (nu - begin) / duur;
    fase += (toon * hoog * (1 + 0.1 * Math.sin(Math.PI * deel))) / rate;
    const keel = Math.sin(2 * Math.PI * fase) + 0.3 * Math.sin(4 * Math.PI * fase) + 0.1 * Math.sin(6 * Math.PI * fase);
    return borst(keel) * (0.7 + 0.3 * sinus(26, t)) * zacht(0, 0.2, deel) * zacht(1, 0.65, deel);
  }), rate, 0.34);
}

/** Duiven vliegen op: klapperende vleugels, steeds verder uit elkaar. */
export function opvliegen(rate: number, zaad: number): Golf {
  const toeval = maakToeval(650 + zaad);
  const ruis = witteRuis(toeval);
  const [veer, lucht] = [band(1500 * rond(toeval), rate, 0.9), band(480, rate, 0.8)];
  const vogels = Array.from({ length: 3 }, () => ({ begin: toeval() * 0.25, tempo: 8.5 + toeval() * 3, hard: 0.5 + toeval() * 0.5 }));
  return opPiek(maakGolf(1.7, rate, (t) => {
    const wit = ruis();
    const klap = vogels.reduce((som, { begin, tempo, hard }) =>
      (t < begin ? som : som + Math.exp(-(((t - begin) * tempo) % 1) * 5) * hard), 0);
    return (veer(wit) + lucht(wit) * 0.9) * klap * Math.exp(-t / 0.6) * zacht(1.7, 1.2, t);
  }), rate, 0.38);
}
