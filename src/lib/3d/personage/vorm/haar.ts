import { kortsteDraai } from '@/lib/rekenen/getal';
import type { Uiterlijk } from '../uiterlijk';
import { Bouwsel } from './bouwsel';
import { HOOFD, SCHEDELVELD } from './hoofd';
import { omhul, rondom, verloop } from './mantel';
import { hoofddoek } from './hoofddoek';
import { streng, weegHaar } from './streng';
import { BOT, vast } from './skelet';
import { STOF } from './stof';
import { ellips, glij, heuvel, meng, smelt, tast, type V3, type Veld } from './veld';

type Haarsoort = Uiterlijk['haar']['soort'];
/** Dikte van het haar op een plek van de schedel; hoek 0 is voor, y vanaf het midden van het hoofd. */
type Dikte = (hoek: number, y: number, p: V3) => number;

const korrel = (p: V3, maat: number) => {
  const [x, y, z] = [p[0] * maat, p[1] * maat, p[2] * maat];
  return Math.sin(x + 1.7 * Math.sin(y * 0.9)) * Math.sin(y + 1.3 * Math.sin(z * 1.1)) * Math.sin(z + 1.5 * Math.sin(x * 0.8));
};

/** Haarlijn: hoogte waar het haar begint, van voorhoofd via slaap en oor naar de nek. */
const haarlijn = (hoek: number, voorhoofd: number, nek: number) =>
  verloop(
    [
      [0, voorhoofd],
      [0.45, voorhoofd - 0.004],
      [0.8, voorhoofd - 0.026],
      [1.08, 0.006],
      [1.3, -0.012],
      [1.62, 0.018],
      [1.95, 0.0],
      [2.4, nek],
      [3.2, nek],
    ],
    Math.abs(hoek),
  );

interface Kapsel {
  dikte: Dikte;
  voorhoofd: number;
  nek: number;
  /** Losse punten langs de haarlijn. */
  pluk?: number;
}

/** Plek op de schedel in een richting, met de hoogte ten opzichte van het midden van het hoofd. */
function opSchedel(rx: number, rz: number, hoogte: number, los: number): V3 {
  const r: V3 = [rx * Math.cos(hoogte), Math.sin(hoogte), rz * Math.cos(hoogte)];
  const t = tast(SCHEDELVELD, HOOFD, r, 0.17) + los;
  return [HOOFD[0] + r[0] * t, HOOFD[1] + r[1] * t, HOOFD[2] + r[2] * t];
}

/** Kap over de schedel. De onderrand volgt precies de haarlijn, met een ronde kant eraan. */
export function kap(
  bouw: Bouwsel,
  { dikte, voorhoofd, nek, pluk = 0.003 }: Kapsel,
  [kolommen, rijen]: readonly [number, number],
  stof: number = STOF.haar,
  deel = 0,
) {
  const randen = Array.from({ length: kolommen + 1 }, (_, i) => {
    const h = (i / kolommen) * Math.PI * 2;
    const hoek = kortsteDraai(h);
    const lijn = haarlijn(hoek, voorhoofd, nek) + pluk * (Math.sin(hoek * 9 + 1) + 0.6 * Math.sin(hoek * 23));
    let hoogte = 0;
    for (let k = 0; k < 6; k++) {
      const [x, , z] = opSchedel(Math.sin(hoek), -Math.cos(hoek), hoogte, 0);
      hoogte = Math.atan2(lijn, Math.hypot(x, z));
    }
    return hoogte;
  });
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const hoogte = meng(Math.PI / 2, randen[Math.round(u * kolommen)]!, Math.min(1, v * 1.04));
    const p = opSchedel(rx, rz, hoogte, 0);
    const y = p[1] - HOOFD[1];
    const eigen = dikte(Math.atan2(rx, -rz), y, p);
    // Op de kruin komen alle banen samen; daar telt het gemiddelde.
    const kruin = (dikte(0, y, p) + dikte(1.6, y, p) + dikte(-1.6, y, p) + dikte(3.1, y, p)) / 4;
    const rond = v > 0.97 ? -0.3 : Math.sqrt(Math.max(0.05, 1 - glij(0.8, 1.02, v) * 0.85));
    return opSchedel(rx, rz, hoogte, meng(kruin, eigen, glij(0, 0.4, v)) * rond);
  };
  bouw.lap({ kolommen, rijen, punt }, { stof, deel, weeg: vast(BOT.hoofd), groei: 0, buurt: SCHEDELVELD });
}

/** Lokken: brede golven met een scherpe geul ertussen. */
const lokken = (h: number, y: number, aantal: number, slag = 0) => Math.abs(Math.sin(h * aantal * 0.5 + y * slag)) ** 0.6;

/** Hoger haar boven het voorhoofd, dat naar de kruin toe vlak uitloopt; met de hoek werd dat een punt op het hoofd. */
const kuif = (p: V3, midden: number, breed: number) => glij(0.05, -0.07, p[2]) * heuvel(p[0], midden, breed);

export const KAPPEN = {
  opgeschoren: {
    voorhoofd: 0.066,
    nek: -0.05,
    pluk: 0.0012,
    dikte: (_, y, p) => {
      const op = glij(0.035, 0.07, y);
      return 0.0035 + op * (0.013 + 0.0025 * korrel(p, 210)) + 0.006 * op * kuif(p, 0, 0.08);
    },
  },
  kort: {
    voorhoofd: 0.06,
    nek: -0.06,
    pluk: 0.0045,
    dikte: (h, y, p) => {
      const op = glij(-0.01, 0.07, y);
      return 0.006 + op * 0.01 + 0.0075 * lokken(h, y, 17, 55) * (0.3 + op) + 0.002 * korrel(p, 120) + 0.008 * kuif(p, 0.024, 0.05) * op;
    },
  },
  scheiding: {
    voorhoofd: 0.064,
    nek: -0.062,
    pluk: 0.0025,
    dikte: (_, y, p) => {
      const op = glij(0.0, 0.07, y);
      const lijn = 0.55 + 0.45 * glij(0, 0.012, Math.abs(p[0] + 0.032) + 0.05 * glij(-0.01, 0.05, p[2]) + 0.05 * glij(0.06, 0.02, y));
      const voor = 0.017 * op * kuif(p, 0.03, 0.07);
      return (0.008 + op * 0.01 + voor + 0.0045 * lokken(p[0] * 9 - p[2] * 14, y, 9)) * lijn;
    },
  },
  krullen: {
    voorhoofd: 0.052,
    nek: -0.075,
    pluk: 0.006,
    dikte: (_, y, p) => 0.018 + 0.017 * glij(-0.05, 0.06, y) + 0.008 * korrel(p, 175) + 0.004 * korrel(p, 90),
  },
  afro: {
    voorhoofd: 0.056,
    nek: -0.085,
    pluk: 0.002,
    dikte: (_, y, p) => 0.026 + 0.026 * glij(0.03, 0.1, y - p[2] * 0.6) + 0.003 * korrel(p, 260),
  },
  staart: { voorhoofd: 0.063, nek: -0.055, pluk: 0.0012, dikte: (h, y) => 0.0065 + 0.0025 * lokken(h, y, 40) * glij(0.1, 0.04, y) },
  knot: { voorhoofd: 0.06, nek: -0.05, pluk: 0.0012, dikte: (h, y) => 0.0075 + 0.0025 * lokken(h, y, 36) * glij(0.1, 0.04, y) },
  vlechten: {
    voorhoofd: 0.06,
    nek: -0.06,
    pluk: 0.0012,
    dikte: (_, y, p) => (0.0085 + 0.0025 * lokken(p[0] * 30, y, 6, 90)) * (0.5 + 0.5 * glij(0, 0.01, Math.abs(p[0]))),
  },
} satisfies Partial<Record<Haarsoort, Kapsel>>;

const KROES: readonly Haarsoort[] = ['afro', 'krullen'];
const FIJNE_KAP: Partial<Record<Haarsoort, readonly [number, number]>> = { krullen: [72, 34], afro: [64, 30], kort: [68, 26] };

/** Vallend haar: een gordijn van oor tot oor, met een pony of scheiding aan de voorkant. */
export function gordijn(bouw: Bouwsel, tot: number, { fijn = true, deel = 0, vakken = [12, 7] as readonly [number, number] } = {}) {
  const lang = tot < 1.45;
  const veld: Veld = smelt(
    0.05,
    (x, y, z) => SCHEDELVELD(x, y, z) - 0.012,
    ellips([0, 1.625, 0.036], [0.097, 0.14, 0.086]),
    ellips([0, lang ? 1.42 : 1.57, lang ? 0.075 : 0.034], [lang ? 0.108 : 0.108, lang ? 0.2 : 0.11, lang ? 0.05 : 0.08]),
  );
  const strak = omhul({ veld, midden: [0, 1.655, 0.012], tot, helling: lang ? 0.17 : 0.05, koepel: lang ? 0.36 : 0.5, ver: 0.28 });
  const [kolommen, rijen] = fijn ? [64, lang ? 34 : 28] : vakken;
  // Aan de voorkant valt het haar open langs het gezicht; de zijkanten slaan naar binnen om.
  const opening = [
    [-0.4, 1.35],
    [-0.12, 1.05],
    [-0.04, 0.9],
    [0.02, 0.8],
    [0.045, 0.66],
    [0.06, 0.46],
    [0.073, 0.2],
    [0.082, 0.0],
    [0.2, 0],
  ] as const;
  const as = (y: number) => 0.012 + (y < 0 ? -y * 0.17 : 0);
  const punt = (u: number, v: number): V3 => {
    const hoogte = strak(0.5, v)[1] - HOOFD[1];
    const open = Math.max(0, verloop(opening, hoogte)) / (Math.PI * 2);
    const p = strak(open + (1 - 2 * open) * Math.min(1, Math.max(0, u)), v);
    const [h, y] = [Math.atan2(p[0], -p[2]), p[1] - HOOFD[1]];
    const kant = open > 0.004 ? Math.min(u, 1 - u) * kolommen : 9;
    const krul = lang ? 0 : -0.016 * glij(tot + 0.04, tot, p[1]);
    const slag = lang ? 0.007 * Math.sin(y * 30 + h * 3) * glij(0, -0.2, y) : 0;
    const strook = 0.0085 * lokken(h, y, 26, 5) * glij(0.12, 0.05, y);
    const r = Math.hypot(p[0], p[2] - as(y)) || 1;
    // De rand ligt tegen het gezicht aan; zo is het haar en geen kap.
    const huid = y > -0.09 ? tast(SCHEDELVELD, [0, p[1], as(y)], [p[0] / r, 0, (p[2] - as(y)) / r], 0.2) : r - 0.02;
    // Een scheiding net naast het midden, met aan weerskanten wat volume.
    const naast = p[0] - 0.014;
    const boven = glij(0.05, 0.085, y) * glij(0.075, 0.0, p[2]);
    const lijn = boven * (0.006 * heuvel(Math.abs(naast), 0.035, 0.03) - 0.0095 * heuvel(naast, 0, 0.011));
    const vol = r + krul + slag + strook + lijn;
    const straal = kant < 0.5 ? huid - 0.006 : meng(Math.min(huid + 0.005, vol), vol, glij(0.8, 8, kant));
    const k = Math.max(0.05, straal / r) * (v > 0.97 ? 0.62 : 1);
    const punten = v > 0.97 ? 0 : 0.01 * Math.sin(h * 19) * glij(tot + 0.03, tot, p[1]);
    return [p[0] * k, p[1] - punten, as(y) + (p[2] - as(y)) * k];
  };
  bouw.lap(
    { kolommen, rijen, punt },
    { stof: STOF.haar, weeg: weegHaar, groei: 0, deel, buurt: SCHEDELVELD, wapper: ([, y]) => glij(1.6, 1.35, y) * 0.8 },
  );
}

const spits = (t: number, vanaf = 0.75) =>
  Math.sqrt(Math.max(0.002, 1 - Math.max(0, (t - vanaf) / (1 - vanaf)) ** 2)) * glij(-0.03, 0.05, t);

function losHaar(bouw: Bouwsel, soort: Haarsoort) {
  if (soort === 'staart') {
    streng(
      bouw,
      (t) => [
        0.006 * Math.sin(t * 5),
        1.715 + 0.03 * Math.sin(t * 2.6) - 0.3 * t ** 1.35,
        0.108 + 0.075 * Math.sin(Math.min(1, t * 1.5) * 1.7) - 0.018 * t,
      ],
      (t, h) => (0.019 + 0.013 * Math.sin(Math.min(1, t * 1.25) * Math.PI)) * spits(t, 0.55) + 0.0014 * Math.sin(h * 7),
      [18, 22],
    );
    streng(
      bouw,
      (t) => [0, 1.722 - t * 0.012, 0.106 + t * 0.016],
      () => 0.0215,
      [14, 3],
      { stof: STOF.donker },
    );
  }
  if (soort === 'knot') {
    const bolletje = (u: number, v: number): V3 => {
      const [a, b] = [u * Math.PI * 2, v * Math.PI];
      const r = 0.036 + 0.0032 * Math.sin(a * 3 + b * 6);
      return [Math.sin(b) * Math.cos(a) * r, 1.742 + Math.sin(b) * Math.sin(a) * r * 0.95, 0.105 + Math.cos(b) * r * 0.86];
    };
    bouw.lap({ kolommen: 22, rijen: 16, punt: bolletje }, { stof: STOF.haar, weeg: vast(BOT.hoofd), groei: 0 });
  }
  if (soort === 'vlechten') {
    const lijn = (t: number): V3 => [0.075 + 0.018 * Math.sin(t * 2.2) + 0.004 * t, 1.625 - 0.29 * t, 0.05 - 0.135 * glij(0.22, 0.75, t)];
    streng(
      bouw,
      lijn,
      (t, h) => (0.0155 - 0.0045 * t) * spits(t, 0.93) * (0.82 + 0.26 * Math.abs(Math.sin(t * 30 + Math.sin(h) * 1.1))),
      [12, 44],
      { beide: true },
    );
    streng(
      bouw,
      (t) => lijn(0.9 + t * 0.03),
      () => 0.0125,
      [10, 3],
      { stof: STOF.band, beide: true },
    );
  }
}

export function haar(soort: Exclude<Haarsoort, 'kaal'>): Bouwsel {
  const bouw = new Bouwsel();
  if (soort === 'hoofddoek') hoofddoek(bouw);
  else if (soort === 'bob' || soort === 'lang') gordijn(bouw, soort === 'bob' ? 1.545 : 1.3);
  else kap(bouw, KAPPEN[soort], FIJNE_KAP[soort] ?? [56, 28], KROES.includes(soort) ? STOF.kroes : STOF.haar);
  losHaar(bouw, soort);
  return bouw;
}
