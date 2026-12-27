import * as THREE from 'three';
import type { Fietspunt } from '../../fiets/vorm/bouwsel';
import { MERKEN, merknaam, type Merk } from '../merken';
import { KOFFER } from './maten';

/** Het plaatje met alle teksten: boven de koffer, midden de kap en onderin het kenteken. */
const [BREED_PX, HOOG_PX] = [256, 192];
const KOFFERVAK = [0, 0, 256, 72] as const;
const KAPVAK = [0, 72, 256, 72] as const;
const PLAATVAK = [0, 144, 64, 48] as const;
type Vak = readonly [x: number, y: number, breed: number, hoog: number];

/** Een echt kenteken heeft nooit klinkers. Zo is dit nooit de scooter van iemand. */
const KENTEKEN = ['OV', 'IS', 'UA'] as const;
/** Een geel kenteken hoort bij een bromfiets van 45 kilometer per uur. */
const PLAATGEEL = '#f2c313';

function teken(merk: Merk): HTMLCanvasElement {
  const doek = Object.assign(document.createElement('canvas'), { width: BREED_PX, height: HOOG_PX });
  const ctx = doek.getContext('2d');
  if (!ctx) return doek;
  const { letters } = MERKEN[merk];
  const schrijf = ([x, y, breed, hoog]: Vak, kleur: string) => {
    ctx.save();
    ctx.translate(x, y);
    merknaam(merk, kleur)(ctx, breed, hoog);
    ctx.restore();
  };
  schrijf(KOFFERVAK, letters.koffer);
  schrijf(KAPVAK, letters.kap);
  const [x, y, breed, hoog] = PLAATVAK;
  ctx.fillStyle = PLAATGEEL;
  ctx.fillRect(x, y, breed, hoog);
  ctx.fillStyle = '#1a1a1a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 19px Arial, sans-serif';
  ctx.fillText(`${KENTEKEN[0]}-${KENTEKEN[1]}`, x + breed / 2, y + hoog * 0.3);
  ctx.fillText(KENTEKEN[2], x + breed / 2, y + hoog * 0.74);
  return doek;
}

/** Een vlakje met een stuk van het plaatje. `kijkt` is waar de voorkant heen wijst. */
function vlakje(
  [x, y, breed, hoog]: Vak, maat: readonly [number, number], plek: Fietspunt, kijkt: 'links' | 'rechts' | 'achter', kantel = 0,
) {
  const vorm = new THREE.PlaneGeometry(...maat);
  const uv = vorm.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * breed) / BREED_PX, 1 - (y + (1 - uv.getY(i)) * hoog) / HOOG_PX);
  vorm.rotateX(kantel);
  if (kijkt !== 'achter') vorm.rotateY(kijkt === 'rechts' ? Math.PI / 2 : -Math.PI / 2);
  return vorm.translate(plek[0], plek[1], -plek[2]);
}

/** De naam op beide zijkanten en de achterkant van de koffer, op de kap onder het zadel, en het kenteken. */
export function opschriftvlakken(): THREE.BufferGeometry[] {
  const { breed, lang, vooruit, hoog } = KOFFER;
  const uit = 0.006;
  return [
    vlakje(KOFFERVAK, [0.29, 0.082], [breed + uit, hoog - 0.03, vooruit], 'rechts'),
    vlakje(KOFFERVAK, [0.29, 0.082], [-breed - uit, hoog - 0.03, vooruit], 'links'),
    vlakje(KOFFERVAK, [0.3, 0.084], [0, hoog - 0.03, vooruit - lang - uit], 'achter'),
    vlakje(KAPVAK, [0.26, 0.073], [0.176, 0.56, -0.36], 'rechts'),
    vlakje(KAPVAK, [0.26, 0.073], [-0.176, 0.56, -0.36], 'links'),
    vlakje(PLAATVAK, [0.145, 0.11], [0, 0.49, -0.872], 'achter', 0.3),
  ];
}

/** Eén plaatje per merk, gedeeld door alle scooters. */
export function maakOpschriftstof(merk: Merk): THREE.MeshStandardMaterial {
  const map = new THREE.CanvasTexture(teken(merk));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.35, roughness: 0.45 });
}
