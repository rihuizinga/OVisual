import { band, laagdoor, maakGolf, maakToeval, opPiek, sinus, witteRuis, zacht, type Golf, type Toeval } from './dsp';
import { rond, slag } from './winkel';

/** Geluid van mensen en een hond. Niemand is nagedaan: alles komt uit een berekende keel. */
type Klinker = readonly [f1: number, f2: number];
const [AH, EH, OH]: [Klinker, Klinker, Klinker] = [[780, 1250], [560, 1900], [480, 850]];

/** Een keel: een toon met boventonen door een mond die een klinker vormt, met wat adem erbij. */
function maakKeel(rate: number, toeval: Toeval, [f1, f2]: Klinker, adem = 0.12) {
  const [een, twee, dof] = [band(f1 * rond(toeval, 0.06), rate, 3.5), band(f2 * rond(toeval, 0.06), rate, 5), laagdoor(3600, rate)];
  const ruis = witteRuis(toeval);
  let fase = 0;
  return (hz: number) => {
    fase = (fase + hz / rate) % 1;
    const bron = (1 - 2 * fase) * 0.7 + ruis() * adem;
    return dof(een(bron) + twee(bron) * 0.75 + bron * 0.12);
  };
}

/** Lachen: een rij korte ha's die lager en zachter worden. */
export function lach(rate: number, zaad: number): Golf {
  const toeval = maakToeval(700 + zaad);
  const [aantal, pas] = [4 + Math.floor(toeval() * 4), 0.17 * rond(toeval, 0.12)];
  const toon = (zaad % 2 ? 175 : 290) * rond(toeval, 0.12);
  const keel = maakKeel(rate, toeval, zaad % 3 ? AH : EH, 0.4);
  return opPiek(maakGolf(aantal * pas + 0.12, rate, (t) => {
    const [nr, u] = [Math.floor(t / pas), (t % pas) / pas];
    if (nr >= aantal) return 0;
    return keel(toon * (1.25 - 0.07 * nr) * (1.08 - 0.2 * u)) * zacht(0, 0.18, u) * zacht(0.75, 0.35, u) * (1 - nr / (aantal + 2));
  }), rate, 0.34);
}

/** Hoesten: een of meer droge stoten. */
export function hoest(rate: number, zaad: number): Golf {
  const toeval = maakToeval(710 + zaad);
  const ruis = witteRuis(toeval);
  const [aantal, pas] = [1 + (zaad % 3), 0.34 * rond(toeval, 0.15)];
  const [borst, keel, lucht] = [band(420 * rond(toeval), rate, 1.4), band(1250 * rond(toeval), rate, 1.6), band(2700, rate, 0.9)];
  return opPiek(maakGolf(aantal * pas + 0.15, rate, (t) => {
    const nr = Math.min(aantal - 1, Math.floor(t / pas));
    const [u, wit] = [t - nr * pas, ruis()];
    return (borst(wit) * 2 + keel(wit) * 1.2) * slag(u, 0.05) * (1 - nr * 0.2) + lucht(wit) * slag(u - 0.02, 0.09) * 0.4;
  }), rate, 0.4);
}

/** Niezen: een hap lucht en dan los. */
export function nies(rate: number, zaad: number): Golf {
  const toeval = maakToeval(720 + zaad);
  const ruis = witteRuis(toeval);
  const keel = maakKeel(rate, toeval, AH, 0.5);
  const [sis, hap] = [band(3300 * rond(toeval), rate, 0.8), band(1500, rate, 1)];
  const [los, toon] = [0.5 * rond(toeval, 0.2), (zaad % 2 ? 160 : 270) * rond(toeval)];
  return opPiek(maakGolf(los + 0.5, rate, (t) => {
    const [wit, u] = [ruis(), t - los];
    const adem = hap(wit) * zacht(0, los * 0.8, t) * zacht(los, los * 0.85, t) * 0.35;
    return adem + sis(wit) * slag(u, 0.09) * 1.3 + keel(u > 0 ? toon * (1.5 - u) : toon) * slag(u - 0.05, 0.1) * 1.4;
  }), rate, 0.42);
}

/** Een kind roept blij, zonder woorden. */
export function kind(rate: number, zaad: number): Golf {
  const toeval = maakToeval(730 + zaad);
  const keel = maakKeel(rate, toeval, zaad % 2 ? EH : AH, 0.1);
  const [toon, buiging, knik] = [430 * rond(toeval, 0.12), 0.25 + toeval() * 0.3, 0.3 + toeval() * 0.25];
  return opPiek(maakGolf(0.75, rate, (t) => {
    const u = t / 0.75;
    const twee = 1 - 0.8 * Math.exp(-(((u - knik) / 0.05) ** 2));
    return keel(toon * (1 + buiging * Math.sin(Math.PI * u) + 0.012 * sinus(6, t))) * twee * zacht(0, 0.08, u) * zacht(1, 0.75, u);
  }), rate, 0.36);
}

/** Een baby huilt: lange halen met een hap adem ertussen. */
export function baby(rate: number, zaad: number): Golf {
  const toeval = maakToeval(740 + zaad);
  const [keel, ruis, adem] = [maakKeel(rate, toeval, EH, 0.16), witteRuis(toeval), band(1900, rate, 1)];
  const [haal, toon] = [0.95 * rond(toeval, 0.15), 440 * rond(toeval, 0.08)];
  return opPiek(maakGolf(haal * 3, rate, (t) => {
    const u = (t % haal) / haal;
    const hz = toon * (0.9 + 0.3 * zacht(0, 0.3, u) - 0.28 * zacht(0.5, 0.8, u)) * (1 + 0.025 * sinus(7, t));
    return keel(hz) * zacht(0, 0.1, u) * zacht(0.8, 0.6, u) + adem(ruis()) * zacht(0.82, 0.9, u) * zacht(1, 0.94, u) * 0.35;
  }), rate, 0.34);
}

/** Een hond blaft een paar keer. */
export function blaf(rate: number, zaad: number): Golf {
  const toeval = maakToeval(750 + zaad);
  const [aantal, pas, toon] = [1 + (zaad % 3), 0.36 * rond(toeval, 0.15), 260 * rond(toeval, 0.3)];
  const keel = maakKeel(rate, toeval, OH, 0.6);
  return opPiek(maakGolf(aantal * pas + 0.1, rate, (t) => {
    const u = t - Math.min(aantal - 1, Math.floor(t / pas)) * pas;
    return keel(toon * (0.8 + 0.7 * Math.sin(Math.PI * Math.min(1, u / 0.16)))) * zacht(0, 0.012, u) * zacht(0.2, 0.08, u);
  }), rate, 0.42);
}

/** Nagels van een hond op tegels: vier pootjes die net niet gelijk neerkomen. */
export function nagels(rate: number): Golf {
  const toeval = maakToeval(760);
  const [ruis, tik] = [witteRuis(toeval), band(3400, rate, 2.2)];
  const tikken = Array.from({ length: 32 }, (_, i) => [0.05 + i * 0.12 + toeval() * 0.035, 0.4 + toeval() * 0.6] as const);
  return opPiek(maakGolf(4, rate, (t) => {
    const nr = Math.floor((t - 0.05) / 0.12);
    const dichtbij = tikken.slice(Math.max(0, nr - 1), Math.max(0, nr + 1));
    const samen = dichtbij.reduce((som, [begin, hard]) => som + slag(t - begin, 0.012) * hard, 0);
    return tik(ruis()) * samen;
  }), rate, 0.45);
}

/** Zoveel verschillende paren handen; ieder houdt zijn eigen klank. */
export const HANDEN = 8;

/** Eén klap in de handen. Een holle hand klinkt laag en dof, vlakke vingers op een palm hoog en scherp. */
export function klap(rate: number, zaad: number): Golf {
  const toeval = maakToeval(4100 + zaad * 977);
  // Van heel hol tot heel vlak, door elkaar gehusseld zodat buren niet op elkaar lijken.
  const vlak = (((zaad % HANDEN) * 3) % HANDEN) / (HANDEN - 1);
  const [hol, scherp] = [480 * 2.6 ** vlak, 1200 * 2.3 ** vlak];
  const [ruis, holte] = [witteRuis(toeval), band(hol * rond(toeval, 0.04), rate, 2.4)];
  const [tik, vel] = [band(scherp, rate, 1.1), band(4600, rate, 0.8)];
  // Twee handen raken elkaar nooit in één keer: hiel en vingers schelen een paar milliseconden.
  const na = 0.002 + toeval() * 0.004;
  return opPiek(maakGolf(0.11, rate, (t) => {
    const wit = ruis();
    const raak = zacht(0, 0.0006, t);
    const vingers = tik(wit) * (slag(t, 0.006) + 0.5 * slag(t - na, 0.007)) + vel(wit) * slag(t, 0.0025) * (0.15 + 0.4 * vlak);
    return (holte(wit) * slag(t, 0.016) * 1.5 + vingers) * raak * zacht(0.11, 0.08, t);
  }), rate, 0.6);
}

/** Iemand praat door de telefoon: een dun stemmetje waar je niets van verstaat. */
export function telefoonstem(rate: number, zaad: number): Golf {
  const toeval = maakToeval(780 + zaad);
  const [GREPEN, PAS] = [12, 0.17];
  const [keel, dun] = [maakKeel(rate, toeval, EH, 0.1), band(1600, rate, 1.1)];
  const grepen = Array.from({ length: GREPEN }, () => [toeval() > 0.2 ? 0.5 + toeval() * 0.5 : 0, rond(toeval, 0.16)] as const);
  return opPiek(maakGolf(GREPEN * PAS, rate, (t) => {
    const [nr, u] = [Math.min(GREPEN - 1, Math.floor(t / PAS)), (t % PAS) / PAS];
    const [hard, toon] = grepen[nr]!;
    return dun(keel(210 * toon * (1 - nr * 0.01))) * hard * zacht(0, 0.2, u) * zacht(1, 0.6, u);
  }), rate, 0.3);
}
