import * as THREE from 'three';
import type { Punt } from '../../../../spoor/spoorpad';
import type { Bouwplaats } from '../../../basis/bouwplaats';
import { buis, doos, draaivorm, verf, voegSamen, type Drie, type Vorm } from '../../../basis/vormen';
import type { Deurwerk } from '../../../bewegend/deuren';
import { DONKERSTAAL, licht, WIT } from '../../../onderdelen/verven';
import type { Deur } from '../deuren';
import { MAT_Y, type Deurmaat } from '../maat';
import {
  AS_M, boog, DRAAIDEUR, draaigatVan, DUW_MS, KAP_M, maakTrommelmaat, MOND, PUNT, TROMMEL_HOOG, VAKKEN, vloerrand, type Trommelmaat,
} from './maten';

const GLASDELEN = 6;
/** Witte streepjes op het glas, zodat je er niet tegenaan loopt. */
const STREEP = { y: 1, breed: 0.09, hoog: 0.03, stap: 0.18 };
const DIK_M = 0.05;
const [AS_DIK_M, AS_HOOG_M] = [0.06, 1.05];
/** Tot hier kun je niet door het glas lopen. Erboven mag de camera erdoorheen kijken, anders zit hij in de trommel op je nek. */
const DICHT_M = 1.3;

/** Plat streepje, van twee kanten te zien. */
const streepje = ([x, y, z]: Drie, graden: number): Vorm =>
  verf(new THREE.PlaneGeometry(STREEP.breed, STREEP.hoog).rotateY(THREE.MathUtils.degToRad(graden)).translate(x, y, z), WIT);

/** De vleugels worden voor deze straal getekend en per deur op maat geschaald. */
export const VLEUGEL_R = 1.9;

/** Eén vleugel, langs de x-as vanaf de as: metaal onder en boven, geen stijl aan de rand. Die zou vlak voor de camera langs zwaaien. */
export function vleugelkozijn(): Vorm {
  const [van, tot] = [0.02, VLEUGEL_R - 0.07];
  const [lang, hoog] = [tot - van, TROMMEL_HOOG - 0.08];
  const strepen = Array.from({ length: Math.floor((lang - 0.2) / STREEP.stap) }, (_, i) =>
    streepje([van + 0.2 + i * STREEP.stap, STREEP.y, 0], 0));
  return voegSamen([
    doos([lang, 0.1, DIK_M], [(van + tot) / 2, 0.05, 0], DONKERSTAAL),
    doos([lang, 0.07, DIK_M], [(van + tot) / 2, hoog - 0.07, 0], DONKERSTAAL),
    ...strepen,
  ]);
}

/** Gebogen glas aan één kant, met stijlen, een plint en streepjes. Je kunt er niet doorheen. */
function glaswand(plaats: Bouwplaats, maat: Trommelmaat, van: number, tot: number) {
  const lijn = boog(maat, van, tot, maat.r, GLASDELEN);
  const { y } = maat;
  plaats.vlak('glas').wand(lijn, y + 0.03, y + TROMMEL_HOOG, { onder: 1 });
  const [binnen, buiten] = [boog(maat, van, tot, maat.r - 0.05, GLASDELEN), boog(maat, van, tot, maat.r + 0.05, GLASDELEN)];
  const graden = ([v, u]: Punt, [w, t]: Punt) => (Math.atan2(w - v, t - u) * 180) / Math.PI;
  for (let i = 0; i < GLASDELEN; i++) {
    const [a, b] = [lijn[i]!, lijn[i + 1]!];
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const midden: Punt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const draai = [0, graden(a, b), 0] as const;
    plaats.lak(doos([0.07, 0.1, lengte + 0.02], [midden[0], y + 0.08, midden[1]], DONKERSTAAL, { draai }));
    for (const deel of [-0.25, 0.25]) {
      const [v, u] = [midden[0] + (b[0] - a[0]) * deel, midden[1] + (b[1] - a[1]) * deel];
      plaats.lak(streepje([v, y + STREEP.y, u], draai[1] + 90));
    }
    plaats.hindernis([binnen[i]!, binnen[i + 1]!, buiten[i + 1]!, buiten[i]!], y, y + DICHT_M, true);
  }
  for (const [i, dik] of [[0, 0.09], [GLASDELEN / 2, 0.05], [GLASDELEN, 0.09]] as const) {
    plaats.lak(buis(dik / 2, TROMMEL_HOOG, [lijn[i]![0], y, lijn[i]![1]], DONKERSTAAL, 6));
  }
}

/** Twee helften, die je elk zacht meenemen tot je eruit bent. */
function legVloer(plaats: Bouwplaats, deur: Deur, maat: Trommelmaat) {
  for (const { naam, kant, van, tot } of VAKKEN) {
    plaats.vloer({
      id: `${DRAAIDEUR}${deur.id}:${naam}`, soort: 'deur', laag: 'tapijt', vlak: vloerrand(maat, van, tot, 18),
      hoogte: () => maat.y,
      stroom: [maat.binnen[0] * DUW_MS * kant, maat.binnen[1] * DUW_MS * kant],
    });
  }
  const midden = [maat.r * PUNT, AS_M, maat.r * PUNT, AS_M].map((straal, i) => maat.bij((i * Math.PI) / 2, straal));
  plaats.hindernis(midden, maat.y, maat.y + DICHT_M, true);
}

/** De stoep vlak voor een draaideur aan de straat; binnen ligt daar al vloer. */
export function legDrempel(plaats: Bouwplaats, deur: Deur, { op }: Deurmaat) {
  const half = deur.straal * 0.84;
  const buiten = [op(-half, 0), op(half, 0), op(half, 2.2), op(-half, 2.2)];
  plaats.vloer({ id: `deur-${deur.id}`, soort: 'deur', laag: 'tapijt', vlak: buiten, gaten: [draaigatVan(deur)], hoogte: () => 0 });
}

/** Platte zwarte kap in smalle ringen: van grote vlakken denkt de camera dat het een muur is, en dan kruipt hij op je nek. */
function kap(plek: Drie, r: number, zijden: number): Vorm {
  const stralen = [0, r * 0.37, r * 0.71, r + 0.08];
  const profiel = [...stralen.map((x) => [x, 0] as const), ...stralen.toReversed().map((x) => [x, KAP_M] as const)];
  return draaivorm(profiel, plek, DONKERSTAAL, zijden);
}

/** Grote ronde draaideur: gebogen glas, een zwarte kap en een zwarte ring in de vloer. De vleugels gaan naar `deurwerk`. */
export function bouwDraaideur(plaats: Bouwplaats, deur: Deur, deurwerk: Deurwerk) {
  const maat = maakTrommelmaat(deur);
  const [v, u] = maat.midden;
  glaswand(plaats, maat, MOND, Math.PI - MOND);
  glaswand(plaats, maat, Math.PI + MOND, Math.PI * 2 - MOND);
  const [ring, y] = [maat.r + 0.07, maat.y + MAT_Y];
  plaats.lak(
    kap([v, maat.y + TROMMEL_HOOG, u], maat.r, maat.y < 0 ? 14 : 20),
    draaivorm([[ring, y + 0.006], [ring - 0.14, y + 0.006]], [v, 0, u], DONKERSTAAL, 24),
    // De vleugels hangen aan de kap. Zo is er in het midden op ooghoogte alleen glas: de camera kijkt daar precies doorheen.
    buis(AS_DIK_M / 2, AS_HOOG_M, [v, maat.y, u], DONKERSTAAL, 8),
    ...[0, 1, 2, 3].map((i) => {
      const [lv, lu] = maat.bij((i + 0.5) * (Math.PI / 2), maat.r * 0.6);
      return buis(0.09, 0.02, [lv, maat.y + TROMMEL_HOOG - 0.015, lu], licht('#fff0d2', 1), 6);
    }),
  );
  plaats.vlak('mat').vlak(boog(maat, 0, Math.PI * 2, ring - 0.14, 24).slice(0, -1), y);
  legVloer(plaats, deur, maat);
  deurwerk.voegDraaideur(maat);
}

/** Vormen van alle vleugels samen: twee tekenopdrachten, hoeveel draaideuren er ook zijn. */
export function maakVleugelreeksen({ materialen: { glas, lak } }: Bouwplaats, aantal: number) {
  const lang = VLEUGEL_R - 0.15;
  const ruit = new THREE.BoxGeometry(lang, TROMMEL_HOOG - 0.24, 0.02).translate(0.02 + lang / 2, TROMMEL_HOOG / 2, 0);
  const reeksen = [new THREE.InstancedMesh(ruit, glas, aantal), new THREE.InstancedMesh(vleugelkozijn(), lak, aantal)];
  reeksen[0]!.renderOrder = 4;
  for (const reeks of reeksen) reeks.frustumCulled = false;
  return reeksen;
}
