import * as THREE from 'three';
import { maakNavigatie } from '@/lib/3d/navigatie';
import { zetErvoor } from '@/lib/3d/personage/ervoor';
import { maakPersonages } from '@/lib/3d/personage/personages';
import { leesPersonage } from '@/lib/3d/personage/opslag';
import type { Punt } from '@/lib/3d/spoor/spoorpad';
import { padLengte } from '@/lib/3d/spoor/spoorpad';
import { isBuiten } from '@/lib/3d/trein/halte/binnen';
import type { Treinwereld } from '@/lib/3d/trein/treinwereld';
import type { TreinPlek } from '@/lib/3d/trein/vorm/spoorbocht';
import { laadTreinwereld } from '@/lib/3d/trein/voorwerk';
import { STIL } from '@/lib/3d/wereld/bediening';
import { maakKijker } from '@/lib/3d/wereld/spel/kijker';
import { maakSpeler } from '@/lib/3d/wereld/speler';
import type { Houding, Navigatie, Plaats } from '@/lib/3d/wereld/typen';

/**
 * /proef.html?stuk=treinlopen&type=virm_4. Loopt de hele trein door, heen en terug en op elke verdieping, en meet elk beeld of je jezelf
 * ziet en hoeveel van het beeld vlak voor de camera zit. `await window.proef.meet()` geeft de cijfers.
 */
const type = new URLSearchParams(location.search).get('type') ?? 'virm_4';
/** Met `&reiziger` staat er steeds iemand midden tussen de camera en jou. */
const metReiziger = new URLSearchParams(location.search).has('reiziger');
const tussenOns = (oog: Plaats, ik: Houding): Houding =>
  ({ ...ik, x: (oog.x + ik.x) / 2, z: (oog.z + ik.z) / 2, snelheid: 0 });
const STAP_S = 1 / 15;
const [BREED, HOOG] = [98, 211];
const VLAKBIJ_M = 0.6;
/** Hoofd, schouders, heupen en knieën: zo hoog boven de vloer en zo ver opzij. */
const LIJF: [hoog: number, opzij: number][] = [[1.6, 0], [1.35, -0.18], [1.35, 0.18], [0.95, -0.12], [0.95, 0.12], [0.5, -0.1], [0.5, 0.1]];

/** Leest per beeldpunt hoe ver het is. De wereld gebruikt een logaritmische diepte. */
function maakDieptemeter(renderer: THREE.WebGLRenderer) {
  const beeld = new THREE.WebGLRenderTarget(BREED, HOOG, { depthTexture: new THREE.DepthTexture(BREED, HOOG, THREE.FloatType) });
  const uit = new THREE.WebGLRenderTarget(BREED, HOOG, { type: THREE.FloatType });
  const vlak = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { diep: { value: beeld.depthTexture } }, depthTest: false,
    vertexShader: 'varying vec2 p; void main() { p = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 p; uniform sampler2D diep; void main() { gl_FragColor = vec4(texture2D(diep, p).r); }',
  }));
  vlak.frustumCulled = false;
  const [scene, oog, punten] = [new THREE.Scene().add(vlak), new THREE.Camera(), new Float32Array(BREED * HOOG * 4)];
  return (wereld: THREE.Scene, camera: THREE.PerspectiveCamera) => {
    renderer.setRenderTarget(beeld);
    renderer.render(wereld, camera);
    renderer.setRenderTarget(uit);
    renderer.render(scene, oog);
    renderer.readRenderTargetPixels(uit, 0, 0, BREED, HOOG, punten);
    renderer.setRenderTarget(null);
    return (x: number, y: number) => (camera.far + 1) ** punten[(y * BREED + x) * 4]! - 1;
  };
}

/** Ziet de camera je van je hoofd tot je knieën? */
function zietJe(diepte: (x: number, y: number) => number, camera: THREE.PerspectiveCamera, ik: Houding): { lijf: number; heel: boolean } {
  const zicht = LIJF.map(([hoog, opzij]) => {
    const punt = new THREE.Vector3(ik.x + Math.cos(ik.hoek) * opzij, ik.y + hoog, ik.z + Math.sin(ik.hoek) * opzij);
    const ver = -punt.clone().applyMatrix4(camera.matrixWorldInverse).z;
    const { x, y } = punt.project(camera);
    if (ver < 0.3 || Math.abs(x) >= 1 || Math.abs(y) >= 1) return false;
    return diepte(Math.floor(((x + 1) / 2) * BREED), Math.floor(((y + 1) / 2) * HOOG)) > ver - 0.25;
  });
  return { lijf: zicht.filter(Boolean).length, heel: zicht[0]! && (zicht[5]! || zicht[6]!) && zicht.filter(Boolean).length >= 5 };
}

function vlakbij(diepte: (x: number, y: number) => number): number {
  let dicht = 0;
  for (let y = 0; y < HOOG; y += 2) for (let x = 0; x < BREED; x += 2) if (diepte(x, y) < VLAKBIJ_M) dicht++;
  return dicht / (Math.ceil(HOOG / 2) * Math.ceil(BREED / 2));
}

/** Waar we langs lopen: bij elke zoveelste stoel, van voor naar achter, eerst beneden en dan boven, en weer terug. */
function rondgang({ zitplekken, naarTrein }: Treinwereld): Plaats[] {
  const gangen = zitplekken.map(({ gang }) => ({ gang, ...naarTrein(gang) })).sort((a, b) => a.langs - b.langs);
  const hoogtes = [...new Set(gangen.map(({ hoogte }) => Math.round(hoogte * 2) / 2))].sort((a, b) => a - b);
  const heen = hoogtes.flatMap((h, i) => {
    const dek = gangen.filter(({ hoogte }) => Math.abs(hoogte - h) < 0.3).filter((_, k) => k % 6 === 0).map(({ gang }) => gang);
    return i % 2 ? dek.reverse() : dek;
  });
  return [...heen, ...[...heen].reverse()];
}

interface Meting extends ReturnType<typeof zietJe>, TreinPlek {
  dicht: number;
  sprong: number;
}

interface Proefrit {
  speler: ReturnType<typeof maakSpeler>;
  navigatie: Navigatie;
  plekken: Plaats[];
  beeld: (draai?: number) => Houding;
  meetNu: (ik: Houding) => Meting;
}

/** Loopt alle plekken langs en draait bij elke vijfde een heel rondje. Waar geen weg heen is, begint hij daar; `geenWeg` telt ze. */
async function meetRit({ speler, navigatie, plekken, beeld, meetNu }: Proefrit, elke = 1) {
  const stappen: Meting[] = [];
  let [nr, geenWeg] = [0, 0];
  const rust = () => {
    for (let i = 0; i < 20; i++) beeld();
    meetNu(beeld());
  };
  const neem = async (ik: Houding) => {
    if (nr++ % elke === 0) stappen.push(meetNu(ik));
    if (nr % 40 === 0) await new Promise((klaar) => setTimeout(klaar));
  };
  rust();
  for (const [i, doel] of plekken.entries()) {
    const route = navigatie.route(speler.stand(), doel);
    if (route) speler.volg(route);
    else {
      geenWeg++;
      speler.verplaats({ ...doel, hoek: speler.stand().hoek });
      rust();
    }
    for (let k = 0; k < 900 && speler.onderweg(); k++) await neem(beeld());
    if (i % 5 === 0) for (let k = 0; k < 45; k++) await neem(beeld((Math.PI * 2) / 45));
  }
  const deel = (goed: (stap: Meting) => boolean) => +((100 * stappen.filter(goed).length) / stappen.length).toFixed(1);
  const vol = ({ dicht }: Meting) => dicht > 1 / 3;
  return {
    type, stappen: stappen.length, geenWeg, inBeeld: deel(({ heel }) => heel), nietsTeZien: deel(({ lijf }) => lijf === 0),
    vol: deel(vol), sprongen: deel(({ sprong }) => sprong > elke), mis: stappen.filter((stap) => !stap.heel || vol(stap)),
  };
}

export async function toon(canvas: HTMLCanvasElement) {
  const delen = type.split(',').map((beeld) => ({ beeld, rijtuigen: Number(beeld.at(-1)) || 4 }));
  const trein = await laadTreinwereld({ delen, voorkant: 'links' } as unknown as Parameters<typeof laadTreinwereld>[0], { kant: 1 });
  if (!trein) throw new Error('Deze trein heeft geen tekening');
  const punten: Punt[] = [[-300, 0], [300, 0]];
  trein.parkeer({ punten, lengte: padLengte(punten), stop: 300 }, null);
  const renderer = new THREE.WebGLRenderer({ canvas, logarithmicDepthBuffer: true, preserveDrawingBuffer: true });
  renderer.setSize(innerWidth, innerHeight, false);
  const scene = new THREE.Scene().add(trein.groep, new THREE.HemisphereLight('#ffffff', '#c8c0b4', 2.2));
  scene.background = new THREE.Color('#9fb4c8');
  const mens = maakPersonages([leesPersonage(), ...(metReiziger ? [leesPersonage()] : [])]);
  scene.add(mens.groep);
  const camera = new THREE.PerspectiveCamera(58, 390 / 844);
  const navigatie = maakNavigatie({ vloeren: trein.vloeren, hindernissen: trein.hindernissen });
  const kijker = maakKijker({ camera, belicht: () => {} }, () => ({
    dicht: (x, y, z) => isBuiten(trein, { x, y, z }), precies: () => true, rijtuig: () => trein,
  }), () => null);
  const plekken = rondgang(trein);
  const speler = maakSpeler({ ...plekken[0]!, hoek: 0 });
  const diepte = maakDieptemeter(renderer);
  let vorig = camera.position.clone();

  function beeld(draai = 0) {
    if (draai) {
      speler.draai(draai);
      kijker.draai(draai, 0);
    }
    const ik = speler.ververs(STAP_S, STIL, kijker.kijk.hoek, 5, { navigatie, landing: () => null, zweefhoogte: 45 });
    kijker.ververs(STAP_S, ik, { ...ik, opRoute: speler.onderweg() });
    camera.updateMatrixWorld();
    zetErvoor(camera.position, ik);
    mens.zet(0, ik, STAP_S);
    if (metReiziger) mens.zet(1, tussenOns(camera.position, ik), STAP_S);
    mens.klaar(camera.position);
    return ik;
  }
  function meetNu(ik: Houding) {
    mens.groep.visible = false;
    const lees = diepte(scene, camera);
    const uit = { ...zietJe(lees, camera, ik), dicht: vlakbij(lees), sprong: camera.position.distanceTo(vorig), ...trein!.naarTrein(ik) };
    mens.groep.visible = true;
    vorig = camera.position.clone();
    return uit;
  }
  const foto = () => {
    mens.groep.visible = !kijker.doorEigenOgen();
    renderer.render(scene, camera);
  };
  const opStoel = (langs: number, hoogte: number) => plekken.reduce((een, twee) => {
    const ver = (plek: Plaats) => Math.abs(trein.naarTrein(plek).langs - langs) + 5 * Math.abs(trein.naarTrein(plek).hoogte - hoogte);
    return ver(twee) < ver(een) ? twee : een;
  });
  const meet = (elke?: number) => meetRit({ speler, navigatie, plekken, beeld, meetNu }, elke);
  Object.assign(window, { proef: { trein, kijker, speler, navigatie, camera, plekken, beeld, meetNu, meet, foto, opStoel } });
}
