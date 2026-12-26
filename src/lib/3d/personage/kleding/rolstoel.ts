import { STOELMAAT } from '../beweging/rolstoel/rolstoel';
import { Bouwsel } from '../vorm/bouwsel';
import { BOT, vast, type Weger } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { streng } from '../vorm/streng';
import type { V3 } from '../vorm/veld';
import { blok } from './spullen';

const FRAME = vast(BOT.stoel);
const { wiel: WIEL, hoepel: HOEPEL, spoor: SPOOR, hoepelspoor: HOEPELSPOOR, handvat: HANDVAT, voetplaat: PLAAT } = STOELMAAT;
const DIEP = 0.34;

/** Buis langs een paar punten, met een ronde bocht ertussen. */
function buis(bouw: Bouwsel, punten: readonly V3[], dik: number, stof: number, rijen = punten.length * 3) {
  const lijn = (t: number): V3 => {
    const waar = t * (punten.length - 1);
    const i = Math.min(punten.length - 2, Math.floor(waar));
    const [a, b, deel] = [punten[i]!, punten[i + 1]!, waar - i];
    return [0, 1, 2].map((k) => a[k]! + (b[k]! - a[k]!) * deel) as unknown as V3;
  };
  streng(bouw, lijn, () => dik, [7, rijen], { stof, weeg: FRAME, beide: true });
}

/** Ring om de as van een wiel. */
function ring(bouw: Bouwsel, x: number, straal: number, dik: number, stof: number, weeg: Weger, [rond, om]: readonly [number, number]) {
  const punt = (u: number, v: number): V3 => {
    const [a, b] = [(v === 1 ? 0 : v) * Math.PI * 2, u * Math.PI * 2];
    const r = straal + Math.cos(b) * dik;
    return [x + Math.sin(b) * dik, Math.cos(a) * r, Math.sin(a) * r];
  };
  bouw.lap({ kolommen: rond, rijen: om, punt }, { stof, weeg, groei: 0 });
}

function achterwiel(bouw: Bouwsel, bot: number, kant: 1 | -1) {
  const weeg = vast(bot);
  ring(bouw, 0, WIEL - 0.014, 0.014, STOF.donker, weeg, [8, 36]);
  ring(bouw, 0, WIEL - 0.034, 0.009, STOF.metaal, weeg, [5, 36]);
  ring(bouw, kant * (HOEPELSPOOR - SPOOR), HOEPEL, 0.0085, STOF.metaal, weeg, [6, 36]);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const scheef = a + (k % 2 ? 0.25 : -0.25);
    const van: V3 = [(k % 2 ? 1 : -1) * 0.018, Math.cos(scheef) * 0.022, Math.sin(scheef) * 0.022];
    const tot: V3 = [0, Math.cos(a) * (WIEL - 0.036), Math.sin(a) * (WIEL - 0.036)];
    const lijn = (t: number) => [0, 1, 2].map((i) => van[i]! + (tot[i]! - van[i]!) * t) as unknown as V3;
    streng(bouw, lijn, () => 0.0018, [3, 1], { stof: STOF.metaal, weeg });
  }
  blok(bouw, { midden: [0, 0, 0], maat: [0.03, 0.026, 0.026], rond: 0.012, stof: STOF.donker, weeg, fijn: 10 });
}

/** Lichte rolstoel met een vast frame; het frame heeft de kleur die iemand kiest. */
export function rolstoel(): Bouwsel {
  const bouw = new Bouwsel();
  const zacht = { stof: STOF.donker, weeg: FRAME, fijn: 14 };
  blok(bouw, { ...zacht, midden: [0, STOELMAAT.zitting - 0.03, -0.13], maat: [0.198, 0.028, 0.215], rond: 0.02 });
  blok(bouw, { ...zacht, midden: [0, 0.67, 0.135], maat: [0.192, 0.15, 0.014], rond: 0.012, kantel: 0.08 });
  blok(bouw, { ...zacht, midden: [0, PLAAT - 0.008, -0.55], maat: [0.15, 0.008, 0.085], rond: 0.006 });
  const [x, zit] = [0.206, STOELMAAT.zitting - 0.055];
  // Zitbuis die naar voren en omlaag loopt tot de voetsteun, en de rug met het handvat.
  buis(bouw, [[x, zit, 0.1], [x, zit, -DIEP + 0.05], [x - 0.004, zit - 0.03, -DIEP - 0.03], [0.155, PLAAT, -0.5]], 0.0125, STOF.koffer);
  buis(bouw, [[x, 0.3, 0.02], [x, zit, 0.1], [HANDVAT.x, HANDVAT.y - 0.03, 0.15], [HANDVAT.x, HANDVAT.y, 0.17]], 0.0115, STOF.koffer);
  buis(bouw, [[HANDVAT.x, HANDVAT.y, 0.155], [HANDVAT.x, HANDVAT.y - 0.008, 0.265]], 0.0165, STOF.donker);
  buis(bouw, [[x, 0.3, 0.01], [x, 0.27, -0.12], [x, 0.24, -0.3]], 0.0105, STOF.koffer);
  buis(bouw, [[x, zit, -0.3], [x, 0.2, -0.3]], 0.0105, STOF.koffer);
  buis(bouw, [[x, 0.2, -0.3], [x, 0.065, -0.275]], 0.009, STOF.metaal);
  buis(bouw, [[0.001, 0.3, 0], [SPOOR, 0.3, 0]], 0.012, STOF.metaal);
  for (const kant of [-1, 1] as const) {
    blok(bouw, { midden: [kant * x, 0.062, -0.27], maat: [0.013, 0.062, 0.062], rond: 0.012, stof: STOF.donker, weeg: FRAME, fijn: 14 });
    // Spatscherm tussen kleding en wiel.
    blok(bouw, { midden: [kant * 0.226, 0.56, -0.05], maat: [0.004, 0.065, 0.15], rond: 0.004, stof: STOF.koffer, weeg: FRAME, fijn: 12 });
    achterwiel(bouw, kant < 0 ? BOT.koffer : BOT.stok, kant);
  }
  return bouw;
}
