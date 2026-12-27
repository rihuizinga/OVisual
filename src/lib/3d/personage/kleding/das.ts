import { AANLIGGEN, Bouwsel } from '../vorm/bouwsel';
import { ROMP } from '../vorm/lijf';
import { rondom } from '../vorm/mantel';
import { BOT, FLUITPLEK, weegRomp, type Gewicht } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { streng } from '../vorm/streng';
import { glij, meng, tast, type V3, type Veld } from '../vorm/veld';

/** Voorkant van een overhemd op hoogte y. */
const borst = (x: number, y: number) => -(tast(ROMP, [x, Math.min(y, 1.39), 0], [0, 0, -1], 0.3) + 0.0135);

/** Stropdas: een knoop onder de kraag en een baan die naar beneden breder wordt. */
function stropdas(bouw: Bouwsel) {
  const baan = (u: number, v: number): V3 => {
    const y = meng(1.462, 1.05, v);
    const punt = glij(0.93, 1, v);
    const breed = (v < 0.09 ? meng(0.019, 0.013, v / 0.09) : meng(0.0135, 0.031, (v - 0.09) / 0.91)) * (1 - punt * 0.96);
    const x = (u - 0.5) * 2 * breed;
    const bol = (v < 0.09 ? 0.016 : 0.0055) * (1 - Math.abs(u * 2 - 1) ** 3);
    return [x, y, meng(-0.078, borst(0, y), glij(1.47, 1.39, y)) - bol];
  };
  bouw.lap({ kolommen: 8, rijen: 26, punt: baan, plat: true }, { stof: STOF.sjaal, weeg: weegRomp, wapper: () => AANLIGGEN.voorop });
}

/** Geknoopt sjaaltje: een smalle ring om de hals met een strik en twee slipjes. */
function sjaaltje(bouw: Bouwsel) {
  const ring = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const a = v * Math.PI * 2;
    const dik = 0.0105 + 0.0016 * Math.sin(u * 50);
    const uit = 0.0745 + Math.cos(a) * dik * 0.8;
    return [rx * uit, 1.497 - 0.027 * glij(0.2, 1, -rz) + Math.sin(a) * dik * 1.7, 0.02 + rz * uit];
  };
  bouw.lap({ kolommen: 32, rijen: 10, punt: ring }, { stof: STOF.sjaal, weeg: weegRomp, groei: 0.3 });
  const slip = (t: number): V3 => [0.012 + 0.048 * t, 1.468 - 0.075 * t, -0.079 - 0.034 * glij(0, 0.5, t)];
  streng(bouw, slip, (t) => 0.006 + 0.007 * glij(0.05, 0.8, t) - 0.008 * glij(0.93, 1, t), [10, 10], {
    stof: STOF.sjaal,
    weeg: weegRomp,
    beide: true,
  });
  streng(
    bouw,
    (t) => [0.013 * (t * 2 - 1), 1.468, -0.086],
    (t) => 0.0135 * Math.sin(Math.PI * meng(0.12, 0.88, t)),
    [10, 6],
    {
      stof: STOF.sjaal,
      weeg: weegRomp,
    },
  );
}

/** Klein wit naamkaartje op de borst, met een streepje waar de naam staat. */
function naamkaartje(bouw: Bouwsel) {
  const lap = (half: number, boven: number, onder: number, los: number, stof: number) => {
    const punt = (u: number, v: number): V3 => {
      const x = -0.078 + (u * 2 - 1) * half;
      const y = meng(boven, onder, v);
      return [x, y, -(tast(ROMP, [x, y, 0], [0, 0, -1], 0.3) + los)];
    };
    bouw.lap({ kolommen: 3, rijen: 2, punt, plat: true }, { stof, weeg: weegRomp, wapper: () => AANLIGGEN.band });
  };
  lap(0.029, 1.292, 1.262, 0.031, STOF.sjaal);
  lap(0.019, 1.281, 1.274, 0.0365, STOF.donker);
}

export function das(soort: 'stropdas' | 'sjaaltje' | 'naamkaartje'): Bouwsel {
  const bouw = new Bouwsel();
  if (soort === 'stropdas') stropdas(bouw);
  else if (soort === 'sjaaltje') sjaaltje(bouw);
  else naamkaartje(bouw);
  return bouw;
}

/** Fluit aan een koord. Het koord zit vast aan de hals en gaat met de fluit mee omhoog. */
export function fluit(bouw: Bouwsel, veld: Veld) {
  const [fx, fy, fz] = FLUITPLEK;
  const koord = (t: number): V3 => {
    const y = meng(1.47, fy + 0.004, t);
    const x = meng(0.068, 0.004, t ** 0.8);
    const stof = tast(veld, [x, Math.min(y, 1.41), 0.01], [0, 0, -1], 0.35) - 0.01 + 0.006;
    return [x, y, meng(meng(-0.05, -stof, glij(0, 0.3, t)), fz, glij(0.75, 1, t))];
  };
  const langs = ([, y]: V3) => Math.min(1, Math.max(0, (1.47 - y) / (1.466 - fy)));
  const mee = (p: V3): Gewicht => {
    const t = langs(p);
    return [
      [BOT.borst, 1 - t],
      [BOT.stok, t],
    ];
  };
  // Boven groeit het koord mee met de borst; onderaan schuift het bot van de fluit zelf naar voren.
  const groei = (p: V3) => 1 - langs(p);
  streng(bouw, koord, () => 0.0026, [5, 18], { stof: STOF.band, weeg: mee, beide: true, voorop: true, groei });
  const aanFluit = (): Gewicht => [[BOT.stok, 1]];
  // Rond klankhuis met een plat mondstuk; het mondstuk wijst in rust omhoog, naar de mond toe.
  streng(
    bouw,
    (t) => [fx - 0.0105 + 0.021 * t, fy - 0.026, fz - 0.002],
    (t) => 0.0125 * Math.min(1, Math.sin(Math.PI * meng(0.04, 0.96, t)) * 5),
    [16, 8],
    {
      stof: STOF.metaal,
      weeg: aanFluit,
    },
  );
  streng(
    bouw,
    (t) => [fx, fy - 0.03 * (1 - t), fz + 0.007],
    (t, h) => (0.0045 + 0.0045 * Math.abs(Math.cos(h))) * (t > 0.95 || t < 0.05 ? 0.4 : 1),
    [10, 8],
    {
      stof: STOF.metaal,
      weeg: aanFluit,
    },
  );
}
