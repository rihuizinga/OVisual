import type { Afvalsoort } from '../3d/wereld/afval/afval';
import { BURGERZAAK } from './waren/burgerzaak';
import { DROGIST } from './waren/drogist';
import { SUSHIZAAK } from './waren/sushizaak';
import { PASTAZAAK } from './waren/pastazaak';
import { MARKTWAREN } from './waren/markt';
import { WARENHUIS } from './waren/warenhuis';
import type { Rij, Warengroep } from './waren/rij';

/** Waar iets in de winkel ligt. */
export type Schapsoort = 'drinken' | 'vers' | 'brood' | 'fruit' | 'snack' | 'lezen' | 'heet' | 'luik' | 'cadeau' | 'grill'
  | 'verzorging' | 'gezond' | 'burger' | 'sushi' | 'japans' | 'pasta' | 'huis' | 'worst' | 'markt';
export type Vorm = 'fles' | 'blik' | 'beker' | 'driehoek' | 'broodje' | 'bak' | 'zak' | 'doos' | 'bol' | 'banaan'
  | 'croissant' | 'donut' | 'flap';

export interface Product {
  id: string;
  naam: string;
  /** Verzonnen merk; echte merken staan nergens op de schappen. */
  merk: string;
  /** Voorbeeldprijs in centen: verzonnen, maar ongeveer wat je op een station verwacht. */
  prijs: number;
  schap: Schapsoort;
  vorm: Vorm;
  /** Breed, hoog en diep in meters. */
  maat: readonly [number, number, number];
  /** Kleur van de inhoud en van het etiket. */
  tint: readonly [string, string];
  /** Wat ermee gebeurt als je het hebt. */
  manier: 'eten' | 'drinken' | 'bewaren';
  /** In zoveel happen of slokken is het op. */
  happen: number;
  /** Wat er overblijft als het op is. */
  afval: Afvalsoort | null;
  statiegeld: boolean;
}

const FLES = [0.066, 0.215, 0.066] as const;
const BLIK = [0.062, 0.135, 0.062] as const;
const FLESJE = [0.062, 0.165, 0.062] as const;
const DRIEHOEK = [0.082, 0.135, 0.135] as const;
const BROODJE = [0.19, 0.075, 0.085] as const;
const BAK = [0.15, 0.072, 0.15] as const;
const ZAK = [0.15, 0.2, 0.06] as const;
const REEP = [0.13, 0.03, 0.04] as const;
const BEKER = [0.085, 0.12, 0.085] as const;
const KRANT = [0.3, 0.4, 0.014] as const;
const BLAD = [0.21, 0.28, 0.008] as const;

const DRINKEN: Rij[] = [
  ['water', 'bronwater', 145, 'Slootvrij', 'fles', FLES, '#cfeaf4', '#2f8fd0', 'flesje', 'statiegeld'],
  ['bruiswater', 'water met bubbels', 155, 'Slootvrij', 'fles', FLES, '#c4ecd9', '#159a72', 'flesje', 'statiegeld'],
  ['citroenwater', 'water met citroen', 189, 'Slootvrij', 'fles', FLES, '#f2f0b0', '#e3b505', 'flesje', 'statiegeld'],
  ['cola', 'cola', 229, 'Dubbeldek', 'fles', FLES, '#3a1710', '#c81f2d', 'flesje', 'statiegeld'],
  ['colablik', 'blikje cola', 169, 'Dubbeldek', 'blik', BLIK, '#c81f2d', '#ffffff', 'blikje', 'statiegeld'],
  ['sinas', 'sinas', 229, 'Dubbeldek', 'fles', FLES, '#f68a1e', '#1f5fa8', 'flesje', 'statiegeld'],
  ['sinasblik', 'blikje sinas', 169, 'Dubbeldek', 'blik', BLIK, '#f68a1e', '#fff3d6', 'blikje', 'statiegeld'],
  ['ijsthee', 'ijsthee perzik', 235, 'Theetrein', 'fles', FLES, '#c9792b', '#f4a259', 'flesje', 'statiegeld'],
  ['energie', 'energiedrankje', 199, 'Derde Rail', 'blik', BLIK, '#16181d', '#b6f02c', 'blikje', 'statiegeld'],
  ['sinaasappelsap', 'sinaasappelsap', 299, 'Fruitvaart', 'fles', FLESJE, '#f9a11b', '#ffffff', 'flesje'],
  ['smoothie-aardbei', 'smoothie aardbei', 329, 'Fruitvaart', 'fles', FLESJE, '#d8344f', '#ffd9df', 'flesje'],
  ['smoothie-mango', 'smoothie mango', 329, 'Fruitvaart', 'fles', FLESJE, '#f5a623', '#fff0c9', 'flesje'],
  ['smoothie-groen', 'smoothie spinazie', 339, 'Fruitvaart', 'fles', FLESJE, '#5f9e3a', '#e4f5cf', 'flesje'],
  ['melk', 'halfvolle melk', 139, 'Koebont', 'fles', FLESJE, '#fbfaf4', '#2a6fc4', 'flesje'],
  ['chocomelk', 'chocolademelk', 199, 'Koebont', 'fles', FLESJE, '#6b3d22', '#ffd34d', 'flesje'],
  ['ijskoffie', 'ijskoffie', 249, 'Stoomkop', 'beker', BEKER, '#b98a5e', '#4a2c1a', 'beker'],
];

const VERS: Rij[] = [
  ['broodje-kaas', 'broodje kaas', 325, 'Perronbrood', 'driehoek', DRIEHOEK, '#f6c945', '#f2b705', 'zakje'],
  ['broodje-ei', 'broodje ei', 375, 'Perronbrood', 'driehoek', DRIEHOEK, '#fbe58a', '#5aa9a0', 'zakje'],
  ['broodje-kip', 'broodje kip kerrie', 425, 'Perronbrood', 'driehoek', DRIEHOEK, '#e8b54d', '#d9772b', 'zakje'],
  ['broodje-tonijn', 'broodje tonijn', 435, 'Perronbrood', 'driehoek', DRIEHOEK, '#d8b79a', '#2d6fa3', 'zakje'],
  ['broodje-hummus', 'broodje hummus', 415, 'Perronbrood', 'driehoek', DRIEHOEK, '#dcbf86', '#5c9b45', 'zakje'],
  ['stokbrood-gezond', 'stokbrood gezond', 495, 'Perronbrood', 'broodje', BROODJE, '#7db249', '#3f8f4f', 'zakje'],
  ['stokbrood-brie', 'stokbrood brie', 510, 'Perronbrood', 'broodje', BROODJE, '#f7ecc9', '#a8553a', 'zakje'],
  ['wrap', 'wrap kip', 465, 'Perronbrood', 'broodje', BROODJE, '#d98e4a', '#e26d3d', 'zakje'],
  ['salade', 'salade pasta', 545, 'Groenspoor', 'bak', BAK, '#e9c46a', '#d1495b', 'wikkel'],
  ['salade-geit', 'salade geitenkaas', 595, 'Groenspoor', 'bak', BAK, '#5e9c43', '#7a4fa3', 'wikkel'],
  ['fruitmix', 'bakje fruit', 365, 'Groenspoor', 'bak', BAK, '#ef5d60', '#3c9d5d', 'wikkel'],
  ['yoghurt', 'yoghurt met muesli', 289, 'Koebont', 'beker', BEKER, '#fdf8ee', '#6d5bd0', 'beker'],
  ['kwark', 'kwark blauwe bes', 279, 'Koebont', 'beker', BEKER, '#c9b6e4', '#3b4ea8', 'beker'],
];

const SNACK: Rij[] = [
  ['chips', 'chips naturel', 219, 'Knisper', 'zak', ZAK, '#f3cf5b', '#d62839', 'wikkel'],
  ['chips-paprika', 'chips paprika', 219, 'Knisper', 'zak', ZAK, '#e8743b', '#2a5ea8', 'wikkel'],
  ['popcorn', 'popcorn zoet', 199, 'Knisper', 'zak', ZAK, '#fff0c2', '#1b9aaa', 'wikkel'],
  ['noten', 'gemengde noten', 325, 'Notenspoor', 'zak', [0.11, 0.16, 0.05], '#b5793f', '#365c3a', 'wikkel'],
  ['drop', 'zakje drop', 249, 'Dropwissel', 'zak', [0.12, 0.17, 0.05], '#1d1b20', '#f4d35e', 'wikkel'],
  ['winegums', 'zakje snoep', 249, 'Dropwissel', 'zak', [0.12, 0.17, 0.05], '#ee4f8b', '#8fe0c0', 'wikkel'],
  ['reep-melk', 'reep melkchocola', 175, 'Bovenleiding', 'doos', REEP, '#6b3d22', '#7a3fa0', 'wikkel'],
  ['reep-noot', 'reep met noten', 185, 'Bovenleiding', 'doos', REEP, '#8a5a34', '#e09f1f', 'wikkel'],
  ['mueslireep', 'mueslireep', 145, 'Bovenleiding', 'doos', REEP, '#c99a5b', '#4c9a57', 'wikkel'],
  ['koekjes', 'pak koekjes', 235, 'Bovenleiding', 'doos', [0.1, 0.17, 0.05], '#d79a55', '#25628f', 'wikkel'],
  ['kauwgom', 'kauwgom munt', 165, 'Dropwissel', 'doos', [0.075, 0.075, 0.04], '#d6f3ea', '#0f9d8a', 'wikkel'],
];

const LOS: Rij[] = [
  ['appel', 'appel', 95, 'Boomgaard', 'bol', [0.078, 0.074, 0.078], '#c8372d', '#7fb347', null],
  ['sinaasappel', 'sinaasappel', 95, 'Boomgaard', 'bol', [0.08, 0.08, 0.08], '#f28c1b', '#f7b267', null],
  ['banaan', 'banaan', 85, 'Boomgaard', 'banaan', [0.2, 0.06, 0.05], '#f5d020', '#a9852a', null],
];

const BROOD: Rij[] = [
  ['croissant', 'croissant', 189, 'Ochtendspits', 'croissant', [0.16, 0.065, 0.11], '#d9923f', '#a95f1e', 'zakje'],
  ['chocobroodje', 'chocoladebroodje', 239, 'Ochtendspits', 'broodje', [0.13, 0.055, 0.08], '#cf8a3c', '#4a2716', 'zakje'],
  ['kaasbroodje', 'warm kaasbroodje', 285, 'Ochtendspits', 'broodje', [0.15, 0.05, 0.095], '#e3a548', '#f6cf65', 'zakje'],
  ['worstenbroodje', 'worstenbroodje', 275, 'Ochtendspits', 'broodje', [0.17, 0.055, 0.065], '#d08a41', '#8c4a2a', 'zakje'],
  ['donut', 'donut', 195, 'Ochtendspits', 'donut', [0.1, 0.038, 0.1], '#f191b5', '#c98a4b', 'zakje'],
  ['appelflap', 'appelflap', 235, 'Ochtendspits', 'flap', [0.14, 0.05, 0.11], '#dca14f', '#fff4dc', 'zakje'],
];

const LEZEN: Rij[] = [
  ['krant', 'krant', 395, 'De Dienstregeling', 'doos', KRANT, '#f4f1e8', '#1c1c1c', 'krant'],
  ['krant-sport', 'sportkrant', 350, 'De Kopgroep', 'doos', KRANT, '#f7efe0', '#c8102e', 'krant'],
  ['puzzelboek', 'puzzelboek', 495, 'Wachttijd', 'doos', BLAD, '#ffe169', '#0077b6', null],
  ['reisblad', 'reistijdschrift', 695, 'Verderop', 'doos', BLAD, '#5bb5c9', '#ffffff', null],
  ['tuinblad', 'tuintijdschrift', 625, 'Balkonleven', 'doos', BLAD, '#86b85c', '#fff7e0', null],
];

const HEET: Rij[] = [
  ['koffie', 'kop koffie', 275, 'Stoomkop', 'beker', BEKER, '#3a2115', '#1f6f5c', 'beker'],
  ['espresso', 'espresso', 245, 'Stoomkop', 'beker', [0.065, 0.075, 0.065], '#2a160d', '#1f6f5c', 'beker'],
  ['cappuccino', 'cappuccino', 345, 'Stoomkop', 'beker', BEKER, '#d8b48c', '#1f6f5c', 'beker'],
  ['latte', 'latte macchiato', 375, 'Stoomkop', 'beker', [0.09, 0.145, 0.09], '#e6cdb0', '#1f6f5c', 'beker'],
  ['thee', 'verse muntthee', 295, 'Theetrein', 'beker', BEKER, '#b7c96a', '#1f6f5c', 'beker'],
  ['warmechoco', 'warme chocolademelk', 355, 'Koebont', 'beker', BEKER, '#5d3520', '#1f6f5c', 'beker'],
];

const LUIK: Rij[] = [
  ['kroket', 'kroket', 275, 'Uit de muur', 'broodje', [0.13, 0.045, 0.045], '#b86a22', '#8f4c14', 'zakje'],
  ['frikandel', 'frikandel', 265, 'Uit de muur', 'broodje', [0.17, 0.032, 0.032], '#7c4526', '#5e3018', 'zakje'],
  ['kaassouffle', 'kaassoufflé', 285, 'Uit de muur', 'broodje', [0.11, 0.035, 0.085], '#d58b2d', '#f3c14e', 'zakje'],
  ['hamburger', 'hamburger', 425, 'Uit de muur', 'broodje', [0.105, 0.07, 0.105], '#c9853f', '#5b9b3c', 'zakje'],
];

const GRILL: Rij[] = [
  ['broodje-doner', 'broodje döner', 750, 'Draaispit', 'broodje', [0.17, 0.08, 0.1], '#8a4f2a', '#d9591c', 'zakje'],
  ['durum', 'dürüm döner', 850, 'Draaispit', 'broodje', [0.2, 0.065, 0.065], '#8a4f2a', '#d9591c', 'zakje'],
  ['kapsalon', 'kapsalon', 995, 'Draaispit', 'bak', [0.17, 0.065, 0.17], '#e9b54a', '#d9591c', 'wikkel'],
  ['broodje-falafel', 'broodje falafel', 725, 'Draaispit', 'broodje', [0.17, 0.08, 0.1], '#a9813a', '#4c8f3f', 'zakje'],
  ['friet', 'friet', 395, 'Draaispit', 'bak', [0.13, 0.06, 0.13], '#f2c14e', '#d9591c', 'wikkel'],
];

const CADEAU: Rij[] = [
  ['kaart', 'ansichtkaart', 195, 'Groetjes', 'doos', [0.105, 0.148, 0.004], '#8ecae6', '#e76f51', null],
  ['treintje', 'speelgoedtrein', 1295, 'Kleinspoor', 'doos', [0.2, 0.11, 0.08], '#ffc917', '#0a3a8c', null],
  ['mok', 'mok', 995, 'Kleinspoor', 'beker', [0.085, 0.095, 0.085], '#f4f4f0', '#e4572e', null],
  ['paraplu', 'opvouwbare paraplu', 1495, 'Miezer', 'doos', [0.06, 0.25, 0.06], '#27476e', '#f4b942', null],
  ['oordopjes', 'oordopjes', 1995, 'Stiltecoupé', 'doos', [0.1, 0.14, 0.035], '#20232a', '#5ad1c5', null],
];

const GROEPEN: readonly Warengroep[] = [
  ['drinken', 'drinken', 4, DRINKEN], ['vers', 'eten', 4, VERS], ['snack', 'eten', 4, SNACK], ['fruit', 'eten', 3, LOS],
  ['brood', 'eten', 3, BROOD], ['lezen', 'bewaren', 1, LEZEN], ['heet', 'drinken', 4, HEET], ['luik', 'eten', 3, LUIK],
  ['cadeau', 'bewaren', 1, CADEAU], ['grill', 'eten', 5, GRILL],
  ...DROGIST, ...BURGERZAAK, ...SUSHIZAAK, ...PASTAZAAK, ...WARENHUIS, ...MARKTWAREN,
];

const maakProduct = (schap: Schapsoort, manier: Product['manier'], happen: number, rij: Rij): Product => {
  const [id, naam, prijs, merk, vorm, maat, inhoud, etiket, afval, extra] = rij;
  return { id, naam, merk, prijs, schap, vorm, maat, tint: [inhoud, etiket], manier, happen, afval, statiegeld: extra === 'statiegeld' };
};

export const PRODUCTEN: readonly Product[] = GROEPEN.flatMap(([schap, manier, happen, rijen]) =>
  rijen.map((rij) => maakProduct(schap, manier, happen, rij)));

const OP_ID = new Map(PRODUCTEN.map((product) => [product.id, product]));

export const zoekProduct = (id: string): Product | null => OP_ID.get(id) ?? null;

/** Voor een id dat zeker bestaat, omdat het uit deze lijst komt. */
export function product(id: string): Product {
  const gevonden = OP_ID.get(id);
  if (!gevonden) throw new Error(`Onbekend product: ${id}`);
  return gevonden;
}

export const uitSchap = (...schappen: Schapsoort[]) => PRODUCTEN.filter(({ schap }) => schappen.includes(schap));

/** Een lange ij krijgt in het Nederlands twee hoofdletters: IJsthee. */
export const metHoofdletter = (tekst: string) => tekst.replace(/^(ij|.)/, (begin) => begin.toUpperCase());
