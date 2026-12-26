import * as THREE from 'three';
import { stroken } from '../../spoor/vlakken';
import type { Punt } from '../../spoor/spoorpad';
import { SPOOR_Y } from '../../spoor/wereld';
import type { Bouwplaats } from '../basis/bouwplaats';
import { doos, verf, voegSamen, type Verf, type Vorm } from '../basis/vormen';
import { opLijn } from '../basis/lijnwerk';
import { maakVloerstof } from '../basis/vloerstof';
import { SPOORVLOER_Y } from './plan';

/** Doorsnede van een spoorstaaf (UIC 60), van de voet tot de kop: opzij en omhoog, in meters. */
const STAAF: readonly Punt[] = [
  [0.075, 0],
  [0.075, 0.012],
  [0.012, 0.036],
  [0.012, 0.124],
  [0.036, 0.136],
  [0.036, 0.165],
];
const STAAF_HOOG = 0.165;
/** Binnenkant tot binnenkant is 1435 mm; dit is het midden van de staaf. */
const HART_M = 0.7535;
const ROEST: Verf = { kleur: '#5a4030', ruw: 0.85, metaal: 0.1 };
/** De wielen houden de bovenkant blank. */
const BLANK: Verf = { kleur: '#c4c5c6', ruw: 0.24, metaal: 0.9 };
const LIGGER: Verf = { kleur: '#8b867c', ruw: 0.95 };
const KLEM: Verf = { kleur: '#3a3530', ruw: 0.8 };
const TUSSEN_LIGGERS_M = 0.6;
/** Alles staat hier op de echte hoogte: een verschoven groep zou licht van de straat krijgen in plaats van de tunnellampen. */
const LIGGER_Y = SPOORVLOER_Y + SPOOR_Y - STAAF_HOOG;
/** Het grind komt bijna tot de bovenkant van de dwarsliggers. */
const GRIND_Y = LIGGER_Y - 0.018;

/** Eén vlak van de staaf, van profielpunt `a` naar `b`, langs de hele lijn. */
function vlak(lijn: readonly Punt[], a: Punt, b: Punt, stijl: Verf): Vorm {
  const [plek, index]: [number[], number[]] = [[], []];
  lijn.forEach(([v, u], i) => {
    plek.push(v + a[0], LIGGER_Y + a[1], u, v + b[0], LIGGER_Y + b[1], u);
    if (i > 0) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}

function staaf(lijn: readonly Punt[], hart: number): Vorm[] {
  const zijden = [-1, 1].flatMap((kant) =>
    STAAF.slice(1).map((punt, i): Vorm => {
      const [onder, boven] = [STAAF[i]!, punt].map(([x, y]): Punt => [hart + kant * x, y]) as [Punt, Punt];
      return kant > 0 ? vlak(lijn, boven, onder, ROEST) : vlak(lijn, onder, boven, ROEST);
    }),
  );
  return [...zijden, vlak(lijn, [hart - 0.036, STAAF_HOOG], [hart + 0.036, STAAF_HOOG], BLANK)];
}

/** Zonder onderkant: die ligt in het grind. */
function zonderOnderkant(vorm: Vorm): Vorm {
  const index = [...vorm.index!.array];
  vorm.setIndex([...index.slice(0, 18), ...index.slice(24)]);
  return vorm;
}

/** Betonnen dwarsligger met onder elke staaf een klem. */
const dwarsligger = (): Vorm =>
  voegSamen([
    zonderOnderkant(doos([2.52, 0.12, 0.26], [0, LIGGER_Y - 0.12, 0], LIGGER)),
    ...[-HART_M, HART_M].map((x) => zonderOnderkant(doos([0.27, 0.022, 0.13], [x, LIGGER_Y, 0], KLEM))),
  ]);

/** Van verder weg: alleen de bovenkant en de twee lange zijkanten, zonder klemmen. */
function eenvoudigeLigger(): Vorm {
  const vorm = doos([2.52, 0.12, 0.26], [0, LIGGER_Y - 0.12, 0], LIGGER);
  const index = [...vorm.index!.array];
  vorm.setIndex([...index.slice(12, 18), ...index.slice(24)]);
  return vorm;
}

/** Zo ver zie je de klemmen op de dwarsliggers. */
const FIJN_M = 35;
const VERSCHOVEN_M = 4;

/** Dwarsliggers, dichtbij met klemmen en verderop eenvoudig. Het zijn er duizenden, dus dat scheelt veel tekenwerk. */
function legLiggers(plaats: Bouwplaats, lijnen: readonly Punt[][]): THREE.InstancedMesh[] {
  const { lak } = plaats.materialen;
  const plekken = lijnen.flatMap((lijn) => opLijn(lijn, TUSSEN_LIGGERS_M));
  const standen = plekken.map(({ v, u, hoek }) => new THREE.Matrix4().makeRotationY(hoek).setPosition(v, 0, u));
  const dichtbij = Math.ceil((FIJN_M * 2) / TUSSEN_LIGGERS_M + 2) * lijnen.length;
  const [fijn, grof] = [
    new THREE.InstancedMesh(dwarsligger(), lak, dichtbij),
    new THREE.InstancedMesh(eenvoudigeLigger(), lak, plekken.length),
  ];
  standen.forEach((stand, i) => grof.setMatrixAt(i, stand));
  // De fijne wisselen steeds van plek; het kader van de grove geldt voor allebei.
  grof.computeBoundingSphere();
  [fijn.count, fijn.boundingSphere] = [0, grof.boundingSphere];
  let vorige = Infinity;
  const verdeel = (u: number) => {
    [fijn.count, grof.count] = [0, 0];
    plekken.forEach((plek, i) => {
      const reeks = Math.abs(plek.u - u) < FIJN_M && fijn.count < dichtbij ? fijn : grof;
      reeks.setMatrixAt(reeks.count++, standen[i]!);
    });
    [fijn.instanceMatrix.needsUpdate, grof.instanceMatrix.needsUpdate] = [true, true];
  };
  plaats.bewegers.push({
    laag: 'onder',
    ververs(_, ik) {
      // Vanuit de hal is het te ver weg voor klemmen.
      const hier = ik.y < SPOORVLOER_Y + 4 ? ik.z : Infinity;
      if (hier === vorige || Math.abs(hier - vorige) < VERSCHOVEN_M) return;
      verdeel((vorige = hier));
    },
  });
  return [fijn, grof];
}

/** Sporen op ware grootte voor onder de lampen: grind, dwarsliggers en stalen staven met een blanke kop. */
export function bouwSpoorwerk(plaats: Bouwplaats, lijnen: Punt[][]): THREE.Group {
  const { lak, licht } = plaats.materialen;
  const grind = stroken(lijnen, [{ van: -2, tot: 2 }], GRIND_Y, maakVloerstof('ballast', licht, { zacht: true }));
  const kleur = new Float32Array(grind.geometry.getAttribute('position').count * 3).fill(1);
  grind.geometry.setAttribute('color', new THREE.BufferAttribute(kleur, 3));
  const staven = new THREE.Mesh(voegSamen(lijnen.flatMap((lijn) => [-HART_M, HART_M].flatMap((hart) => staaf(lijn, hart)))), lak);
  return new THREE.Group().add(grind, ...legLiggers(plaats, lijnen), staven);
}
