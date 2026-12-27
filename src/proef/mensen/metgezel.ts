import * as THREE from 'three';
import { filmischeSfeer } from '@/lib/3d/licht/sfeer';
import { HONDEN } from '@/lib/3d/metgezel/hond/rassen';
import { heeftWielen } from '@/lib/3d/metgezel/kiezen';
import { maakMetgezellen, type Metgezel } from '@/lib/3d/metgezel/maakMetgezellen';
import { HANDTASSEN } from '@/lib/3d/metgezel/tas/vormen';
import { WIELGOED, WIELMAAT, zitOpRollator } from '@/lib/3d/metgezel/wielen/maten';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakPersonages } from '@/lib/3d/personage/personages';
import { willekeurigUiterlijk } from '@/lib/3d/personage/willekeurig';
import { maakToeval } from '@/lib/rekenen/toeval';

const tempoVan = ({ soort }: Metgezel) => (soort in WIELMAAT ? WIELMAAT[soort as keyof typeof WIELMAAT].tempo : 1.25);

/** Iedereen met een hond, kinderwagen, buggy of rollator naast elkaar. In de console: `proef(wie, van, naar, sec, tempo)`. */
export function toon(canvas: HTMLCanvasElement) {
  const nr = Number(new URLSearchParams(location.search).get('stel') ?? 3);
  const toeval = maakToeval(nr * 7919);
  const mee: Metgezel[] = [
    ...HONDEN.map((ras): Metgezel => ({ soort: 'hond', ras, kleur: nr })), ...WIELGOED.map((soort): Metgezel => ({ soort, kleur: nr })),
    ...HANDTASSEN.map((soort): Metgezel => ({ soort, kleur: nr })),
  ];
  const uiterlijken = mee.map(() => willekeurigUiterlijk(toeval, { leeftijd: 'volwassen', feest: null, koud: true }));
  for (const { accessoires } of uiterlijken) {
    Object.assign(accessoires, { tas: { ...accessoires.tas, soort: 'geen' }, koffer: null, stok: false, inHand: 'niets' });
  }
  const mensen = maakPersonages(uiterlijken);
  const metgezellen = maakMetgezellen(mee.length, { toeval });
  mee.forEach((wat, i) => metgezellen.geef(i, wat));
  mee.forEach((_, i) => mensen.houd(i, metgezellen.greep(i), 'hangt'));
  const z = mee.map(() => 0);
  let zitten = false;
  const stap = (sec: number, tempo = 1) => {
    mee.forEach((wat, i) => {
      const snelheid = tempo * tempoVan(wat);
      z[i]! += snelheid * sec;
      const staat = { x: (i - 3) * 1.9, y: 0, z: z[i]!, hoek: Math.PI, snelheid, gebaar: 'staan' as const, duwt: heeftWielen(wat) };
      const houding = zitten && wat.soort === 'rollator' ? { ...staat, ...zitOpRollator(staat), duwt: false } : staat;
      mensen.zet(i, houding, sec);
      metgezellen.zet(i, staat, sec);
    });
    metgezellen.klaar(sec, toneel.camera.position);
  };
  const toneel = maakToneel(canvas, { beweegt: () => false, bijBeeld: () => undefined });
  const vloer = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a39d92' }));
  vloer.receiveShadow = true;
  toneel.scene.add(vloer, mensen.groep, metgezellen.groep);
  const sfeer = filmischeSfeer({ hoogte: 30, azimut: 215 }, null);
  toneel.zetHemel(sfeer);
  toneel.zetLicht(sfeer, false);
  toneel.belicht(new THREE.Vector3());
  toneel.zetOndergronds(true);
  for (let i = 0; i < 40; i++) stap(0.05, 0);
  Object.assign(window, {
    metgezellen,
    zit: (nu: boolean) => void (zitten = nu),
    proef(wie: number, van: [number, number, number], naar: [number, number, number], sec = 0, tempo = 1) {
      for (let t = 0; t < sec; t += 0.02) stap(0.02, tempo);
      const midden = new THREE.Vector3((wie - 3) * 1.9, 0, z[wie]);
      mensen.klaar(midden);
      toneel.camera.near = 0.05;
      toneel.camera.updateProjectionMatrix();
      toneel.kijk(midden.clone().add(new THREE.Vector3(...van)), midden.clone().add(new THREE.Vector3(...naar)));
    },
  });
  toneel.kijk(new THREE.Vector3(0, 1.8, 7), new THREE.Vector3(0, 0.8, 0));
}
