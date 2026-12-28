import * as THREE from 'three';
import { klem } from '@/lib/rekenen/getal';
import { vloermateriaal, type Verte } from '../../materiaal';
import { maakGolf, type Golf } from './hoogte/golf';
import type { Brugrand } from './kaart/brugranden';
import type { Brugboog } from './kaart/bogen';
import type { Bruggen } from './kaart/leuningen';
import { schaduwAlleenDichtbij } from '../spullen/licht/dichtbijSchaduw';
import { perVak } from '../vakken';

/** Dikte van het dek boven het hoogste punt van de boog, en breedte van de stenen voet aan elke oever. */
const [DEK_M, VOET_M, STUKJES] = [0.38, 0.35, 14];
/** Een smalle brug heeft bijna geen voet: anders past er geen boot meer onder. */
const [SMAL_M, VOET_DEEL, VOET_SMAL_M] = [3, 0.035, 0.01];
/** Hoe vol de boog is: 2 is een ellips, hoger loopt steiler op vanaf het water en is bovenin vlakker. */
const BOL = 3;
const IN_KADE_M = 0.25;
/** Een smaller stuk is een pijler: dicht metselwerk tot in het water. */
const KLEINSTE_BOOG_M = 1.2;
/** Leuningen die zo dicht bij elkaar liggen, gaan samen in één tekenopdracht. */
const VAK_M = 80;
const [LEUNING_M, STIJL_M, KORT_M, NAAR_BINNEN_M] = [1, 1.6, 0.9, 0.12];

const voetVan = (lengte: number) => klem((lengte - SMAL_M) * VOET_DEEL, VOET_SMAL_M, VOET_M);

/** Onderkant van de zijkant, `s` meter vanaf de oever: een platte boog, zoals onder de oude grachtenbruggen. */
export function boogOnder(s: number, lengte: number, water: number): number {
  const voet = voetVan(lengte);
  const open = lengte - 2 * voet;
  if (open < KLEINSTE_BOOG_M) return water - 0.02;
  const deel = ((s - voet) / open) * 2 - 1;
  if (Math.abs(deel) >= 1) return water - 0.02;
  return water + (-DEK_M - water) * (1 - Math.abs(deel) ** BOL) ** (1 / BOL);
}

/** Hoogte van de straat, `deel` van a naar b. Een brugdek is recht, ook als de grond eronder hobbelt. */
const dekhoogte = ({ a, b }: Brugrand, deel: number, golf: Golf) => golf.hoogte(a, 0) * (1 - deel) + golf.hoogte(b, 0) * deel;

/** Waar we een stuk van de brug knippen: fijner naar de oevers toe. Aan een oever steekt de muur een stukje de kade in: geen kier. */
function grenzen(lengte: number, heel: number, begint: number): number[] {
  const voet = voetVan(heel);
  const open = heel - 2 * voet;
  const boog = open < KLEINSTE_BOOG_M ? [] : Array.from({ length: STUKJES + 1 }, (_, i) =>
    voet + (open * (1 - Math.cos((i * Math.PI) / STUKJES))) / 2 - begint);
  const [van, tot] = [begint > 0 ? 0 : -IN_KADE_M, begint + lengte < heel - 0.01 ? lengte : lengte + IN_KADE_M];
  return [van, ...boog.filter((s) => s > van + 0.01 && s < tot - 0.01), tot];
}

/** De zijkanten van gemetselde bruggen, met het gewelf eronder; zonder dat kijk je onder de brug naar de lucht. */
function metselwerk(randen: readonly (Brugrand & Partial<Brugboog>)[], golf: Golf): THREE.BufferGeometry {
  const [plekken, normalen, uv]: [number[], number[], number[]] = [[], [], []];
  for (const rand of randen) {
    const { a, b, gewelf = 0, begint = 0 } = rand;
    const water = golf.hoogte(a, rand.water, true) - dekhoogte(rand, 0.5, golf);
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const heel = rand.heel ?? lengte;
    const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    const grens = grenzen(lengte, heel, begint);
    const onder = (langs: number) => boogOnder(langs + begint, heel, water);
    for (let i = 1; i < grens.length; i++) {
      const [s, t] = [grens[i - 1]!, grens[i]!];
      const hoeken = [[s, 0.012], [t, 0.012], [t, onder(t)], [s, onder(s)]] as const;
      for (const k of [0, 2, 1, 0, 3, 2]) {
        const [langs, y] = hoeken[k]!;
        plekken.push(a[0] + rx * langs, y + dekhoogte(rand, langs / lengte, golf), a[1] + rz * langs);
        normalen.push(-rz, 0, rx);
        uv.push(langs, y);
      }
      const [van, tot] = [onder(s), onder(t)];
      if (gewelf === 0 || Math.max(van, tot) < water) continue;
      const schuin = Math.hypot(t - s, tot - van);
      const hoeken4 = [[s, van, 0], [t, tot, 0], [t, tot, gewelf], [s, van, gewelf]] as const;
      for (const k of [0, 2, 1, 0, 3, 2]) {
        const [langs, y, diep] = hoeken4[k]!;
        plekken.push(a[0] + rx * langs + rz * diep, y + dekhoogte(rand, langs / lengte, golf), a[1] + rz * langs - rx * diep);
        normalen.push((rx * (tot - van)) / schuin, (s - t) / schuin, (rz * (tot - van)) / schuin);
        uv.push(diep, langs);
      }
    }
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3))
    .setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}

/** Een leuning is een rij staven: elk een blokje dat op maat is getrokken. */
function staven(randen: readonly Brugrand[], golf: Golf): THREE.Matrix4[] {
  return randen.flatMap((rand) => {
    const { a, b } = rand;
    const lengte = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [rx, rz] = [(b[0] - a[0]) / lengte, (b[1] - a[1]) / lengte];
    const draai = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(rz, rx));
    const op = (s: number) => dekhoogte(rand, s / lengte, golf);
    const staaf = (s: number, y: number, maat: readonly [number, number, number]) => new THREE.Matrix4().compose(
      new THREE.Vector3(a[0] + rx * s + rz * NAAR_BINNEN_M, y + op(s), a[1] + rz * s - rx * NAAR_BINNEN_M),
      draai, new THREE.Vector3(...maat),
    );
    // Een kort stukje om een hoek hangt tussen de spijlen van zijn buren.
    const stijlen = lengte < KORT_M ? 0 : Math.max(1, Math.round(lengte / STIJL_M)) + 1;
    return [
      staaf(lengte / 2, LEUNING_M, [lengte, 0.05, 0.07]),
      ...[0.35, 0.68].map((y) => staaf(lengte / 2, y, [lengte, 0.03, 0.03])),
      ...Array.from({ length: stijlen }, (_, i) => staaf((i / (stijlen - 1)) * lengte, LEUNING_M / 2, [0.05, LEUNING_M, 0.05])),
    ];
  });
}

/** Gemetselde bogen en ijzeren leuningen van alle bruggen in dit stuk stad. */
export function maakBruggen({ bogen, pijlers, leuningen: hekken }: Bruggen, verte: Verte, golf: Golf = maakGolf(undefined)) {
  const groep = new THREE.Group();
  if (!bogen.length) return { groep, opruimen() {} };
  const steen = vloermateriaal('klinkerHalfsteens', { buiten: true, verte, plek: 'uv' });
  const ijzer = new THREE.MeshStandardMaterial({ color: '#1b211f', roughness: 0.5, metalness: 0.3 });
  const muur = new THREE.Mesh(metselwerk([...bogen, ...pijlers], golf), steen);
  const staaf = new THREE.BoxGeometry(1, 1, 1);
  const leuningen = perVak([...hekken, ...pijlers], VAK_M, ({ a }) => a).map(({ leden }) => {
    const standen = staven(leden, golf);
    const leuning = new THREE.InstancedMesh(staaf, ijzer, standen.length);
    standen.forEach((stand, i) => leuning.setMatrixAt(i, stand));
    leuning.receiveShadow = true;
    schaduwAlleenDichtbij(leuning);
    return leuning;
  });
  muur.receiveShadow = true;
  groep.add(muur, ...leuningen);
  return {
    groep,
    opruimen() {
      muur.geometry.dispose();
      staaf.dispose();
      leuningen.forEach((leuning) => leuning.dispose());
      steen.dispose();
      ijzer.dispose();
    },
  };
}
