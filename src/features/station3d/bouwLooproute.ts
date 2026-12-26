import * as THREE from 'three';
import { maakBord, maakSpoorbord } from '@/lib/3d/borden/maakBord';
import { stroken } from '@/lib/3d/spoor/vlakken';
import { PERRON_Y, VERDIEPING_M, type Projectie } from '@/lib/3d/spoor/wereld';
import type { Routestap, Verdieping } from './routestappen';

/** Roze op perronhoogte, blauw op een andere verdieping. */
const KLEUR: Record<Verdieping, string> = { perron: '#f0197d', onder: '#2a83ff', boven: '#2a83ff' };
const GANG_BREEDTE = 4;
const GANG_HOOGTE = 3;
/** Waar een bord vastzit: vooraan in de route is rechts te weinig ruimte. */
const BOVEN: [number, number] = [0.72, -0.8];
const RECHTS: [number, number] = [-0.12, 0.5];
const PIJL_AFSTAND_M = 9;
/** In meter per seconde; vlotter dan lopen, zodat je de richting meteen ziet. */
const PIJL_SNELHEID = 7;

export interface Wandeling {
  groep: THREE.Group;
  /** Punten per stap, om op in te zoomen. */
  stappen: THREE.Vector3[][];
  /** Laat de pijlen doorlopen. */
  zetTijd: (seconden: number) => void;
}

/** Schijnt door vloeren en muren heen, zodat je ook ondergronds de weg ziet. */
function overal(kleur: string, opacity = 1): THREE.MeshBasicMaterial {
  const zichtbaar = { transparent: true, depthTest: false, toneMapped: false, side: THREE.DoubleSide };
  return new THREE.MeshBasicMaterial({ color: kleur, opacity, ...zichtbaar });
}

function laag<T extends THREE.Object3D>(deel: T, volgorde: number): T {
  deel.renderOrder = volgorde;
  return deel;
}

function maakLijn(punten: THREE.Vector3[]): THREE.CurvePath<THREE.Vector3> {
  const lijn = new THREE.CurvePath<THREE.Vector3>();
  punten.slice(1).forEach((punt, i) => lijn.add(new THREE.LineCurve3(punten[i]!, punt)));
  return lijn;
}

function bouwBuis(punten: THREE.Vector3[], kleur: string): THREE.Mesh {
  const vorm = new THREE.TubeGeometry(maakLijn(punten), Math.max(20, punten.length * 8), 0.4, 6);
  return laag(new THREE.Mesh(vorm, overal(kleur, 0.75)), 8);
}

/** Pijlen die over de hele route van begin naar eind lopen. */
function maakPijlen(stappen: THREE.Vector3[][]) {
  const lijn = maakLijn(stappen.flat().filter((punt, i, alle) => i === 0 || punt.distanceTo(alle[i - 1]!) > 0.05));
  const lengte = lijn.getLength();
  const vorm = new THREE.ConeGeometry(0.95, 2.3, 4).rotateX(Math.PI / 2);
  const donker = overal('#001d5c');
  const pijlen = Array.from({ length: Math.max(1, Math.round(lengte / PIJL_AFSTAND_M)) }, () => laag(new THREE.Mesh(vorm, donker), 9));
  function zetTijd(seconden: number) {
    pijlen.forEach((pijl, i) => {
      const deel = (i / pijlen.length + (seconden * PIJL_SNELHEID) / lengte) % 1;
      pijl.position.copy(lijn.getPointAt(deel));
      pijl.lookAt(pijl.position.clone().add(lijn.getTangentAt(deel)));
      // Groeit bij het begin en krimpt bij het eind, zodat pijlen niet verspringen.
      pijl.scale.setScalar(Math.min(1, deel * 25, (1 - deel) * 25) + 0.001);
    });
  }
  zetTijd(0);
  return { pijlen, zetTijd };
}

/** Vloer en wanden van de gang onder of boven de sporen. */
function bouwGang(punten: THREE.Vector3[], kleur: string): THREE.Object3D[] {
  const vlak = punten.map(({ x, z }) => [x, z] as const);
  const y = punten[0]!.y - 0.4;
  const vloer = laag(stroken([vlak], [{ van: -GANG_BREEDTE / 2, tot: GANG_BREEDTE / 2 }], y, overal(kleur, 0.3)), 5);
  const wanden = punten.slice(1).flatMap((punt, i) => {
    const vorige = punten[i]!;
    const lengte = Math.hypot(punt.x - vorige.x, punt.z - vorige.z);
    return [-1, 1].map((kant) => {
      const wand = laag(new THREE.Mesh(new THREE.PlaneGeometry(lengte, GANG_HOOGTE), overal(kleur, 0.16)), 6);
      wand.rotation.y = Math.atan2(vorige.z - punt.z, punt.x - vorige.x);
      wand.position.set((punt.x + vorige.x) / 2, y + GANG_HOOGTE / 2, (punt.z + vorige.z) / 2);
      return wand.translateZ((kant * GANG_BREEDTE) / 2);
    });
  });
  return [vloer, ...wanden];
}

/** Zet een bord naast het punt dat het aanwijst; `houvast` is de plek op het bord die vastzit. */
function hangOp(bord: THREE.Sprite, plek: THREE.Vector3, hoogte: number, houvast: [x: number, y: number]): THREE.Sprite {
  bord.center.set(...houvast);
  bord.position.copy(plek).setY(plek.y + hoogte);
  return bord;
}

/** Looproute met een kleur per verdieping, een woord bij elke stap en borden bij het begin en het eind. */
export function bouwLooproute(route: Routestap[], naar: Projectie, sporen: { van: string; naar: string }): Wandeling {
  const groep = new THREE.Group();
  const begin = route[0]!.stap.punten[0]!.niveau;
  const stappen = route.map(({ stap }) =>
    stap.punten
      .map(({ lat, lng, niveau }) => {
        const [x, z] = naar([lat, lng]);
        return new THREE.Vector3(x, PERRON_Y + 0.4 + (niveau - begin) * VERDIEPING_M, z);
      })
      .filter((punt, i, alle) => i === 0 || punt.distanceTo(alle[i - 1]!) > 0.4),
  );
  stappen.forEach((punten, i) => {
    if (punten.length < 2) return;
    const { bord, verdieping, stap } = route[i]!;
    const kleur = KLEUR[verdieping];
    groep.add(bouwBuis(punten, kleur));
    if (verdieping !== 'perron' && stap.soort === 'lopen') groep.add(...bouwGang(punten, kleur));
    if (!bord) return;
    const midden = punten[0]!.clone().lerp(punten.at(-1)!, 0.5);
    groep.add(hangOp(maakBord(bord, 'stap'), midden, 1, i < route.length / 2 - 1 ? BOVEN : RECHTS));
  });
  groep.add(
    // Je kijkt mee in de looprichting: onder het begin en linksboven het eind blijft de route vrij.
    hangOp(maakSpoorbord(sporen.van, 'route'), stappen[0]![0]!, 0, [0.5, 1.15]),
    hangOp(maakSpoorbord(sporen.naar, 'route'), stappen.at(-1)!.at(-1)!, 1, [1.15, 0]),
  );
  const { pijlen, zetTijd } = maakPijlen(stappen);
  groep.add(...pijlen);
  return { groep, stappen, zetTijd };
}
