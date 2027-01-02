import type { Bouw } from './bouw';

const KOZIJN = '#f2ead7';
const STAAL = '#384449';

/**
 * Waar de ingangen echt zitten, in meters vanaf het punt van de school op de kaart. `hoek` draait de tekening mee met het gebouw,
 * afgeleid uit de omtrek van het pand. In de tekening loopt x langs de gevel en wijst z naar buiten.
 */
export const INGANGEN = {
  W: { x: 2, z: 2, hoek: -2.725, deur: 8.25 },
  K: { x: 18.8, z: 18.6, hoek: 2.179, deur: 0 },
} as const;
export type Schoolletter = keyof typeof INGANGEN;

/** De zes bakstenen pijlers aan het Westplantsoen, met hun hart in meters langs de gevel. */
const PIJLERS = [1.6, 4.3, 7, 9.5, 12.2, 14.9];

function pijler(b: Bouw, x: number) {
  b.blok(x, 1.7, 0.35, 0.52, 3.4, 0.7, 'baksteen', true);
  b.blok(x, 3.28, 0.74, 0.5, 0.3, 0.12, '#3f7f8c');
  b.blok(x, 3.5, 0.78, 1.05, 0.14, 0.16, '#244982');
  for (const kant of [-0.5, 0.5]) for (const hoek of [0, Math.PI / 4]) {
    b.blok(x + kant, 3.46, 0.84, 0.3, 0.3, 0.24, '#aa2531', false, 0, hoek);
    b.blok(x + kant, 3.46, 0.97, 0.19, 0.19, 0.04, '#ffc935', false, 0, hoek);
  }
}

/** Hoge ramen in witte kozijnen; in het midden staan de twee deuren open. */
function pui(b: Bouw, van: number, tot: number, soort: 'raam' | 'deur' | 'open') {
  const [x, breed] = [(van + tot) / 2, tot - van];
  b.blok(x, 2.85, 0.06, breed, 1.05, 0.06, 'glas');
  for (const y of [2.3, 3.36]) b.blok(x, y, 0.06, breed, 0.1, 0.12, KOZIJN);
  for (const rand of [van, x, tot]) b.blok(rand, soort === 'open' ? 2.85 : 1.7, 0.06, 0.09, soort === 'open' ? 1.1 : 3.4, 0.12, KOZIJN);
  if (soort === 'open') {
    for (const kant of [-1, 1]) {
      b.blok(x + kant * (breed / 2 - 0.05), 1.13, 0.6, 0.05, 2.2, 1, 'glas');
      for (const z of [0.12, 1.08]) b.blok(x + kant * (breed / 2 - 0.05), 1.13, z, 0.08, 2.26, 0.08, KOZIJN);
    }
    return;
  }
  b.blok(x, 1.15, 0.06, breed, 2.3, 0.08, 'glas', true);
  b.blok(x, 0.06, 0.06, breed, 0.12, 0.12, KOZIJN);
  if (soort === 'deur') for (const kant of [-0.12, 0.12]) b.blok(x + kant, 1.1, 0.14, 0.04, 0.5, 0.05, STAAL);
}

/** De lage entree aan het Westplantsoen: bakstenen pijlers, hoge ramen en een wit overstek. */
export function entree(b: Bouw) {
  b.blok(0.4, 1.9, 0.2, 1.3, 3.8, 1, 'baksteen', true);
  b.blok(17.1, 1.75, 0.15, 3.9, 3.5, 0.5, 'baksteen', true);
  PIJLERS.forEach((x) => pijler(b, x));
  const soorten = ['raam', 'raam', 'open', 'deur', 'deur'] as const;
  soorten.forEach((soort, i) => pui(b, PIJLERS[i]! + 0.26, PIJLERS[i + 1]! - 0.26, soort));
  b.blok(9.1, 3.78, 0.5, 19.2, 0.3, 1.9, KOZIJN);
  b.blok(9.1, 3.97, 0.5, 19.4, 0.1, 2.1, '#8b8d8c');
  for (let x = 0.2; x < 18.6; x += 0.6) b.blok(x, 3.6, 1.1, 0.09, 0.09, 0.62, KOZIJN);
  for (const x of PIJLERS) b.blok(x, 0.4, 2.3, 0.3, 0.8, 0.3, '#9a9687', true);
  for (const x of [1.6, 9.5, 14.9]) b.blok(x, 1, 0.86, 0.42, 0.62, 0.28, '#1d4b3a');
  for (const x of [0.4, 16]) {
    b.blok(x, 2.5, 0.84, 0.05, 0.05, 0.36, STAAL);
    b.blok(x, 2.35, 1.02, 0.22, 0.34, 0.22, 'licht');
  }
  b.tekst(8.25, 3.78, 1.47, 3.6, 0.26, 'Stanislascollege', '#0a7f88', KOZIJN);
}

/** De werkplaatsingang aan de binnenplaats van de Krakeelpolderweg, met de vlaggen van het Repair Café. */
export function werkplaatsdeur(b: Bouw) {
  for (const kant of [-1, 1]) {
    b.blok(kant * 4.4, 0.5, 0, 6, 1, 0.3, 'baksteen', true);
    b.blok(kant * 4.4, 1.75, 0, 6, 1.5, 0.06, 'glas', true);
    for (let i = 0; i <= 4; i++) b.blok(kant * (1.45 + i * 1.47), 1.75, 0, 0.09, 1.6, 0.14, KOZIJN);
    b.blok(kant * 1.3, 1.25, 0.6, 0.06, 2.5, 1.15, '#1e3f7d');
    b.blok(kant * 1.3, 1.5, 0.6, 0.08, 1.3, 0.8, '#b4d7e3');
    b.blok(kant * 3, 0.07, 2.6, 0.7, 0.14, 0.7, STAAL, true);
    b.blok(kant * 3, 1.7, 2.6, 0.05, 3.4, 0.05, STAAL);
    b.blok(kant * 2.58, 2.1, 2.6, 0.8, 2.5, 0.03, '#f6f4ee');
    b.tekst(kant * 2.58, 2.5, 2.63, 0.72, 0.24, 'Repair', '#274a8a', '#f6f4ee');
    b.tekst(kant * 2.58, 2.2, 2.63, 0.72, 0.24, 'Café', '#d9553b', '#f6f4ee');
  }
  b.blok(0, 2.9, 0, 15, 0.8, 0.34, '#5d5a55');
  b.tekst(0, 2.9, 0.2, 3.4, 0.5, 'Werkplaats', '#ffffff', '#1e3f7d');
}
