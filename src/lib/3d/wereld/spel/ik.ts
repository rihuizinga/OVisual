import { mijnLeven } from '@/lib/leven/opslag';
import * as THREE from 'three';
import { leesPersonage } from '@/lib/3d/personage/opslag';
import type { Personagehouding } from '@/lib/3d/personage/beweging/hand/drager';
import { maakPersonages } from '@/lib/3d/personage/personages';
import type { Traptreden } from '@/lib/3d/navigatie';
import { LAMPLICHT } from '@/lib/3d/trein/vorm/materialen';
import type { Plaats } from '@/lib/3d/wereld/typen';
import { lampsterkte } from '@/lib/3d/licht/lampen';
import { maakVliegbezem } from '../vervoer/bezem';
import { maakLijf } from './lijf';

const RING_M = 0.42;

/** Ring op de vloer waar je heen loopt; hij wordt kleiner als je er bijna bent. */
function maakDoelring() {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(RING_M - 0.1, RING_M, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffcc33', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }),
  );
  const stip = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20).rotateX(-Math.PI / 2), ring.material);
  ring.add(stip);
  ring.visible = false;
  ring.renderOrder = 5;
  return {
    ring,
    zet(doel: Plaats | undefined, ik: Plaats) {
      ring.visible = doel !== undefined;
      if (!doel) return;
      ring.position.set(doel.x, doel.y + 0.05, doel.z);
      ring.scale.setScalar(Math.min(1, 0.4 + Math.hypot(doel.x - ik.x, doel.z - ik.z) * 0.25));
    },
    opruimen() {
      for (const deel of [ring, stip]) deel.geometry.dispose();
      ring.material.dispose();
    },
  };
}

interface Omgeving {
  /** De treden onder je voeten. */
  trap: Traptreden | null;
  /** Het ding dat je hand aanraakt. */
  reik: Plaats | undefined;
  /** De scanner waar je iets voor houdt. */
  scan?: Personagehouding['scan'];
  /** De kaartlezer waar je langs gaat. */
  lezer: Plaats | undefined;
  /** Wat je nog moet lopen. */
  route: readonly Plaats[];
  oog: Plaats;
  /** In een trein schijnen de lampen ook op jou. */
  inTrein: boolean;
  doorEigenOgen: boolean;
  /** Je zit in een auto met donkere ruiten: dan zie je jezelf niet. */
  verborgen: boolean;
  /** Wat je vasthoudt, zoals een broodje. */
  inHand: THREE.Object3D | null;
}

/** Jouw eigen personage in beeld, met de plek waar het heen loopt. */
export function maakIk(scene: THREE.Scene) {
  let extra = 0;
  const uiterlijk = () => {
    const basis = leesPersonage();
    return { ...basis, lijf: { ...basis.lijf, bouw: Math.min(1, basis.lijf.bouw + extra / 200) } };
  };
  const figuur = maakPersonages([uiterlijk()]);
  const [doel, draaiLijf, bezem] = [maakDoelring(), maakLijf(), maakVliegbezem()];
  let lampen = 0;
  scene.add(figuur.groep, doel.ring, bezem.beeld);
  return {
    toon(
      houding: Personagehouding, sec: number,
      { trap, reik, scan, lezer, route, oog, inTrein, doorEigenOgen, inHand, verborgen }: Omgeving,
    ) {
      const maat = Math.floor((mijnLeven()?.dag.extra ?? 0) / 5) * 5;
      if (maat !== extra) {
        extra = maat;
        figuur.zetUiterlijk(0, uiterlijk());
      }
      figuur.zetLamplicht(inTrein ? LAMPLICHT * lampen : 0);
      figuur.houd(0, inHand);
      const bezig = { trap: trap ?? undefined, reik, ...(scan && { scan }), ...(lezer && { lezer }) };
      const lijf = bezem.ververs(draaiLijf(houding, sec), sec, !verborgen && !doorEigenOgen);
      figuur.zet(0, { ...lijf, ...bezig, zonderHoofd: doorEigenOgen || houding.zonderHoofd }, sec);
      figuur.klaar(oog);
      // Je eigen hand zie je wel als je je pas laat zien.
      figuur.groep.visible = !verborgen && (!doorEigenOgen || houding.kaart !== undefined);
      doel.zet(route.at(-1), houding);
    },
    /** Hoe fel de lampen in de trein branden, van 0 tot 1. */
    zetLampen: (sterkte: number) => void (lampen = lampsterkte(sterkte)),
    /** Kwam er net een voet neer? Dan klinkt je stap. */
    landt: () => figuur.landt(0),
    /** Na het samenstellen: hetzelfde personage op dezelfde plek, met andere kleren. */
    kleed: () => figuur.zetUiterlijk(0, uiterlijk()),
    opruimen() {
      figuur.opruimen();
      doel.opruimen();
      bezem.opruimen();
    },
  };
}
