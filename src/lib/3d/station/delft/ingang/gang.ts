import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { doos } from '../../basis/vormen';
import { hangNooduitgang, hangWegwijzer, zetReclame } from '../../onderdelen/bewegwijzering';
import { DONKERSTAAL, HOUT, licht } from '../../onderdelen/verven';
import { bijGevel, DEUR_HALF, GANG_NOORD, gangHart, NAAR_BUITEN, ZIJGANGEN } from './deuren';
import { GANG_HALF, GANG_HOOG, gangvlak, VLOER_ZUID, WAND_ZUID, WANDEN } from './gangplan';

/** Lange balk tussen twee punten, met de onderkant op `onder`. */
function balk([av, au]: Punt, [bv, bu]: Punt, [breed, hoog]: readonly [number, number], onder: number, stijl: Parameters<typeof doos>[2]) {
  const graden = (Math.atan2(bv - av, bu - au) * 180) / Math.PI;
  const plek = [(av + bv) / 2, onder + hoog / 2, (au + bu) / 2] as const;
  return doos([breed, hoog, Math.hypot(bv - av, bu - au)], plek, stijl, { draai: [0, graden, 0] });
}

/** Naast de noorddeur is de gang dicht: de deur is smaller dan de gang. */
function kopwand(plaats: Bouwplaats) {
  const midden = gangHart(GANG_NOORD);
  for (const kant of [-1, 1]) {
    const [a, b] = [midden + kant * DEUR_HALF, midden + kant * GANG_HALF];
    plaats.vlak('accentwand').wand([[a, GANG_NOORD + 0.06], [b, GANG_NOORD + 0.06]], 0, GANG_HOOG);
    const [van, tot] = [Math.min(a, b), Math.max(a, b)];
    plaats.hindernis([[van, GANG_NOORD - 0.1], [tot, GANG_NOORD - 0.1], [tot, GANG_NOORD + 0.1], [van, GANG_NOORD + 0.1]], 0, GANG_HOOG);
  }
}

function borden(plaats: Bouwplaats) {
  const vast = { laag: 'boven', y: 2.55, tot: GANG_HOOG } as const;
  const trein = [{ pijl: 'rechtdoor' }, { beeld: 'trein' }, { tekst: 'Treinen', sub: 'Trains' }, { ruimte: true }] as const;
  const uit = [{ pijl: 'rechtdoor' }, { beeld: 'uitgang' }, { tekst: 'Uitgang', sub: 'Exit' }, { ruimte: true }] as const;
  const kantoor = [{ tekst: 'Stadskantoor' }] as const;
  const heen = [...trein, { beeld: 'kaartje' }] as const;
  hangWegwijzer(plaats, { ...vast, v: gangHart(-41), u: -41, graden: 180 }, 4.2, [...uit, ...kantoor], heen);
  hangWegwijzer(plaats, { ...vast, v: gangHart(-54), u: -54, graden: 180 }, 3.6, [...uit, { pijl: 'rechts' }], heen);
  hangNooduitgang(plaats, { laag: 'boven', v: gangHart(-88.4), y: 2.8, u: -88.4, graden: 180 }, 'rechtdoor', 'rechtdoor');
  // Op de westwand, waar niemand een deur zoekt.
  [-50.5, -73, -81].forEach((u, i) =>
    zetReclame(plaats, { laag: 'boven', v: gangHart(u) - GANG_HALF + 0.35, y: 0, u, graden: 90 }, i + 2));
}

/**
 * De gang door het stadskantoor naar de noordingang, met twee zijgangen naar de schuine gevel. De loop komt van de voetpaden op de
 * kaart; breedte, hoogte, afwerking en verlichting zijn een schatting.
 */
export function bouwGang(plaats: Bouwplaats) {
  plaats.laag = 'boven';
  const vloer = gangvlak(VLOER_ZUID);
  plaats.vlak('hal').vlak(vloer, 0.025);
  plaats.vloer({ id: 'gang-noord', soort: 'hal', laag: 'steen', vlak: vloer, hoogte: () => 0 });
  plaats.vlak('beton').vlak(gangvlak(WAND_ZUID), GANG_HOOG, [], 1.7);
  plaats.vlak('hout').wand(WANDEN.west, 0, GANG_HOOG, { onder: 0.8 });
  for (const wand of WANDEN.oost) plaats.vlak('accentwand').wand(wand, 0, GANG_HOOG);
  for (const wand of [WANDEN.west, ...WANDEN.oost]) {
    for (let i = 1; i < wand.length; i++) plaats.lak(balk(wand[i - 1]!, wand[i]!, [0.05, 0.12], 0.02, DONKERSTAAL));
  }
  kopwand(plaats);
  // Kader rond de opening in de houten wand van de hal.
  for (const kant of [-1, 1]) plaats.lak(doos([0.1, GANG_HOOG, 0.3], [gangHart(WAND_ZUID) + kant * GANG_HALF, 0, WAND_ZUID], HOUT));
  // Boven het plafond van de gang tot aan het hout van de hal.
  const [van, tot] = [gangHart(WAND_ZUID) - GANG_HALF, gangHart(WAND_ZUID) + GANG_HALF];
  plaats.vlak('hout').wand([[van - 0.6, WAND_ZUID], [tot + 0.6, WAND_ZUID]], GANG_HOOG - 0.02, 3.75);
  const lamp = licht('#fff1da', 1);
  const op = (u: number, opzij: number): Punt => [gangHart(u) + opzij, u];
  for (const opzij of [-1.3, 1.3]) {
    for (let u = WAND_ZUID - 1; u > GANG_NOORD + 4; u -= 5) {
      plaats.lak(balk(op(u, opzij), op(u - 3.8, opzij), [0.14, 0.05], GANG_HOOG - 0.05, lamp));
    }
  }
  for (const u of ZIJGANGEN) {
    const [v1, u1] = bijGevel(u);
    const terug = (m: number): Punt => [v1 - NAAR_BUITEN[0] * m, u1 - NAAR_BUITEN[1] * m];
    for (const m of [1.2, 6.2]) plaats.lak(balk(terug(m), terug(m + 3.8), [0.14, 0.05], GANG_HOOG - 0.05, lamp));
  }
  borden(plaats);
}
