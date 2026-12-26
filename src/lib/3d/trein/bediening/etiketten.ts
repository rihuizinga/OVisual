import * as THREE from 'three';
import { maakCanvas } from '../treinTextuur';
import type { Bouwer, Punt3 } from '../vorm/bouwer';
import { kleur } from '../vorm/bouwer';
import { WIT } from './onderdelen';

const [BREED, HOOG, RIJ] = [512, 512, 64];

/** Tekst bij knoppen, op volgorde van boven naar beneden op het blad: achtergrond, letters, woorden. */
const ETIKETTEN = {
  vrij: ['#1c7a3a', '#ffffff', 'Vrij'],
  bezet: ['#b3261e', '#ffffff', 'Bezet'],
  alarm: ['#b3261e', '#ffffff', 'Alarm'],
  slot: ['#12358f', '#ffffff', 'Slot'],
  deur: ['#12358f', '#ffffff', 'Deur'],
  noodrem: ['#b3261e', '#ffffff', 'Noodrem'],
  hamer: ['#b3261e', '#ffffff', 'Noodhamer'],
} as const;

export type Etiket = keyof typeof ETIKETTEN;
const NAMEN = Object.keys(ETIKETTEN) as Etiket[];

/** Klein blad met tekst; linksonder is het wit voor alles zonder tekst. */
export function maakEtikettenblad(): THREE.Texture {
  const { canvas, stift } = maakCanvas(BREED, HOOG);
  stift.fillStyle = '#ffffff';
  stift.fillRect(0, 0, BREED, HOOG);
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  NAMEN.forEach((naam, i) => {
    const [vlak, letters, tekst] = ETIKETTEN[naam];
    stift.fillStyle = vlak;
    stift.fillRect(0, i * RIJ, BREED / 2, RIJ);
    stift.fillStyle = letters;
    stift.font = '700 44px "Atkinson Hyperlegible Next Variable", sans-serif';
    stift.fillText(tekst, BREED / 4, i * RIJ + RIJ / 2 + 2, BREED / 2 - 20);
  });
  stift.fillStyle = '#12358f';
  stift.fillRect(BREED / 2, 0, BREED / 2, BREED / 2);
  stift.fillStyle = '#ffffff';
  stift.font = '700 130px "Atkinson Hyperlegible Next Variable", sans-serif';
  stift.fillText('WC', BREED * 0.75, BREED / 4 + 8);
  const textuur = new THREE.CanvasTexture(canvas);
  textuur.colorSpace = THREE.SRGBColorSpace;
  textuur.anisotropy = 4;
  return textuur;
}

/** Vierkant bord met "WC" op de deur, te lezen vanuit de gang. */
export function plakToiletbord(uit: Bouwer, [x, y, z]: Punt3, maat: number) {
  uit.uitsnede = [0.504, 0.504, 0.996, 0.996];
  const m = maat / 2;
  uit.vlak([x + m, y - m, z], [x - m, y - m, z], [x - m, y + m, z], [x + m, y + m, z], kleur('#ffffff'));
  uit.uitsnede = WIT;
}

/**
 * Plakt een etiket op een wand. `langs` is de leesrichting langs de trein (1 of -1) op een wand aan de zijkant; op een
 * dwarswand is `opzij` de leesrichting.
 */
export function plakEtiket(
  uit: Bouwer, naam: Etiket, [x, y, z]: Punt3, breed: number, richting: { langs?: 1 | -1; opzij?: 1 | -1 }, helder = 1,
) {
  const rij = NAMEN.indexOf(naam);
  const boven = 1 - (rij * RIJ + 2) / HOOG;
  uit.uitsnede = [0.004, boven - (RIJ - 4) / HOOG, 0.496, boven];
  const [dx, dz, h] = [((richting.langs ?? 0) * breed) / 2, ((richting.opzij ?? 0) * breed) / 2, breed / 8];
  uit.vlak([x - dx, y - h, z - dz], [x + dx, y - h, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz], kleur('#ffffff', helder));
  uit.uitsnede = WIT;
}
