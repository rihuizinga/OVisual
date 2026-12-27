import { blok } from '../kleding/spullen';
import type { Bouwsel } from '../vorm/bouwsel';
import { BOT, vast } from '../vorm/skelet';
import { STOF } from '../vorm/stof';

/** Een beeld heeft één kleur; de stof doet er dan niet toe. */
export const STEEN = STOF.jas;

/** Van een schoen zie je onder een lang gewaad alleen de neus. */
export const neus = (bouw: Bouwsel, kant: 1 | -1) =>
  blok(bouw, {
    midden: [kant * 0.09, 0.045, -0.07],
    maat: [0.046, 0.045, 0.13],
    rond: 0.035,
    stof: STEEN,
    weeg: vast(kant < 0 ? BOT.voetL : BOT.voetR),
    fijn: 6,
  });
