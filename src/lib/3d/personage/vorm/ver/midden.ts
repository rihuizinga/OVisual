import { dienstpet, groveHoed } from '../../kleding/hoofdtooi';
import { groveSchoen } from '../../kleding/schoen';
import { mouwen, opStof, romp, rompveld, type Fijnheid } from '../../kleding/snit';
import { blok, groveKoffer } from '../../kleding/spullen';
import { AANLIGGEN, Bouwsel } from '../bouwsel';
import { gordijn, KAPPEN, kap } from '../haar';
import { hoofd, HOOFD } from '../hoofd';
import { hoofddoek } from '../hoofddoek';
import { hals, hand } from '../lijf';
import { armkoker, rondom } from '../mantel';
import { BOT, BOVENARM, ONDERARM, plekOpArm, metSchouders, vast, weegArm, weegPand, weegRomp } from '../skelet';
import { DEEL, STOF } from '../stof';
import { meng, tast, type V3 } from '../veld';
import { arm, benen, BUITEN, klok } from './gedeeld';
import type { Stuk } from './stukken';

function bagage(bouw: Bouwsel) {
  blok(bouw, {
    midden: [0, 1.19, 0.2],
    maat: [0.138, 0.2, 0.09],
    rond: 0.05,
    stof: STOF.tas,
    weeg: vast(BOT.rugzak),
    deel: DEEL.rugzak,
    fijn: 6,
  });
  blok(bouw, {
    midden: [0.23, 0.93, 0.135],
    maat: [0.045, 0.105, 0.118],
    rond: 0.03,
    stof: STOF.tas,
    weeg: vast(BOT.bekken),
    deel: DEEL.tas,
    fijn: 5,
  });
  groveKoffer(bouw, 6);
  draagbanden(bouw);
}

const veld = rompveld(BUITEN);

/** Een strook op de borst die naar onder smaller wordt. */
const strook = (breed: number, los: number, tot = 1.14, smaller = 0.85) => (u: number, v: number) =>
  opStof(veld, (u - 0.5) * 2 * breed * (1 - v * smaller), meng(1.42, tot, v), los);

/** Een losse sjaal: een ring om de hals en een slip op de borst. */
function sjaal(bouw: Bouwsel) {
  const lus = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const a = v * Math.PI * 2;
    const uit = 0.09 + Math.cos(a) * 0.025;
    return [rx * uit * 1.06, meng(1.515, 1.478, (1 - rz) / 2) + Math.sin(a) * 0.036, 0.02 + rz * uit * 1.04];
  };
  const slip = (u: number, v: number) => opStof(veld, 0.045 + (u - 0.5) * 0.075, meng(1.47, 1.12, v), 0.022);
  bouw.lap({ kolommen: 8, rijen: 4, punt: lus }, { stof: STOF.sjaal, weeg: weegRomp, groei: 0 });
  bouw.lap({ kolommen: 2, rijen: 4, punt: slip, plat: true }, { stof: STOF.sjaal, weeg: weegRomp });
}

/** Twee schouderbanden, van de schouder naar de zij. */
function draagbanden(bouw: Bouwsel) {
  const band = (u: number, v: number) => opStof(veld, meng(0.12, 0.15, v) + (u - 0.5) * 0.045, meng(1.43, 1.12, v), 0.012);
  const wapper = () => AANLIGGEN.band;
  bouw.lap({ kolommen: 1, rijen: 4, punt: band, plat: true }, { stof: STOF.tas, deel: DEEL.rugzak, weeg: weegRomp, beide: true, wapper });
}

/** De band van een schoudertas: van de linkerschouder schuin naar de rechterheup, voor en achter. */
function dwarsband(bouw: Bouwsel) {
  for (const kant of [1, -1]) {
    const band = (u: number, v: number) =>
      opStof(veld, (kant > 0 ? 0 : 0.5) + kant * meng(-0.1, 0.2, v), meng(1.44, 1.0, v) + (u - 0.5) * 0.05 * kant, 0.012);
    bouw.lap({ kolommen: 1, rijen: 6, punt: band, plat: true }, { stof: STOF.tas, weeg: weegRomp, wapper: () => AANLIGGEN.band });
  }
}

/** De romp heeft de kleur van het schort: op de rug komt de trui eroverheen, en vóór hangt de lap door tot boven de knie. */
function schort(bouw: Bouwsel) {
  const rug = (u: number, v: number): V3 => {
    const [a, y] = [(0.5 - u) * 3.7, meng(1.46, 0.8, v)];
    const r: V3 = [Math.sin(a), 0, Math.cos(a)];
    const ver = tast(veld, [0, y, 0], r, 0.4) + 0.007;
    return [r[0] * ver, y, r[2] * ver];
  };
  const lap = (u: number, v: number) => opStof(veld, (u - 0.5) * 0.4, meng(0.95, 0.6, v), 0.012);
  bouw.lap(
    { kolommen: 8, rijen: 5, punt: rug, plat: true },
    { stof: STOF.boven, weeg: metSchouders(weegPand), wapper: () => AANLIGGEN.rug },
  );
  for (const keer of [false, true]) {
    bouw.lap({ kolommen: 4, rijen: 4, punt: lap, plat: true, keer }, { stof: STOF.jas, weeg: weegPand, wapper: () => AANLIGGEN.openVoor });
  }
}

/** Beugel met twee schelpen. */
function koptelefoon(bouw: Bouwsel) {
  const opties = { weeg: vast(BOT.hoofd), groei: 0 };
  const beugel = (u: number, v: number): V3 => {
    const a = (v - 0.5) * 3;
    return [Math.sin(a) * 0.116, HOOFD[1] + 0.006 + Math.cos(a) * 0.153, 0.012 + (u - 0.5) * 0.022];
  };
  bouw.lap({ kolommen: 1, rijen: 8, punt: beugel, plat: true }, { ...opties, stof: STOF.donker });
  for (const x of [-0.102, 0.102]) {
    const schelp = { midden: [x, HOOFD[1] - 0.004, 0.012], maat: [0.02, 0.037, 0.037], rond: 0.018 } as const;
    blok(bouw, { ...schelp, stof: STOF.metaal, weeg: opties.weeg, fijn: 5 });
  }
}

/** Een donker plaatje in de hand; van een meter of tien is dat een telefoon. */
function telefoon(bouw: Bouwsel) {
  const [x, y, z] = plekOpArm(BOVENARM + ONDERARM + 0.1);
  blok(bouw, {
    midden: [x - 0.022, y, z - 0.004], maat: [0.006, 0.076, 0.037], rond: 0.003, stof: STOF.donker, weeg: vast(BOT.handR), fijn: 4,
  });
}

/** Geel op de mouw, wit hemd en das: genoeg om de conducteur te herkennen. */
function uniform(bouw: Bouwsel) {
  const deel = DEEL.uniform;
  // Alleen aan de buitenkant van de arm, net als het embleem van dichtbij.
  const mouw = armkoker(0.085, 0.125, () => 0.068);
  bouw.lap(
    { kolommen: 2, rijen: 1, punt: (u, v) => mouw(meng(0.17, 0.33, u), v), plat: true },
    { stof: STOF.band, deel, weeg: weegArm, beide: true, groei: 0.7 },
  );
  const hals = DEEL.das;
  bouw.lap({ kolommen: 2, rijen: 3, punt: strook(0.06, 0.006), plat: true }, { stof: STOF.hemd, deel: hals, weeg: weegRomp });
  bouw.lap({ kolommen: 1, rijen: 3, punt: strook(0.02, 0.014), plat: true }, { stof: STOF.sjaal, deel: hals, weeg: weegRomp });
  dienstpet(bouw, [9, DEEL.dienstpet]);
}

const GROF: Fijnheid = { rond: 12, hoog: 9 };

/** Wat iedereen heeft: hoofd, handen, romp, armen, benen en schoenen. */
function lijf(bouw: Bouwsel) {
  hoofd(bouw, false);
  hals(bouw, 7, 2);
  hand(bouw, false);
  romp(bouw, BUITEN, STOF.jas, GROF);
  mouwen(bouw, { wijd: 0.016 }, arm, { rond: 14, hoog: 9 });
  benen(bouw, 7, 7);
  groveSchoen(bouw);
}

const STUKKEN: Record<Stuk, (bouw: Bouwsel) => unknown> = {
  haarKort(bouw) {
    // Een kap van 12 bij 7 volgt nog net de haarlijn.
    kap(bouw, KAPPEN.kort, [12, 6], STOF.haar, DEEL.haarKort);
    blok(bouw, {
      midden: [0, 1.73, 0.105],
      maat: [0.032, 0.034, 0.034],
      rond: 0.03,
      stof: STOF.haar,
      weeg: vast(BOT.hoofd),
      deel: DEEL.knot,
      fijn: 5,
    });
  },
  haarBol: (bouw) => kap(bouw, KAPPEN.afro, [11, 6], STOF.kroes, DEEL.haarBol),
  haarLang: (bouw) => gordijn(bouw, 1.4, { fijn: false, deel: DEEL.haarLang, vakken: [14, 10] }),
  hoofddoek: (bouw) => hoofddoek(bouw, false, DEEL.hoofddoek),
  hoed: (bouw) => groveHoed(bouw, DEEL.muts),
  wijd(bouw) {
    klok(bouw, DEEL.pand, STOF.jas, 0.52, 0.045, [11, 3]);
    klok(bouw, DEEL.rok, STOF.rok, 0.5, 0.085, [11, 3]);
  },
  uniform,
  sjaal,
  dwarsband,
  koptelefoon,
  telefoon,
  schort,
  // De gele baan rond de borst van een politiejas.
  borstband: (bouw) => bouw.lap(
    { kolommen: 14, rijen: 1, punt: (u, v) => opStof(veld, u, meng(1.245, 1.165, v), 0.008) },
    { stof: STOF.band, weeg: weegRomp, wapper: () => AANLIGGEN.band },
  ),
  // Onder een open jas zie je de trui.
  openjas: (bouw) => bouw.lap(
    { kolommen: 2, rijen: 5, punt: strook(0.05, 0.014, 0.88, 0.3), plat: true },
    { stof: STOF.boven, weeg: metSchouders(weegPand), wapper: () => AANLIGGEN.openVoor },
  ),
  bagage,
};

/** Voor een meter of 8 tot 22. Zonder `stuk` het lijf van iedereen; wat niet iedereen draagt is een los stuk. */
export function midden(stuk: string): Bouwsel {
  const bouw = new Bouwsel();
  (stuk ? STUKKEN[stuk as Stuk] : lijf)(bouw);
  return bouw;
}
