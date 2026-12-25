import * as THREE from 'three';
import { zelfdeSpoor } from '@/lib/spoor';
import type { Plattegrond } from '@/services/ov/types';
import { bouwTrappen, maakTrappen, trapgat } from './bouwTrappen';
import { maakBord, type Materialen } from './materialen';
import { maakPadzoeker, padLengte, type Punt } from './spoorpad';
import { ligtIn, PERRON_Y, SPOOR_Y, VERDIEPING_M } from './wereld';

type Projectie = (punt: readonly [number, number]) => Punt;

const KAP_Y = 5.4;
const VEILIGE_RAND_M = 0.9;

/** Plattegrondvorm met openingen, liggend na een kwartslag. */
export function maakVorm(vlak: readonly Punt[], gaten: Punt[][]): THREE.Shape {
  const omtrek = (punten: readonly Punt[]) => punten.map(([x, z]) => new THREE.Vector2(x, -z));
  const vorm = new THREE.Shape(omtrek(vlak));
  vorm.holes.push(...gaten.map((gat) => new THREE.Path(omtrek(gat))));
  return vorm;
}

function plaat(vlak: readonly Punt[], onder: number, dikte: number, materiaal: THREE.Material | THREE.Material[], gaten: Punt[][] = []): THREE.Mesh {
  const vorm = maakVorm(vlak, gaten);
  const geometrie = new THREE.ExtrudeGeometry(vorm, { depth: dikte, bevelEnabled: false });
  geometrie.rotateX(-Math.PI / 2);
  const deel = new THREE.Mesh(geometrie, materiaal);
  deel.position.y = onder;
  deel.receiveShadow = true;
  return deel;
}

/** Strook die een lijn volgt, bijvoorbeeld een rail of het ballastbed. */
function stroken(lijnen: readonly (readonly Punt[])[], delen: { van: number; tot: number }[], y: number, materiaal: THREE.Material): THREE.Mesh {
  const [posities, uv, index]: [number[], number[], number[]] = [[], [], []];
  for (const lijn of lijnen) {
    for (const { van, tot } of delen) {
      const eerste = posities.length / 3;
      lijn.forEach((punt, i) => {
        const [vorige, volgende] = [lijn[Math.max(0, i - 1)]!, lijn[Math.min(lijn.length - 1, i + 1)]!];
        const lengte = Math.hypot(volgende[0] - vorige[0], volgende[1] - vorige[1]) || 1;
        const [nx, nz] = [-(volgende[1] - vorige[1]) / lengte, (volgende[0] - vorige[0]) / lengte];
        for (const opzij of [van, tot]) {
          const [x, z] = [punt[0] + nx * opzij, punt[1] + nz * opzij];
          posities.push(x, y, z);
          uv.push(x, z);
        }
        if (i > 0) {
          const a = eerste + (i - 1) * 2;
          index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      });
    }
  }
  const geometrie = new THREE.BufferGeometry();
  geometrie.setAttribute('position', new THREE.Float32BufferAttribute(posities, 3));
  geometrie.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometrie.setIndex(index);
  geometrie.computeVertexNormals();
  materiaal.side = THREE.DoubleSide;
  const deel = new THREE.Mesh(geometrie, materiaal);
  deel.receiveShadow = true;
  return deel;
}

function herhaal(vorm: THREE.BufferGeometry, materiaal: THREE.Material, plekken: { x: number; y: number; z: number; hoek: number }[]) {
  const reeks = new THREE.InstancedMesh(vorm, materiaal, plekken.length);
  const matrix = new THREE.Matrix4();
  plekken.forEach(({ x, y, z, hoek }, i) => reeks.setMatrixAt(i, matrix.makeRotationY(hoek).setPosition(x, y, z)));
  reeks.receiveShadow = true;
  return reeks;
}

function sporen(lijnen: Punt[][], materialen: Materialen): THREE.Object3D[] {
  const bielzen = lijnen.flatMap((lijn) => {
    const plekOp = maakPadzoeker(lijn);
    return Array.from({ length: Math.floor(padLengte(lijn) / 0.62) }, (_, i) => {
      const { x, z, dx, dz } = plekOp(i * 0.62);
      return { x, y: SPOOR_Y - 0.17, z, hoek: Math.atan2(-dz, dx) };
    });
  });
  return [
    stroken(lijnen, [{ van: -2, tot: 2 }], SPOOR_Y - 0.17, materialen.grind),
    herhaal(new THREE.BoxGeometry(0.25, 0.1, 2.5), materialen.biels, bielzen),
    stroken(lijnen, [{ van: -0.755, tot: -0.685 }, { van: 0.685, tot: 0.755 }], SPOOR_Y, materialen.rail),
  ];
}

function binnenkant(vlak: Punt[], van: number, tot: number): [Punt, Punt, Punt, Punt][] {
  const midden = vlak[0]!;
  let opp = 0;
  vlak.forEach((a, i) => {
    const b = vlak[(i + 1) % vlak.length]!;
    opp += (a[0] - midden[0]) * (b[1] - midden[1]) - (b[0] - midden[0]) * (a[1] - midden[1]);
  });
  const kant = opp > 0 ? 1 : -1;
  return vlak.flatMap((a, i): [Punt, Punt, Punt, Punt][] => {
    const b = vlak[(i + 1) % vlak.length]!;
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Korte stukken zijn kopse kanten; daar loopt geen veiligheidsstreep.
    if (lengte < 12) return [];
    const [nx, nz] = [(-(b[1] - a[1]) / lengte) * kant, ((b[0] - a[0]) / lengte) * kant];
    return [[[a[0] + nx * van, a[1] + nz * van], [b[0] + nx * van, b[1] + nz * van], [b[0] + nx * tot, b[1] + nz * tot], [a[0] + nx * tot, a[1] + nz * tot]]];
  });
}

function lengteas(vlak: readonly Punt[]): { midden: Punt; richting: Punt; half: number } {
  const midden: Punt = [vlak.reduce((s, p) => s + p[0], 0) / vlak.length, vlak.reduce((s, p) => s + p[1], 0) / vlak.length];
  let [xx, zz, xz] = [0, 0, 0];
  for (const [x, z] of vlak) {
    xx += (x - midden[0]) ** 2;
    zz += (z - midden[1]) ** 2;
    xz += (x - midden[0]) * (z - midden[1]);
  }
  const hoek = Math.atan2(2 * xz, xx - zz) / 2;
  const richting: Punt = [Math.cos(hoek), Math.sin(hoek)];
  const half = Math.max(...vlak.map(([x, z]) => Math.abs((x - midden[0]) * richting[0] + (z - midden[1]) * richting[1])));
  return { midden, richting, half };
}

function kappen(vlakken: Punt[][], materialen: Materialen): THREE.Object3D[] {
  const palen = vlakken.flatMap((vlak) => {
    const { midden, richting, half } = lengteas(vlak);
    const aantal = Math.floor((half * 2) / 12);
    return Array.from({ length: aantal }, (_, i) => {
      const langs = (i - (aantal - 1) / 2) * 12;
      return { x: midden[0] + richting[0] * langs, y: (KAP_Y + PERRON_Y) / 2, z: midden[1] + richting[1] * langs, hoek: 0 };
    }).filter(({ x, z }) => ligtIn([x, z], vlak));
  });
  return [
    ...vlakken.map((vlak) => plaat(vlak, KAP_Y, 0.25, materialen.kap)),
    herhaal(new THREE.CylinderGeometry(0.12, 0.12, KAP_Y - PERRON_Y, 10), materialen.paal, palen),
    herhaal(new THREE.BoxGeometry(1.6, 0.08, 0.3), materialen.lamp, palen.map((paal) => ({ ...paal, y: KAP_Y - 0.1 }))),
  ];
}

function trappen(vlakken: { vlak: Punt[]; opPerron: boolean }[], materialen: Materialen): THREE.Object3D[] {
  const treden = vlakken.flatMap(({ vlak, opPerron }) => {
    const { midden, richting, half } = lengteas(vlak);
    return Array.from({ length: Math.floor((half * 2) / 0.6) }, (_, i) => {
      const langs = -half + 0.3 + i * 0.6;
      return { x: midden[0] + richting[0] * langs, y: (opPerron ? PERRON_Y : 0) + 0.04, z: midden[1] + richting[1] * langs, hoek: Math.atan2(-richting[1], richting[0]) };
    });
  });
  return [
    ...vlakken.map(({ vlak, opPerron }) => plaat(vlak, opPerron ? PERRON_Y : 0, 0.03, materialen.trap)),
    herhaal(new THREE.BoxGeometry(0.22, 0.05, 1.6), materialen.trede, treden),
  ];
}

export interface Stationsdelen {
  groep: THREE.Group;
  perrons: Punt[][];
  treinsporen: Punt[][];
  /** Openingen voor trappen naar beneden; de grond moet daar ook open zijn. */
  gaten: Punt[][];
  kappen: THREE.Object3D[];
}

export function bouwStation(plattegrond: Plattegrond, naar: Projectie, eigen: string[], materialen: Materialen): Stationsdelen {
  const groep = new THREE.Group();
  const bovengronds = <T extends { hoogte: number }>(lijst: T[]) => lijst.filter(({ hoogte }) => hoogte >= 0);
  const lijnen = bovengronds(plattegrond.sporen);
  const treinsporen = lijnen.filter(({ soort }) => soort === 'trein').map(({ lijn }) => lijn.map(naar));
  const vlakken = bovengronds(plattegrond.perrons).map(({ vlak, soort }) => ({ soort, vlak: vlak.map(naar) }));
  const treinperrons = vlakken.filter(({ soort }) => soort === 'trein').map(({ vlak }) => vlak);

  const opgangen = maakTrappen(plattegrond.opgangen, naar);
  const gaten = opgangen
    .filter(({ richting }) => richting === 'omlaag')
    .map(trapgat)
    .filter((gat) => treinperrons.some((perron) => gat.every((punt) => ligtIn(punt, perron))));
  groep.add(bouwTrappen(opgangen, materialen), ...gaten.map((gat) => plaat(gat, -VERDIEPING_M, VERDIEPING_M + PERRON_Y - 0.02, [materialen.onzichtbaar, materialen.schacht])));

  groep.add(...sporen(lijnen.map(({ lijn }) => lijn.map(naar)), materialen));
  for (const { vlak, soort } of vlakken) groep.add(plaat(vlak, 0, soort === 'trein' ? PERRON_Y : 0.5, materialen.perron, gaten.filter((gat) => gat.every((punt) => ligtIn(punt, vlak)))));
  for (const vlak of treinperrons) {
    for (const strook of binnenkant(vlak, VEILIGE_RAND_M, VEILIGE_RAND_M + 0.12)) groep.add(plaat(strook, PERRON_Y, 0.015, materialen.rand));
  }
  const daken = kappen(plattegrond.kappen.map(({ vlak }) => vlak.map(naar)), materialen);
  groep.add(...daken);
  const trapvlakken = plattegrond.trappen.map(({ vlak }) => {
    const punten = vlak.map(naar);
    return { vlak: punten, opPerron: treinperrons.some((perron) => ligtIn(punten[0]!, perron)) };
  });
  // Bekende trappen staan er al als echte trap; teken alleen de overige als vlak.
  groep.add(...trappen(trapvlakken.filter(({ opPerron }) => !opPerron || opgangen.length === 0), materialen));
  for (const { nummer, plek, soort } of plattegrond.nummers) {
    if (soort === 'metro') continue;
    const [x, z] = naar([plek.lat, plek.lng]);
    const bord = maakBord(nummer, soort === 'trein' && eigen.some((spoor) => zelfdeSpoor(spoor, nummer)) ? 'eigen' : 'gewoon');
    bord.position.set(x, 6.8, z);
    groep.add(bord);
  }
  return { groep, perrons: treinperrons, treinsporen, gaten, kappen: daken };
}
