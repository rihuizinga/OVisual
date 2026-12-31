import { boekGeld, type Dag } from './dag';

export const beroepen = ['Brandweerman', 'Politieagent', 'Interieurontwerper', 'Schilder', 'Beeldhouwer'] as const;
export const vakken = ['Zanger', 'Gitarist', 'Pianist', 'Stadsgids', 'Onderzoeker', ...beroepen, 'Crimineel'] as const;
export type Vak = typeof vakken[number];
export const middel = {
  Brandweerman: 'Brandweer', Politieagent: 'Politie', Interieurontwerper: 'Ontwerpstudio', Schilder: 'Palet', Beeldhouwer: 'Atelier', Crimineel: 'Schaduwstad',
  Zanger: 'Microfoon', Gitarist: 'Gitaar', Pianist: 'Keyboard', Stadsgids: 'Stadsgids Delft', Onderzoeker: 'Onderzoeksboek',
};
export const finale = {
  Brandweerman: 'Blus de brand', Politieagent: 'Vind de fiets', Interieurontwerper: 'Richt een studiezaal in',
  Schilder: 'Open je expositie', Beeldhouwer: 'Onthul je kunstwerk', Crimineel: 'Laatste klus',
  Zanger: 'Zing', Gitarist: 'Speel gitaar', Pianist: 'Speel piano',
  Stadsgids: 'Geef een rondleiding', Onderzoeker: 'Presenteer je onderzoek',
};
export function podium(vak: Vak) {
  if (vak === 'Crimineel') return 'Schaduwstad';
  if (['Beeldhouwer', 'Interieurontwerper'].includes(vak)) return 'de TU Library';
  if (['Schilder', 'Brandweerman', 'Politieagent'].includes(vak)) return 'de Markt';
  if (vak === 'Stadsgids') return 'de Markt';
  if (vak === 'Onderzoeker') return 'de TU Library';
  return 'Theater de Veste';
}


export function oefen(d: Dag, vak: Vak, plek: string): Dag {
  if (vak === 'Crimineel') return d;
  const n = d.ervaring[vak] ?? 0;
  if (d.vak !== vak || n >= 4 || (n === 3 && plek !== podium(vak))) return d;
  const nieuw = { ...d, ervaring: { ...d.ervaring, [vak]: n + 1 } };
  return boekGeld(nieuw, [300, 500, 1000, 10000][n]!, n === 3 ? 'Finale' : 'Oefensessie');
}
