import * as THREE from 'three';
import type { Vorm } from '@/lib/winkel/producten';
import { croissant, donut, flap } from './gebak';

const RONDJES = 7;

/** Rond product: het plaatje loopt twee keer rond, zodat er van elke kant een etiket te zien is. `profiel` van onder naar boven. */
function rond(profiel: readonly (readonly [straal: number, hoogte: number])[], deksel = true): THREE.BufferGeometry {
  const [plek, uv, index]: [number[], number[], number[]] = [[], [], []];
  const kolommen = RONDJES * 2 + 2;
  profiel.forEach(([r, y]) => {
    for (let i = 0; i < kolommen; i++) {
      // Elke helft heeft zijn eigen kolommen, want aan de naad springt het plaatje terug.
      const [helft, deel] = [Math.floor(i / (RONDJES + 1)), (i % (RONDJES + 1)) / RONDJES];
      const hoek = (helft + deel - 0.5) * Math.PI;
      plek.push(Math.sin(hoek) * r, y, Math.cos(hoek) * r);
      uv.push(deel, y);
    }
  });
  for (let laag = 0; laag < profiel.length - 1; laag++) {
    for (let i = 0; i < kolommen - 1; i++) {
      if (i === RONDJES) continue;
      const a = laag * kolommen + i;
      index.push(a, a + 1, a + kolommen + 1, a, a + kolommen + 1, a + kolommen);
    }
  }
  if (deksel) {
    const [r, y] = profiel.at(-1)!;
    const eerste = plek.length / 3;
    for (let i = 0; i < 8; i++) {
      const hoek = (i / 8) * Math.PI * 2;
      plek.push(Math.sin(hoek) * r, y, Math.cos(hoek) * r);
      uv.push(0.5 + Math.sin(hoek) * 0.1, 0.96);
      if (i > 1) index.push(eerste, eerste + i - 1, eerste + i);
    }
  }
  return maakVorm(plek, uv, index);
}

function maakVorm(plek: number[], uv: number[], index: number[]) {
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return vorm;
}

type Hoek = readonly [x: number, y: number, z: number, u: number, v: number];

function vlakken(...vierkanten: readonly (readonly [Hoek, Hoek, Hoek, Hoek])[]) {
  const [plek, uv, index]: [number[], number[], number[]] = [[], [], []];
  vierkanten.forEach((hoeken, i) => {
    hoeken.forEach(([x, y, z, u, v]) => {
      plek.push(x, y, z);
      uv.push(u, v);
    });
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  return maakVorm(plek, uv, index);
}

const H = 0.5;

/** Puntzak van karton: schuin venster naar voren, rechte hoek achter. */
const driehoek = () => vlakken(
  [[-H, 0, H, 0, 0], [H, 0, H, 1, 0], [H, 1, -H, 1, 1], [-H, 1, -H, 0, 1]],
  [[-H, 0, -H, 0.02, 0.02], [-H, 0, H, 0.06, 0.02], [-H, 1, -H, 0.02, 0.1], [-H, 1, -H, 0.02, 0.1]],
  [[H, 0, H, 0.06, 0.02], [H, 0, -H, 0.02, 0.02], [H, 1, -H, 0.02, 0.1], [H, 1, -H, 0.02, 0.1]],
);

const doos = () => vlakken(
  [[-H, 0, H, 0, 0], [H, 0, H, 1, 0], [H, 1, H, 1, 1], [-H, 1, H, 0, 1]],
  [[-H, 1, H, 0, 0.93], [H, 1, H, 1, 0.93], [H, 1, -H, 1, 1], [-H, 1, -H, 0, 1]],
  [[-H, 0, -H, 0, 0], [-H, 0, H, 0.06, 0], [-H, 1, H, 0.06, 1], [-H, 1, -H, 0, 1]],
  [[H, 0, H, 0.94, 0], [H, 0, -H, 1, 0], [H, 1, -H, 1, 1], [H, 1, H, 0.94, 1]],
);

/** Bol gevuld zakje: dik in het midden, plat aan de boven- en onderrand. */
function zak(): THREE.BufferGeometry {
  const [plek, uv, index]: [number[], number[], number[]] = [[], [], []];
  const [nx, ny] = [4, 5];
  for (const kant of [1, -1]) {
    const eerste = plek.length / 3;
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const [u, v] = [i / nx, j / ny];
        const dik = Math.sqrt(Math.max(0, Math.sin(u * Math.PI))) * Math.sqrt(Math.max(0, Math.sin(v * Math.PI)));
        plek.push((u - H) * (1 - 0.08 * Math.sin(v * Math.PI)), v, kant * dik * H);
        uv.push(kant > 0 ? u : 1 - u, v);
      }
    }
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = eerste + j * (nx + 1) + i;
        const [b, c, d] = [a + 1, a + nx + 2, a + nx + 1];
        if (kant > 0) index.push(a, b, c, a, c, d);
        else index.push(a, c, b, a, d, c);
      }
    }
  }
  return maakVorm(plek, uv, index);
}

/** Bol of brood: het plaatje ligt er van voren op. */
function bol(plat: number): THREE.BufferGeometry {
  const vorm = new THREE.SphereGeometry(H, 10, 6).translate(0, H, 0);
  const [plek, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  for (let i = 0; i < plek.count; i++) {
    // Een brood is langer recht dan een bal.
    const [x, y, z] = [plek.getX(i), plek.getY(i) - H, plek.getZ(i)];
    const macht = (waarde: number) => Math.sign(waarde) * H * Math.pow(Math.abs(waarde) / H, plat);
    plek.setXYZ(i, macht(x), macht(y) + H, macht(z));
    uv.setXY(i, 0.04 + 0.92 * (macht(x) + H), 0.04 + 0.92 * (macht(y) + H));
  }
  vorm.computeVertexNormals();
  return vorm;
}

function banaan(): THREE.BufferGeometry {
  const [links, onder, rechts] = [new THREE.Vector3(-H, 0.75, 0), new THREE.Vector3(0, -0.25, 0), new THREE.Vector3(H, 0.75, 0)];
  const boog = new THREE.QuadraticBezierCurve3(links, onder, rechts);
  const vorm = new THREE.TubeGeometry(boog, 7, 0.24, 6);
  const [plek, uv] = [vorm.getAttribute('position'), vorm.getAttribute('uv')];
  for (let i = 0; i < plek.count; i++) {
    const deel = uv.getX(i);
    const dun = Math.pow(Math.sin((0.08 + deel * 0.84) * Math.PI), 0.45);
    const midden = boog.getPoint(deel);
    plek.setXYZ(i, plek.getX(i), midden.y + (plek.getY(i) - midden.y) * dun, midden.z + (plek.getZ(i) - midden.z) * dun * 1.6);
    uv.setY(i, 0.5);
  }
  vorm.computeVertexNormals();
  return vorm;
}

const VORMEN: Record<Vorm, () => THREE.BufferGeometry> = {
  fles: () => rond([[0.44, 0], [0.5, 0.03], [0.5, 0.66], [0.2, 0.86], [0.2, 0.9], [0.24, 0.9], [0.24, 1]]),
  blik: () => rond([[0.4, 0], [0.5, 0.05], [0.5, 0.92], [0.42, 0.98], [0.42, 1]]),
  beker: () => rond([[0.34, 0], [0.45, 0.86], [0.5, 0.88], [0.5, 0.94], [0.44, 1]]),
  bak: () => rond([[0.38, 0], [0.48, 0.8], [0.5, 0.82], [0.5, 0.9], [0.42, 1]]),
  driehoek, doos, zak, banaan, croissant, donut, flap,
  bol: () => bol(1),
  broodje: () => bol(0.72),
};

/** Vorm van één bij één bij één, met de onderkant op nul en de voorkant naar +z. */
export const maakProductvorm = (vorm: Vorm) => VORMEN[vorm]();

/** Welk deel van de omtrek op het plaatje staat, om letters niet uit te rekken. */
export const isRond = (vorm: Vorm) => vorm === 'fles' || vorm === 'blik' || vorm === 'beker' || vorm === 'bak';
