import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { draaiing } from '../indeling/stelsel';
import type { Deurplek } from '../indeling/typen';
import { Bouwer, kleur } from '../vorm/bouwer';
import type { Vel } from '../vorm/vel';
import { maakVerf, type Winkellicht } from '../vorm/verf';

/** Koeldeur, luikje in de muur of poortje. */
export type Deursoort = 'koel' | 'luik' | 'poort';

const KLEUR: Record<Deursoort, string> = { koel: '#1d2023', luik: '#c9ced2', poort: '#a9b0b5' };
const OPEN_HOEK = 1.55;
const RAND = 0.035;
const OMGEKEERD = new THREE.Matrix4();
const PUNT = new THREE.Vector3();

/** Kozijn op ware grootte met het scharnier op nul. */
function kozijn(vel: Vel, { breed, hoog, soort }: Blad) {
  const bouw = new Bouwer(vel);
  const luik = soort === 'luik';
  const dikte = soort === 'koel' ? RAND : 0.022;
  const [rx, ry] = [dikte / breed, dikte / hoog];
  const tint = kleur(KLEUR[soort]);
  const dik = 0.026;
  const kanten = { kleur: tint };
  bouw.doos({ op: [0.5, 0, 0], maat: [1, ry, dik], ...kanten });
  bouw.doos({ op: [0.5, 1 - ry, 0], maat: [1, ry, dik], ...kanten });
  bouw.doos({ op: [rx / 2, ry, 0], maat: [rx, 1 - ry * 2, dik], ...kanten });
  bouw.doos({ op: [1 - rx / 2, ry, 0], maat: [rx, 1 - ry * 2, dik], ...kanten });
  if (soort === 'poort') return bouw.maak().scale(breed, hoog, 1);
  // Lange greep, of een knopje bij een luikje.
  const greep = luik ? { hoog: 0.14, y: 0.43, dik: 0.02 } : { hoog: 0.34, y: 0.33, dik: 0.018 };
  bouw.doos({ op: [1 - rx * 1.2, greep.y, 0.045], maat: [greep.dik / breed, greep.hoog, 0.018], kleur: kleur('#d5dadd') });
  for (const y of [greep.y + 0.01, greep.y + greep.hoog - 0.02]) {
    bouw.doos({ op: [1 - rx * 1.2, y, 0.025], maat: [greep.dik / breed, 0.012, 0.03], kleur: kleur('#d5dadd') });
  }
  return bouw.maak().scale(breed, hoog, 1);
}

/** Eén deur of klepje, met hoe ver hij nu open staat (0 tot 1) en hoeveel condens erop zit. */
export interface Blad extends Omit<Deurplek, 'sta'> {
  soort: Deursoort;
  stand: () => number;
  damp: () => number;
}

/** Zet een blad op zijn plek. Rustig op gang komen en rustig sluiten. */
function zetStand(uit: THREE.Matrix4, { x, y, z, hoek, hoog, kant }: Blad, open: number) {
  const zwaai = open * open * (3 - 2 * open) * OPEN_HOEK;
  // Een deur die rechts scharniert is dezelfde deur, een halve slag gedraaid: zo blijft de voorkant de voorkant.
  uit.makeRotationY(draaiing(hoek) - kant * zwaai).setPosition(x, y, z);
  if (kant < 0) uit.multiply(OMGEKEERD.makeRotationZ(Math.PI).setPosition(0, hoog, 0));
}

/** Voegt vormen samen, en verplaatst later één ervan zonder de rest aan te raken. */
function maakBeweegbaar(vormen: readonly THREE.BufferGeometry[]) {
  const vorm = mergeGeometries([...vormen])!;
  const [plek, normaal] = [vorm.getAttribute('position'), vorm.getAttribute('normal')];
  const [plek0, normaal0] = [plek.clone(), normaal.clone()];
  let teller = 0;
  const begin = vormen.map((deel) => (teller += deel.getAttribute('position').count));
  for (const deel of vormen) deel.dispose();
  return {
    vorm,
    zet(nummer: number, stand: THREE.Matrix4) {
      for (let i = begin[nummer - 1] ?? 0; i < begin[nummer]!; i++) {
        PUNT.fromBufferAttribute(plek0, i).applyMatrix4(stand);
        plek.setXYZ(i, PUNT.x, PUNT.y, PUNT.z);
        PUNT.fromBufferAttribute(normaal0, i).transformDirection(stand);
        normaal.setXYZ(i, PUNT.x, PUNT.y, PUNT.z);
      }
      plek.needsUpdate = normaal.needsUpdate = true;
    },
  };
}

function ruit({ breed, hoog }: Blad) {
  const vorm = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0).scale(breed, hoog, 1).toNonIndexed();
  return vorm.setAttribute('damp', new THREE.Float32BufferAttribute(new Float32Array(6), 1));
}

/**
 * Alle deuren van één winkel in twee tekenopdrachten: kozijnen en glas. `vast` is glas dat nooit beweegt.
 * Geeft null als er niets van glas is.
 */
export function maakDeurbeeld(bladen: readonly Blad[], vast: THREE.BufferGeometry | null, vel: Vel, licht: Winkellicht) {
  if (bladen.length === 0 && !vast) return null;
  const groep = new THREE.Group();
  const kozijnen = bladen.length > 0 ? maakBeweegbaar(bladen.map((blad) => kozijn(vel, blad))) : null;
  if (kozijnen) groep.add(new THREE.Mesh(kozijnen.vorm, maakVerf(licht, { kaart: vel.kaart, glans: 0.25 })));
  const ruiten = maakBeweegbaar([...bladen.map(ruit), ...(vast ? [vast] : [])]);
  const damp = ruiten.vorm.getAttribute('damp');
  const glas = new THREE.Mesh(ruiten.vorm, maakVerf(licht, { glas: true }));
  glas.renderOrder = 3;
  groep.add(glas);
  // Een deur zwaait buiten de maten die bij het bouwen zijn gemeten.
  for (const deel of groep.children) deel.frustumCulled = false;

  const vorige = bladen.map(() => -1);
  const stand = new THREE.Matrix4();
  function ververs() {
    bladen.forEach((blad, i) => {
      const [open, condens] = [blad.stand(), blad.damp()];
      const nu = open * 10 + condens;
      if (nu === vorige[i]) return;
      vorige[i] = nu;
      zetStand(stand, blad, open);
      kozijnen!.zet(i, stand);
      ruiten.zet(i, stand);
      for (let hoek = 0; hoek < 6; hoek++) damp.setX(i * 6 + hoek, condens);
      damp.needsUpdate = true;
    });
  }
  ververs();
  return { groep, ververs };
}
