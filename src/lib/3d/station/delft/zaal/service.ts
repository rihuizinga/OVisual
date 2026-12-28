import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, type Verf, type Vorm } from '../../basis/vormen';
import { DONKERSTAAL, licht, STAAL, WIT } from '../../onderdelen/verven';
import { TUSSEN_Y } from '../plan';
import { HOOG_M } from './plan';
import { hangNaam, zetPrijskaart } from './prijskaart';
import { ACHTER, DEURBLADEN, PUI, RUITEN, TOONBANK } from './winkel';
import { zetWinkelwaar } from './winkelwaar';

const TOP = TUSSEN_Y + HOOG_M;
const DAGLICHT: Verf = licht('#dfeaf2', 0.2);

/** Glazen pui met donkere stijlen, en twee deuren die naar binnen openstaan. */
function zetPui(plaats: Bouwplaats): Vorm[] {
  const lak: Vorm[] = [];
  for (const [van, tot] of [...RUITEN, ...DEURBLADEN]) {
    plaats.vlak('glas').wand([van, tot], TUSSEN_Y, TOP);
    const delen = Math.max(1, Math.round(Math.hypot(tot[0] - van[0], tot[1] - van[1]) / 2.4));
    for (let k = 0; k <= delen; k++) {
      const [v, u] = [van[0] + ((tot[0] - van[0]) * k) / delen, van[1] + ((tot[1] - van[1]) * k) / delen];
      lak.push(doos([0.05, HOOG_M, 0.05], [v, TUSSEN_Y, u], DONKERSTAAL));
    }
  }
  // Lange verticale greep op elk deurblad.
  for (const [van, tot] of DEURBLADEN) for (const kant of [-0.07, 0.07]) {
    const [v, u] = [van[0] + (tot[0] - van[0]) * 0.88 + kant, van[1] + (tot[1] - van[1]) * 0.88];
    lak.push(doos([0.03, 1.8, 0.03], [v, TUSSEN_Y + 0.4, u], STAAL));
  }
  return lak;
}

/** Een toonbank met kassa, en de waar eromheen. Vloer, plafond en muren horen bij de zaal. */
function richtIn(plaats: Bouwplaats, pui: Vorm[]) {
  const { plek: [bv, bu], breed, diep } = TOONBANK;
  const [voor, achter] = [PUI.at(-1)!, ACHTER[1]];
  const lak = [...pui, doos([0.12, HOOG_M, achter[1] - voor[1]], [voor[0] + 0.06, TUSSEN_Y, (voor[1] + achter[1]) / 2], WIT),
    doos([breed, 1, diep], [bv, TUSSEN_Y, bu], WIT), doos([breed + 0.2, 0.05, diep + 0.15], [bv, TUSSEN_Y + 1, bu], STAAL)];
  zetWinkelwaar(plaats, TUSSEN_Y, lak);
  hangNaam(plaats);
  zetPrijskaart(plaats, TUSSEN_Y);
}

/** Fiets & Service, en de kant van de gracht als lichte, dichte pui: daar komt later de uitgang. */
export function bouwService(plaats: Bouwplaats, gracht: readonly [Punt, Punt]) {
  richtIn(plaats, zetPui(plaats));
  const [a, b] = gracht;
  const [dv, du] = [b[0] - a[0], b[1] - a[1]];
  const [lang, graden] = [Math.hypot(dv, du), (-Math.atan2(du, dv) * 180) / Math.PI];
  const midden: Punt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  plaats.lak(doos([lang, HOOG_M, 0.04], [midden[0] + 0.12, TUSSEN_Y + HOOG_M / 2, midden[1]], DAGLICHT, { draai: [0, graden, 0] }));
  for (let i = 0; i <= 8; i++)
    plaats.lak(doos([0.07, HOOG_M, 0.07], [a[0] + (dv * i) / 8, TUSSEN_Y, a[1] + (du * i) / 8], DONKERSTAAL));
}
