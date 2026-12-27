import * as THREE from 'three';
import type { Meubel } from '../../../station/basis/inrichting';
import { buis, doos, draaivorm, stang, verf, voegSamen, zacht, type Verf, type Vorm } from '../../../station/basis/vormen';
import { licht, STAAL } from '../../../station/onderdelen/verven';
import type { Buurtsoort } from './plekken';

const BETON: Verf = { kleur: '#b3b1aa', ruw: 0.85 };
const VOEG: Verf = { kleur: '#55534e', ruw: 0.9 };
const BAKGRIJS: Verf = { kleur: '#8e908d', ruw: 0.85 };
const AARDE: Verf = { kleur: '#3b2f25', ruw: 1 };
const KADEWIT: Verf = { kleur: '#e9eae7', ruw: 0.4 };
const DAGLAMP = licht('#fff0d2', 1);

/** Laag blok beton van vier meter op een smallere donkere voet. */
const betonbank: Meubel = {
  dichtbij: voegSamen([zacht([4.03, 0.38, 0.6], [0, 0.08, 0], BETON, 0.02), doos([3.85, 0.08, 0.46], [0, 0, 0], VOEG)]),
  ver: doos([4.03, 0.46, 0.6], [0, 0, 0], BETON),
  voet: [4.05, 0.6], hoogte: 0.46, zicht: 120,
  zitjes: [-1.4, -0.5, 0.5, 1.4].map((x) => ({ x, y: 0.46, z: 0.1 })),
};

/** Bijna rechte ronde bak met een afgeronde onderrand. */
const BAKVORM = [[0.38, 0], [0.43, 0.04], [0.47, 0.6], [0.46, 0.62], [0.4, 0.62], [0.4, 0.56], [0, 0.56]] as const;
/** Dorre stengels, zoals in de winter. */
const STENGELS = Array.from({ length: 22 }, (_, i) => {
  const [hoek, uit] = [i * 2.4, 0.06 + 0.3 * Math.sqrt(i / 22)];
  const [c, s, hoog] = [Math.cos(hoek), Math.sin(hoek), 0.72 + ((i * 7) % 5) * 0.05];
  const stijl: Verf = { kleur: i % 3 ? '#59603a' : '#6e5a3c', ruw: 1 };
  return stang([c * uit, 0.55, s * uit], [c * uit * 1.35, hoog, s * uit * 1.35], 0.008, stijl, 3);
});
const bolbak: Meubel = {
  dichtbij: voegSamen([draaivorm(BAKVORM, [0, 0, 0], BAKGRIJS, 24), buis(0.39, 0.02, [0, 0.55, 0], AARDE, 14), ...STENGELS])
    .scale(1.16, 1.12, 1.16),
  ver: voegSamen([buis(0.42, 0.62, [0, 0, 0], BAKGRIJS, 8, 0.47), buis(0.38, 0.01, [0, 0.62, 0], AARDE, 8)]).scale(1.16, 1.12, 1.16),
  voet: [1.1, 1.1], hoogte: 0.9, zicht: 110,
};

/** Hoge slanke mast met twee platte lampen dwars op de top. */
function lichtmast(zijden: number): Vorm {
  return voegSamen([
    buis(0.09, 9, [0, 0, 0], STAAL, zijden, 0.045), stang([-0.75, 8.8, 0], [0.75, 8.8, 0], 0.03, STAAL, 5),
    ...[-0.75, 0.75].flatMap((x) => [
      doos([0.34, 0.07, 0.42], [x, 8.8, 0.06], STAAL), doos([0.28, 0.012, 0.34], [x, 8.785, 0.06], DAGLAMP),
    ]),
  ]);
}

/** Een doek dat zonder veel wind in plooien langs de mast hangt. */
function doek(kleur: string): Vorm {
  const vorm = new THREE.PlaneGeometry(1.1, 2.1, 12, 4);
  const plek = vorm.getAttribute('position');
  for (let i = 0; i < plek.count; i++) {
    const [uit, laag] = [plek.getX(i) + 0.55, 1.05 - plek.getY(i)];
    plek.setXYZ(i, 0.08 + uit * (0.75 - 0.12 * laag), 7.7 - laag - uit * 0.55, 0.1 * Math.sin(uit * 9 + laag) * uit);
  }
  vorm.computeVertexNormals();
  return verf(vorm, { kleur, ruw: 0.8 });
}

const vlag = (kleur: string): Meubel => ({
  dichtbij: voegSamen([buis(0.055, 8, [0, 0, 0], KADEWIT, 10, 0.03), buis(0.05, 0.08, [0, 8, 0], STAAL, 8), doek(kleur)]),
  ver: voegSamen([buis(0.055, 8, [0, 0, 0], KADEWIT, 4, 0.03), doek(kleur)]),
  voet: [0.2, 0.2], hoogte: 8.1, zicht: 220,
});

const BOOG = [[0, 3.4], [0, 4.2], [0.1, 4.72], [0.42, 4.98], [0.8, 4.94]] as const;
/** Witte paal die bovenaan omkrult, met een platte ronde kap boven het pad. */
function kadelantaarn(fijn: boolean): Vorm {
  const boog = new THREE.CatmullRomCurve3(BOOG.map(([z, y]) => new THREE.Vector3(0, y, z)));
  return voegSamen([
    buis(0.07, 3.42, [0, 0, 0], KADEWIT, fijn ? 12 : 5, 0.05),
    verf(new THREE.TubeGeometry(boog, fijn ? 14 : 5, 0.048, fijn ? 8 : 4), KADEWIT),
    draaivorm([[0, 4.96], [0.12, 4.95], [0.34, 4.87], [0.35, 4.82], [0, 4.82]], [0, 0, 0.86], KADEWIT, fijn ? 24 : 9),
    buis(0.29, 0.012, [0, 4.806, 0.86], DAGLAMP, fijn ? 20 : 8),
  ]);
}

export const BUURTMODELLEN = {
  betonbank, bolbak, vlag: vlag('#eef0ee'), vlagRood: vlag('#b3262c'),
  lichtmast: { dichtbij: lichtmast(10), ver: lichtmast(4), voet: [0.24, 0.24], hoogte: 9, zicht: 250 },
  kadelantaarn: { dichtbij: kadelantaarn(true), ver: kadelantaarn(false), voet: [0.2, 0.2], hoogte: 5, zicht: 250 },
} satisfies Record<Buurtsoort, Meubel>;
