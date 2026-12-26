import type { Treinsoort } from './soorten';
import { bijToilet, OM_TOILET } from './toilet';
import type { Klasse, Omtrek, Raam, Stoelplek, Treinplan } from './typen';

/** Halve breedte van het gangpad: hier staat nooit een stoel. */
export const GANG = 0.36;
/** Diepte die een stoel met rugleuning inneemt, half. */
export const STOEL_DIEP = 0.3;
export const STOEL_BREED = 0.45;
const STOEL_HOOG = 1.22;
/** Zo ver mogen ramen uit elkaar liggen om hun banken tegen elkaar te zetten. */
const NAAST_ELKAAR = 1.3;

export interface Zitvak {
  van: number;
  tot: number;
  vloer: number;
  plafond: number;
  ramen: Raam[];
  klasse: (langs: number) => Klasse;
  /** Bagagerek boven de ramen: hoogte boven de vloer en diepte. */
  rek: { boven: number; diep: number };
  /** Klapstoelen tegen de blinde stukken wand; niet op de dekken van een dubbeldekker. */
  bagage: boolean;
}

interface Bank {
  van: number;
  tot: number;
}

/** Per raam een bank: zo kijk je vanaf elke stoel naar buiten, zoals in de echte trein. */
export function bankenBij(ramen: readonly Raam[], van: number, tot: number): Bank[] {
  return ramen.map((raam, i) => {
    const [vorig, volgend] = [ramen[i - 1], ramen[i + 1]];
    const begin = vorig && raam.van - vorig.tot < NAAST_ELKAAR ? (vorig.tot + raam.van) / 2 : raam.van - 0.4;
    const eind = volgend && volgend.van - raam.tot < NAAST_ELKAAR ? (raam.tot + volgend.van) / 2 : raam.tot + 0.4;
    return { van: Math.max(van, begin), tot: Math.min(tot, eind) };
  });
}

/** Plaatsen van de rijen in een bank: tegenover elkaar, of bij een intercity soms achter elkaar. */
function rijenIn({ van, tot }: Bank, achterElkaar: boolean): { langs: number; kijk: 1 | -1 }[] {
  const lengte = tot - van;
  const [eerste, laatste] = [van + STOEL_DIEP + 0.03, tot - STOEL_DIEP - 0.03];
  if (lengte < 2 * STOEL_DIEP + 0.06) return [];
  if (lengte < 1.45) return [{ langs: eerste, kijk: 1 }];
  if (achterElkaar && lengte > 1.7) return [{ langs: eerste, kijk: 1 }, { langs: van + lengte / 2 + STOEL_DIEP + 0.03, kijk: 1 }];
  return [{ langs: eerste, kijk: 1 }, { langs: laatste, kijk: -1 }];
}

/** Stoelen naast elkaar aan één kant van het gangpad, tegen de wand aan. */
function naastElkaar(omtrek: Omtrek, langs: number, hoogte: number, kant: 1 | -1, enkel: boolean): number[] {
  const wand = Math.min(omtrek.breedte(langs, hoogte + STOEL_HOOG), omtrek.breedte(langs, hoogte + 0.3));
  if (enkel) return [kant * Math.min(1, wand - STOEL_BREED / 2 - 0.04)];
  const buiten = Math.min(1.1, wand - STOEL_BREED / 2 - 0.02);
  return buiten - STOEL_BREED * 1.5 < GANG - 0.01 ? [kant * buiten] : [kant * (buiten - STOEL_BREED), kant * buiten];
}

function vulBank(uit: Treinplan, omtrek: Omtrek, vak: Zitvak, bank: Bank, nummer: number, soort: Treinsoort) {
  const klasse = vak.klasse((bank.van + bank.tot) / 2);
  const rijen = rijenIn(bank, soort.intercity && klasse === 2 && nummer % 3 === 1);
  for (const kant of [-1, 1] as const) {
    if (bijToilet(uit, kant, bank.van + 0.1, bank.tot - 0.1, vak.vloer)) continue;
    const enkel = soort.intercity && klasse === 1 && kant < 0;
    for (const { langs, kijk } of rijen) {
      for (const opzij of naastElkaar(omtrek, langs, vak.vloer, kant, enkel)) {
        uit.stoelen.push({ langs, opzij, hoogte: vak.vloer, kijk: [kijk, 0], klasse });
      }
    }
    const [a, b] = rijen;
    if (!a || !b || a.kijk === b.kijk) continue;
    const breed = soort.intercity ? 0.72 : 0.3;
    const midden = (a.langs + b.langs) / 2;
    const wand = omtrek.breedte(midden, vak.vloer + 0.7) - 0.01;
    uit.tafels.push({
      langs: midden, opzij: kant * (wand - breed / 2), hoogte: vak.vloer + 0.7, maat: [soort.intercity ? 0.46 : 0.26, breed, 0.03],
    });
  }
}

/** Klapstoelen tegen een wand zonder raam; je kijkt dan naar de overkant. */
export function klapstoelen(omtrek: Omtrek, van: number, tot: number, hoogte: number, kant: 1 | -1): Stoelplek[] {
  const aantal = Math.floor((tot - van) / 0.52);
  return Array.from({ length: aantal }, (_, i) => {
    const langs = (van + tot) / 2 + (i - (aantal - 1) / 2) * 0.52;
    return { langs, opzij: kant * (omtrek.breedte(langs, hoogte + 0.9) - 0.24), hoogte, kijk: [0, -kant], klasse: 2 };
  });
}

/** Bagagerek over het hele vak, met een onderbreking bij het toilet. */
function hangRekken(uit: Treinplan, { van, tot, vloer, rek }: Zitvak) {
  for (const kant of [-1, 1] as const) {
    const wc = uit.toiletten.find((plek) => plek.vloer === vloer && plek.tot > van && plek.van < tot && (plek.kant === kant || plek.ruim));
    const om = wc && wc.kant !== kant ? OM_TOILET : 0;
    for (const [a, b] of wc ? [[van, wc.van - om], [wc.tot + om, tot]] as const : [[van, tot]] as const) {
      if (b - a > 0.8) uit.rekken.push({ van: a + 0.05, tot: b - 0.05, kant, hoogte: vloer + rek.boven, diep: rek.diep });
    }
  }
}

/** Vult een stuk trein op één hoogte: banken bij de ramen, klapstoelen waar geen raam zit. */
export function vulVak(uit: Treinplan, omtrek: Omtrek, vak: Zitvak, soort: Treinsoort) {
  const banken = bankenBij(vak.ramen, vak.van, vak.tot);
  banken.forEach((bank, i) => vulBank(uit, omtrek, vak, bank, i, soort));
  if (banken.length) hangRekken(uit, vak);
  if (!vak.bagage) return;
  let begin = vak.van;
  for (const { van, tot } of [...banken, { van: vak.tot, tot: vak.tot }]) {
    if (van - begin > 0.7) {
      for (const kant of [-1, 1] as const) {
        const vrij = klapstoelen(omtrek, begin + 0.05, van - 0.05, vak.vloer, kant);
        uit.klapstoelen.push(...vrij.filter(({ langs }) => !bijToilet(uit, kant, langs - 0.26, langs + 0.26, vak.vloer)));
      }
    }
    begin = Math.max(begin, tot);
  }
}
