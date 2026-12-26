import { band, hoogdoor, laagdoor, maakGolf, maakToeval, opPiek, sinus, witteRuis, zacht, type Golf } from './dsp';

/** Een stoot op het fluitje: ademruis en een toon die trilt doordat het balletje rondtolt. */
interface Stoot {
  van: number;
  tot: number;
  sterkte: number;
}
const STOTEN: Stoot[] = [{ van: 0, tot: 0.95, sterkte: 1 }, { van: 1.12, tot: 1.45, sterkte: 0.9 }];

/** Conducteursfluit: een lange en een korte stoot. Zelf bedacht, geen opname. */
export function fluitje(rate: number): Golf {
  const ruis = witteRuis(maakToeval(201));
  const adem = band(2900, rate, 2.2);
  let fase = 0;
  return opPiek(maakGolf(1.55, rate, (t) => {
    const stoot = STOTEN.find(({ van, tot }) => t >= van && t < tot);
    const lucht = adem(ruis());
    if (!stoot) return 0;
    const u = t - stoot.van;
    const bal = sinus(36 + 5 * zacht(0, 0.3, u), u);
    // De toon klimt bij het aanblazen en zakt als de adem op is.
    fase += (2960 + 110 * bal - 320 * zacht(0.05, 0, u) - 180 * zacht(stoot.tot - 0.07, stoot.tot, t)) / rate;
    const kracht = zacht(0, 0.03, u) * zacht(stoot.tot, stoot.tot - 0.06, t) * stoot.sterkte;
    const toon = Math.sin(2 * Math.PI * fase) + 0.12 * Math.sin(4 * Math.PI * fase);
    return (toon * (0.72 + 0.28 * bal) + lucht * 0.9) * kracht;
  }), rate, 0.45);
}

/** Eigen beltoon: vier houten tikjes, twee keer. */
export function telefoon(rate: number): Golf {
  const NOTEN = [659.26, 987.77, 783.99, 1174.66];
  return opPiek(maakGolf(2.6, rate, (t) => [0, 1.3].reduce((som, begin) => som + NOTEN.reduce((deel, hz, nr) => {
    const u = t - begin - nr * 0.15;
    return u < 0 ? deel : deel + (sinus(hz, u) + 0.25 * sinus(hz * 4, u) * Math.exp(-u / 0.02)) * Math.exp(-u / 0.11) * zacht(0, 0.004, u);
  }, 0), 0)), rate, 0.35);
}

/** Koffieapparaat: malen, pompen en een straaltje in de beker. */
export function koffie(rate: number, zaad = 0): Golf {
  const ruis = witteRuis(maakToeval(202 + zaad * 17));
  const [maal, pomp, straal] = [band(720, rate, 1.2), laagdoor(260, rate), band(1900, rate, 1)];
  return opPiek(maakGolf(5.2, rate, (t) => {
    const malen = zacht(0, 0.15, t) * zacht(1.7, 1.5, t);
    const pompen = zacht(1.9, 2.1, t) * zacht(4.6, 4.3, t);
    const lopen = zacht(2.3, 2.7, t) * zacht(5.1, 4.5, t);
    const wit = ruis();
    return maal(wit) * malen * (0.7 + 0.3 * sinus(47, t)) + (sinus(100, t) * 0.12 + pomp(wit) * 0.5) * pompen
      + straal(wit) * lopen * (0.3 + 0.1 * sinus(8, t) * sinus(1.7, t));
  }), rate, 0.35);
}

/** Lucht die uit de remmen of een deurslot ontsnapt. */
export function luchtstoot(rate: number, sec: number): Golf {
  const ruis = witteRuis(maakToeval(203));
  const [sis, laag] = [hoogdoor(900, rate), band(420, rate, 0.8)];
  const zachter = laagdoor(5200, rate);
  return opPiek(maakGolf(sec, rate, (t) =>
    (zachter(sis(ruis())) * 0.6 + laag(ruis()) * 0.5)
      * zacht(0, 0.025, t) * Math.exp((-t * 4.5) / sec) * zacht(sec, sec * 0.8, t)), rate, 0.35);
}
