import type { Merktekening } from '../merken/merk';
import { LOGOS_AAN } from '../merken/merk';

export type Merk = 'felyx' | 'check';

/** Zo herken je een verhuurder. */
export interface Merkstijl {
  /** Zoals je de naam in een zin schrijft. */
  naam: string;
  /** Grote kappen: het schild voor je benen, de kap onder het zadel en de spatborden. */
  lak: string;
  /** De koffer met de helmen. */
  koffer: string;
  helm: string;
  /** Kleur van de letters op de koffer en op de kap. */
  letters: { koffer: string; kap: string };
}

/**
 * Wat we weten en wat we schatten, staat in `docs/scooter.md`. Het donkergroen van felyx staat in persberichten; de precieze tint en
 * de kleuren van Check zijn een schatting.
 */
export const MERKEN: Readonly<Record<Merk, Merkstijl>> = {
  felyx: { naam: 'felyx', lak: '#0f3b31', koffer: '#0f3b31', helm: '#0f3b31', letters: { koffer: '#ffffff', kap: '#ffffff' } },
  check: { naam: 'Check', lak: '#ecebf0', koffer: '#5a2fd0', helm: '#5a2fd0', letters: { koffer: '#ffffff', kap: '#5a2fd0' } },
};

const LETTER = '"Atkinson Hyperlegible Next Variable", "Arial Black", Arial, sans-serif';

/** De naam in de kleur van het merk; zonder logo's staat er gewoon wat het is. */
export const merknaam = (merk: Merk, kleur: string): Merktekening => (ctx, breed, hoog) => {
  ctx.fillStyle = kleur;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${hoog * 0.74}px ${LETTER}`;
  ctx.fillText(LOGOS_AAN ? MERKEN[merk].naam : 'huur', breed / 2, hoog * 0.5, breed * 0.94);
};
