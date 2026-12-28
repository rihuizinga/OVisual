import { klem, meng, vloeiend } from '@/lib/rekenen/getal';
import { LETTERS, OOG_BOVEN } from './vormen';

/** Een haal van de pen: hoe ver hij is, en waar de nog verse gele inkt begint. */
export interface Haal { readonly tot: number; readonly vers: readonly number[] }
export interface Biels { readonly y: number; readonly half: number; readonly dik: number; readonly zicht: number }

/** Alles in seconden. */
const OOG = { van: 0.1, duur: 0.85 };
const RIT = { van: 0.55, duur: 1.45 };
const PEN = { van: 1.75, tempo: 235, optillen: 0.035 };
const INKT = [0.18, 0.15, 0.12, 0.09, 0.06];
const KNIPPER = 0.36;

/** Het verdwijnpunt van het spoor. Alles op de grond ligt op `HORIZON + GROND / afstand`; de trein staat stil op afstand 1. */
export const HORIZON = 30.25;
const GROND = 19.25;
const ONDERKANT = 59;
/** Tussen twee bielzen; zo komen er bij stilstand precies twee op de plek van het logo. */
const BIELSAFSTAND = 1 - GROND / (55.5 - HORIZON);
const VER_WEG = 26;

const deel = (t: number, van: number, duur: number) => klem((t - van) / duur);
const uitlopend = (p: number) => 1 - (1 - p) ** 3;

/** De pen remt in elke hoek en trekt daarna weer op. */
export function penstand(p: number, hoeken: readonly number[]): number {
  const grenzen = [0, ...hoeken, 1];
  const i = Math.max(0, grenzen.findLastIndex((g, n) => g <= p && n < grenzen.length - 1));
  const [van, tot] = [grenzen[i]!, grenzen[i + 1]!];
  const x = klem((p - van) / (tot - van));
  return meng(van, tot, meng(x, vloeiend(x), 0.75));
}

const haal = (t: number, van: number, duur: number, hoeken: readonly number[] = []): Haal => {
  const op = (moment: number) => penstand(deel(moment, van, duur), hoeken);
  return { tot: op(t), vers: INKT.map((traag) => op(t - traag)) };
};

const schema = LETTERS.reduce<{ van: number; duur: number }[]>((rij, { lengte }) => {
  const vorige = rij.at(-1);
  const van = vorige ? vorige.van + vorige.duur + PEN.optillen : PEN.van;
  return [...rij, { van, duur: 0.05 + lengte / PEN.tempo }];
}, []);
const WOORD_AF = schema.at(-1)!.van + schema.at(-1)!.duur;
const PUNT = WOORD_AF + 0.08;
const KNIPPERT = PUNT + 0.4;
/** Zo lang duurt de hele animatie. Daarna staat het logo stil zoals het hoort. */
export const LOGO_DUUR = KNIPPERT + 0.75;

function bielzen(gereden: number, zicht: number, trein: number): Biels[] {
  const rij: Biels[] = [];
  // De camera rijdt voor de trein uit: de bielzen schuiven dus van je af, onder de trein.
  const schuif = gereden % BIELSAFSTAND;
  for (let n = -2; n < 14; n++) {
    const afstand = 1 + (n - 1) * BIELSAFSTAND - schuif;
    if (afstand <= 0.1) continue;
    const hoogte = GROND / afstand;
    const [boven, y] = [hoogte - 16.25 * trein, HORIZON + hoogte];
    // Op de grond wordt alles kwadratisch platter naar de horizon, ook de biels zelf.
    const plat = klem(hoogte / GROND) ** 2;
    const helder = klem(plat * 6) * klem(boven / (2.5 * trein + 0.4)) * klem((ONDERKANT - 1 - y) / 2) * zicht;
    if (helder > 0) rij.push({ y, half: 0.364 * hoogte, dik: 3 * plat, zicht: helder });
  }
  return rij;
}

function rit(t: number) {
  const p = deel(t, RIT.van, RIT.duur);
  const afstand = 1 + VER_WEG * (1 - p) ** 3.2;
  const na = Math.max(0, t - RIT.van - RIT.duur * 0.9);
  // Bij het remmen duikt de neus even, en veert dan terug.
  const veer = Math.exp(-7 * na) * Math.sin(15 * na);
  const zicht = uitlopend(deel(t, RIT.van, 0.3));
  const uit = deel(t, RIT.van + RIT.duur + 0.15, 0.45);
  const knipoog = Math.sin(Math.PI * deel(t, KNIPPERT + KNIPPER, 0.36)) ** 2;
  return {
    trein: { maat: 1 / afstand, duik: veer * 0.9, zicht },
    lampen: Math.max(zicht * (1 - vloeiend(uit)), knipoog),
    spoor: { zicht, boven: HORIZON + 16.25 / afstand, onder: meng(HORIZON, ONDERKANT, uitlopend(deel(t, RIT.van, 0.55))) },
    bielzen: bielzen(2.6 * (1 - p) ** 2.4, zicht, 1 / afstand),
  };
}

/** Hoe ver het oog dicht is: snel dicht, rustig open. */
const dicht = (t: number) => {
  const p = deel(t, KNIPPERT, KNIPPER);
  return p < 0.4 ? vloeiend(p / 0.4) : 1 - vloeiend((p - 0.4) / 0.6);
};

function oogleden(mate: number) {
  const [a, b, c, d, e, f, g] = OOG_BOVEN.map(([x, open, toe]) => `${x} ${meng(open, toe, mate).toFixed(2)}`);
  const boven = `C${b} ${c} ${d}C${e} ${f} ${g}`;
  return { oog: `M19 44.5C13 42 8.5 38 ${a}${boven}C55.5 38 51 42 45 44.5`, binnen: `M${a}${boven}V70H4Z` };
}

/** Het hele logo op één moment. Dezelfde berekening tekent het logo in de app en in de film. */
export function logoBeeld(t: number) {
  const punt = deel(t, PUNT, 0.22);
  return {
    ...oogleden(dicht(t)),
    ooglijn: haal(t, OOG.van, OOG.duur, [0.17, 0.83]),
    ...rit(t),
    letters: schema.map(({ van, duur }, i) => haal(t, van, duur, LETTERS[i]!.hoeken)),
    // De punt valt op zijn plek en veert één keer.
    punt: punt === 0 ? 0 : 1 + 0.6 * (1 - punt) * Math.cos(punt * 7),
    puntVers: 1 - deel(t, PUNT + 0.12, 0.25),
  };
}
export type LogoBeeld = ReturnType<typeof logoBeeld>;
