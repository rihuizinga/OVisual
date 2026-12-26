import * as THREE from 'three';
import { product, type Vorm } from '@/lib/winkel/producten';
import type { Voorraad } from '@/lib/winkel/voorraad';
import { draaiing } from '../indeling/stelsel';
import type { Vakplek } from '../indeling/typen';
import { maakVerf, type Winkellicht } from '../vorm/verf';
import { CEL, type Productvel } from './productvel';
import { strooi } from './pen';
import { maakProductvorm } from './vormen';

const WEG = new THREE.Matrix4().makeScale(0, 0, 0);
/** In een koeling valt koel wit licht op de producten; achterin en onderin is het donkerder. */
const [KOEL, WARM] = [new THREE.Color(1.12, 1.2, 1.3), new THREE.Color(1.02, 1, 0.97)];
const GLANS: Partial<Record<Vorm, number>> = { blik: 0.55, fles: 0.45, zak: 0.4, bak: 0.3, bol: 0.25, beker: 0.12 };

interface Reeks {
  mesh: THREE.InstancedMesh;
  gevuld: number;
}

function maakReeks(vorm: THREE.BufferGeometry, verf: THREE.Material, aantal: number): Reeks {
  const mesh = new THREE.InstancedMesh(vorm, verf, aantal);
  vorm.setAttribute('cel', new THREE.InstancedBufferAttribute(new Float32Array(aantal * 2), 2));
  mesh.frustumCulled = false;
  return { mesh, gevuld: 0 };
}

/** Reserveert plek voor één product en legt vast hoe het eruitziet. */
function neemPlek({ mesh, gevuld }: Reeks, cel: readonly [number, number], tint: THREE.Color): number {
  mesh.geometry.getAttribute('cel').setXY(gevuld, ...cel);
  mesh.setColorAt(gevuld, tint);
  return gevuld;
}

/** Eén rijtje in de diepte: voorste product, en het plaatje van wat erachter staat. */
interface Rijtje {
  reeks: Reeks;
  nummer: number;
  kaart: number;
  voor: THREE.Matrix4;
  achter: THREE.Matrix4;
  kaartVoor: THREE.Matrix4;
  kaartAchter: THREE.Matrix4;
}

const DICHTBIJ = new THREE.Vector3();

function zetRijtje(plek: Vakplek, i: number, los: () => number) {
  const { maat: [b, h, d], vorm } = product(plek.product);
  const [x, y, z] = plek.voor[i]!;
  const scheef = vorm === 'bol' || vorm === 'banaan' ? (los() - 0.5) * 1.2 : (los() - 0.5) * 0.12;
  const op = (dx: number, dz: number, diep: number, draai: number) => new THREE.Matrix4()
    .makeRotationY(draaiing(plek.hoek) + draai)
    .scale(DICHTBIJ.set(b, h, diep))
    .setPosition(x + dx, y, z + dz);
  const [ax, az] = plek.achter;
  return { voor: op(0, 0, d, scheef), achter: op(ax, az, d, -scheef), kaartVoor: op(0, 0, 1, 0), kaartAchter: op(ax, az, 1, 0) };
}

function maakReeksen(vakken: readonly Vakplek[], vel: Productvel, licht: Winkellicht) {
  const perVorm = new Map<Vorm, number>();
  for (const { product: id, voor } of vakken) perVorm.set(product(id).vorm, (perVorm.get(product(id).vorm) ?? 0) + voor.length);
  const { kaart } = vel.vel;
  const reeksen = new Map([...perVorm].map(([vorm, aantal]) =>
    [vorm, maakReeks(maakProductvorm(vorm), maakVerf(licht, { kaart, cel: CEL, glans: GLANS[vorm] ?? 0.05 }), aantal)]));
  const plaatje = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const totaal = [...perVorm.values()].reduce((som, aantal) => som + aantal, 0);
  return { reeksen, kaarten: maakReeks(plaatje, maakVerf(licht, { kaart, cel: CEL }), Math.max(1, totaal)) };
}

/**
 * Alles op de schappen, los zichtbaar. Vooraan staat het echte product, daarachter een plat plaatje.
 * Pak je het voorste, dan zie je het gat; van veraf zijn alleen de plaatjes te zien.
 */
export function maakSchappen(vakken: readonly Vakplek[], voorraad: Voorraad, vel: Productvel, licht: Winkellicht) {
  const { reeksen, kaarten } = maakReeksen(vakken, vel, licht);
  const groep = new THREE.Group();
  const dichtbij = new THREE.Group().add(...[...reeksen.values()].map(({ mesh }) => mesh));
  groep.add(dichtbij, kaarten.mesh);
  const tint = new THREE.Color();
  const rijtjes = vakken.map((vak): Rijtje[] => {
    const [los, reeks] = [strooi(vak.id), reeksen.get(product(vak.product).vorm)!];
    const [u, v] = vel.plek.get(vak.product)!;
    return vak.voor.map((_, i) => {
      const sterkte = vak.koel ? 0.86 + 0.16 * vak.voor[i]![1] : 0.92 + los() * 0.1;
      tint.copy(vak.koel ? KOEL : WARM).multiplyScalar(sterkte);
      const nummer = neemPlek(reeks, [u, v], tint);
      reeks.gevuld++;
      const kaart = neemPlek(kaarten, [u, v], tint.multiplyScalar(0.72));
      kaarten.gevuld++;
      return { reeks, nummer, kaart, ...zetRijtje(vak, i, los) };
    });
  });
  const getoond = vakken.map(() => -1);
  let [versie, ver] = [-1, false];

  function toon(welke: number, aantal: number) {
    const rij = rijtjes[welke]!;
    const weg = rij.length * 2 - aantal;
    rij.forEach(({ reeks: { mesh }, nummer, kaart, voor, achter, kaartVoor, kaartAchter }, i) => {
      const [vooraan, achteraan] = [i >= weg, weg <= rij.length || i >= weg - rij.length];
      mesh.setMatrixAt(nummer, vooraan ? voor : achteraan ? achter : WEG);
      kaarten.mesh.setMatrixAt(kaart, ver ? (vooraan ? kaartVoor : achteraan ? kaartAchter : WEG) : vooraan && achteraan ? kaartAchter : WEG);
      mesh.instanceMatrix.needsUpdate = true;
    });
    kaarten.mesh.instanceMatrix.needsUpdate = true;
  }

  return {
    groep,
    /** Tekent alleen wat veranderd is; geeft terug of dat zo was. */
    ververs(vanVer: boolean): boolean {
      if (versie === voorraad.versie() && ver === vanVer) return false;
      const alles = ver !== vanVer || versie < 0;
      [versie, ver] = [voorraad.versie(), vanVer];
      dichtbij.visible = !ver;
      vakken.forEach(({ id }, i) => {
        const aantal = voorraad.aantal(id);
        if (!alles && getoond[i] === aantal) return;
        getoond[i] = aantal;
        toon(i, aantal);
      });
      return true;
    },
  };
}

/** Eén los product op ware grootte, om in iemands hand te doen. `deel` is wat er nog over is. */
export function maakLosProduct(id: string, vel: Productvel, licht: Winkellicht): THREE.Mesh {
  const { vorm, maat } = product(id);
  const vormpje = maakProductvorm(vorm);
  const [u, v] = vel.plek.get(id)!;
  const uv = vormpje.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * CEL + u, uv.getY(i) * CEL + v);
  vormpje.scale(...maat);
  const verf = maakVerf(licht, { kaart: vel.vel.kaart, glans: GLANS[vorm] ?? 0.05 });
  verf.vertexColors = false;
  return new THREE.Mesh(vormpje, verf);
}
