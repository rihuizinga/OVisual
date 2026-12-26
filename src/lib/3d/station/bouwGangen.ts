import * as THREE from 'three';
import { stroken } from '../spoor/vlakken';
import { PERRON_Y } from '../spoor/wereld';
import type { Punt } from '../spoor/spoorpad';

const HALF = 2.5;
const HOOGTE = 3.1;
/** Zo ver loopt de gang door voorbij de trap. */
const DOORLOOP_M = 5;

/** Tegels in meters: de textuur herhaalt zich elke `maat` meter. */
function tegels(kleur: string, voeg: string, maat: number, verhouding: number): THREE.MeshStandardMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = voeg;
  pen.fillRect(0, 0, 256, 256);
  const hoog = 32 * verhouding;
  for (let y = 0; y < 256; y += hoog) {
    for (let x = 0; x < 256; x += 64) {
      pen.fillStyle = kleur;
      pen.globalAlpha = 0.88 + ((x * 7 + y * 13) % 5) * 0.03;
      pen.fillRect(x + 1.5, y + 1.5, 61, hoog - 3);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.setScalar(1 / maat);
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.35 });
}

/** Maakt de lijn aan beide kanten langer, in dezelfde richting. */
function verleng(lijn: Punt[], meters: number): Punt[] {
  const voorbij = ([ax, az]: Punt, [bx, bz]: Punt): Punt => {
    const lengte = Math.hypot(bx - ax, bz - az) || 1;
    return [bx + ((bx - ax) / lengte) * meters, bz + ((bz - az) / lengte) * meters];
  };
  return [voorbij(lijn[1]!, lijn[0]!), ...lijn, voorbij(lijn.at(-2)!, lijn.at(-1)!)];
}

/** Rechtopstaand vlak langs een lijn; `opzij` is de afstand tot het midden van de gang. */
function wand(lijn: Punt[], opzij: number, onder: number, materiaal: THREE.Material): THREE.Mesh {
  const deel = stroken([lijn], [{ van: opzij, tot: opzij }], onder, materiaal);
  const [plek, uv] = [deel.geometry.getAttribute('position'), deel.geometry.getAttribute('uv')];
  let langs = 0;
  for (let i = 0; i < plek.count; i += 2) {
    if (i > 0) langs += Math.hypot(plek.getX(i) - plek.getX(i - 2), plek.getZ(i) - plek.getZ(i - 2));
    plek.setY(i + 1, onder + HOOGTE);
    uv.setXY(i, langs, 0);
    uv.setXY(i + 1, langs, HOOGTE);
  }
  deel.geometry.computeVertexNormals();
  return deel;
}

/** Gangen onder de sporen, langs vlakke stukken van de route. De weg klopt, de afwerking is nagemaakt. */
export function bouwGangen(stappen: THREE.Vector3[][]): THREE.Group {
  const groep = new THREE.Group();
  const [vloer, muur] = [tegels('#8f8b84', '#6d6963', 2.4, 2), tegels('#e6e0d2', '#b5ae9f', 1.2, 1)];
  const plafond = new THREE.MeshStandardMaterial({ color: '#c9c5bb', roughness: 0.9 });
  const lamp = new THREE.MeshBasicMaterial({ color: '#fff0d2' });
  const strook = new THREE.MeshStandardMaterial({ color: '#1f3fb8', roughness: 0.5 });
  for (const punten of stappen) {
    if (punten.length < 2) continue;
    const y = punten[0]!.y;
    if (y > PERRON_Y - 2 || Math.abs(y - punten.at(-1)!.y) > 0.5) continue;
    const lijn = verleng(punten.map(({ x, z }): Punt => [x, z]), DOORLOOP_M);
    groep.add(
      stroken([lijn], [{ van: -HALF, tot: HALF }], y, vloer),
      stroken([lijn], [{ van: -HALF, tot: HALF }], y + HOOGTE, plafond),
      stroken([lijn], [{ van: -0.12, tot: 0.12 }], y + HOOGTE - 0.04, lamp),
      stroken([lijn], [{ van: -HALF, tot: -HALF + 0.12 }, { van: HALF - 0.12, tot: HALF }], y + 0.02, strook),
      wand(lijn, -HALF, y, muur),
      wand(lijn, HALF, y, muur),
    );
    for (const [eind, voor] of [[lijn[0]!, lijn[1]!], [lijn.at(-1)!, lijn.at(-2)!]] as const) {
      const kopwand = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HOOGTE), plafond);
      kopwand.position.set(eind[0], y + HOOGTE / 2, eind[1]);
      kopwand.lookAt(voor[0], y + HOOGTE / 2, voor[1]);
      groep.add(kopwand);
    }
  }
  return groep;
}
