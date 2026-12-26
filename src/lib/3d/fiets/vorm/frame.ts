import * as THREE from 'three';
import type { Bouwsel, Fietspunt } from './bouwsel';
import type { Fietssoort } from './soorten';
import { bouwSpatbord, type Fijnheid } from './wielen';

const tussen = (a: Fietspunt, b: Fietspunt, deel: number): Fietspunt =>
  [a[0] + (b[0] - a[0]) * deel, a[1] + (b[1] - a[1]) * deel, a[2] + (b[2] - a[2]) * deel];

const BUIS = 0.016;

export const achteras = ({ basis, wiel }: Fietssoort): Fietspunt => [0, wiel, -basis / 2];
export const vooras = ({ basis, voorwiel }: Fietssoort): Fietspunt => [0, voorwiel, basis / 2];

/** De buizen tussen trapas, zadel en balhoofd: aan deze lijn herken je het soort fiets. */
function bouwVoordriehoek(b: Bouwsel, soort: Fietssoort, zadelklem: Fietspunt, z: number) {
  const { trapas, balhoofd: [onder, boven] } = soort;
  const lager = tussen(onder, boven, 0.75);
  if (soort.frame === 'stang') {
    b.buis(tussen(trapas, zadelklem, 0.94), lager, BUIS, 'lak', z);
    b.buis(trapas, tussen(onder, boven, 0.15), BUIS * 1.15, 'lak', z);
  } else if (soort.frame === 'vouw') {
    b.buis([0, trapas[1] + 0.07, trapas[2]], tussen(onder, boven, 0.35), 0.026, 'lak', z);
    b.buis([0, trapas[1] + 0.11, 0.1], [0, trapas[1] + 0.05, 0.1], 0.036, 'zwart', z);
  } else if (soort.frame === 'bak') {
    b.bocht([trapas, [0, 0.27, 0], [0, 0.27, 0.45], [0, 0.4, 0.62], [0, 0.55, 0.68]], 0.024, 'lak', 14, z);
    b.buis(tussen(trapas, zadelklem, 0.5), tussen(onder, boven, 0.5), BUIS * 1.2, 'lak', z);
    b.buis(onder, [0, 0.27, 0.06], BUIS * 1.2, 'lak', z);
  } else {
    // Twee buizen naast elkaar naar beneden: een lage instap, om in een lange jas op te stappen.
    const zwaai = soort.frame === 'zwanenhals' ? 0.1 : 0.03;
    const midden = tussen(trapas, onder, 0.5);
    b.bocht([[0, trapas[1] + 0.01, trapas[2]], [0, midden[1] - zwaai, midden[2] + zwaai * 0.4], onder], BUIS * 1.15, 'lak', 12, z);
    const hoger = tussen(trapas, zadelklem, 0.42);
    b.bocht([hoger, [0, midden[1] + 0.12 - zwaai, midden[2] + zwaai * 0.2], lager], BUIS, 'lak', 12, z);
  }
}

/** Halve breedte en hoogte van het zadel, van de neus naar achteren. */
const ZADEL = [
  [0.16, 0.012, -0.012], [0.13, 0.024, -0.004], [0.07, 0.03, 0], [0.01, 0.045, 0], [-0.05, 0.078, 0.004],
  [-0.1, 0.098, 0.01], [-0.135, 0.085, 0.012], [-0.15, 0.04, 0.006],
] as const;

/** Eén vloeiende vorm: smalle neus, brede achterkant, naar beneden gebogen randen. */
function zadelvorm([, hoog, vooruit]: Fietspunt, rond: number) {
  const [plekken, index]: [number[], number[]] = [[], []];
  ZADEL.forEach(([langs, half, top], i) => {
    for (let j = 0; j <= rond; j++) {
      const hoek = (j / rond) * Math.PI * 2;
      const [zij, op] = [Math.sin(hoek), Math.cos(hoek)];
      const laag = op > 0 ? op * 0.022 : op * (0.028 + half * 0.2);
      plekken.push(half * zij, hoog + top - 0.022 + laag - Math.abs(zij) * 0.008, -(vooruit + langs));
      if (i === ZADEL.length - 1 || j === rond) continue;
      const a = i * (rond + 1) + j;
      index.push(a, a + rond + 1, a + 1, a + 1, a + rond + 1, a + rond + 2);
    }
  });
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  for (const i of [0, ZADEL.length - 1]) {
    for (let j = 1; j < rond - 1; j++) {
      const a = i * (rond + 1);
      index.push(...(i ? [a, a + j + 1, a + j] : [a, a + j, a + j + 1]));
    }
  }
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return vorm;
}

function bouwZadel(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const [, hoog, vooruit] = soort.zadel;
  if (fijn === 0) b.doos([0, hoog - 0.025, vooruit - 0.02], [0.12, 0.05, 0.26], 'leer');
  else b.vorm(zadelvorm(soort.zadel, fijn === 1 ? 6 : 20), 'leer');
  if (fijn < 2) return;
  // Veren onder het zadel.
  for (const kant of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      b.vorm(ringetje([kant * 0.055, hoog - 0.06 - i * 0.011, vooruit - 0.1]), 'chroom');
    }
    b.buis([kant * 0.02, hoog - 0.07, vooruit - 0.09], [kant * 0.012, hoog - 0.045, vooruit + 0.15], 0.004, 'chroom', 6);
  }
}

function ringetje([rechts, hoog, vooruit]: Fietspunt) {
  return new THREE.TorusGeometry(0.017, 0.0035, 6, 14).rotateX(Math.PI / 2).translate(rechts, hoog, -vooruit);
}

function bouwAchtervork(b: Bouwsel, soort: Fietssoort, zadelklem: Fietspunt, z: number) {
  const [, h, v] = achteras(soort);
  const klem = tussen(soort.trapas, zadelklem, 0.88);
  for (const kant of [-1, 1]) {
    b.buis([kant * 0.03, soort.trapas[1], soort.trapas[2] - 0.03], [kant * 0.058, h, v], 0.0095, 'lak', z);
    b.buis([kant * 0.02, klem[1], klem[2]], [kant * 0.058, h, v], 0.008, 'lak', z);
  }
}

function bouwDrager(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const [, h, v] = achteras(soort);
  const top = Math.max(h * 2 + 0.06, 0.62);
  const [voor, achter] = [v + 0.2, v - 0.3];
  const dik = fijn === 0 ? 0.008 : 0.006;
  const zijden = fijn === 2 ? 7 : 3;
  for (const kant of [-0.065, 0.065]) b.buis([kant, top, voor], [kant, top, achter], dik, 'zwart', zijden);
  if (fijn === 0) return b.buis([0.07, h, v], [0.065, top, v - 0.05], dik, 'zwart', 3);
  for (const plek of [voor, (voor + achter) / 2, achter]) b.buis([-0.065, top, plek], [0.065, top, plek], dik, 'zwart', zijden);
  for (const kant of [-1, 1]) b.buis([kant * 0.072, h, v], [kant * 0.065, top, v - 0.08], dik * 0.9, 'zwart', zijden);
  if (fijn === 1) return;
  b.buis([0, top, voor], [0, top, achter], dik * 0.8, 'zwart', 6);
  // Snelbinders: zonder is het geen Nederlandse fiets.
  for (const kant of [-0.02, 0, 0.02]) {
    b.bocht([[kant, h + 0.02, v - 0.05], [kant, top + 0.014, achter + 0.02], [kant, top + 0.016, voor - 0.03]], 0.0045, 'rubber', 12, 5);
  }
}

/** Kettingkast of losse ketting, met het tandwiel erachter. */
function bouwAandrijving(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const [, th, tv] = soort.trapas;
  const [, ah, av] = achteras(soort);
  if (soort.kettingkast) {
    const vorm = new THREE.Shape();
    const helling = Math.atan2(ah - th, tv - av);
    const lang = Math.hypot(ah - th, tv - av);
    vorm.absarc(0, 0, 0.098, -Math.PI / 2, Math.PI / 2, false);
    vorm.absarc(-lang, 0, 0.055, Math.PI / 2, Math.PI * 1.5, false);
    const kast = new THREE.ExtrudeGeometry(vorm, {
      depth: 0.03, bevelEnabled: fijn === 2, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: fijn === 2 ? 16 : 4,
    });
    kast.rotateZ(-helling).rotateY(Math.PI / 2).translate(0.045, th, -tv);
    b.vorm(kast, 'zwart');
    return;
  }
  if (fijn === 0) return;
  b.schijf([0.05, th, tv], 0.085, 0.004, 'chroom', 24);
  b.schijf([0.05, ah, av], 0.036, 0.008, 'chroom', 12);
  b.buis([0.05, th + 0.085, tv], [0.05, ah + 0.036, av], 0.0045, 'zwart', 4);
  b.buis([0.05, th - 0.085, tv], [0.05, ah - 0.036, av], 0.0045, 'zwart', 4);
}

/** Doek langs het achterwiel, zodat een jas niet tussen de spaken komt. */
function bouwJasbeschermer(b: Bouwsel, soort: Fietssoort) {
  const [, h, v] = achteras(soort);
  const straal = soort.wiel + 0.018;
  for (const kant of [-1, 1]) {
    const vorm = new THREE.Shape();
    vorm.moveTo(0, 0.04);
    vorm.absarc(0, 0, straal, Math.PI * 0.12, Math.PI * 0.78, false);
    b.vorm(new THREE.ExtrudeGeometry(vorm, { depth: 0.002, bevelEnabled: false, curveSegments: 14 })
      .rotateY(Math.PI / 2).translate(kant * 0.036, h, -v), 'zwart');
  }
}

/** Alles wat vastzit aan het frame. */
export function bouwFrame(b: Bouwsel, soort: Fietssoort, fijn: Fijnheid) {
  const z = fijn === 2 ? 12 : fijn === 1 ? 5 : 3;
  const { trapas, zadel, balhoofd: [onder, boven] } = soort;
  const richting = tussen(trapas, zadel, 0.72);
  b.buis(trapas, richting, BUIS, 'lak', z);
  b.buis(richting, [0, zadel[1] - 0.05, tussen(trapas, zadel, 0.95)[2]], 0.0125, 'chroom', z);
  b.buis(onder, boven, 0.021, 'lak', z);
  bouwVoordriehoek(b, soort, richting, z);
  bouwAchtervork(b, soort, richting, z);
  bouwZadel(b, soort, fijn);
  bouwAandrijving(b, soort, fijn);
  if (soort.drager) bouwDrager(b, soort, fijn);
  if (soort.spatborden) {
    const straal = soort.wiel + 0.022;
    bouwSpatbord(b, achteras(soort), straal, [-92, 42], fijn);
    // Het witte uiteinde maakt je van achteren beter zichtbaar.
    bouwSpatbord(b, achteras(soort), straal, [-122, -92], fijn, 'wit');
  }
  if (soort.jasbeschermer && fijn > 0) bouwJasbeschermer(b, soort);
  const [, ah, av] = achteras(soort);
  const achterlicht: Fietspunt = soort.drager ? [0, Math.max(ah * 2 + 0.03, 0.59), av - 0.315] : [0, 0.8, soort.zadel[2] - 0.06];
  b.doos(achterlicht, [0.075, 0.035, 0.02], 'achterlicht');
  if (fijn === 0) return;
  b.schijf(trapas, 0.026, 0.085, 'chroom', fijn === 2 ? 16 : 8);
  if (fijn === 1) return;
  // Ringslot: een halve beugel om het achterwiel, vlak onder de zadelbuis.
  const slot = new THREE.TorusGeometry(0.052, 0.013, 8, 20, Math.PI * 1.35).rotateZ(-Math.PI * 0.175);
  b.vorm(slot.rotateX(0.35).translate(0, ah + soort.wiel * 0.86, -(av + soort.wiel * 0.62)), 'zwart');
}
