import * as THREE from 'three';
import { product, type Vorm } from '@/lib/winkel/producten';
import type { Voorraad } from '@/lib/winkel/voorraad';
import type { Plaats } from '../../wereld/typen';
import { draaiing } from '../indeling/stelsel';
import type { Vakplek } from '../indeling/typen';
import type { Werk } from '../werk';
import { maakVerf, SNIT, type Winkellicht } from '../vorm/verf';
import { CEL, type Productvel } from './productvel';
import { strooi } from './pen';
import { maakProductvorm } from './vormen';

/** In een koeling valt koel wit licht op de producten; achterin en onderin is het donkerder. */
const [KOEL, WARM] = [new THREE.Color(1.03, 1.09, 1.16), new THREE.Color(1.02, 1, 0.97)];
const GLANS: Partial<Record<Vorm, number>> = { blik: 0.55, fles: 0.45, zak: 0.4, bak: 0.3, bol: 0.25, beker: 0.12 };
/** Zo dichtbij zijn de producten echt; verderop zijn het plaatjes, uitgeknipt in de goede vorm. */
const [ECHT_M, WEER_PLAT_M] = [2, 2.4];
/** Fruit bekijk je van bovenaf: daar valt een plat plaatje op, dus ligt er dichtbij een tweede echt achter. */
const DUBBEL = (vorm: Vorm) => vorm === 'bol' || vorm === 'banaan';
/** Achter het voorste product is het donkerder. */
const ACHTERIN = 0.72;

/** Een vorm die vaak voorkomt. Alles wat in beeld moet staat vooraan, zodat de rest niets kost. */
class Reeks {
  readonly mesh: THREE.InstancedMesh;
  private readonly cel: THREE.InstancedBufferAttribute;
  private readonly snit: THREE.InstancedBufferAttribute;

  constructor(vorm: THREE.BufferGeometry, verf: THREE.Material, aantal: number) {
    this.mesh = new THREE.InstancedMesh(vorm, verf, aantal);
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, KOEL);
    this.cel = new THREE.InstancedBufferAttribute(new Float32Array(aantal * 2), 2);
    this.snit = new THREE.InstancedBufferAttribute(new Float32Array(aantal), 1);
    vorm.setAttribute('cel', this.cel);
    vorm.setAttribute('snit', this.snit);
    this.leeg();
  }

  leeg() {
    this.mesh.count = 0;
  }

  zet(stand: THREE.Matrix4, { cel, snit }: Uiterlijk, tint: THREE.Color) {
    const nummer = this.mesh.count++;
    this.mesh.setMatrixAt(nummer, stand);
    this.mesh.setColorAt(nummer, tint);
    this.cel.setXY(nummer, cel[0], cel[1]);
    this.snit.setX(nummer, snit);
  }

  klaar() {
    this.mesh.visible = this.mesh.count > 0;
    for (const deel of [this.mesh.instanceMatrix, this.mesh.instanceColor!, this.cel, this.snit]) deel.needsUpdate = true;
  }
}

interface Uiterlijk {
  cel: readonly [number, number];
  snit: number;
}

/** Eén rijtje in de diepte: voorste product en wat erachter staat, als echt ding en als plaatje. */
interface Rijtje {
  voor: THREE.Matrix4;
  achter: THREE.Matrix4;
  kaartVoor: THREE.Matrix4;
  kaartAchter: THREE.Matrix4;
  tint: THREE.Color;
  schaduw: THREE.Color;
}

const MAAT = new THREE.Vector3();

function maakRijtje(vak: Vakplek, i: number, los: () => number): Rijtje {
  const { maat: [b, h, d], vorm } = product(vak.product);
  const [x, y, z] = vak.voor[i]!;
  const scheef = vorm === 'bol' || vorm === 'banaan' ? (los() - 0.5) * 1.2 : (los() - 0.5) * 0.12;
  const op = (dx: number, dz: number, diep: number, draai: number) => new THREE.Matrix4()
    .makeRotationY(draaiing(vak.hoek) + draai)
    .scale(MAAT.set(b, h, diep))
    .setPosition(x + dx, y, z + dz);
  const [ax, az] = vak.achter;
  const sterkte = vak.koel ? 0.86 + 0.16 * y : 0.74 + 0.2 * Math.min(1, y / 1.2) + los() * 0.08;
  const tint = (vak.koel ? KOEL : WARM).clone().multiplyScalar(sterkte);
  return {
    voor: op(0, 0, d, scheef), achter: op(ax, az, d, -scheef), kaartVoor: op(0, 0, 1, 0), kaartAchter: op(ax, az, 1, 0),
    tint, schaduw: tint.clone().multiplyScalar(ACHTERIN),
  };
}

function maakReeksen(vakken: readonly Vakplek[], vel: Productvel, licht: Winkellicht) {
  const perVorm = new Map<Vorm, number>();
  for (const { product: id, voor } of vakken) perVorm.set(product(id).vorm, (perVorm.get(product(id).vorm) ?? 0) + voor.length);
  const { kaart } = vel.vel;
  const reeksen = new Map([...perVorm].map(([vorm, aantal]) => {
    const verf = maakVerf(licht, { kaart, cel: CEL, glans: GLANS[vorm] ?? 0.05 });
    return [vorm, new Reeks(maakProductvorm(vorm), verf, DUBBEL(vorm) ? aantal * 2 : aantal)];
  }));
  const plaatje = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const totaal = [...perVorm.values()].reduce((som, aantal) => som + aantal, 0);
  return { reeksen, kaarten: new Reeks(plaatje, maakVerf(licht, { kaart, cel: CEL, uitgeknipt: true }), totaal + 1) };
}

interface Schappen {
  groep: THREE.Group;
  ververs: (ik: Plaats | null) => boolean;
}

/**
 * Alles op de schappen, los zichtbaar. Dichtbij staat vooraan het echte product, met daarachter een uitgeknipt plaatje.
 * Pak je het voorste, dan zie je het gat; van veraf zijn alleen de plaatjes te zien.
 */
export function* maakSchappen(vakken: readonly Vakplek[], voorraad: Voorraad, vel: Productvel, licht: Winkellicht): Werk<Schappen> {
  const { reeksen, kaarten } = maakReeksen(vakken, vel, licht);
  yield;
  const alles = [...reeksen.values(), kaarten];
  const groep = new THREE.Group().add(...alles.map(({ mesh }) => mesh));
  const inhoud = vakken.map((vak) => {
    const [los, { vorm }, [u, v]] = [strooi(vak.id), product(vak.product), vel.plek.get(vak.product)!];
    return {
      vak, uiterlijk: { cel: [u, v] as const, snit: SNIT[vorm] ?? 0 }, reeks: reeksen.get(vorm)!,
      rijtjes: vak.voor.map((_, i) => maakRijtje(vak, i, los)), echt: false, dubbel: DUBBEL(vorm),
    };
  });
  let versie = -1;

  function legNeer({ vak, uiterlijk, reeks, rijtjes, echt, dubbel }: (typeof inhoud)[number]) {
    const weg = rijtjes.length * 2 - voorraad.aantal(vak.id);
    rijtjes.forEach(({ voor, achter, kaartVoor, kaartAchter, tint, schaduw }, i) => {
      const [vooraan, achteraan] = [i >= weg, i >= weg - rijtjes.length];
      if (echt && (vooraan || achteraan)) reeks.zet(vooraan ? voor : achter, uiterlijk, tint);
      if (echt && dubbel && vooraan && achteraan) reeks.zet(achter, uiterlijk, schaduw);
      else if (achteraan && echt === vooraan) kaarten.zet(kaartAchter, uiterlijk, schaduw);
      if (!echt && vooraan) kaarten.zet(kaartVoor, uiterlijk, tint);
    });
  }

  return {
    groep,
    /** Tekent alleen als er iets veranderd is; geeft terug of dat zo was. `ik` is null als er niemand in de buurt is. */
    ververs(ik: Plaats | null): boolean {
      let anders = versie !== voorraad.versie();
      for (const deel of inhoud) {
        const { sta } = deel.vak;
        const echt = ik !== null && Math.hypot(sta.x - ik.x, sta.z - ik.z) < (deel.echt ? WEER_PLAT_M : ECHT_M);
        if (echt !== deel.echt) [deel.echt, anders] = [echt, true];
      }
      if (!anders) return false;
      versie = voorraad.versie();
      alles.forEach((reeks) => reeks.leeg());
      inhoud.forEach(legNeer);
      alles.forEach((reeks) => reeks.klaar());
      return true;
    },
  };
}

/** Eén los product op ware grootte in het licht van de winkel, voor op de toonbank. */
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
