import * as THREE from 'three';
import type { Plaats } from '../wereld/typen';
import type { Spoorbocht } from './vorm/spoorbocht';

/** Vaste vakken langs de trein, zodat opzoeken niets kost. */
const VAK_M = 1;
const begin = new WeakMap<THREE.BufferGeometry, Uint32Array>();

/**
 * Zet de driehoeken op volgorde van neus naar staart. Daarna kan `toonRond` één aaneengesloten stuk van de trein tekenen,
 * zonder extra tekenopdrachten.
 */
export function sorteerLangs(vorm: THREE.BufferGeometry, lengte: number): void {
  const index = vorm.getIndex();
  if (!index || begin.has(vorm)) return;
  const plek = vorm.getAttribute('position');
  const vakken = Math.ceil(lengte / VAK_M) + 1;
  const aantal = index.count / 3;
  const vakVan = new Uint16Array(aantal);
  const grens = new Uint32Array(vakken + 1);
  for (let i = 0; i < aantal; i++) {
    const langs = (plek.getX(index.getX(i * 3)) + plek.getX(index.getX(i * 3 + 1)) + plek.getX(index.getX(i * 3 + 2))) / 3;
    vakVan[i] = Math.max(0, Math.min(vakken - 1, Math.floor(langs / VAK_M)));
    grens[vakVan[i]! + 1]!++;
  }
  for (let v = 0; v < vakken; v++) grens[v + 1]! += grens[v]!;
  const [volgende, uit] = [grens.slice(), new Uint32Array(index.count)];
  for (let i = 0; i < aantal; i++) {
    const naar = volgende[vakVan[i]!]!++;
    for (let k = 0; k < 3; k++) uit[naar * 3 + k] = index.getX(i * 3 + k);
  }
  vorm.setIndex(new THREE.BufferAttribute(uit, 1));
  begin.set(vorm, grens);
}

/** Tekent alleen het stuk tot `straal` meter aan beide kanten van `langs`. */
export function toonRond(vorm: THREE.BufferGeometry, langs: number, straal: number): void {
  const grens = begin.get(vorm);
  if (!grens) return;
  const bij = (plek: number) => grens[Math.max(0, Math.min(grens.length - 1, Math.floor(plek / VAK_M)))]!;
  const [van, tot] = [bij(langs - straal), bij(langs + straal + VAK_M)];
  vorm.setDrawRange(van * 3, (tot - van) * 3);
}

/** Vanaf hier zie je van buiten geen kleine spullen meer. */
const DICHTBIJ_M = 25;
/** Zo ver langs de trein zie je ze als je erbij staat; daarachter staan banken en wanden ervoor. */
const STRAAL_M = 18;

/** Laat detail alleen zien waar je dichtbij staat, en alleen het stuk trein om je heen. */
export function maakDetail(bocht: Spoorbocht, lengte: number, klein: THREE.Mesh[], verdeelStoelen: (langs: number | null) => void) {
  const delen: THREE.Mesh[] = [];
  let vorige: number | null | undefined;
  const voegToe = (deel: THREE.Mesh) => {
    sorteerLangs(deel.geometry, lengte);
    delen.push(deel);
    vorige = undefined;
  };
  klein.forEach(voegToe);
  return {
    voegToe,
    toon(ik: Plaats) {
      const { langs, opzij } = bocht.naarTrein(ik);
      const vanTrein = Math.hypot(Math.max(0, -langs, langs - lengte), opzij);
      const hier = vanTrein < DICHTBIJ_M ? langs : null;
      if (vorige !== undefined && (hier === null ? vorige === null : vorige !== null && Math.abs(hier - vorige) < 2)) return;
      vorige = hier;
      verdeelStoelen(hier);
      for (const deel of delen) {
        deel.visible = hier !== null;
        if (hier !== null) toonRond(deel.geometry, hier, STRAAL_M);
      }
    },
  };
}
