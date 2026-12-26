import { Bouwsel } from '../vorm/bouwsel';
import { beenpunt, blotBenen, LIJF, ROMP } from '../vorm/lijf';
import { omhul, rondom, verloop } from '../vorm/mantel';
import { HEUP, weegBeen, weegPand } from '../vorm/skelet';
import { STOF } from '../vorm/stof';
import { glij, heuvel, meng, smelt, spiegel, staaf, type V3, type Veld } from '../vorm/veld';
import type { Uiterlijk } from '../uiterlijk';
import { FIJN, zuil, type Fijnheid, voering } from './snit';

type Soort = Uiterlijk['kleding']['onder']['soort'];
type Pijp = readonly (readonly [number, number])[];

const PIJPEN: Record<'jeans' | 'recht' | 'wijd' | 'kort', Pijp> = {
  jeans: [
    [0.056, 0.061],
    [0.12, 0.056],
    [0.3, 0.06],
    [0.42, 0.061],
    [0.51, 0.062],
    [0.65, 0.074],
    [0.8, 0.0905],
    [0.88, 0.094],
    [0.93, 0.086],
  ],
  recht: [
    [0.045, 0.069],
    [0.12, 0.066],
    [0.3, 0.067],
    [0.42, 0.066],
    [0.51, 0.067],
    [0.65, 0.077],
    [0.8, 0.091],
    [0.88, 0.0945],
    [0.93, 0.086],
  ],
  wijd: [
    [0.03, 0.102],
    [0.12, 0.099],
    [0.3, 0.092],
    [0.42, 0.087],
    [0.51, 0.084],
    [0.65, 0.086],
    [0.8, 0.094],
    [0.88, 0.0955],
    [0.93, 0.086],
  ],
  kort: [
    [0.5, 0.083],
    [0.55, 0.083],
    [0.65, 0.085],
    [0.8, 0.093],
    [0.88, 0.0955],
    [0.93, 0.086],
  ],
};

const HEUPEN: Veld = smelt(
  0.014,
  (x, y, z) => ROMP(x, y, z) - 0.006,
  spiegel(staaf([HEUP[0], 0.93, 0.004], [HEUP[0], 0.78, 0], 0.096, 0.08)),
);

/** Van middel tot kruis; de onderkant sluit tussen de benen. */
function heupstuk(bouw: Bouwsel, { rond, hoog }: Fijnheid) {
  const rijen = Math.round(hoog * 0.6);
  const strak = omhul({ veld: HEUPEN, midden: [0, 1.08, 0.008], tot: 0.8, koepel: 0.001, ver: 0.4 });
  const punt = (u: number, v: number): V3 => {
    if (v <= 0.85) return strak(u, 0.002 + (v / 0.85) * 0.998);
    const [x, y, z] = strak(u, 1);
    const dicht = 1 - (v - 0.85) / 0.15;
    return [x * (0.35 + 0.65 * dicht), y - 0.03 * Math.sqrt(1 - dicht * dicht), z * dicht];
  };
  bouw.lap({ kolommen: rond, rijen, punt }, { stof: STOF.broek, weeg: weegPand });
}

/** Kreukels bij knie en enkel, zoals stof die op de schoen valt. */
const kreuk = (y: number, u: number, ruim: number) =>
  Math.sin(y * 135 + Math.sin(u * Math.PI * 2 + 0.8) * 2.2) * (0.0022 * heuvel(y, 0.5, 0.06) + 0.0032 * heuvel(y, 0.13, 0.055) * ruim);

function pijpen(bouw: Bouwsel, soort: keyof typeof PIJPEN, { rond, hoog }: Fijnheid) {
  const pijp = PIJPEN[soort];
  const zoom = pijp[0]![0];
  const rijen = hoog + 4;
  const recht = rijen - 2;
  const punt = (u: number, v: number): V3 => {
    const rij = Math.round(v * rijen);
    const y = rij <= recht ? meng(0.93, zoom, rij / recht) : rij === rijen - 1 ? zoom - 0.001 : zoom + 0.04;
    const smal = rij <= recht ? 0 : rij === rijen - 1 ? 0.004 : 0.01;
    // Wijde pijpen vallen iets over de wreef.
    const voor = soort === 'wijd' ? 0.012 * glij(0.2, 0.03, y) : 0;
    const [x, py, z] = beenpunt(
      [
        [y, verloop(pijp, y)],
        [y + 1, 0],
      ],
      y,
      y,
      kreuk(y, u, soort === 'kort' ? 0 : 1) - smal,
    )(u, 0);
    // De ene pijp blijft uit de helft van de andere, anders trekt het verkeerde been eraan.
    return [Math.max(0.003, x), py, z - voor * Math.max(0, -rondom(u)[1])];
  };
  bouw.lap(
    { kolommen: Math.round(rond * 0.55), rijen, punt },
    { stof: STOF.broek, weeg: weegBeen, buurt: LIJF, beide: true, groei: 0.8 },
  );
}

function rok(bouw: Bouwsel, zoom: number, { rond, hoog }: Fijnheid) {
  const wijd = (y: number) => {
    const val = glij(1.08, zoom, y);
    const uit = zoom < 0.3 ? 0.135 : 0.1;
    return [0.13 + uit * val, 0.092 + uit * 0.9 * val] as const;
  };
  const veld: Veld = (x, y, z) => {
    const plooi = 0.012 * Math.sin(Math.atan2(x, -z) * 14) * glij(0.92, zoom + 0.05, y);
    return Math.min(ROMP(x, y, z) - 0.004, zuil(wijd, 1.2)(x, y, z)) - plooi;
  };
  const rijen = hoog + 4;
  const recht = rijen - 2;
  const strak = omhul({ veld, midden: [0, 1.085, 0.008], tot: zoom, koepel: 0.001, ver: 0.42 });
  const punt = (u: number, v: number): V3 => {
    const rij = Math.round(v * rijen);
    if (rij <= recht) return strak(u, Math.max(0.0011, rij / recht));
    const [x, y, z] = strak(u, 1);
    const k = rij === rijen - 1 ? 0.975 : 0.93;
    return [x * k, rij === rijen - 1 ? y - 0.003 : y + 0.05, z * k];
  };
  bouw.lap(
    { kolommen: Math.round(rond * 1.5), rijen, punt },
    { stof: STOF.broek, weeg: weegPand, buurt: LIJF, wapper: ([, y]) => glij(1.0, zoom, y) },
  );
  voering(bouw, strak, STOF.broek, zoom, rond);
}

export function onderstuk(soort: Soort): Bouwsel {
  const bouw = new Bouwsel();
  if (soort === 'rok' || soort === 'langerok') {
    rok(bouw, soort === 'rok' ? 0.52 : 0.2, FIJN);
    return bouw;
  }
  heupstuk(bouw, FIJN);
  pijpen(bouw, soort, FIJN);
  return bouw;
}

/** Blote benen of een panty, voor onder rok, jurk en korte broek. */
export function benen(): Bouwsel {
  const bouw = new Bouwsel();
  blotBenen(bouw, 16, 26);
  return bouw;
}
