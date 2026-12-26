import { leesWijs } from '../../piano/liedjes';
import type { Register } from './pijp';
import type { Deel, Wijsje } from './wijsjes';

/** Eén toon of slag. Alles telt in tellen vanaf het begin van het wijsje. */
export interface Orgelnoot {
  tel: number;
  duur: number;
  toets: number;
  register: Register;
  kracht: number;
}

const TOON: Record<string, number> = { C: 0, 'C#': 1, D: 2, E: 4, F: 5, G: 7, A: 9, 'A#': 10, B: 11 };
/** Het slotakkoord klinkt nog even door. */
const SLOT_TELLEN = 3;
/** De tegenstem blijft tussen deze tonen, onder de melodie. */
const [TEGEN_LAAG, TEGEN_HOOG] = [55, 72];

interface Akkoord {
  /** Laagste toon, voor de bas. */
  bas: number;
  /** Grondtoon, terts en kwint, zonder octaaf. */
  tonen: readonly [number, number, number];
}

export function leesAkkoord(naam: string): Akkoord {
  const mineur = naam.endsWith('m');
  const grond = TOON[mineur ? naam.slice(0, -1) : naam];
  if (grond === undefined) throw new Error(`Onbekend akkoord: ${naam}`);
  return { bas: 36 + grond, tonen: [grond, (grond + (mineur ? 3 : 4)) % 12, (grond + 7) % 12] };
}

const slag = (register: Register, tel: number, kracht: number): Orgelnoot => ({ register, tel, kracht, duur: 0.5, toets: 60 });

/** Bas op de zware tel en houten pijpen erna: hoempa of hoempapa. */
function begeleid({ bas, tonen }: Akkoord, tel: number, maat: number): Orgelnoot[] {
  const pijpen = (op: number) => tonen.map((toon): Orgelnoot => (
    { register: 'hout', tel: tel + op, duur: 0.42, toets: 60 + toon, kracht: 0.5 }));
  const laag = (op: number, toets: number): Orgelnoot => ({ register: 'bas', tel: tel + op, duur: 0.7, toets, kracht: 0.9 });
  const kwint = bas + 7 > 47 ? bas - 5 : bas + 7;
  if (maat === 3) return [laag(0, bas), ...pijpen(1), ...pijpen(2)];
  if (maat === 2) return [laag(0, bas), ...pijpen(0.5), laag(1, kwint), ...pijpen(1.5)];
  return [laag(0, bas), ...pijpen(1), laag(2, kwint), ...pijpen(3)];
}

/** De tegenstem zingt lang door en schuift steeds naar de dichtste toon van het volgende akkoord. */
function maakTegenstem() {
  let vorige = 64;
  const dichtst = (tonen: readonly number[], niet: number) => Array.from({ length: TEGEN_HOOG - TEGEN_LAAG + 1 }, (_, i) => TEGEN_LAAG + i)
    .filter((toets) => tonen.includes(toets % 12) && toets !== niet)
    .reduce((a, b) => (Math.abs(b - vorige) < Math.abs(a - vorige) ? b : a));
  return ({ tonen }: Akkoord, tel: number, maat: number): Orgelnoot[] => {
    const helft = maat === 3 ? 2 : maat / 2;
    return [[0, helft], [helft, maat - helft]].map(([op, duur]) => {
      vorige = dichtst(tonen, op ? vorige : -1);
      return { register: 'tegen', tel: tel + op!, duur: duur! - 0.08, toets: vorige, kracht: 0.5 };
    });
  };
}

/** Trom op de zware tel, roffel erna, en de poppen slaan om de beurt op elke tel hun belletje. */
function sla(tel: number, maat: number, nr: number, laatste: boolean): Orgelnoot[] {
  const tellen = Array.from({ length: maat }, (_, i) => i);
  return [
    ...tellen.map((i) => slag((nr * maat + i) % 2 ? 'belRechts' : 'belLinks', tel + i, i ? 0.3 : 0.42)),
    ...tellen.map((i) => slag(maat !== 3 && i % 2 === 0 || i === 0 ? 'trom' : 'roffel', tel + i, i ? 0.4 : 0.7)),
    ...(nr === 0 ? [slag('bekken', tel, 0.5)] : []),
    ...(laatste ? [0.25, 0.5, 0.75].map((op) => slag('roffel', tel + maat - 1 + op, 0.25 + op * 0.3)) : []),
  ];
}

function zetMelodie({ melodie, klok, hoog }: Deel, begin: number): { noten: Orgelnoot[]; duur: number } {
  const { noten, duur } = leesWijs(melodie, 1, 'melodie');
  const uit = noten.flatMap(({ toets, begin: op, duur: lang }): Orgelnoot[] => {
    const noot = { tel: begin + op, duur: lang * 0.9, toets };
    return [
      { ...noot, register: 'zang', kracht: 0.85 },
      ...(hoog ? [{ ...noot, toets: toets + 12, register: 'zang' as const, kracht: 0.35 }] : []),
      ...(klok ? [{ ...noot, toets: toets + 12, register: 'klok' as const, kracht: 0.4 }] : []),
    ];
  });
  return { noten: uit, duur };
}

function slotakkoord({ bas, tonen }: Akkoord, tel: number): Orgelnoot[] {
  const lang = { tel, duur: SLOT_TELLEN - 0.5 };
  return [
    { ...lang, register: 'bas', toets: bas, kracht: 0.9 }, { ...lang, register: 'zang', toets: 72 + tonen[0], kracht: 0.8 },
    ...tonen.map((toon): Orgelnoot => ({ ...lang, register: 'hout', toets: 60 + toon, kracht: 0.6 })),
    slag('bekken', tel, 0.7), slag('trom', tel, 0.9), slag('belLinks', tel, 0.5), slag('belRechts', tel, 0.5),
  ];
}

export interface Zetting {
  noten: readonly Orgelnoot[];
  tellen: number;
}

/** Maakt van een melodie met akkoorden een volledige partij voor het hele orgel. */
export function zetVoorOrgel({ naam, maat, delen }: Wijsje): Zetting {
  const [noten, tegenstem]: [Orgelnoot[], ReturnType<typeof maakTegenstem>] = [[], maakTegenstem()];
  let [tel, laatste] = [0, leesAkkoord('C')];
  for (const deel of delen) {
    const [zang, akkoorden] = [zetMelodie(deel, tel), deel.akkoorden.split(' ').map(leesAkkoord)];
    if (Math.abs(zang.duur - akkoorden.length * maat) > 1e-6) throw new Error(`${naam}: melodie en akkoorden zijn niet even lang`);
    noten.push(...zang.noten);
    akkoorden.forEach((akkoord, nr) => {
      const op = tel + nr * maat;
      noten.push(...begeleid(akkoord, op, maat), ...tegenstem(akkoord, op, maat), ...sla(op, maat, nr, nr === akkoorden.length - 1));
      laatste = akkoord;
    });
    tel += zang.duur;
  }
  noten.push(...slotakkoord(laatste, tel));
  return { noten: noten.sort((a, b) => a.tel - b.tel), tellen: tel + SLOT_TELLEN };
}
