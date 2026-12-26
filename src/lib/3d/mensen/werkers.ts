import * as THREE from 'three';
import { maakFiguren, type Uiterlijk } from './mensvorm';

const VEST = '#ff6a13';
const PLOEG: Uiterlijk[] = [
  { jas: VEST, broek: '#2d3340', huid: '#d9a57c', haar: '#ffffff', lengte: 1.02 },
  { jas: VEST, broek: '#2d3340', huid: '#7a4a2e', haar: '#ffffff', lengte: 0.97 },
];

/** Twee monteurs met helm en een zwaailicht, op de plek waar NS werk of een storing meldt. */
export function bouwWerkers({ x, y, z }: { x: number; y: number; z: number }, langs: number): THREE.Group {
  const figuren = maakFiguren(PLOEG);
  const [dx, dz] = [Math.sin(langs), -Math.cos(langs)];
  figuren.zet(0, { x: x + dx * 0.8, y, z: z + dz * 0.8, hoek: langs + Math.PI, pas: 0.9, tempo: 0.7 });
  figuren.zet(1, { x: x - dx * 0.8, y, z: z - dz * 0.8, hoek: langs + 0.5, pas: -0.6, tempo: 0.5 });
  figuren.klaar();
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.11, 0.2, 12),
    new THREE.MeshStandardMaterial({ color: '#ff9d1c', emissive: '#ff8a00', emissiveIntensity: 4 }),
  );
  const kist = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.36, 0.4), new THREE.MeshStandardMaterial({ color: '#1f3fb8', roughness: 0.6 }));
  kist.position.set(x + dz * 0.9, y + 0.18, z - dx * 0.9);
  lamp.position.set(kist.position.x, y + 0.46, kist.position.z);
  kist.castShadow = true;
  return new THREE.Group().add(figuren.groep, kist, lamp);
}
