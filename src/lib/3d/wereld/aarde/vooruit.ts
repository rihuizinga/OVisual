import * as THREE from 'three';
import type { Plaats } from '../typen';
import type { Laag } from './laag';

/** Vanaf deze plek kijken we vast rond, op ooghoogte boven het perron, in vier richtingen. */
const [OOG_M, KIJKHOEK, VER_M] = [4, 95, 3000];

const maakOgen = ({ x, y, z }: Plaats, ver: number) => [0, 1, 2, 3].map((kwart) => {
  const oog = new THREE.PerspectiveCamera(KIJKHOEK, 1, 0.5, ver);
  oog.position.set(x, y + OOG_M, z);
  oog.rotation.y = (kwart * Math.PI) / 2;
  oog.updateMatrixWorld();
  return oog;
});

/** Wat de bibliotheek bijhoudt, maar niet in zijn types noemt. */
type Tegeltelling = Record<'queued' | 'downloading' | 'parsing' | 'visible', number>;
/** Zoveel beelden achter elkaar moet er niets meer onderweg zijn; een grof stuk vraagt daarna soms nog om fijnere. */
const STIL_BEELDEN = 3;

/** Vraag dit elk beeld: is er al een paar beelden niets meer onderweg? */
export function maakStilte({ tegels }: Laag['gebouwen']) {
  let stil = 0;
  return (): boolean => {
    const { queued, downloading, parsing, visible } = (tegels as unknown as { stats: Tegeltelling }).stats;
    const onderweg = !tegels.root || queued + downloading + parsing > 0 || visible === 0;
    stil = onderweg ? 0 : stil + 1;
    return stil >= STIL_BEELDEN;
  };
}

/** Haalt eerst alleen de huizen vlak om je heen, aan alle kanten. `klaar` vraag je elk beeld; na `stop` komt de rest. */
export function wachtOpHuizen({ gebouwen }: Pick<Laag, 'gebouwen'>, plek: Plaats, ver: number) {
  gebouwen.kijkRond(maakOgen(plek, ver));
  return {
    klaar: maakStilte(gebouwen),
    stop: () => gebouwen.kijkRond(null),
  };
}

/** Laadt de gebouwen rond een station waar je nog niet bent: een onzichtbare camera kijkt daar vast om zich heen. */
export function maakVooruitkijker({ gebouwen }: Pick<Laag, 'gebouwen'>) {
  gebouwen.kijkRond(maakOgen({ x: 0, y: 0, z: 0 }, VER_M));
  return {
    kijk: () => gebouwen.ververs(),
    /** Je bent er: vanaf nu telt weer je eigen camera. */
    stop: () => gebouwen.kijkRond(null),
  };
}
