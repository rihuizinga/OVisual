import type { Rij, Warengroep } from './rij';

const FLACON = [0.07, 0.19, 0.045] as const;
const TUBE = [0.055, 0.15, 0.035] as const;
const DOOSJE = [0.1, 0.085, 0.035] as const;
const KAART = [0.075, 0.17, 0.025] as const;

const VERZORGING: Rij[] = [
  ['shampoo', 'shampoo', 429, 'Schuimspoor', 'fles', FLACON, '#7cc6c3', '#ffffff', null],
  ['douchegel', 'douchegel', 349, 'Schuimspoor', 'fles', FLACON, '#f2a7b8', '#fff4f6', null],
  ['zonnebrand', 'zonnebrand', 1099, 'Zijperron', 'fles', FLACON, '#f6b21b', '#fff3c4', null],
  ['deodorant', 'deodorant', 379, 'Frisse Neus', 'blik', [0.05, 0.16, 0.05], '#3c7fb8', '#e9f5fc', null],
  ['handcreme', 'handcrème', 295, 'Zachte Landing', 'doos', TUBE, '#e9d5ea', '#8d5a9b', null],
  ['tandpasta', 'tandpasta', 259, 'Blinkers', 'doos', [0.17, 0.045, 0.04], '#d8f1f7', '#1c86b9', null],
  ['tandenborstel', 'tandenborstel', 249, 'Blinkers', 'doos', KAART, '#e4f6ee', '#1f9d77', null],
  ['gezichtscreme', 'gezichtscrème', 899, 'Zachte Landing', 'beker', [0.07, 0.055, 0.07], '#fbf3ec', '#c98f86', null],
  ['haarelastiek', 'haarelastiekjes', 299, 'Warboel', 'doos', KAART, '#f7dfe6', '#c2446d', null],
];

const GEZOND: Rij[] = [
  ['pleisters', 'pleisters', 349, 'Plakdag', 'doos', DOOSJE, '#f3cfae', '#d6453d', null],
  ['pijnstillers', 'pijnstillers', 249, 'Kopzorg', 'doos', DOOSJE, '#ffffff', '#2c5aa0', null],
  ['vitamines', 'vitamine C', 595, 'Oppepper', 'blik', [0.06, 0.115, 0.06], '#f08a24', '#fff1dc', null],
  ['zakdoekjes', 'zakdoekjes', 199, 'Snotneus', 'doos', DOOSJE, '#eaf4fb', '#5aa7d6', null],
  ['handgel', 'handgel', 275, 'Schone Zaak', 'fles', [0.05, 0.12, 0.035], '#d9f2ee', '#2a9d8f', null],
  ['maandverband', 'maandverband', 325, 'Gewoon Zo', 'zak', [0.13, 0.13, 0.06], '#f6e3f0', '#7d5ba6', null],
];

/** Alles bewaar je: er is niets bij om op te eten of te drinken. */
export const DROGIST: readonly Warengroep[] = [['verzorging', 'bewaren', 1, VERZORGING], ['gezond', 'bewaren', 1, GEZOND]];
