import * as THREE from 'three';
import type { Scherm } from '../plan/typen';
import type { Bouwer } from './bouwer';
import { BLAD, SCHERMVAK, tekenPosters } from './posters';
import { maakCanvas } from '../treinTextuur';

const [BREED, HOOG] = [768, BLAD.scherm];

/** Beeldscherm in de trein, met de volgende halte of bestemming. Eén beeld voor alle schermen. */
export function maakSchermbeeld() {
  const { canvas, stift } = maakCanvas(BLAD.breed, BLAD.hoog);
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 4;

  function teken(tekst: string) {
    const [kop, ...rest] = tekst.split('\n');
    const onder = rest.join(' ');
    stift.fillStyle = '#0a1f5c';
    stift.fillRect(0, 0, BREED, HOOG);
    stift.fillStyle = '#ffc917';
    stift.fillRect(0, HOOG - 12, BREED, 12);
    stift.fillStyle = '#ffffff';
    stift.textBaseline = 'middle';
    const regel = (woorden: string, y: number, maat: number) => {
      stift.font = `600 ${maat}px "Atkinson Hyperlegible Next Variable", sans-serif`;
      stift.fillText(woorden, 28, y, BREED - 56);
    };
    if (onder) {
      regel(kop!, 48, 44);
      regel(onder, 118, 76);
    } else regel(kop!, 92, 84);
    textuur.needsUpdate = true;
  }
  tekenPosters(stift);
  teken('Welkom in deze trein');
  return { textuur, teken };
}

/** Beide kanten van elk kastje tonen het beeld, zodat je het vanuit de hele coupé leest. */
export function bouwSchermen(uit: Bouwer, schermen: readonly Scherm[]) {
  uit.uitsnede = SCHERMVAK;
  for (const { langs, hoogte, opzij } of schermen) {
    for (const kant of [-1, 1]) {
      const x = langs + kant * 0.028;
      // Lezen gaat van links naar rechts voor wie ernaar kijkt.
      const [links, rechts] = [opzij + kant * 0.35, opzij - kant * 0.35];
      const [laag, hoog] = [hoogte - 0.0875, hoogte + 0.0875];
      uit.vlak([x, laag, links], [x, laag, rechts], [x, hoog, rechts], [x, hoog, links], [1, 1, 1]);
    }
  }
}
