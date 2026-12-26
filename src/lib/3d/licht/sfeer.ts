import * as THREE from 'three';
import type { Weer } from '@/services/ov/types';
import type { Zonnestand } from '@/lib/tijd/zon';

export interface Sfeer {
  zon: THREE.Vector3;
  boven: THREE.Color;
  horizon: THREE.Color;
  licht: THREE.Color;
  lichtsterkte: number;
  hemelsterkte: number;
  /** 0 is dag, 1 is nacht: hoe ver de lampen aan zijn. */
  lampen: number;
  sterren: number;
  bewolking: number;
  nevel: [number, number];
  weer: Weer | null;
}

/** Zonhoogte, bovenlucht, horizon, kleur en kracht van het licht, hemellicht, lampen. */
// 's Nachts is de lucht boven een stad blauwgrijs, met onderin wat gloed van de lampen.
const TIJDEN: [number, string, string, string, number, number, number][] = [
  [-12, '#111a2c', '#413f45', '#a9b6d2', 0.45, 0.9, 1],
  [-5, '#1b2a4c', '#6f6a74', '#a9b6d2', 0.45, 1.05, 1],
  [0, '#3f5796', '#f0955c', '#ff9d5c', 1, 1.3, 0.9],
  [8, '#5b90d0', '#f3d3ab', '#ffd0a0', 2.5, 1.25, 0.25],
  [25, '#3f86d8', '#cfe4f5', '#fff3e2', 2.7, 1.25, 0],
];
const MAANLICHT = new THREE.Vector3(-0.55, 0.6, 0.58).normalize();

export function zonrichting({ hoogte, azimut }: Zonnestand): THREE.Vector3 {
  const [h, a] = [THREE.MathUtils.degToRad(hoogte), THREE.MathUtils.degToRad(azimut)];
  return new THREE.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
}

const naarGrijs = (kleur: THREE.Color, deel: number) => {
  const { r, g, b } = kleur;
  const grijs = r * 0.25 + g * 0.6 + b * 0.15;
  return kleur.lerp(new THREE.Color(grijs * 0.95, grijs, grijs * 1.08), deel);
};

/** Lage zon geeft warm licht en lange schaduwen; lager dan dit zie je van bovenaf te weinig. */
const FILMZON = [10, 24] as const;
const MEESTE_WOLKEN = 0.3;
const GOUDEN_NEVEL = new THREE.Color('#ffc993');

/**
 * Voor het overzicht: de zon staat aan de goede kant en het weer klopt, maar
 * het blijft altijd licht genoeg om de weg te vinden, met laag warm licht.
 */
export function filmischeSfeer(stand: Zonnestand, weer: Weer | null): Sfeer {
  const helder = weer && { ...weer, bewolking: Math.min(weer.bewolking, MEESTE_WOLKEN), mist: false };
  const sfeer = bepaalSfeer({ ...stand, hoogte: THREE.MathUtils.clamp(stand.hoogte, ...FILMZON) }, helder);
  sfeer.horizon.lerp(GOUDEN_NEVEL, 0.45).multiplyScalar(1.25);
  sfeer.boven.multiplyScalar(1.3);
  return sfeer;
}

/** Weten we het weer niet, dan een gewone Nederlandse lucht: wolken, geen regen. */
const ONBEKEND_BEWOLKT = 0.5;

/** Zet zonnestand en weer om in licht, lucht en nevel. */
export function bepaalSfeer(stand: Zonnestand, weer: Weer | null): Sfeer {
  const na = Math.max(1, TIJDEN.findIndex(([hoogte]) => hoogte >= stand.hoogte));
  const [a, b] = stand.hoogte >= TIJDEN.at(-1)![0] ? [TIJDEN.at(-1)!, TIJDEN.at(-1)!] : [TIJDEN[na - 1]!, TIJDEN[na]!];
  const t = a === b ? 0 : THREE.MathUtils.clamp((stand.hoogte - a[0]) / (b[0] - a[0]), 0, 1);
  const kleur = (i: 1 | 2 | 3) => new THREE.Color(a[i]).lerp(new THREE.Color(b[i]), t);
  const getal = (i: 4 | 5 | 6) => THREE.MathUtils.lerp(a[i], b[i], t);

  const bewolking = weer?.mist ? 1 : (weer?.bewolking ?? ONBEKEND_BEWOLKT);
  const dicht = bewolking ** 2;
  const nevel: Sfeer['nevel'] = weer?.mist ? [15, 260] : weer && weer.sterkte > 0 ? [80, 1300 - 700 * weer.sterkte] : [250, 1600];
  return {
    zon: stand.hoogte > -3 ? zonrichting({ ...stand, hoogte: Math.max(2, stand.hoogte) }) : MAANLICHT.clone(),
    boven: naarGrijs(kleur(1), dicht * 0.85),
    horizon: naarGrijs(kleur(2), dicht * 0.8),
    licht: kleur(3),
    lichtsterkte: getal(4) * (1 - 0.8 * dicht),
    hemelsterkte: getal(5) * (1 + 0.25 * dicht),
    lampen: Math.min(1, getal(6) + dicht * 0.15),
    sterren: getal(6) >= 1 ? 1 - bewolking : 0,
    bewolking,
    nevel,
    weer,
  };
}
