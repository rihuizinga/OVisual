import { maakToeval, type Stift } from '../basis/tekenvel';

export const VLOKVEL_PX = 512;
/** Vier bij vier vakken, met in elk vak een andere vlok. */
export const PER_RIJ = 4;
const VAK = VLOKVEL_PX / PER_RIJ;

type Toeval = () => number;
type Lijn = readonly [x0: number, y0: number, x1: number, y1: number];

/** Eén arm, van het midden naar boven: een steel met takken, soms een ruit of een stip aan het eind. */
function arm(toeval: Toeval, lang: number) {
  const lijnen: Lijn[] = [[0, 0, 0, -lang]];
  const takken = 2 + Math.floor(toeval() * 3);
  const schuin = 0.55 + toeval() * 0.35;
  for (let i = 0; i < takken; i++) {
    const [plek, tak] = [lang * (0.3 + (0.6 * i) / takken), lang * (0.18 + toeval() * 0.24)];
    for (const kant of [-1, 1]) lijnen.push([0, -plek, kant * Math.sin(schuin) * tak, -plek - Math.cos(schuin) * tak]);
  }
  return { lijnen, eind: Math.floor(toeval() * 3), hart: toeval() > 0.5, maat: lang * (0.06 + toeval() * 0.05) };
}

function tekenVlok(stift: Stift, toeval: Toeval) {
  const lang = VAK * 0.4;
  const { lijnen, eind, hart, maat } = arm(toeval, lang);
  stift.lineWidth = VAK * (0.022 + toeval() * 0.016);
  for (let i = 0; i < 6; i++) {
    stift.beginPath();
    for (const [x0, y0, x1, y1] of lijnen) {
      stift.moveTo(x0, y0);
      stift.lineTo(x1, y1);
    }
    if (hart) {
      stift.moveTo(0, -lang * 0.24);
      stift.lineTo(Math.sin(Math.PI / 3) * lang * 0.24, -Math.cos(Math.PI / 3) * lang * 0.24);
    }
    stift.stroke();
    stift.beginPath();
    if (eind === 0) stift.arc(0, -lang, maat, 0, 7);
    if (eind === 1) for (const [x, y] of [[0, -lang - maat], [maat, -lang], [0, -lang + maat], [-maat, -lang]] as const) stift.lineTo(x, y);
    stift.fill();
    stift.rotate(Math.PI / 3);
  }
}

/** Zestien eigen sneeuwvlokken met zachte randen, wit op zwart: zwart telt bij licht niet mee. */
export function tekenVlokvel(stift: Stift) {
  const toeval = maakToeval(1206);
  stift.fillStyle = '#000000';
  stift.fillRect(0, 0, VLOKVEL_PX, VLOKVEL_PX);
  [stift.strokeStyle, stift.fillStyle, stift.lineCap, stift.lineJoin] = ['#ffffff', '#ffffff', 'round', 'round'];
  [stift.shadowColor, stift.shadowBlur] = ['#ffffff', 5];
  for (let i = 0; i < PER_RIJ ** 2; i++) {
    stift.save();
    stift.translate(((i % PER_RIJ) + 0.5) * VAK, (Math.floor(i / PER_RIJ) + 0.5) * VAK);
    tekenVlok(stift, toeval);
    stift.restore();
  }
}

/** Plek van een vlok op het vel, als hoeken van 0 tot 1. */
export function vlokvak(nummer: number): [links: number, onder: number, rechts: number, boven: number] {
  const [x, y] = [nummer % PER_RIJ, Math.floor(nummer / PER_RIJ) % PER_RIJ];
  return [x / PER_RIJ, 1 - (y + 1) / PER_RIJ, (x + 1) / PER_RIJ, 1 - y / PER_RIJ];
}

export interface Vlok {
  x: number;
  z: number;
  /** Doorsnee in meters. */
  maat: number;
  draai: number;
  nummer: number;
  kracht: number;
}

/** Vlokken van 25 tot 90 centimeter in een kring, zonder dat ze over elkaar vallen; naar de rand toe zwakker. */
export function strooiVlokken(aantal: number, straal: number): Vlok[] {
  const toeval = maakToeval(77);
  const vlokken: Vlok[] = [];
  for (let poging = 0; vlokken.length < aantal && poging < 4000; poging++) {
    const maat = 0.9 - 0.65 * (vlokken.length / (aantal - 1)) ** 1.15;
    const [hoek, ver] = [toeval() * Math.PI * 2, Math.sqrt(toeval()) * (straal - maat / 2)];
    const [x, z] = [Math.cos(hoek) * ver, Math.sin(hoek) * ver];
    if (vlokken.some((ander) => Math.hypot(ander.x - x, ander.z - z) < (ander.maat + maat) * 0.46)) continue;
    vlokken.push({ x, z, maat, draai: toeval() * Math.PI, nummer: vlokken.length, kracht: 1 - 0.45 * (ver / straal) ** 2 });
  }
  return vlokken;
}
