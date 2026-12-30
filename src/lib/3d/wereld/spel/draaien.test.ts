import * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import kaart from '../../station/delft/testkaart.json';
import { REN_MS } from '../benen';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Hindernis, Plaats } from '../typen';
import { maakKijker } from './kijker';
import { maakKasten } from './omstanders';

const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond: kaart as unknown as Plattegrond, voorzieningen: [] });
const { wereld, navigatie, begin } = station;
const opties = { navigatie, landing: () => null, zweefhoogte: 45 };
const RECHTDOOR = { opzij: 0, vooruit: 1, rennen: false };
const BEELD_S = 1 / 30;
/** Zo snel draait de camera als je omkeert; dat is het vlugst. */
const DRAAI = 8;

/** Staat er een muur, vloer of plafond tussen de camera en je hoofd? */
function verstopt(camera: THREE.PerspectiveCamera, ik: Plaats): boolean {
  const naar = new THREE.Vector3(ik.x, ik.y + 1.5, ik.z).sub(camera.position);
  const ver = naar.length();
  if (ver < 0.8) return false;
  const straal = new THREE.Raycaster(camera.position, naar.normalize(), 0.02, ver - 0.25);
  straal.camera = camera;
  return straal.intersectObject(wereld.groep, true).some(({ object, face }) => {
    const materiaal = [(object as THREE.Mesh).material].flat()[face?.materialIndex ?? 0]!;
    return materiaal.visible && !materiaal.transparent && !(object instanceof THREE.InstancedMesh);
  });
}

test('draai rond bij een muur: er komt geen muur of plafond in beeld en het beeld schiet niet', { timeout: 120_000 }, () => {
  wereld.groep.updateMatrixWorld(true);
  const onderweg = wereld.plekken.filter((_, i) => i % 9 === 0)
    .flatMap((naar) => navigatie.route(begin, naar, { metKaart: true })?.filter((_, i) => i % 4 === 2) ?? []);
  const plekken = onderweg.filter((_, i) => i % 4 === 0).slice(0, 12);
  let [beelden, muur, schok] = [0, 0, 0];
  for (const [nr, plek] of plekken.entries()) {
    const camera = new THREE.PerspectiveCamera(58, 0.46);
    const kijker = maakKijker({ camera, belicht: () => {} }, () => station.ruimte, () => null);
    const kasten = maakKasten(kijker, () => wereld.hindernissen);
    const speler = maakSpeler({ ...plek, hoek: 0 });
    for (let i = 0; i < 60; i++) speler.ververs(BEELD_S, RECHTDOOR, nr * 1.3, 4.6, opties);
    kijker.kijk.hoek = speler.stand().hoek;
    let vorig: number | null = null;
    for (let i = 0; i < 115; i++) {
      speler.draai(DRAAI * BEELD_S);
      const ik = speler.ververs(BEELD_S, { ...RECHTDOOR, vooruit: 0 }, 0, 4.6, opties);
      kasten(BEELD_S, ik);
      kijker.ververs(BEELD_S, ik, { ...ik, opRoute: false });
      const ver = Math.hypot(camera.position.x - ik.x, camera.position.z - ik.z);
      if (vorig !== null && Math.abs(ver - vorig) / BEELD_S > 15) schok++;
      vorig = ver;
      beelden++;
      if (kijker.langsSmal() === 0 && verstopt(camera, ik)) muur++;
    }
  }
  expect(plekken.length).toBe(12);
  expect(muur / beelden).toBeLessThan(0.02);
  expect(schok / beelden).toBeLessThan(0.01);
});

const breedte = ({ vlak }: Hindernis) => Math.max(...[0, 1].map((as) => {
  const maten = vlak.map((punt) => punt[as]!);
  return Math.max(...maten) - Math.min(...maten);
}));

const lengteVan = (weg: readonly Plaats[]) =>
  weg.slice(1).reduce((som, { x, z }, i) => som + Math.hypot(x - weg[i]!.x, z - weg[i]!.z), 0);

/** Eerst drie seconden bij zeven meter per seconde; je rent nu rustiger, dus even ver komen duurt langer. */
const TOCHT_BEELDEN = Math.round((3 * 7) / REN_MS / BEELD_S);

test('ren je recht op een bank, bak of kolom af, dan loop je er bijna altijd vanzelf langs', { timeout: 180_000 }, () => {
  // Alle dingen, geen greep eruit: anders verandert de uitslag al als er ergens een paaltje bij komt.
  let [tochten, vast] = [0, 0];
  // Glas niet: wie schuin naast een deur op een ruit af loopt, hoort daar te stoppen.
  const dingen = wereld.hindernissen.filter((ding) => !ding.glas && ding.tot > ding.van + 0.4 && breedte(ding) < 2.2);
  for (const { vlak, van } of dingen) {
    const [mx, mz] = [0, 1].map((as) => vlak.reduce((som, punt) => som + punt[as]!, 0) / vlak.length) as [number, number];
    for (let hoek = 0.05; hoek < 6.2; hoek += Math.PI / 4) {
      const [rx, rz] = [Math.sin(hoek), -Math.cos(hoek)];
      const [start, eind] = [-4, 4].map((ver) => ({ x: mx + rx * ver, y: van, z: mz + rz * ver })) as [Plaats, Plaats];
      const route = navigatie.vloerBij(start) && navigatie.vloerBij(eind) ? navigatie.route(start, eind) : null;
      const lang = route ? lengteVan([start, ...route]) : 0;
      if (!lang || lang > 9.5) continue;
      tochten++;
      const speler = maakSpeler({ ...start, hoek });
      for (let i = 0; i < TOCHT_BEELDEN; i++) speler.ververs(BEELD_S, RECHTDOOR, hoek, 4.6, opties);
      if ((speler.stand().x - mx) * rx + (speler.stand().z - mz) * rz < 2.5) vast++;
    }
  }
  expect(tochten).toBeGreaterThan(1800);
  // Voor deze regel was het één op de drie.
  expect(vast / tochten).toBeLessThan(0.06);
});
