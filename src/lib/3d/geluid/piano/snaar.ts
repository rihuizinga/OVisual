import { band, maakGolf, maakToeval, opPiek, type Golf } from '../klank/dsp';

/** Eén berekende klank dient voor vijf halve tonen: de rest speelt hem iets sneller of trager af. */
const [LAAGSTE, STAP] = [22, 4];
export const SNAREN = 22;
export const snaarVan = (toets: number) => Math.min(SNAREN - 1, Math.max(0, Math.round((toets - LAAGSTE) / STAP)));
export const toonVan = (snaar: number) => LAAGSTE + snaar * STAP;
export const hertz = (toets: number) => 440 * 2 ** ((toets - 69) / 12);

const MAX_BOVENTONEN = 34;
/** De hamer raakt de snaar op een achtste; boventonen met daar een knoop hoor je bijna niet. */
const HAMERPLEK = 1 / 8;

/** Een echte snaar is een beetje stijf, dus zijn boventonen zitten steeds iets te hoog. Dat maakt het een piano en geen orgel. */
const stijfheid = (toets: number) => 5e-5 * Math.exp(0.085 * Math.max(0, toets - 40)) + 3e-4 * Math.exp((21 - toets) / 8);

const duurVan = (toets: number) => Math.min(6, Math.max(1.3, 7.2 - (toets - 21) * 0.075));

interface Boventoon {
  hz: number;
  sterkte: number;
  /** Seconden tot de toon nog ruim een derde over heeft. */
  kort: number;
  lang: number;
}

function boventonen(toets: number, rate: number): Boventoon[] {
  const [grond, stijf] = [hertz(toets), stijfheid(toets)];
  const lang = 9 * Math.exp(-(toets - 21) / 30);
  return Array.from({ length: MAX_BOVENTONEN }, (_, i) => i + 1)
    .map((n) => {
      const hz = n * grond * Math.sqrt(1 + stijf * n * n);
      const rem = 1 + (hz / 1500) ** 1.15;
      const sterkte = (Math.abs(Math.sin(Math.PI * n * HAMERPLEK)) + 0.06) / n ** 0.75 * Math.exp(-hz / 3400);
      return { hz, sterkte, kort: lang / rem / 4, lang: lang / rem };
    })
    // Onder 60 hertz hoor je op een telefoon niets, maar een koptelefoon laat het wel dreunen.
    .map((toon) => (toon.hz < 60 ? { ...toon, sterkte: toon.sterkte * 0.4 } : toon))
    .filter(({ hz }) => hz < rate * 0.42);
}

/** Telt één boventoon van één snaar erbij. Draait een wijzer rond in plaats van steeds een sinus uit te rekenen. */
function telBij(golf: Golf, rate: number, hz: number, sterkte: number, tau: number, begin: number) {
  const stap = (2 * Math.PI * hz) / rate;
  const krimp = Math.exp(-1 / (tau * rate));
  const [c, s] = [Math.cos(stap) * krimp, Math.sin(stap) * krimp];
  let [x, y] = [Math.cos(begin) * sterkte, Math.sin(begin) * sterkte];
  for (let i = 0; i < golf.length; i++) {
    golf[i]! += y;
    [x, y] = [x * c - y * s, x * s + y * c];
  }
}

/** De doffe tik van hamer en toets tegen het hout. */
function hamer(golf: Golf, rate: number, toets: number, hard: number) {
  const ruis = maakToeval(toets);
  const [hout, vilt] = [band(180, rate, 1.2), band(Math.min(3200, hertz(toets) * 3), rate, 0.9)];
  for (let i = 0; i < golf.length && i < rate * 0.09; i++) {
    const [wit, t] = [ruis() * 2 - 1, i / rate];
    golf[i]! += (hout(wit) * 1.3 * Math.exp(-t / 0.022) + vilt(wit) * 0.5 * Math.exp(-t / 0.007)) * hard;
  }
}

/**
 * Pianotoon, helemaal uitgerekend: twee bijna gelijke snaren per toets, stijve boventonen, snel uitklinken en een lange staart,
 * en de tik van de hamer. Geen opname van een piano, en ook niet daarvan afgeleid.
 */
export function pianotoon(rate: number, snaar: number): Golf {
  const toets = toonVan(snaar);
  const [duur, toeval] = [duurVan(toets), maakToeval(100 + toets)];
  const golf = maakGolf(duur, rate, () => 0);
  // Twee snaren zweven langzaam tegen elkaar; dat leeft, waar één snaar dood klinkt.
  const zweef = 0.00016 + 0.0009 / hertz(toets) ** 0.35;
  for (const { hz, sterkte, kort, lang } of boventonen(toets, rate)) {
    const fase = toeval() * 0.6;
    telBij(golf, rate, hz * (1 - zweef), sterkte * 0.62, kort, fase);
    telBij(golf, rate, hz * (1 + zweef), sterkte * 0.38, lang, fase);
  }
  hamer(golf, rate, toets, 0.22 + 0.2 * (toets / 108));
  const [op, af] = [0.0015 * rate, golf.length * 0.75];
  for (let i = 0; i < golf.length; i++) golf[i]! *= Math.min(1, i / op) * Math.min(1, (golf.length - i) / (golf.length - af));
  return opPiek(golf, rate, 0.8);
}
