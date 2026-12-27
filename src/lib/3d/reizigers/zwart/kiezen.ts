import type { Toeval } from '@/lib/rekenen/toeval';
import type { Uiterlijk } from '../../personage/uiterlijk';
import type { Reiziger } from '../typen';
import type { Zwartrit, Zwartsoort } from './typen';

/** Een volwassene of tiener met de handen vrij kan over een poortje; anders gaat iemand mee achter een ander. */
export const kanSpringen = ({ lijf, accessoires }: Uiterlijk): boolean =>
  (lijf.leeftijd === 'volwassen' || lijf.leeftijd === 'tiener') && !accessoires.koffer && !accessoires.stok;

/** Wat iemand in deze rij nu zou kunnen. Naar het uiterlijk kijken we verder niet. */
export function mogelijkheden({ loper: { poort }, uiterlijk, gezelschap, aandacht, rit, zwart }: Reiziger): Zwartsoort[] {
  if (!poort || poort.fase !== 'rij' || gezelschap || aandacht || rit || zwart || uiterlijk.lijf.leeftijd === 'kind') return [];
  const { rij } = poort.poort;
  const welke = rij.indexOf(poort.beurt);
  if (welke === 0 && rij.every(({ kant }) => kant === poort.beurt.kant)) return kanSpringen(uiterlijk) ? ['springt'] : [];
  const voor = rij[welke - 1];
  const eerste = welke === 1 && voor?.kant === poort.beurt.kant && voor.loper.poort?.fase !== 'door';
  return eerste ? ['glipt mee'] : [];
}

/** Loot wie het doet: iedereen die het nu kan, heeft evenveel kans. */
export function kiesZwartrijder(kansen: readonly Reiziger[], soort: Zwartsoort, toeval: Toeval): Reiziger | undefined {
  const kan = kansen.filter((r) => mogelijkheden(r).includes(soort));
  return kan[Math.floor(toeval() * kan.length)];
}

export function begin(r: Reiziger, soort: Zwartsoort): Zwartrit {
  const poort = r.loper.poort!;
  const achter = soort === 'glipt mee' ? poort.poort.rij[0]!.loper : undefined;
  return { soort, poort, achter, fase: 'nadert', sec: 0, voortgang: 0, begin: 0, vaart: 0, gemeld: false };
}
