import * as THREE from 'three';
import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { toonRij, type Rol } from './hulp/rij';

const stof = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
const rond = (straal: number, hoog: number, kleur: string) =>
  new THREE.Mesh(new THREE.CylinderGeometry(straal, straal, hoog, 24), stof(kleur));
const blok = (b: number, h: number, d: number, kleur: string) => new THREE.Mesh(new THREE.BoxGeometry(b, h, d), stof(kleur));

function fles() {
  const groep = new THREE.Group();
  const [buik, hals] = [rond(0.032, 0.16, '#4d9fd0'), rond(0.013, 0.05, '#e8e8e8')];
  hals.position.y = 0.1;
  groep.add(buik, hals);
  return groep;
}

function tas() {
  const groep = new THREE.Group();
  const hengsel = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.006, 8, 24, Math.PI), stof('#1d4f91'));
  hengsel.position.y = 0.19;
  hengsel.scale.y = 1.3;
  groep.add(blok(0.34, 0.38, 0.13, '#1f7ac2'), hengsel);
  return groep;
}

/** Eenvoudige dingen op ware grootte in de hand: blikje, broodje, fles, propje, tas, en drinken uit een fles. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const dingen = [
    rond(0.033, 0.115, '#c22a2a'),
    blok(0.17, 0.07, 0.065, '#d9a864'),
    fles(),
    blok(0.05, 0.04, 0.045, '#e6e2d6'),
    tas(),
    fles(),
    tas(),
  ];
  const rol = dingen.map((_, i): Rol => {
    const uiterlijk = willekeurigUiterlijk(toeval);
    return [uiterlijk, i === 5 ? { gebaar: 'koffie' } : i === 6 ? { gebaar: 'lopen', snelheid: 1.3 } : {}];
  });
  const figuren = toonRij(canvas, rol, 1.6);
  dingen.forEach((ding, i) => figuren.houd(i, ding));
  Object.assign(window, { figuren, dingen });
}
