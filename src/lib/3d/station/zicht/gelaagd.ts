import * as THREE from 'three';
import type { Werk } from '../../navigatie/werk';
import { voegInHapjes } from '../basis/samenvoegen';
import type { Vorm } from '../basis/vormen';

/**
 * Welke delen van het station nu te zien zijn. `diep` telt alleen mee als `onder` te zien is. `grof` is hoe ver je buiten staat: bij 0 zie
 * je alles, bij 1 geen klein werk meer en bij 2 alleen de grote vlakken.
 */
export interface Beeld {
  boven: boolean;
  onder: boolean;
  diep: boolean;
  grof?: 0 | 1 | 2;
}

/** Eén vorm voor alle verdiepingen, waarvan we alleen het zichtbare stuk tekenen. Dat scheelt een tekenopdracht per materiaal. */
export interface Gelaagd {
  mesh: THREE.Mesh;
  toon: (beeld: Beeld) => void;
}

const HAP = 30_000;
/** Vierkante meters van een driehoek die van ver nog telt en schaduw geeft, en van een die je aan de overkant van een plein nog ziet. */
const [GROOT_M2, MIDDEL_M2] = [0.12, 0.02];
/** Kleine vormen verdelen we niet: dat levert niets op. */
const VERDEEL_VANAF = 3 * 3000;

type Keuze = (a: number, b: number, c: number) => boolean;

/** Zet tussen `begin` en `eind` de gekozen driehoeken vooraan. Geeft terug waar die ophouden. */
function* zetVooraan({ array: reeks }: THREE.BufferAttribute, begin: number, eind: number, kies: Keuze): Werk<number> {
  const rest: number[] = [];
  let vrij = begin;
  for (let i = begin; i < eind; i += 3) {
    const [a, b, c] = [reeks[i]!, reeks[i + 1]!, reeks[i + 2]!];
    if (kies(a, b, c)) {
      reeks.set([a, b, c], vrij);
      vrij += 3;
    } else rest.push(a, b, c);
    if ((i - begin) % HAP === HAP - 3) yield;
  }
  reeks.set(rest, vrij);
  return vrij;
}

const bovenGrens = (plek: THREE.BufferAttribute, grens: number): Keuze =>
  (a, b, c) => Math.max(plek.getY(a), plek.getY(b), plek.getY(c)) > grens;

function groterDan(plek: THREE.BufferAttribute, minstens: number): Keuze {
  const driehoek = new THREE.Triangle();
  return (a, b, c) => driehoek.setFromAttributeAndIndices(plek, a, b, c).getArea() > minstens;
}

/** Een vorm die er elke keer anders uitziet, heeft ook een andere omvang; anders tekenen we hem terwijl hij achter je ligt. */
function* omvang(vorm: THREE.BufferGeometry, tot: number): Werk<THREE.Sphere> {
  const [vak, plek, punt] = [new THREE.Box3(), vorm.getAttribute('position'), new THREE.Vector3()];
  for (let i = 0; i < tot; i++) {
    vak.expandByPoint(punt.fromBufferAttribute(plek as THREE.BufferAttribute, vorm.index!.array[i]!));
    if (i % HAP === HAP - 1) yield;
  }
  return vak.getBoundingSphere(new THREE.Sphere());
}

const tel = (vormen: readonly Vorm[]) => vormen.reduce((som, vorm) => som + vorm.index!.count, 0);

/**
 * Voegt de vormen van boven en beneden samen. Alleen grote vlakken boven geven schaduw:
 * onder de grond komt geen zon, en van klein werk zie je de schaduw niet.
 */
export function* maakGelaagd(
  { boven, onder }: Record<'boven' | 'onder', readonly Vorm[]>,
  materiaal: THREE.Material,
  grens: number,
): Werk<Gelaagd> {
  const totBoven = tel(boven);
  const vorm = yield* voegInHapjes([...boven, ...onder]);
  const alles = vorm.index!.count;
  const plek = vorm.getAttribute('position') as THREE.BufferAttribute;
  const totOndiep = yield* zetVooraan(vorm.index!, totBoven, alles, bovenGrens(plek, grens));
  // Groot, middel, klein: van buiten tekenen we alleen het begin van de reeks.
  let [totGroot, totMiddel] = [totBoven, totBoven];
  if (totBoven > VERDEEL_VANAF) {
    totMiddel = yield* zetVooraan(vorm.index!, 0, totBoven, groterDan(plek, MIDDEL_M2));
    totGroot = yield* zetVooraan(vorm.index!, 0, totMiddel, groterDan(plek, GROOT_M2));
  }
  yield;
  const [heel, alleenBoven] = [yield* omvang(vorm, alles), yield* omvang(vorm, totBoven)];
  const mesh = new THREE.Mesh(vorm, materiaal);
  const zet = (van: number, tot: number) => vorm.setDrawRange(van, Math.max(0, tot - van));
  let [van, tot] = [0, alles];
  mesh.onBeforeShadow = () => zet(0, totGroot);
  mesh.onAfterShadow = () => zet(van, tot);
  return {
    mesh,
    toon(beeld) {
      van = beeld.boven ? 0 : totBoven;
      const eind = [totBoven, totMiddel, totGroot][beeld.grof ?? 0]!;
      tot = beeld.onder ? (beeld.diep ? alles : totOndiep) : eind;
      vorm.boundingSphere = beeld.onder ? heel : alleenBoven;
      zet(van, tot);
      mesh.visible = tot > van;
    },
  };
}
