import { losseLetters } from '../../../merken/losseLetters';
import type { Merktekening } from '../../../merken/merk';
import { starbucksRond, winkelmerk } from '../../../merken/winkels';
import type { Punt } from '../../../spoor/spoorpad';
import { BLAD, GLAS_Z } from '../../indeling/pui';
import type { Indeling } from '../../indeling/typen';
import { kleur } from '../bouwer';
import type { Werk } from '../koeling';
import { bouwBloemen } from './bloemen';

const STAAL = kleur('#17191b');
const [STIJL_M, RUIT_M] = [0.055, 1.3];
/** Boven de vouwdeur loopt een balk, met glas erboven als het plafond hoger is. */
const BALK = { y: BLAD.hoog + 0.02, hoog: 0.09 };
/** Het logo hangt op ooghoogte op de ruit naast de deur. */
const LOGO = { straal: 0.36, y: 1.55, px: 256 };

type Maat = Pick<Indeling, 'breed' | 'hoog' | 'pui'>;

interface Ruit {
  van: Punt;
  tot: Punt;
  y: readonly [van: number, tot: number];
}

/** Waar de stijlen staan aan één kant, vanaf de deur naar de wand. */
function stijlen({ breed }: Maat, deur: number): number[] {
  const rand = breed / 2 - STIJL_M / 2;
  const aantal = Math.max(1, Math.round((rand - deur) / RUIT_M));
  return Array.from({ length: aantal + 1 }, (_, i) => deur + ((rand - deur) * i) / aantal);
}

/** Al het glas van de pui: de vaste ruiten, het bovenlicht en de bladen van de deur. */
export function puiruiten({ breed, hoog, pui }: Maat): Ruit[] {
  if (!pui) return [];
  const { deur } = pui;
  const boven = hoog - 0.1;
  const balk = BALK.y + BALK.hoog;
  return [
    ...[-1, 1].flatMap((kant): Ruit[] => [
      { van: [kant * deur, GLAS_Z], tot: [kant * (breed / 2), GLAS_Z], y: [0.1, boven] },
      ...BLAD.op.map((op): Ruit => {
        const x = kant * (deur - op);
        return { van: [x, GLAS_Z - 0.04], tot: [x, GLAS_Z - 0.04 - BLAD.breed], y: [0.08, BLAD.hoog - 0.06] };
      }),
    ]),
    ...(boven - balk > 0.1 ? [{ van: [-deur, GLAS_Z], tot: [deur, GLAS_Z], y: [balk, boven] } satisfies Ruit] : []),
  ];
}

/** Het ronde logo van een zaak, of niets. Iets kleiner in zijn eigen kleur, zodat de letters niet tegen de rand komen. */
function rondLogo(naam: string): Merktekening | null {
  const [merk, rond] = [winkelmerk(naam), losseLetters(naam).rond];
  if (!merk) return null;
  if (/starbucks/i.test(naam)) return starbucksRond;
  return rond ? (stift, b, h) => {
    stift.fillStyle = merk.vlak;
    stift.fillRect(0, 0, b, h);
    stift.translate(b * 0.08, h * 0.05);
    stift.scale(0.84, 0.84);
    rond(stift, b, h);
  } : null;
}

/** Zwarte stijlen en regels, de gevouwen deuren, een rond logo op het glas en soms bloemen buiten. */
export function bouwPui(werk: Werk, { breed, hoog, pui }: Indeling, naam: string) {
  if (!pui) return;
  const { bouw, gloed, vel } = werk;
  const { deur, bloemen } = pui;
  bouw.zet();
  const balk = (x0: number, x1: number, y: number, h: number) =>
    bouw.doos({ op: [(x0 + x1) / 2, y, GLAS_Z], maat: [Math.abs(x1 - x0), h, STIJL_M], kleur: STAAL });
  balk(-breed / 2, breed / 2, hoog - 0.1, 0.1);
  balk(-deur, deur, BALK.y, BALK.hoog);
  const rond = rondLogo(naam);
  const beeld = rond && vel.beeld(`pui ${naam}`, LOGO.px, LOGO.px, rond);
  for (const kant of [-1, 1]) {
    const op = stijlen({ breed, hoog, pui }, deur);
    bouw.zet();
    balk(kant * deur, (kant * breed) / 2, 0, 0.1);
    for (const x of op) bouw.doos({ op: [kant * x, 0.1, GLAS_Z], maat: [STIJL_M, hoog - 0.2, STIJL_M], kleur: STAAL });
    for (const uit of BLAD.op) blad(werk, kant * (deur - uit));
    if (!beeld) continue;
    const midden = kant * ((op[0]! + op[1]!) / 2);
    gloed.zet().schijf([midden, LOGO.y, GLAS_Z + 0.012], LOGO.straal, beeld);
    gloed.zet(0, 0, 0, Math.PI).schijf([-midden, LOGO.y, -GLAS_Z + 0.012], LOGO.straal, beeld);
  }
  if (bloemen) bouwBloemen(werk, bloemen);
}

/** Kozijn van een deurblad dat dwars op de pui staat. */
function blad({ bouw }: Werk, x: number) {
  const [dik, midden] = [0.035, GLAS_Z - 0.04 - BLAD.breed / 2];
  bouw.zet();
  for (const y of [0.02, BLAD.hoog - 0.06]) bouw.doos({ op: [x, y, midden], maat: [dik, 0.06, BLAD.breed], kleur: STAAL });
  for (const kant of [-1, 1]) {
    bouw.doos({ op: [x, 0.08, midden + kant * (BLAD.breed / 2 - dik / 2)], maat: [dik, BLAD.hoog - 0.14, dik], kleur: STAAL });
  }
}
