import { SphereGeometry } from 'three';
import { draai, type Bouw } from '@/lib/3d/school/bouw';
import { groen, rond } from '@/lib/3d/school/meubels';
import { verf } from '@/lib/3d/station/basis/vormen';
import { fietsplein } from './fietsplein';

/** Het voetbalhoekje met de gebogen betonnen zitrand. */
function voetbalhoek(b: Bouw) {
  const hier = draai(b, 2, 9.5);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.55 + i * 0.1);
    hier.blok(3.9 * Math.cos(a), 0.25, 3.9 * Math.sin(a), 0.42, 0.5, 1.35, 'beton#9aa092', true, -a);
  }
  for (const kant of [-1, 1]) {
    hier.blok(2, 0.45, kant * 2, 1.2, 0.05, 0.05, '#d2472c');
    for (const x of [1.4, 2.6]) hier.blok(x, 0.24, kant * 2, 0.06, 0.48, 0.06, '#d2472c', true);
  }
  hier.vorm('bal', () => [verf(new SphereGeometry(0.11, 20, 14).translate(0, 0.11, 0), { kleur: '#c4d93a', ruw: 0.5 })], 1.2, 0, 0.4);
}

export function plein(b: Bouw) {
  b.blok(45, -0.16, -2, 190, 0.1, 130, 'gras');
  b.blok(6, -0.07, 11, 34, 0.1, 30, 'klinker');
  b.blok(-22.5, -0.071, 14, 23, 0.1, 24, 'klinker');
  b.blok(-14, -0.06, -23.2, 28, 0.1, 52, 'tegel');
  for (let i = 0; i < 5; i++) b.blok(8.25, -0.01, 2.2 + i * 2.6, 5.5 - i * 0.4, 0.02, 1.2, i % 2 ? 'stoep' : 'tegel');
  fietsplein(b);
  voetbalhoek(b);
  for (const [x, z] of [[14.6, 8], [-31, -12], [-31, -28], [-31, -44]] as const) b.boom(x, z);
  for (const x of [30, 42, 54, 66, 80, 94, 106]) b.boom(x, 9 + (x % 7) * 0.8);
  rond(b, 13, 0.2, 20, 1.6, 0.4, '#8d887e');
  for (let i = 0; i < 7; i++) groen(b, 13 + (i && Math.cos(i * 1.05) * 0.85), 0.3, 20 + (i && Math.sin(i * 1.05) * 0.85), i);
}
