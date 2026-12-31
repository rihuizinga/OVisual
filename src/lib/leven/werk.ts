import { boekGeld, type Dag } from './dag';

export const beroepen = [
  'Docent', 'Keramist', 'Botanicus', 'Museumgids',
  'Zorgmedewerker', 'Brandweerman', 'Politieagent', 'Interieurontwerper', 'Schilder', 'Beeldhouwer'] as const;
export const vakken = ['Zanger', 'Gitarist', 'Pianist', 'Stadsgids', 'Onderzoeker', ...beroepen, 'Crimineel'] as const;
export type Vak = typeof vakken[number];
export const middel = {
  Docent: 'Onderwijs', Keramist: 'Delfts blauw', Botanicus: 'Plantkunde', Museumgids: 'Museum',
  Zorgmedewerker: 'Zorg', Brandweerman: 'Brandweer', Politieagent: 'Politie', Interieurontwerper: 'Ontwerpstudio',
  Schilder: 'Palet', Beeldhouwer: 'Atelier', Crimineel: 'Schaduwstad',
  Zanger: 'Microfoon', Gitarist: 'Gitaar', Pianist: 'Keyboard', Stadsgids: 'Stadsgids Delft', Onderzoeker: 'Onderzoeksboek',
};
export const finale = {
  Docent: 'Geef je eigen les', Keramist: 'Maak een servies', Botanicus: 'Beheer de kas', Museumgids: 'Leid de rondleiding',
  Zorgmedewerker: 'Organiseer een uitstapje',
  Brandweerman: 'Blus de brand', Politieagent: 'Vind de fiets', Interieurontwerper: 'Richt een studiezaal in',
  Schilder: 'Open je expositie', Beeldhouwer: 'Onthul je kunstwerk', Crimineel: 'Laatste klus',
  Zanger: 'Zing', Gitarist: 'Speel gitaar', Pianist: 'Speel piano',
  Stadsgids: 'Geef een rondleiding', Onderzoeker: 'Presenteer je onderzoek',
};

const bieb = 'de TU Library';
const markt = 'de Markt';
const school = 'Stanislascollege Westplantsoen';
const museum = 'Vermeer Centrum Delft';
const zorg = 'Reinier de Graaf Gasthuis';
const muziek = [
  ['Straatmuzikant', markt], ['Open podium', 'HANNO'], ['Caféconcert', '’t Postkantoor'], ['Hoofdact', 'Theater de Veste'],
] as const;
const balie = [['Bibliotheekmedewerker', bieb], ['Museummedewerker', museum]] as const;
const reeks = (plek: string, a: string, b: string, c: string, d: string) =>
  [[a, plek], [b, plek], [c, plek], [d, plek]] as const;

export const paden = {
  Zanger: muziek, Gitarist: muziek, Pianist: muziek,
  Stadsgids: [...balie, ['Assistent bij de stadstour', markt], ['Zelfstandig stadsgids', markt]],
  Museumgids: [...balie, ['Rondleider in opleiding', museum], ['Museumgids', museum]],
  Docent: [['Bijles geven', bieb], ['Onderwijsassistent', school], ['Proefles', school], ['Zelfstandig docent', school]],
  Zorgmedewerker: [['Kennismaken', zorg], ['Begeleiden', zorg], ['Dienst overdragen', zorg], ['Uitstapje begeleiden', markt]],
  Keramist: reeks('Royal Delft Museum', 'Leerling', 'Patroontekenaar', 'Tegelschilder', 'Meesterkeramist'),
  Botanicus: reeks('TU Delft Hortus Botanicus', 'Vrijwilliger', 'Stekken verzorgen', 'Kasassistent', 'Kasbeheerder'),
  Schilder: [['Schetsen', museum], ['Lichtstudie', museum], ['Stadsgezicht', markt], ['Eigen expositie', markt]],
  Onderzoeker: reeks(bieb, 'Bronnen zoeken', 'Onderzoeksassistent', 'Onderzoek doen', 'Presenteren'),
  Beeldhouwer: reeks(bieb, 'Vormstudie', 'Materiaal kiezen', 'Proefmodel', 'Onthulling'),
  Interieurontwerper: reeks(bieb, 'Stijlstudie', 'Werkplek', 'Leeshoek', 'Eigen studiezaal'),
  Brandweerman: reeks('Brandweerkazerne Delft', 'Rekruut', 'Blusoefening', 'Ploeglid', 'Ploegleider'),
  Politieagent: reeks('Politiebureau Delft', 'Aspirant', 'Surveillance', 'Fietsendiefstal', 'Onderzoek leiden'),
  Crimineel: reeks('Schaduwstad', 'Diefstal', 'Tweede buit', 'Inbraak', 'Overval'),
} as const;

export function oefen(d: Dag, vak: Vak, plek: string): Dag {
  if (vak === 'Crimineel') return d;
  const n = d.ervaring[vak] ?? 0;
  if (d.vak !== vak || n >= 4 || plek !== paden[vak][n]?.[1]) return d;
  const nieuw = { ...d, ervaring: { ...d.ervaring, [vak]: n + 1 } };
  return boekGeld(nieuw, [300, 500, 1000, 10000][n]!, n === 3 ? 'Finale' : 'Werk');
}
