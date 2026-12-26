import * as THREE from 'three';
import type { Punt } from '../../../../spoor/spoorpad';
import type { Bouwplaats } from '../../../basis/bouwplaats';
import { buis, doos, draaivorm, voegSamen, type Drie, type Vorm } from '../../../basis/vormen';
import type { Deurwerk } from '../../../bewegend/deuren';
import { DONKERSTAAL, licht, WIT } from '../../../onderdelen/verven';
import type { Deur } from '../deuren';
import { MAT_Y, type Deurmaat } from '../maat';
import { AS_M, boog, DRAAIDEUR, DUW_MS, KAP_M, maakTrommelmaat, MOND, PUNT_M, TROMMEL_HOOG, TROMMEL_R, type Trommelmaat } from './maten';

const GLASDELEN = 8;
/** Witte streepjes op het glas, zodat je er niet tegenaan loopt. */
const STREEP = { y: 1, breed: 0.09, hoog: 0.03, stap: 0.18 };
const DIK_M = 0.05;
/** Tot hier kun je niet door het glas lopen. Erboven mag de camera erdoorheen kijken, anders zit hij in de trommel op je nek. */
const DICHT_M = 1.3;

/** Eén vleugel, langs de x-as vanaf de as; het glas gaat apart. */
export function vleugelkozijn(): Vorm {
  const [van, tot] = [0.05, TROMMEL_R - 0.07];
  const [lang, hoog] = [tot - van, TROMMEL_HOOG - 0.08];
  const strepen = Array.from({ length: Math.floor((lang - 0.2) / STREEP.stap) }, (_, i) =>
    doos([STREEP.breed, STREEP.hoog, 0.034], [van + 0.2 + i * STREEP.stap, STREEP.y, 0], WIT));
  return voegSamen([
    doos([lang, 0.1, DIK_M], [(van + tot) / 2, 0.05, 0], DONKERSTAAL),
    doos([lang, 0.07, DIK_M], [(van + tot) / 2, hoog - 0.07, 0], DONKERSTAAL),
    doos([0.06, hoog - 0.05, DIK_M], [van + 0.03, 0.05, 0], DONKERSTAAL),
    doos([0.06, hoog - 0.05, DIK_M], [tot - 0.03, 0.05, 0], DONKERSTAAL),
    ...strepen,
  ]);
}

/** Gebogen glas aan één kant, met stijlen, een plint en streepjes. Je kunt er niet doorheen. */
function glaswand(plaats: Bouwplaats, maat: Trommelmaat, van: number, tot: number) {
  const lijn = boog(maat, van, tot, TROMMEL_R, GLASDELEN);
  plaats.vlak('glas').wand(lijn, 0.03, TROMMEL_HOOG, { onder: 1 });
  const [binnen, buiten] = [boog(maat, van, tot, TROMMEL_R - 0.05, GLASDELEN), boog(maat, van, tot, TROMMEL_R + 0.05, GLASDELEN)];
  const graden = ([v, u]: Punt, [w, t]: Punt) => (Math.atan2(w - v, t - u) * 180) / Math.PI;
  for (let i = 0; i < GLASDELEN; i++) {
    const [a, b] = [lijn[i]!, lijn[i + 1]!];
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const midden: Punt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const draai = [0, graden(a, b), 0] as const;
    plaats.lak(doos([0.07, 0.1, lengte + 0.02], [midden[0], 0.08, midden[1]], DONKERSTAAL, { draai }));
    for (const deel of [-0.25, 0.25]) {
      const [v, u] = [midden[0] + (b[0] - a[0]) * deel, midden[1] + (b[1] - a[1]) * deel];
      plaats.lak(doos([0.02, STREEP.hoog, STREEP.breed], [v, STREEP.y, u], WIT, { draai }));
    }
    plaats.hindernis([binnen[i]!, binnen[i + 1]!, buiten[i + 1]!, buiten[i]!], 0, DICHT_M);
  }
  for (const [i, dik] of [[0, 0.09], [GLASDELEN / 2, 0.05], [GLASDELEN, 0.09]] as const) {
    plaats.lak(buis(dik / 2, TROMMEL_HOOG, [lijn[i]![0], 0, lijn[i]![1]], DONKERSTAAL, 8));
  }
}

/** Twee helften: rechts langs de as naar binnen en aan de andere kant naar buiten. Elke helft neemt je zacht mee. */
function legVloer(plaats: Bouwplaats, { id }: Deur, { op }: Deurmaat, maat: Trommelmaat) {
  for (const [naam, begin, kant] of [['in', 0, 1], ['uit', Math.PI, -1]] as const) {
    plaats.vloer({
      id: `${DRAAIDEUR}${id}:${naam}`, soort: 'deur', laag: 'tapijt', vlak: boog(maat, begin, begin + Math.PI, TROMMEL_R, 12),
      hoogte: () => 0, stroom: [maat.binnen[0] * DUW_MS * kant, maat.binnen[1] * DUW_MS * kant],
    });
  }
  const buiten = [op(-1.6, 0), op(1.6, 0), op(1.6, 2.2), op(-1.6, 2.2)];
  const trommel = boog(maat, 0, Math.PI * 2, TROMMEL_R, 24).slice(0, -1);
  plaats.vloer({ id: `deur-${id}`, soort: 'deur', laag: 'tapijt', vlak: buiten, gaten: [trommel], hoogte: () => 0 });
  plaats.hindernis([PUNT_M, AS_M, PUNT_M, AS_M].map((straal, i) => maat.bij((i * Math.PI) / 2, straal)), 0, DICHT_M);
}

/** Platte zwarte kap in smalle ringen: van grote vlakken denkt de camera dat het een muur is, en dan kruipt hij op je nek. */
function kap(plek: Drie): Vorm {
  const stralen = [0, 0.7, 1.35, TROMMEL_R + 0.08];
  const profiel = [...stralen.map((r) => [r, 0] as const), ...stralen.toReversed().map((r) => [r, KAP_M] as const)];
  return draaivorm(profiel, plek, DONKERSTAAL, 40);
}

/** Grote ronde draaideur: gebogen glas, een zwarte kap en een zwarte ring in de vloer. De vleugels gaan naar `deurwerk`. */
export function bouwDraaideur(plaats: Bouwplaats, deur: Deur, deurmaat: Deurmaat, deurwerk: Deurwerk) {
  const maat = maakTrommelmaat(deur);
  const [v, u] = maat.midden;
  glaswand(plaats, maat, MOND, Math.PI - MOND);
  glaswand(plaats, maat, Math.PI + MOND, Math.PI * 2 - MOND);
  const [ring, y] = [TROMMEL_R + 0.07, MAT_Y];
  plaats.lak(
    kap([v, TROMMEL_HOOG, u]),
    draaivorm([[ring, y - 0.02], [ring, y + 0.006], [ring - 0.14, y + 0.006], [ring - 0.14, y - 0.02]], [v, 0, u], DONKERSTAAL, 32),
    buis(0.05, TROMMEL_HOOG, [v, 0, u], DONKERSTAAL, 10),
    ...[0, 1, 2, 3].map((i) => {
      const [lv, lu] = maat.bij((i + 0.5) * (Math.PI / 2), 1.15);
      return buis(0.09, 0.02, [lv, TROMMEL_HOOG - 0.015, lu], licht('#fff0d2', 1), 12);
    }),
  );
  plaats.vlak('mat').vlak(boog(maat, 0, Math.PI * 2, ring - 0.14, 24).slice(0, -1), y);
  legVloer(plaats, deur, deurmaat, maat);
  deurwerk.voegDraaideur(maat);
}

/** Vormen van alle vleugels samen: twee tekenopdrachten, hoeveel draaideuren er ook zijn. */
export function maakVleugelreeksen({ materialen: { glas, lak } }: Bouwplaats, aantal: number) {
  const lang = TROMMEL_R - 0.24;
  const ruit = new THREE.BoxGeometry(lang, TROMMEL_HOOG - 0.24, 0.02).translate(0.11 + lang / 2, TROMMEL_HOOG / 2, 0);
  const reeksen = [new THREE.InstancedMesh(ruit, glas, aantal), new THREE.InstancedMesh(vleugelkozijn(), lak, aantal)];
  reeksen[0]!.renderOrder = 4;
  for (const reeks of reeksen) reeks.frustumCulled = false;
  return reeksen;
}
