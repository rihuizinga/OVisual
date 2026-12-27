import * as THREE from 'three';
import { schermhoogte, type Scherm } from '../plan/typen';
import type { Bouwer } from './bouwer';
import { BLAD, SCHERMVAK, tekenPosters } from './posters';
import { maakCanvas } from '../treinTextuur';
import { schermInWoorden, type Ritscherm } from '../scherm/ritscherm';
import { tekenBoodschap, tekenRitscherm } from '../scherm/tekenRitscherm';

/** Beeldscherm in de trein, met waar hij heen gaat en de volgende haltes. Eén beeld voor alle schermen. */
export function maakSchermbeeld() {
  const { canvas, stift } = maakCanvas(BLAD.breed, BLAD.hoog);
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 4;

  let woorden = '';
  function teken(scherm: Ritscherm | string) {
    if (typeof scherm === 'string') tekenBoodschap(stift, scherm);
    else tekenRitscherm(stift, scherm);
    woorden = typeof scherm === 'string' ? scherm.replace('\n', ': ') : schermInWoorden(scherm);
    textuur.needsUpdate = true;
  }
  tekenPosters(stift);
  teken('Welkom in deze trein');
  return { textuur, teken, inWoorden: () => woorden };
}

/** Zoveel van het kastje zie je rond het beeld. */
const LIJST_M = 0.015;

/** Beide kanten van elk kastje tonen het beeld, zodat je het vanuit de hele coupé leest. */
export function bouwSchermen(uit: Bouwer, schermen: readonly Scherm[]) {
  uit.uitsnede = SCHERMVAK;
  for (const { langs, hoogte, opzij, breed } of schermen) {
    const [half, op] = [breed / 2 - LIJST_M, schermhoogte(breed) / 2 - LIJST_M];
    for (const kant of [-1, 1]) {
      const x = langs + kant * 0.028;
      // Lezen gaat van links naar rechts voor wie ernaar kijkt.
      const [links, rechts] = [opzij + kant * half, opzij - kant * half];
      const [laag, hoog] = [hoogte - op, hoogte + op];
      uit.vlak([x, laag, links], [x, laag, rechts], [x, hoog, rechts], [x, hoog, links], [1, 1, 1]);
    }
  }
}
