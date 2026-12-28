import type { Verf } from '../bouwer';
import { RAAM, type Kleur, type Pandstijl, type Topsoort } from '../typen';
import { topvorm, type Punt2 } from './topvorm';
import { effen, type Wand } from './wand';

/** De topgevel staat iets voor de muur en steekt boven het dak uit. */
const [VOOR, ACHTER, BOVEN_DAK_M] = [0.07, -0.28, 0.45];
const STEEN: Kleur = [184, 174, 150];
/** Zo hoog moet een top zijn voor een zoldervenster. */
const VENSTER_VANAF = 1.9;

interface Top {
  wand: Wand;
  soort: Exclude<Topsoort, 'lijst'>;
  goot: number;
  /** Hoogste punt van het dak achter de gevel. */
  nok: number;
  verf: Verf;
  stijl: Pick<Pandstijl, 'kozijn' | 'muurmateriaal'>;
}

/** Dekstenen op alles wat naar boven kijkt, zoals de treden van een trapgevel. */
function zetDekstenen(wand: Wand, midden: number, [ax, ay]: Punt2, [bx, by]: Punt2, dek: Verf) {
  if (ax - bx < 0.03) return;
  for (const kant of [1, -1]) {
    const [buiten, binnen] = [midden + kant * (ax + 0.05), midden + kant * bx];
    const hoeken = (uit: number) => [[buiten, ay, uit], [binnen, by, uit], [binnen, by + 0.1, uit], [buiten, ay + 0.1, uit]] as const;
    const [a, b, c, d] = hoeken(VOOR + 0.05);
    const [, , cc, dd] = hoeken(ACHTER);
    wand.vlak([a, b, c, d], [0, 0, 1], dek);
    const [op, opzij] = [ax - bx, by - ay];
    const lang = Math.hypot(op, opzij);
    wand.vlak([d, c, cc, dd], [(kant * opzij) / lang, op / lang, 0], dek);
  }
}

/** Gebogen stukken natuursteen links en rechts van een halsgevel. */
function zetKlauwen(wand: Wand, midden: number, rechts: readonly Punt2[], steen: Verf) {
  const [[half, voet], , [hals]] = rechts as [Punt2, Punt2, Punt2];
  const hoog = (rechts.at(-1)![1] - voet) * 0.62;
  const punten = [0, 0.3, 0.65, 1].map((deel): Punt2 => [half - 0.1 - (half - 0.1 - hals) * deel, voet + 0.1 + hoog * deel ** 2.2]);
  for (const kant of [1, -1]) {
    punten.slice(1).forEach(([bx, by], i) => {
      const [ax, ay] = punten[i]!;
      const [a, b] = [midden + kant * ax, midden + kant * bx];
      wand.vlak([[a, voet, VOOR + 0.02], [b, voet, VOOR + 0.02], [b, by, VOOR + 0.02], [a, ay, VOOR + 0.02]], [0, 0, 1], steen);
    });
  }
}

/** Zet een topgevel boven de goot. Kost ongeveer 60 tot 130 driehoeken. */
export function zetTopgevel({ wand, soort, goot, nok, verf, stijl }: Top) {
  const [half, top] = [wand.breed / 2, nok + BOVEN_DAK_M];
  const rechts = topvorm(soort, { half, goot, top });
  const [midden, gebouw] = [half, verf.gebouw];
  const venster = top - goot > VENSTER_VANAF && wand.breed > 3.2;
  const muur: Verf = {
    ...verf, materiaal: verf.materiaal % 32,
    detail: [(venster ? RAAM.zolder : RAAM.geen) + Math.floor(verf.detail[0] / 16) * 16, 0, verf.detail[2], goot * 4],
  };
  const steen = effen(gebouw, stijl.muurmateriaal === 'stuc' ? [214, 208, 192] : STEEN, 'stuc');
  rechts.slice(1).forEach((b, i) => {
    const a = rechts[i]!;
    const [[ax, ay], [bx, by]] = [a, b];
    zetDekstenen(wand, midden, a, b, steen);
    if (by - ay < 0.01) return;
    for (const [uit, voor] of [[VOOR, 1], [ACHTER, -1]] as const) {
      wand.vlak([[midden - ax, ay, uit], [midden + ax, ay, uit], [midden + bx, by, uit], [midden - bx, by, uit]], [0, 0, voor],
        voor > 0 ? muur : { ...muur, detail: [0, 0, muur.detail[2], goot * 4] }, wand.breed, top);
    }
    if (ax - bx > 0.03) return;
    for (const kant of [1, -1]) {
      const x = midden + kant * ax;
      wand.vlak([[x, ay, ACHTER], [x, ay, VOOR], [x, by, VOOR], [x, by, ACHTER]], [kant, 0, 0], { ...muur, detail: [0, 0, 128, 8] });
    }
  });
  // Een band van steen verbergt de naad tussen de muur en de top.
  wand.blok([0, goot - 0.12, 0], [wand.breed, goot + 0.04, VOOR + 0.05], steen, true);
  if (soort === 'hals') zetKlauwen(wand, midden, rechts, steen);
}
