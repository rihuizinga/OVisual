import { groveHoed } from '../../kleding/hoofdtooi';
import { mouwen, romp } from '../../kleding/snit';
import { blok } from '../../kleding/spullen';
import { Bouwsel } from '../bouwsel';
import { gordijn, KAPPEN, kap } from '../haar';
import { hoofd } from '../hoofd';
import { hoofddoek } from '../hoofddoek';
import { hals } from '../lijf';
import { BOT, vast } from '../skelet';
import { DEEL, STOF } from '../stof';
import { arm, benen, BUITEN, klok } from './gedeeld';
import type { Stuk } from './stukken';

function lijf(bouw: Bouwsel) {
  hoofd(bouw, false, [6, 5]);
  hals(bouw, 4, 1);
  romp(bouw, { ...BUITEN, dik: 0.024 }, STOF.jas, { rond: 6, hoog: 6 });
  mouwen(bouw, { wijd: 0.018 }, arm, { rond: 6, hoog: 4 });
  benen(bouw, 4, 4);
  const schoen = { maat: [0.045, 0.045, 0.13], rond: 0.03, stof: STOF.schoen, fijn: 4 } as const;
  blok(bouw, { ...schoen, midden: [0.09, 0.045, -0.06], weeg: vast(BOT.voetR) });
  blok(bouw, { ...schoen, midden: [-0.09, 0.045, -0.06], weeg: vast(BOT.voetL) });
}

const STUKKEN: Partial<Record<Stuk, (bouw: Bouwsel) => void>> = {
  haarKort: (bouw) => kap(bouw, { ...KAPPEN.kort, dikte: () => 0.02 }, [7, 3], STOF.haar, DEEL.haarKort),
  haarBol: (bouw) => kap(bouw, KAPPEN.afro, [8, 4], STOF.kroes, DEEL.haarBol),
  haarLang: (bouw) => gordijn(bouw, 1.4, { fijn: false, deel: DEEL.haarLang, vakken: [7, 4] }),
  hoofddoek: (bouw) => hoofddoek(bouw, false, DEEL.hoofddoek),
  hoed: (bouw) => groveHoed(bouw, DEEL.muts),
  wijd(bouw) {
    klok(bouw, DEEL.pand, STOF.jas, 0.52, 0.065, [8, 3]);
    klok(bouw, DEEL.rok, STOF.rok, 0.5, 0.1, [8, 3]);
  },
  bagage: (bouw) => blok(bouw, {
    midden: [0, 1.19, 0.2],
    maat: [0.138, 0.2, 0.09],
    rond: 0.05,
    stof: STOF.tas,
    weeg: vast(BOT.rugzak),
    deel: DEEL.rugzak,
    fijn: 4,
  }),
};

/** Welke stukken je van zo ver nog ziet. */
export const VERRE_STUKKEN = Object.keys(STUKKEN) as Stuk[];

/** Voor een meter of 22 tot 45. */
export function verweg(stuk: string): Bouwsel {
  const bouw = new Bouwsel();
  (stuk ? STUKKEN[stuk as Stuk]! : lijf)(bouw);
  return bouw;
}

/** Alleen voor schaduwen: wat je daarin ziet zit in één vorm, want een schaduw mag één tekenopdracht kosten. */
export function schim(): Bouwsel {
  const bouw = new Bouwsel();
  lijf(bouw);
  klok(bouw, DEEL.pand, STOF.jas, 0.52, 0.045, [6, 1]);
  klok(bouw, DEEL.rok, STOF.rok, 0.5, 0.085, [6, 1]);
  STUKKEN.haarLang!(bouw);
  STUKKEN.bagage!(bouw);
  return bouw;
}

/** Voorbij een meter of 45 is iemand hooguit een paar streepjes hoog: romp, hoofd met haar, armen en benen. */
export function stip(): Bouwsel {
  const bouw = new Bouwsel();
  const haar = (_: number, __: number, [, y, z]: readonly [number, number, number]) => (y > 1.7 || z > 0.03 ? STOF.haar : STOF.hoofd);
  hoofd(bouw, false, [5, 4], haar);
  hals(bouw, 3, 1);
  // Met zo weinig hoeken valt een vorm smaller uit; daarom is alles hier dikker.
  romp(bouw, { ...BUITEN, dik: 0.03 }, STOF.jas, { rond: 6, hoog: 6 });
  mouwen(bouw, { wijd: 0.034 }, () => STOF.mouw, { rond: 4, hoog: 3 });
  benen(bouw, 4, 3, 1.25);
  kap(bouw, { ...KAPPEN.kort, dikte: () => 0.035 }, [6, 3], STOF.hoed, DEEL.hoofddoek);
  klok(bouw, DEEL.pand, STOF.jas, 0.52, 0.09, [6, 2]);
  klok(bouw, DEEL.rok, STOF.rok, 0.5, 0.12, [6, 2]);
  return bouw;
}
