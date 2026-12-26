import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import { voegInHapjes } from '../basis/samenvoegen';
import type { Vorm } from '../basis/vormen';

/** Welke delen van het station nu te zien zijn. `diep` telt alleen mee als `onder` te zien is. */
export interface Beeld {
  boven: boolean;
  onder: boolean;
  diep: boolean;
}

/** Eén vorm voor alle verdiepingen, waarvan we alleen het zichtbare stuk tekenen. Dat scheelt een tekenopdracht per materiaal. */
export interface Gelaagd {
  mesh: THREE.Mesh;
  toon: (beeld: Beeld) => void;
}

const HAP = 30_000;

/** Zet vanaf `begin` de driehoeken die boven de grens uitkomen vooraan. Geeft terug waar die ophouden. */
export function* sorteerOpDiepte(vorm: THREE.BufferGeometry, begin: number, grens: number): Werk<number> {
  const [reeks, plek] = [vorm.index!.array, vorm.getAttribute('position')];
  const laag: number[] = [];
  let vrij = begin;
  for (let i = begin; i < reeks.length; i += 3) {
    const [a, b, c] = [reeks[i]!, reeks[i + 1]!, reeks[i + 2]!];
    if (Math.max(plek.getY(a), plek.getY(b), plek.getY(c)) > grens) {
      reeks.set([a, b, c], vrij);
      vrij += 3;
    } else laag.push(a, b, c);
    if ((i - begin) % HAP === HAP - 3) yield;
  }
  reeks.set(laag, vrij);
  return vrij;
}

const tel = (vormen: readonly Vorm[]) => vormen.reduce((som, vorm) => som + vorm.index!.count, 0);

/** Voegt de vormen van boven en beneden samen. Alleen wat boven staat geeft schaduw: onder de grond komt geen zon. */
export function* maakGelaagd(
  { boven, onder }: Record<'boven' | 'onder', readonly Vorm[]>,
  materiaal: THREE.Material,
  grens: number,
): Werk<Gelaagd> {
  const totBoven = tel(boven);
  const vorm = yield* voegInHapjes([...boven, ...onder]);
  const alles = vorm.index!.count;
  const totOndiep = yield* sorteerOpDiepte(vorm, totBoven, grens);
  const mesh = new THREE.Mesh(vorm, materiaal);
  const zet = (van: number, tot: number) => vorm.setDrawRange(van, Math.max(0, tot - van));
  let [van, tot] = [0, alles];
  mesh.onBeforeShadow = () => zet(0, totBoven);
  mesh.onAfterShadow = () => zet(van, tot);
  return {
    mesh,
    toon(beeld) {
      van = beeld.boven ? 0 : totBoven;
      tot = beeld.onder ? (beeld.diep ? alles : totOndiep) : totBoven;
      zet(van, tot);
      mesh.visible = tot > van;
    },
  };
}
