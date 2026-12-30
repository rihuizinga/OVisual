import { NAAR_ACHTER, NAAR_RECHTS } from './stelsel';
import type { Winkelmaat, Zijdeur } from './typen';
import { BAK, BAK_M, DEUR_M, HOEK_M, KOELING, Zetter, type Opstelling } from './zetter';

const [BANK, TAFEL, SPIT] = [{ diep: 0.46, hoog: 0.46 }, { breed: 0.65, diep: 0.65, hoog: 0.74 }, { diep: 0.46, hoog: 1.9 }];
/** Van het midden van een tafel tot de zitplek op de bank, en tussen twee tafels. */
const [ZIT_M, TUSSEN_M] = [0.56, 1.25];
/** Voorkant van de toonbank vanaf de wand, en hoe diep hij is. */
const [BALIE_VOOR_M, BALIE_DIEP_M] = [1.35, 0.7];
/** Hier begint de toonbank, en zo lang is hij hooguit. */
const [BEGIN_M, BALIE_M] = [1.5, 5];
const SPIT_M = 0.95;
/** Tussen de laatste tafel en de deur in de zijwand blijft dit vrij. */
const BIJ_DEUR_M = 0.6;

/**
 * Eethuis waar je doorheen loopt: links de lange toonbank met de spitten erachter en daarna de koeling, rechts een bank met tafeltjes, en
 * achterin rechts de tweede deur. Zo staat het op foto's van de eigenaar; de maten zijn geschat.
 */
export function doorloop(maat: Winkelmaat, { van }: Zijdeur): Opstelling {
  const { breed, diep } = maat;
  const [zetter, half] = [new Zetter(maat), breed / 2];
  const koelte = diep - 0.3 - 2 * DEUR_M;
  const lang = Math.min(BALIE_M, koelte - BEGIN_M - 0.3);
  const eind = BEGIN_M + lang;
  zetter.zet('toonbank', {
    x: -half + BALIE_VOOR_M, z: -(BEGIN_M + eind) / 2, hoek: NAAR_RECHTS, breed: lang, diep: BALIE_DIEP_M, hoog: 1.02,
  });
  // Het vlees draait vooraan, zodat je het vanaf de hal al ziet.
  zetter.opzij(-1, 'grill', BEGIN_M + 0.1, BEGIN_M + 0.1 + SPIT_M, SPIT);
  zetter.opzij(-1, 'achterwand', BEGIN_M + 0.14 + SPIT_M, eind - 0.1, { diep: 0.36, hoog: 1.9 });
  zetter.opzij(-1, 'koeling', koelte, koelte + 2 * DEUR_M, KOELING, ['drinken']);
  zetter.opzij(1, 'bak', 0.16, 0.16 + BAK_M, BAK);
  const tot = van - BIJ_DEUR_M;
  zetter.opzij(1, 'bank', 0.7, tot, BANK);
  const x = half - HOEK_M - BANK.diep / 2 - 0.06 - ZIT_M;
  for (let z = 0.8; z + TAFEL.diep <= tot; z += TUSSEN_M) zetter.zet('tafel', { x, z: -z, hoek: NAAR_ACHTER, ...TAFEL });
  return { meubels: zetter.meubels, sluis: null };
}
