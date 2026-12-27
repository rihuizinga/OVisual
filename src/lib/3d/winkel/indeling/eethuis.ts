import { NAAR_VOREN } from './stelsel';
import type { Winkelmaat } from './typen';
import type { Eethuis } from './zaken';
import { BAK, BAK_M, DEUR_M, HOEK_M, KOELING, Zetter, type Opstelling } from './zetter';

const BANK = { diep: 0.46, hoog: 0.46 };
const GRILL = { breed: 0.95, diep: 0.46, hoog: 1.9 };
const TAFEL = { breed: 0.65, diep: 0.65, hoog: 0.74 };
/** Van het midden van een tafel tot de zitplek op de bank, net zo ver als tot de stoel ertegenover. */
const ZIT_M = 0.56;
/** Ruim genoeg om tussen twee tafels door bij de bank te komen. */
const TUSSEN_M = 1.2;
/** Hier begint de bank, achter de gevouwen deur en de prullenbak. */
const BEGIN_M = 0.7;
const [BALIE_VOOR_M, BALIE_DIEP_M] = [1.35, 0.7];
/** Rechts van de toonbank blijft dit vrij: wie zijn eten ophaalt, staat dan niet tegen de muur. */
const NAAST_M = 0.45;
/** Smaller past er naast de toonbank geen zithoek. */
const MET_BANK_M = 5.6;

/** Eethuis: ondiepe zaak met warm eten; links een houten bank langs de hele wand met tafeltjes, rechts achterin de toonbank. */
export function eethuis(maat: Winkelmaat, { koeling = ['drinken'] }: Eethuis): Opstelling {
  const { breed, diep } = maat;
  const zetter = new Zetter(maat);
  const half = breed / 2;
  const metBank = breed >= MET_BANK_M;
  const lang = metBank ? Math.min(3.6, breed * 0.52) : breed - 1.4;
  const balie = half - NAAST_M - lang / 2;
  zetter.zet('toonbank', { x: balie, z: -diep + BALIE_VOOR_M, hoek: NAAR_VOREN, breed: lang, diep: BALIE_DIEP_M, hoog: 1.02 });
  // Rechts achterin wordt gekookt, zodat je het vanuit de hal al ziet.
  const rechts = half - HOEK_M;
  zetter.achter('grill', rechts - GRILL.breed, rechts, GRILL);
  zetter.achter('achterwand', balie - lang / 2, rechts - GRILL.breed - 0.04, { diep: 0.36, hoog: 2.2 });
  // Vooraan, zodat je bij de toonbank langs elkaar kunt.
  const deuren = diep >= 5 ? koeling : koeling.slice(0, 1);
  if (diep >= 4) zetter.opzij(1, 'koeling', 0.45, 0.45 + deuren.length * DEUR_M, KOELING, deuren);
  zetter.opzij(-1, 'bak', 0.16, 0.16 + BAK_M, BAK);
  if (!metBank) return { meubels: zetter.meubels, sluis: null };

  zetter.opzij(-1, 'bank', BEGIN_M, diep - 0.08, BANK);
  const x = -half + HOEK_M + BANK.diep / 2 + 0.06 + ZIT_M;
  for (let z = BEGIN_M + 0.1; z + TAFEL.diep <= diep - 0.1; z += TUSSEN_M) {
    // `z` van een tafel is zijn achterkant.
    zetter.zet('tafel', { x, z: -z - TAFEL.diep, hoek: NAAR_VOREN, ...TAFEL });
  }
  return { meubels: zetter.meubels, sluis: null };
}
