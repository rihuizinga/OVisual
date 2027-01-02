import * as THREE from 'three';
import type { Meubel } from '../basis/inrichting';
import { maakToeval } from '../basis/tekenvel';
import { doos, verf, voegSamen, zacht, type Verf, type Vorm } from '../basis/vormen';

const BAK: Verf = { kleur: '#6e6a63', ruw: 0.6 };
const AARDE: Verf = { kleur: '#3b2f25', ruw: 1 };
const AARDE_Y = 0.57;

/** Eén blad: van de voet schuin omhoog in een boog, het breedst in het midden en dicht bij de punt. */
export interface Blad {
  voet: readonly [x: number, y: number, z: number];
  /** Kompasrichting en helling (0 is recht omhoog) in radialen. */
  kant: number;
  schuin: number;
  lang: number;
  breed: number;
  /** Hoeveel de punt naar beneden buigt, in radialen. */
  boog: number;
}

export function maakBlad({ voet, kant, schuin, lang, breed, boog }: Blad, stukken: number, stijl: Verf): Vorm {
  const [plek, index]: [number[], number[]] = [[], []];
  const [dx, dz] = [Math.cos(kant), Math.sin(kant)];
  let [uit, hoog] = [0, 0];
  for (let i = 0; i <= stukken; i++) {
    const deel = i / stukken;
    const half = (breed / 2) * Math.sin(Math.PI * Math.min(0.97, 0.12 + deel * 0.88));
    for (const zij of [-half, half]) plek.push(voet[0] + dx * uit - dz * zij, voet[1] + hoog, voet[2] + dz * uit + dx * zij);
    if (i > 0) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    const hoek = schuin + boog * deel;
    uit += (Math.sin(hoek) * lang) / stukken;
    hoog += (Math.cos(hoek) * lang) / stukken;
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}

type Toeval = () => number;
const tussen = (toeval: Toeval, van: number, tot: number) => van + (tot - van) * toeval();
const groen = (toeval: Toeval, kleuren: readonly string[]): Verf => ({ kleur: kleuren[Math.floor(toeval() * kleuren.length)]!, ruw: 0.9 });

/** Struik van korte brede bladeren om een donkere kern: van buiten licht, van binnen donker. */
function struik(toeval: Toeval): Vorm[] {
  const kern = [-0.72, -0.24, 0.24, 0.72].map((x) =>
    verf(new THREE.IcosahedronGeometry(0.19, 1).scale(1.3, 1, 0.95).translate(x, AARDE_Y + 0.17, 0), { kleur: '#1f301a', ruw: 1 }),
  );
  const bladeren = Array.from({ length: 420 }, (_, i) => {
    const [kant, hoogte, straal] = [toeval() * Math.PI * 2, toeval(), 0.7 + 0.3 * toeval()];
    const bol = Math.sqrt(1 - (hoogte * 2 - 1) ** 2 * 0.8) * straal;
    const midden = ((i % 4) - 1.5) * 0.5;
    const voet = [midden + Math.cos(kant) * bol * 0.3, AARDE_Y + 0.04 + hoogte * 0.52, Math.sin(kant) * bol * 0.27] as const;
    const stijl = groen(toeval, hoogte < 0.3 ? ['#2e4524', '#35502a'] : ['#4d6b3a', '#5f7f45', '#3f5a33', '#6f8b4b']);
    return maakBlad({ voet, kant, schuin: tussen(toeval, 0.5, 1.3), lang: tussen(toeval, 0.13, 0.22), breed: 0.1, boog: 0.7 }, 2, stijl);
  });
  return [...kern, ...bladeren];
}

/** Siergras: lange smalle sprieten die in een boog overhangen. */
function siergras(toeval: Toeval): Vorm[] {
  return Array.from({ length: 190 }, (_, i) => {
    const kant = toeval() * Math.PI * 2;
    const voet = [((i % 5) - 2) * 0.42 + Math.cos(kant) * 0.07, AARDE_Y, Math.sin(kant) * 0.14] as const;
    const stijl = groen(toeval, ['#7d8f4e', '#93a05c', '#66803f', '#a9a468', '#55703a']);
    const maat = { lang: tussen(toeval, 0.55, 0.95), breed: 0.022, boog: tussen(toeval, 0.9, 1.7) };
    return maakBlad({ voet, kant, schuin: tussen(toeval, 0.05, 0.45), ...maat }, 4, stijl);
  });
}

/** Lage varens met daartussen stevige rechte bladeren. */
function varens(toeval: Toeval): Vorm[] {
  const recht = Array.from({ length: 34 }, (_, i) => {
    const voet = [((i % 2) - 0.5) * 1.05 + tussen(toeval, -0.16, 0.16), AARDE_Y, tussen(toeval, -0.14, 0.14)] as const;
    const maat = { lang: tussen(toeval, 0.45, 0.85), breed: 0.075, boog: 0.18 };
    const stijl = groen(toeval, ['#3c5c3a', '#4d7046', '#5d7f4d']);
    return maakBlad({ voet, kant: toeval() * Math.PI * 2, schuin: tussen(toeval, 0.03, 0.25), ...maat }, 3, stijl);
  });
  const laag = Array.from({ length: 150 }, (_, i) => {
    const [kant, langs] = [toeval() * Math.PI * 2, ((i % 6) - 2.5) * 0.36];
    const maat = { lang: tussen(toeval, 0.25, 0.45), breed: 0.07, boog: tussen(toeval, 0.7, 1.3) };
    const voet = [langs + Math.cos(kant) * 0.05, AARDE_Y, Math.sin(kant) * 0.12] as const;
    const stijl = groen(toeval, ['#5c8a3e', '#6d9a48', '#4b7436', '#3b5e2c']);
    return maakBlad({ voet, kant, schuin: tussen(toeval, 0.3, 0.9), ...maat }, 3, stijl);
  });
  return [...recht, ...laag];
}

function bakMet(planten: (toeval: Toeval) => Vorm[], zaad: number, kleur: string): Meubel {
  return {
    dichtbij: voegSamen([
      zacht([2.2, 0.56, 0.8], [0, 0, 0], BAK, 0.04),
      doos([2.05, 0.02, 0.66], [0, 0.55, 0], AARDE),
      ...planten(maakToeval(zaad)),
    ]),
    ver: voegSamen([
      doos([2.2, 0.56, 0.8], [0, 0, 0], BAK),
      // Van ver volstaat een kwart van de bladeren op een donkere kern.
      verf(new THREE.IcosahedronGeometry(0.5, 1).scale(1.8, 0.45, 0.6).translate(0, 0.76, 0), { kleur, ruw: 0.9 }),
      ...planten(maakToeval(zaad)).filter((blad, i) => i % 4 === 0 || void blad.dispose()),
    ]),
    voet: [2.2, 0.8],
    hoogte: 1.2,
  };
}

export const PLANTEN = {
  plantenbak: bakMet(struik, 21, '#354d2a'),
  grasbak: bakMet(siergras, 22, '#5d7040'),
  varenbak: bakMet(varens, 23, '#3f6030'),
} satisfies Record<string, Meubel>;
