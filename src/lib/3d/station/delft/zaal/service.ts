import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos, type Verf } from '../../basis/vormen';
import { DONKERSTAAL, licht, STAAL, WIT } from '../../onderdelen/verven';
import { TUSSEN_Y } from '../plan';
import { HOOG_M, PUI } from './plan';

const TOP = TUSSEN_Y + HOOG_M;
/** De winkel ligt achter de pui; hoe diep hij echt is, weten we niet. */
const ACHTER: Punt[] = [[17.2, 95], [35, 95]];
const DAGLICHT: Verf = licht('#dfeaf2', 0.2);
const KLEUREN = ['#c8472f', '#2f5f8a', '#e0b13a', '#3c4247', '#6f8f86', '#d9d5cb'];

/** Glazen pui met donkere stijlen. */
function zetPui(plaats: Bouwplaats) {
  plaats.vlak('glas').wand(PUI, TUSSEN_Y, TOP);
  PUI.forEach((punt, i) => {
    const vorig = PUI[i - 1];
    if (!vorig) return;
    const lang = Math.hypot(punt[0] - vorig[0], punt[1] - vorig[1]);
    const delen = Math.max(1, Math.round(lang / 2.4));
    for (let k = 0; k < delen; k++) {
      const [v, u] = [vorig[0] + ((punt[0] - vorig[0]) * k) / delen, vorig[1] + ((punt[1] - vorig[1]) * k) / delen];
      plaats.lak(doos([0.05, HOOG_M, 0.05], [v, TUSSEN_Y, u], DONKERSTAAL));
    }
  });
}

/** Wat je door het glas ziet: een toonbank, schappen langs de achterwand en licht. */
function richtIn(plaats: Bouwplaats) {
  const [links, rechts] = ACHTER as [Punt, Punt];
  const binnen = [...PUI, links, rechts];
  plaats.vlak('beton').vlak(binnen, TUSSEN_Y, [], 1.15);
  plaats.vlak('beton').vlak(binnen, TOP);
  plaats.vlak('wand').wand([PUI.at(-1)!, links, rechts, PUI[0]!], TUSSEN_Y, TOP);
  plaats.lak(doos([4.2, 1, 0.8], [23, TUSSEN_Y, 90.4], WIT), doos([4.4, 0.05, 0.95], [23, TUSSEN_Y + 1, 90.4], STAAL));
  for (let v = 19; v < 34; v += 2.5) {
    plaats.lak(doos([2.3, 0.04, 0.4], [v, TUSSEN_Y + 0.5, 94.6], STAAL), doos([2.3, 0.04, 0.4], [v, TUSSEN_Y + 1.3, 94.6], STAAL));
    for (let i = 0; i < 6; i++) {
      const kleur = KLEUREN[(i + Math.round(v)) % KLEUREN.length]!;
      const [hoog, y] = [0.25 + ((i * 7) % 4) * 0.09, i % 2 ? 0.54 : 1.34];
      plaats.lak(doos([0.32, hoog, 0.26], [v - 0.95 + i * 0.38, TUSSEN_Y + y, 94.6], { kleur, ruw: 0.7 }));
    }
    plaats.lak(doos([0.1, 0.04, 5], [v + 0.6, TOP - 0.08, 90.5], licht('#fff6e4', 1)));
  }
}

/** Fiets & Service achter glas, en de kant van de gracht als lichte, dichte pui: daar komt later de uitgang. */
export function bouwService(plaats: Bouwplaats, gracht: readonly [Punt, Punt]) {
  zetPui(plaats);
  richtIn(plaats);
  const [a, b] = gracht;
  const [dv, du] = [b[0] - a[0], b[1] - a[1]];
  const [lang, graden] = [Math.hypot(dv, du), (-Math.atan2(du, dv) * 180) / Math.PI];
  const midden: Punt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  plaats.lak(doos([lang, HOOG_M, 0.04], [midden[0] + 0.12, TUSSEN_Y + HOOG_M / 2, midden[1]], DAGLICHT, { draai: [0, graden, 0] }));
  for (let i = 0; i <= 8; i++)
    plaats.lak(doos([0.07, HOOG_M, 0.07], [a[0] + (dv * i) / 8, TUSSEN_Y, a[1] + (du * i) / 8], DONKERSTAAL));
}
