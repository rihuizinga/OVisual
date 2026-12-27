import { Bouwsel } from '../../vorm/bouwsel';
import { kap } from '../../vorm/haar';
import { rondom } from '../../vorm/mantel';
import { BOT, vast } from '../../vorm/skelet';
import { glij, heuvel, type V3 } from '../../vorm/veld';
import { STEEN } from '../steen';

/** Kort haar dat in golven naar achteren is gekamd en de oren deels vrij laat. */
export function haar(bouw: Bouwsel, vakken: readonly [number, number]) {
  const dikte = (_: number, y: number, [x, , z]: V3) => {
    // Lokken lopen van het voorhoofd naar achteren: de geulen volgen de hoek om de as van voor naar achter.
    const om = Math.atan2(x, y + 0.03);
    const lok = Math.abs(Math.sin(om * 8 + 0.9 * Math.sin(z * 38 + x * 9))) ** 0.7;
    const boven = glij(-0.03, 0.06, y);
    const kuif = 0.012 * heuvel(z, -0.075, 0.035) * boven;
    const nek = 0.008 * glij(0.02, 0.09, z) * glij(0.0, -0.05, y);
    return 0.004 + 0.01 * boven + 0.013 * lok * (0.45 + 0.55 * boven) + kuif + nek;
  };
  kap(bouw, { voorhoofd: 0.066, nek: -0.075, pluk: 0.004, dikte }, vakken, STEEN);
}

/** Plooikraag die strak om de hals begint en in fijne plooien schuin naar beneden op de borst valt. */
export function plooikraag(bouw: Bouwsel, plooien: number, perPlooi: number, rijen: number) {
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const a = v * Math.PI * 2;
    // Van de hals (0) naar de buitenrand (1); boven- en onderkant liggen een vinger uit elkaar.
    const uit = 0.5 + 0.5 * Math.cos(a);
    const golf = Math.cos(u * Math.PI * 2 * plooien) * uit;
    const straal = 0.054 + 0.106 * uit + 0.002 * golf;
    const voor = glij(0.3, -0.9, rz);
    const y = 1.55 - (0.055 + 0.03 * voor) * uit ** 1.3 + 0.015 * Math.sin(a) + 0.008 * golf;
    return [rx * straal, y + rz * straal * 0.12, 0.016 + rz * straal * 0.96];
  };
  bouw.lap({ kolommen: plooien * perPlooi, rijen, punt }, { stof: STEEN, weeg: vast(BOT.borst) });
}

/** Hoofd met kort haar en een puntbaardje in een paar vlakken, voor verderop. */
export function verreKop(bouw: Bouwsel) {
  const punt = (u: number, v: number): V3 => {
    const [rx, rz] = rondom(u);
    const b = v * Math.PI;
    const voor = glij(0.2, -0.8, rz);
    const kin = 0.022 * glij(0.6, 0.85, v) * voor;
    const kuif = 0.012 * glij(0.45, 0.25, v);
    const r = Math.sin(b) * (0.088 + kuif);
    return [rx * r, 1.645 + Math.cos(b) * 0.128 - kin, 0.004 + rz * (r + 0.018 * Math.sin(b)) - kin * 0.5];
  };
  bouw.lap({ kolommen: 9, rijen: 7, punt }, { stof: STEEN, weeg: vast(BOT.hoofd) });
}
