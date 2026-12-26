import * as THREE from 'three';
import { bepaalSfeer } from '@/lib/3d/licht/sfeer';
import {
  beginRoute, hoogteVanPerron, maakDrukte, maakNavigatie, routeMetReden, vloerenVanPlattegrond, volgRoute, type Loper,
} from '@/lib/3d/navigatie';
import { maakToneel } from '@/lib/3d/omgeving/toneel';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Hindernis, Plaats, Vloer, Vloersoort } from '@/lib/3d/wereld/typen';
import { ovService } from '@/services/ov/ovService';

/**
 * /proef.html?stuk=navigatie&station=UT&van=1&naar=15. Verder: `zonder=1` (geen trappen), `lopers=150` en `hoogte=200` (camera).
 * Rode lijnen zijn het spoor, donkere vlakken gaten in de vloer, wit is de route. `window.proef` geeft de navigatie en de uitkomst.
 */
const vraag = new URLSearchParams(location.search);
const KLEUR: Record<Vloersoort, string> = {
  straat: '#6b8f5a', hal: '#d9c27a', perron: '#5b8bd0', gang: '#d9a441', trap: '#e0662f', roltrap: '#b04fc4', lift: '#26c0b0',
  deur: '#ffffff', trein: '#f2d13c',
};

/** Vlak op de hoogte van de vloer; een trap loopt schuin. */
function tekenVlak(vlak: Vloer['vlak'], hoogte: Vloer['hoogte'], color: string, opacity: number): THREE.Mesh {
  const geometrie = new THREE.ShapeGeometry(new THREE.Shape(vlak.map(([x, z]) => new THREE.Vector2(x, z))));
  const plek = geometrie.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < plek.count; i++) plek.setXYZ(i, plek.getX(i), hoogte(plek.getX(i), plek.getY(i)), plek.getY(i));
  return new THREE.Mesh(geometrie, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity }));
}

/** Gaten steken soms buiten de vloer; daarom tekenen we ze donker eroverheen in plaats van erin. */
const tekenVloer = ({ vlak, gaten = [], hoogte, soort }: Vloer): THREE.Mesh[] => [
  tekenVlak(vlak, hoogte, KLEUR[soort], 0.8),
  ...gaten.map((gat) => tekenVlak(gat, (x, z) => hoogte(x, z) + 0.04, '#1b1b22', 0.55)),
];

function tekenLijn(punten: Plaats[], kleur: string, dik: number): THREE.Object3D {
  const materiaal = new THREE.MeshBasicMaterial({ color: kleur, depthTest: false, transparent: true });
  const plekken = punten.map(({ x, y, z }) => new THREE.Vector3(x, y, z));
  const groep = new THREE.Group();
  plekken.slice(1).forEach((punt, i) => {
    groep.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(plekken[i]!, punt), 1, dik, 5), materiaal));
  });
  return groep;
}

/** Voor in de console: `toneel.scene.add(proef.tekenHindernis(bank))`. */
const tekenHindernis = ({ vlak, tot }: Hindernis) => tekenVlak(vlak, () => tot, '#c2185b', 0.9);

function maakLopers(navigatie: ReturnType<typeof maakNavigatie>, plekken: Plaats[], aantal: number) {
  const lopers: Loper[] = [];
  const kies = () => plekken[Math.floor(Math.random() * plekken.length)]!;
  const zwart = new THREE.MeshBasicMaterial({ color: '#111111' });
  const vorm = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.3, 1.1), zwart, Math.max(1, aantal));
  vorm.frustumCulled = false;
  const [drukte, matrix] = [maakDrukte(), new THREE.Matrix4()];
  const nieuw = async (van: Plaats) => {
    const route = await navigatie.vraagRoute(van, kies());
    return route && beginRoute(van, route, 1 + Math.random() * 0.6);
  };
  for (let i = 0; i < aantal; i++) void nieuw(kies()).then((loper) => loper && lopers.push(loper));
  return {
    vorm,
    stap(sec: number) {
      navigatie.werk(4);
      drukte.zet(lopers);
      lopers.forEach((loper, i) => {
        const stand = loper.route.length > 0 ? volgRoute(navigatie, loper, sec, drukte) : 'onderweg';
        if (stand !== 'onderweg') {
          loper.route = [];
          void nieuw(stand === 'klaar' ? loper.plek : kies()).then((verder) => verder && Object.assign(loper, verder));
        }
        vorm.setMatrixAt(i, matrix.makeTranslation(loper.plek.x, loper.plek.y + 0.85, loper.plek.z));
      });
      vorm.count = lopers.length;
      vorm.instanceMatrix.needsUpdate = true;
    },
  };
}

export async function toon(canvas: HTMLCanvasElement) {
  const plattegrond = await ovService.plattegrond(vraag.get('station') ?? 'UT');
  if (!plattegrond) throw new Error('Van dit station is geen plattegrond');
  const naar = maakProjectie(plattegrond.station);
  const station = vloerenVanPlattegrond(plattegrond, naar);
  const navigatie = maakNavigatie(station);
  const y = hoogteVanPerron(plattegrond.perronniveau ?? 0);
  const plekken = new Map<string, Plaats>();
  for (const { soort, nummer, plek } of plattegrond.nummers) {
    const [x, z] = naar([plek.lat, plek.lng]);
    for (let i = 0; soort === 'trein' && i < 1500 && !plekken.has(nummer); i++) {
      const kans = { x: x + Math.cos(i) * i * 0.01, y, z: z + Math.sin(i) * i * 0.01 };
      if (navigatie.vloerBij(kans)?.soort === 'perron' && navigatie.stap(kans, 0.01, 0).x !== kans.x) plekken.set(nummer, kans);
    }
  }
  const van = plekken.get(vraag.get('van') ?? '') ?? [...plekken.values()][0];
  const doel = plekken.get(vraag.get('naar') ?? '') ?? [...plekken.values()].at(-1);
  const antwoord = van && doel ? routeMetReden(navigatie, van, doel, { zonderTrappen: vraag.get('zonder') === '1' }) : null;
  const lopers = maakLopers(navigatie, [...plekken.values()], Number(vraag.get('lopers') ?? 0));
  let vorige = performance.now();
  const toneel = maakToneel(canvas, {
    beweegt: () => true,
    bijBeeld() {
      const nu = performance.now();
      lopers.stap(Math.min(0.05, (nu - vorige) / 1000));
      vorige = nu;
    },
  });
  toneel.zetOndergronds(true);
  toneel.zetHemel(bepaalSfeer({ hoogte: 40, azimut: 160 }, null));
  toneel.scene.add(...station.vloeren.flatMap(tekenVloer), lopers.vorm);
  for (const spoor of station.treinsporen) {
    toneel.scene.add(tekenLijn(spoor.map(([x, z]) => ({ x, y: station.railhoogte, z })), '#e02424', 0.35));
  }
  if (antwoord?.route) toneel.scene.add(tekenLijn(antwoord.route.map((punt) => ({ ...punt, y: punt.y + 0.4 })), '#ffffff', 0.45));
  const [cx, cz] = van && doel ? [(van.x + doel.x) / 2, (van.z + doel.z) / 2] : [0, 0];
  const midden = new THREE.Vector3(cx, y, cz);
  toneel.kijk(midden.clone().add(new THREE.Vector3(30, Number(vraag.get('hoogte') ?? 160), 60)), midden);
  Object.assign(window, { proef: { navigatie, station, plekken, antwoord, toneel, tekenHindernis } });
}
