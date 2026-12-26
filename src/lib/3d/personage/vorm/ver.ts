import { gordijn, KAPPEN, kap } from './haar';
import { hoofddoek } from './hoofddoek';
import { dienstpet, groveHoed } from '../kleding/hoofdtooi';
import { groveSchoen } from '../kleding/schoen';
import { mouwen, opStof, romp, zuil, type Fijnheid, type Snit } from '../kleding/snit';
import { blok, groveKoffer } from '../kleding/spullen';
import { Bouwsel } from './bouwsel';
import { hoofd } from './hoofd';
import { beenpunt, hals, hand } from './lijf';
import { armkoker, omhul } from './mantel';
import { BOT, vast, weegArm, weegBeen, weegPand, weegRomp } from './skelet';
import { DEEL, STOF } from './stof';
import { glij, meng, type Veld, type V3 } from './veld';

const BUITEN: Snit = {
  dik: 0.02,
  zoom: 0.87,
  wijd: (y) => [0.176 - 0.01 * glij(0.9, 1.2, y), 0.126 - 0.01 * glij(0.9, 1.2, y)],
  plooien: 0,
};
const BEENMAAT = [
  [0.05, 0.054],
  [0.3, 0.063],
  [0.5, 0.064],
  [0.8, 0.092],
  [0.93, 0.095],
] as const;

/** Een korte mouw houdt boven de elleboog op. */
const arm = (langs: number) => (langs > 0.24 ? STOF.onderarm : STOF.mouw);

function benen(bouw: Bouwsel, kolommen: number, rijen: number) {
  const been = beenpunt(BEENMAAT, 0.93, 0.05);
  const punt = (u: number, v: number): V3 => {
    const [x, y, z] = been(u, v);
    return [Math.max(0.003, x), y, z];
  };
  bouw.lap(
    { kolommen, rijen, punt },
    { stof: (_, v) => (v > 0.42 ? STOF.onderbeen : STOF.broek), weeg: weegBeen, beide: true, groei: 0.8 },
  );
}

/** Wijde onderkant: een lange jas, of een rok of jurk. */
function klok(bouw: Bouwsel, deel: number, stof: number, zoom: number, wijd: number, [kolommen, rijen]: readonly [number, number]) {
  const veld: Veld = zuil((y) => [0.158 + wijd * glij(1.05, zoom, y), 0.112 + wijd * glij(1.05, zoom, y)], 1.2);
  const punt = omhul({ veld, midden: [0, 1.0, 0.008], tot: zoom, koepel: 0.001, ver: 0.42 });
  bouw.lap({ kolommen, rijen, punt }, { stof, deel, weeg: weegPand, wapper: ([, y]) => glij(1.0, zoom, y) });
}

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
}

/** Gele banden, wit hemd en das: genoeg om de conducteur op dertig meter te herkennen. */
function uniform(bouw: Bouwsel, veld: Veld) {
  const deel = DEEL.uniform;
  for (const [van, tot, dik] of [
    [0.08, 0.125, 0.068],
    [0.44, 0.49, 0.054],
  ] as const) {
    bouw.lap(
      { kolommen: 6, rijen: 1, punt: armkoker(van, tot, () => dik) },
      { stof: STOF.band, deel, weeg: weegArm, beide: true, groei: 0.7 },
    );
  }
  const hals = DEEL.das;
  const strook = (breed: number, los: number) => (u: number, v: number) =>
    opStof(veld, (u - 0.5) * 2 * breed * (1 - v * 0.85), meng(1.42, 1.14, v), los);
  bouw.lap({ kolommen: 2, rijen: 3, punt: strook(0.06, 0.006), plat: true }, { stof: STOF.hemd, deel: hals, weeg: weegRomp });
  bouw.lap({ kolommen: 1, rijen: 3, punt: strook(0.02, 0.014), plat: true }, { stof: STOF.sjaal, deel: hals, weeg: weegRomp });
  dienstpet(bouw, [9, DEEL.dienstpet]);
}

/** Voor 18 tot 60 meter, en voor alle schaduwen: één vorm waarin iedereen zijn eigen onderdelen laat zien. */
export function midden(): Bouwsel {
  const bouw = new Bouwsel();
  const grof: Fijnheid = { rond: 12, hoog: 9 };
  hoofd(bouw, false);
  hals(bouw, 7, 2);
  hand(bouw, false);
  const veld = romp(bouw, BUITEN, STOF.jas, grof);
  mouwen(bouw, { wijd: 0.016 }, arm, { rond: 14, hoog: 9 });
  benen(bouw, 7, 7);
  groveSchoen(bouw);
  klok(bouw, DEEL.pand, STOF.jas, 0.52, 0.045, [11, 3]);
  klok(bouw, DEEL.rok, STOF.rok, 0.5, 0.085, [11, 3]);
  // Een kap van 12 bij 7 volgt nog net de haarlijn.
  kap(bouw, KAPPEN.kort, [12, 6], STOF.haar, DEEL.haarKort);
  kap(bouw, KAPPEN.afro, [11, 6], STOF.kroes, DEEL.haarBol);
  gordijn(bouw, 1.4, { fijn: false, deel: DEEL.haarLang });
  blok(bouw, {
    midden: [0, 1.73, 0.105],
    maat: [0.032, 0.034, 0.034],
    rond: 0.03,
    stof: STOF.haar,
    weeg: vast(BOT.hoofd),
    deel: DEEL.knot,
    fijn: 5,
  });
  hoofddoek(bouw, false, DEEL.hoofddoek);
  groveHoed(bouw, DEEL.muts);
  uniform(bouw, veld);
  bagage(bouw);
  return bouw;
}

/** Voorbij 60 meter: een mens van een paar honderd driehoeken. */
export function verweg(): Bouwsel {
  const bouw = new Bouwsel();
  hoofd(bouw, false, [6, 5]);
  hals(bouw, 4, 1);
  romp(bouw, { ...BUITEN, dik: 0.024 }, STOF.jas, { rond: 6, hoog: 6 });
  mouwen(bouw, { wijd: 0.018 }, arm, { rond: 6, hoog: 4 });
  benen(bouw, 4, 4);
  blok(bouw, { midden: [0.09, 0.045, -0.06], maat: [0.045, 0.045, 0.13], rond: 0.03, stof: STOF.schoen, weeg: vast(BOT.voetR), fijn: 4 });
  blok(bouw, {
    midden: [-0.09, 0.045, -0.06],
    maat: [0.045, 0.045, 0.13],
    rond: 0.03,
    stof: STOF.schoen,
    weeg: vast(BOT.voetL),
    fijn: 4,
  });
  klok(bouw, DEEL.pand, STOF.jas, 0.52, 0.045, [6, 1]);
  klok(bouw, DEEL.rok, STOF.rok, 0.5, 0.085, [6, 1]);
  kap(bouw, { ...KAPPEN.kort, dikte: () => 0.02 }, [7, 3], STOF.haar, DEEL.haarKort);
  gordijn(bouw, 1.4, { fijn: false, deel: DEEL.haarLang, vakken: [7, 4] });
  groveHoed(bouw, DEEL.muts);
  blok(bouw, {
    midden: [0, 1.19, 0.2],
    maat: [0.138, 0.2, 0.09],
    rond: 0.05,
    stof: STOF.tas,
    weeg: vast(BOT.rugzak),
    deel: DEEL.rugzak,
    fijn: 4,
  });
  return bouw;
}
