import { band, laagdoor, maakToeval, piek, rms, sinus, witteRuis, maakGolf, hoogdoor, opPiek, zacht, type Golf } from '../klank/dsp';
import { hertz } from '../piano/snaar';

/** De rijen pijpen: metaal voorop, hout ernaast, en grote houten pijpen voor de bas. */
export type Pijpen = 'zang' | 'tegen' | 'hout' | 'bas';
/** Alles waar het orgel op slaat, en het mansbakje. */
export type Slagwerk = 'trom' | 'roffel' | 'bekken' | 'belLinks' | 'belRechts' | 'klok' | 'bakje';
export type Register = Pijpen | Slagwerk;

interface Rij {
  /** Hoe sterk elke boventoon is; de eerste is de toon zelf. */
  boventonen: readonly number[];
  /** Maal de toonhoogte: 1 is gewoon, 2 is een octaaf hoger. */
  hoogte: number;
  /** Trillingen extra per rondje: zo zweven twee rijen tegen elkaar. */
  zweef: number;
  sterkte: number;
}
const METAAL = [1, 0.62, 0.42, 0.3, 0.2, 0.13, 0.08, 0.05];
const HOUT = [1, 0.06, 0.3, 0.03, 0.09];
const RIJEN: Record<Pijpen, readonly Rij[]> = {
  zang: [
    { boventonen: METAAL, hoogte: 1, zweef: 0, sterkte: 1 }, { boventonen: METAAL, hoogte: 1, zweef: 3, sterkte: 0.8 },
    { boventonen: HOUT, hoogte: 2, zweef: 2, sterkte: 0.45 },
  ],
  tegen: [
    { boventonen: [1, 0.8, 0.65, 0.45, 0.35, 0.25, 0.16], hoogte: 1, zweef: 0, sterkte: 1 },
    { boventonen: METAAL, hoogte: 1, zweef: 2, sterkte: 0.8 },
  ],
  hout: [{ boventonen: HOUT, hoogte: 1, zweef: 0, sterkte: 1 }, { boventonen: HOUT, hoogte: 1, zweef: 2, sterkte: 0.6 }],
  // Een telefoon laat de grondtoon nauwelijks horen; de boventonen maken dat je de bas toch hoort.
  bas: [
    { boventonen: [1, 0.35, 0.5, 0.12, 0.22, 0.06, 0.1], hoogte: 1, zweef: 0, sterkte: 1 },
    { boventonen: HOUT, hoogte: 2, zweef: 1, sterkte: 0.5 },
  ],
};

/** Een pijp dient voor vier halve tonen, en een klok voor zes; de rest speelt hem iets sneller of trager af. */
const LAAGSTE = 36;
const stapVan = (register: Register) => (register === 'klok' ? 6 : 4);
export const pijpVan = (register: Register, toets: number) => Math.max(0, Math.round((toets - LAAGSTE) / stapVan(register)));
export const pijptoon = (register: Register, nr: number) => LAAGSTE + nr * stapVan(register);

/** Eerst spreekt de pijp aan, daarna klinkt een rondje dat naadloos doorloopt. */
export const AANSPRAAK_S = 0.08;
const RONDJE_S = 0.75;

/** Eén toon van een rij pijpen, helemaal uitgerekend: aanspreken met wat adem, en daarna zwevend doorklinken. */
export function pijpklank(rate: number, register: Pijpen, nr: number): Golf {
  const hz = hertz(pijptoon(register, nr));
  const slagen = Math.round(hz * RONDJE_S);
  const rondje = Math.round((slagen / hz) * rate);
  const voor = Math.round(AANSPRAAK_S * rate);
  const golf: Golf = new Float32Array(voor + rondje);
  for (const { boventonen, hoogte, zweef, sterkte } of RIJEN[register]) {
    boventonen.forEach((deel, i) => {
      const keer = (slagen * hoogte + zweef) * (i + 1);
      if (keer / rondje > 0.42) return;
      const [stap, fase] = [(2 * Math.PI * keer) / rondje, i * 1.7 + zweef];
      for (let j = 0; j < golf.length; j++) golf[j]! += Math.sin(stap * j + fase) * deel * sterkte;
    });
  }
  const [ruis, adem] = [witteRuis(maakToeval(500 + nr)), band(Math.min(hz * 3, rate * 0.35), rate, 1.4)];
  const [hard, op] = [0.13 / rms(golf), (register === 'bas' ? 0.03 : 0.018) * rate];
  for (let j = 0; j < golf.length; j++) {
    const deel = j / voor;
    const lucht = deel < 1 ? adem(ruis()) * (1 - deel) ** 2 * 0.35 : 0;
    golf[j] = golf[j]! * hard * Math.min(1, j / op) + lucht * Math.min(1, j / (0.004 * rate));
  }
  const top = piek(golf);
  return top > 0.9 ? golf.map((x) => (x * 0.9) / top) : golf;
}

/** Een metalen staaf: de hoge tonen zijn zo weg, de grondtoon blijft hangen. */
const staaf = (hz: number, t: number, uit: number) => sinus(hz, t) * Math.exp(-t / uit)
  + 0.4 * sinus(hz * 2.76, t) * Math.exp(-t / (uit * 0.4)) + 0.2 * sinus(hz * 5.4, t) * Math.exp(-t / (uit * 0.15));

const SLAG: Record<Exclude<Slagwerk, 'klok'>, (rate: number) => Golf> = {
  trom: (rate) => {
    const [ruis, vel] = [witteRuis(maakToeval(61)), laagdoor(420, rate)];
    return maakGolf(0.38, rate, (t) => {
      const zak = 78 * t + 1.1 * (1 - Math.exp(-t / 0.03));
      return Math.sin(2 * Math.PI * zak) * Math.exp(-t / 0.11) + vel(ruis()) * Math.exp(-t / 0.03) * 1.6;
    });
  },
  roffel: (rate) => {
    const [ruis, snaren] = [witteRuis(maakToeval(62)), band(2600, rate, 0.6)];
    return maakGolf(0.2, rate, (t) => snaren(ruis()) * Math.exp(-t / 0.045) * 1.6 + sinus(205, t) * Math.exp(-t / 0.03) * 0.5);
  },
  bekken: (rate) => {
    const [ruis, sis] = [witteRuis(maakToeval(63)), hoogdoor(4200, rate)];
    const tonen = [3170, 4310, 5230, 6890];
    return maakGolf(1.1, rate, (t) =>
      sis(ruis()) * Math.exp(-t / 0.28) + tonen.reduce((som, hz, i) => som + sinus(hz, t, i), 0) * 0.09 * Math.exp(-t / 0.2));
  },
  belLinks: (rate) => maakGolf(0.8, rate, (t) => staaf(1975.5, t, 0.22)),
  belRechts: (rate) => maakGolf(0.8, rate, (t) => staaf(2349.3, t, 0.2)),
  bakje: (rate) => {
    const toeval = maakToeval(64);
    const munten = Array.from({ length: 13 }, (_, i) => (
      { op: i * 0.055 + toeval() * 0.03, hz: 3100 + toeval() * 3400, hard: 0.4 + toeval() * 0.6 }));
    return maakGolf(0.95, rate, (t) => munten.reduce((som, { op, hz, hard }) =>
      (t < op ? som : som + (sinus(hz, t - op) + 0.6 * sinus(hz * 1.47, t - op)) * hard * Math.exp(-(t - op) / 0.022)), 0));
  },
};

/** Eén slag, uitgerekend: geen opname van een orgel, trom of bel. */
export function slagklank(rate: number, wat: Slagwerk, nr: number): Golf {
  if (wat !== 'klok') return opPiek(SLAG[wat](rate), rate, 0.6);
  const hz = hertz(pijptoon('klok', nr));
  return opPiek(maakGolf(0.9, rate, (t) => staaf(hz, t, 0.26) * zacht(0.9, 0.75, t)), rate, 0.5);
}

const PIJPEN: readonly Register[] = ['zang', 'tegen', 'hout', 'bas'];
export const isPijp = (register: Register): register is Pijpen => PIJPEN.includes(register);
