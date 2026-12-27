import type * as THREE from 'three';
import type { Plaats } from '../wereld/typen';
import { inBeeld } from './zicht/kijk';

/**
 * 0 is alles, 1 is hetzelfde met minder driehoeken, 2 en 3 zijn eenvoudiger vormen en 4 is een heel eenvoudig poppetje.
 * 5 is niet getekend: buiten beeld, of te ver weg om te zien.
 */
export type Detail = 0 | 1 | 2 | 3 | 4 | 5;

interface Niveau {
  /** Tot hoeveel meter dit geldt. */
  tot: number;
  /** En voor hoeveel mensen in beeld hooguit: in een volle hal telt vooral wie vooraan staat. */
  mensen: number;
}

const NIVEAUS: readonly Niveau[] = [
  { tot: 5, mensen: 2 },
  { tot: 9, mensen: 9 },
  { tot: 26, mensen: 12 },
  { tot: 55, mensen: 34 },
];
/** Alleen de dichtstbijzijnde mensen werpen een schaduw; verderop ligt er een zachte vlek onder de voeten. */
const SCHADUWEN: Niveau = { tot: 24, mensen: 6 };
/** Voor bijfiguren: ook wie vooraan staat krijgt de lichte vorm, en er zijn er minder die veel kosten. */
const ZUINIG = {
  niveaus: [
    { tot: 0, mensen: 0 },
    { tot: 8, mensen: 5 },
    { tot: 20, mensen: 9 },
    { tot: 40, mensen: 20 },
  ],
  schaduwen: { tot: 18, mensen: 5 },
} as const;
/** Verder weg is iemand een paar beeldpunten hoog. */
const ONZICHTBAAR_M = 350;
/** Zo dichtbij kan de schaduw van iemand buiten beeld er toch nog in vallen. */
const SCHADUW_ERNAAST_M = 8;
/** Pas wisselen als iemand echt over de grens is, anders flikkert het. */
const SPELING = 1.06;

const binnen = (ver: number, tot: number, was: boolean) => ver < (was ? tot * SPELING : tot);

export interface Zichtbaar extends Plaats {
  detail: Detail;
  schaduw: boolean;
}

/**
 * Kiest per persoon hoeveel detail nodig is. Geeft terug of er iets veranderde.
 * Met `mate` onder 1 krijgen mensen dichtbij eerder een lichtere vorm, zoals klanten in een winkel die je vanuit de hal ziet.
 * `zuinig` is voor bijfiguren naast een station vol mensen.
 */
export function maakDetailkeuze(aantal: number, mate = 1, zuinig = false) {
  const [niveaus, werpen] = zuinig ? [ZUINIG.niveaus, ZUINIG.schaduwen] : [NIVEAUS, SCHADUWEN];
  const afstand = new Float32Array(aantal);
  const opRij = new Float32Array(aantal);
  const grenzen = new Float32Array(niveaus.length);
  const grens = (tot: number, mensen: number) => (mensen < aantal ? Math.min(tot, opRij[mensen]!) : tot);

  function kies(ver: number, was: Detail): Detail {
    if (ver > ONZICHTBAAR_M) return 5;
    for (let d = 0; d < grenzen.length; d++) if (binnen(ver, grenzen[d]!, was <= d)) return d as Detail;
    return 4;
  }

  return (mensen: readonly Zichtbaar[], ik: Plaats, groep: THREE.Matrix4): boolean => {
    for (let i = 0; i < aantal; i++) {
      const p = mensen[i]!;
      const ver = Math.hypot(p.x - ik.x, p.y - ik.y, p.z - ik.z);
      // Wie buiten beeld is, telt ook niet mee voor hoeveel mensen er veel detail krijgen.
      afstand[i] = ver > ONZICHTBAAR_M || inBeeld(p.x, p.y, p.z, groep) ? ver : ver < SCHADUW_ERNAAST_M ? -ver : Infinity;
      opRij[i] = afstand[i]! < 0 ? Infinity : afstand[i]!;
    }
    opRij.sort();
    niveaus.forEach(({ tot, mensen: hooguit }, d) => (grenzen[d] = grens(d < 2 ? tot * mate : tot, hooguit)));
    const schaduwen = grens(werpen.tot, werpen.mensen);
    let anders = false;
    for (let i = 0; i < aantal; i++) {
      const p = mensen[i]!;
      const ernaast = afstand[i]! < 0;
      const detail = ernaast ? 5 : kies(afstand[i]!, p.detail);
      const schaduw = ernaast || binnen(afstand[i]!, schaduwen, p.schaduw);
      if (detail !== p.detail || schaduw !== p.schaduw) anders = true;
      p.detail = detail;
      p.schaduw = schaduw;
    }
    return anders;
  };
}
