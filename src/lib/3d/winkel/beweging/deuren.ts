import * as THREE from 'three';
import { draaiing } from '../indeling/stelsel';
import type { Deurplek } from '../indeling/typen';
import { Bouwer, kleur } from '../vorm/bouwer';
import type { Vel } from '../vorm/vel';
import { maakVerf, type Winkellicht } from '../vorm/verf';

/** Koeldeur, luikje in de muur of poortje. */
export type Deursoort = 'koel' | 'luik' | 'poort';
interface Deurstand {
  stand: (id: string) => number;
  damp: (id: string) => number;
}

const KLEUR: Record<Deursoort, string> = { koel: '#1d2023', luik: '#c9ced2', poort: '#a9b0b5' };
const OPEN_HOEK = 1.55;
const RAND = 0.035;
const OMGEKEERD = new THREE.Matrix4();

/** Kozijn van één bij één meter met het scharnier op nul; dunne randen vallen na het schalen goed uit. */
function kozijn(vel: Vel, { breed, hoog }: Pick<Deurplek, 'breed' | 'hoog'>, soort: Deursoort) {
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
  if (soort === 'poort') return bouw.maak();
  // Lange greep, of een knopje bij een luikje.
  const greep = luik ? { hoog: 0.14, y: 0.43, dik: 0.02 } : { hoog: 0.34, y: 0.33, dik: 0.018 };
  bouw.doos({ op: [1 - rx * 1.2, greep.y, 0.045], maat: [greep.dik / breed, greep.hoog, 0.018], kleur: kleur('#d5dadd') });
  for (const y of [greep.y + 0.01, greep.y + greep.hoog - 0.02]) {
    bouw.doos({ op: [1 - rx * 1.2, y, 0.025], maat: [greep.dik / breed, 0.012, 0.03], kleur: kleur('#d5dadd') });
  }
  return bouw.maak();
}

function reeks(vorm: THREE.BufferGeometry, verf: THREE.Material, aantal: number) {
  const mesh = new THREE.InstancedMesh(vorm, verf, aantal);
  mesh.frustumCulled = false;
  return mesh;
}

/** Alle glazen deuren van één winkel, in twee tekenopdrachten: kozijnen en glas. */
export function maakDeurbeeld(
  soort: Deursoort, plekken: readonly Omit<Deurplek, 'sta'>[], deuren: Deurstand, vel: Vel, licht: Winkellicht,
) {
  const groep = new THREE.Group();
  const eerste = plekken[0];
  if (!eerste) return { groep, ververs: () => undefined };
  const kozijnen = reeks(kozijn(vel, eerste, soort), maakVerf(licht, { kaart: vel.kaart, glans: 0.25 }), plekken.length);
  const ruit = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  const damp = new THREE.InstancedBufferAttribute(new Float32Array(plekken.length), 1);
  ruit.setAttribute('damp', damp);
  const glas = reeks(ruit, maakVerf(licht, { glas: true }), plekken.length);
  glas.renderOrder = 2;
  groep.add(kozijnen, glas);
  const [stand, maat] = [new THREE.Matrix4(), new THREE.Matrix4()];

  function zet(i: number) {
    const { x, y, z, hoek, breed, hoog, kant, id } = plekken[i]!;
    const open = deuren.stand(id);
    // Rustig op gang komen en rustig sluiten.
    const zwaai = open * open * (3 - 2 * open) * OPEN_HOEK;
    // Een deur die rechts scharniert is dezelfde deur, een halve slag gedraaid: zo blijft de voorkant de voorkant.
    stand.makeRotationY(draaiing(hoek) - kant * zwaai).setPosition(x, y, z);
    if (kant < 0) stand.multiply(OMGEKEERD.makeRotationZ(Math.PI).setPosition(0, hoog, 0));
    stand.multiply(maat.makeScale(breed, hoog, 1));
    kozijnen.setMatrixAt(i, stand);
    glas.setMatrixAt(i, stand);
    damp.setX(i, deuren.damp(id));
  }
  plekken.forEach((_, i) => zet(i));
  const vorige = plekken.map(() => 0);
  return {
    groep,
    ververs() {
      let anders = false;
      plekken.forEach(({ id }, i) => {
        const nu = deuren.stand(id) * 10 + deuren.damp(id);
        if (nu === vorige[i]) return;
        vorige[i] = nu;
        zet(i);
        anders = true;
      });
      if (anders) for (const deel of [kozijnen.instanceMatrix, glas.instanceMatrix, damp]) deel.needsUpdate = true;
    },
  };
}
