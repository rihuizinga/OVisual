export interface Bouw {
  blok(x: number, y: number, z: number, breedte: number, hoogte: number, diepte: number,
    kleur: string, vast?: boolean, rotY?: number, rotZ?: number): void;
  tekst(x: number, y: number, z: number, breedte: number, hoogte: number, tekst: string,
    kleur: string, achtergrond: string, rotY?: number): void;
}

export interface Punt { x: number; z: number }
export interface Grens extends Punt { bx: number; bz: number; c: number; s: number }
export function vrij(grenzen: Grens[], x: number, z: number) {
  if (Math.abs(x) > 14.6 || z > 23 || z < -52.6) return false;
  return !grenzen.some((g) => {
    const u = x - g.x;
    const v = z - g.z;
    return Math.abs(u * g.c - v * g.s) < g.bx + 0.26 && Math.abs(u * g.s + v * g.c) < g.bz + 0.26;
  });
}

export function ruimte({ x, z }: Punt) {
  if (z > 0) return 'Schoolplein';
  if (z > -14) return 'Centrale hal';
  if (z < -44) return 'Medewerkerskamer';
  if (z < -32) return 'Aula';
  if (Math.abs(x) < 2) return 'Gang';
  if (z > -20) return x < 0 ? 'Leslokaal' : 'Bibliotheek';
  if (z > -26) return x < 0 ? 'Muziek' : 'Robotica';
  return x < 0 ? 'Kapel' : 'Lab';
}

export const lokalenRij = [
  ['Leslokaal', 'Bibliotheek'], ['Muziek', 'Robotica'], ['Kapel', 'Lab'],
] as const;

export function gebouw(b: Bouw) {
  const wit = '#ece8df';
  b.blok(0, -0.09, -10, 52, 0.12, 72, '#b7b2aa');
  b.blok(0, -0.05, 12, 42, 0.1, 24, '#bcafa2');
  for (const x of [-8, 8]) b.blok(x, 5.85, -44, 14, 11.7, 0.2, 'baksteen', true);
  b.blok(0, 7.1, -44, 2, 9.2, 0.2, 'baksteen');
  b.tekst(0, 2.85, -43.87, 3.2, 0.42, 'Medewerkerskamer', '#fff', '#006e80');
  b.blok(0, 3.92, -23, 30, 0.25, 18, wit);
  b.blok(0, -0.04, -23, 4, 0.08, 18, '#ad8d7e');
  for (const kant of [-1, 1]) {
    const x = kant * 8.5;
    for (const z of [-14, -20, -26, -32]) b.blok(x, 1.9, z, 13, 3.8, 0.15, wit, true);
    for (const [i, namen] of lokalenRij.entries()) {
      const z = -17 - 6 * i;
      for (const d of [-2, 2]) {
        b.blok(2 * kant, 1.9, z + d, 0.16, 3.8, 2, wit, true);
        b.blok(1.91 * kant, 0.56, z + d, 0.04, 1.12, 2, '#92979b');
        b.blok(2 * kant, 1.26, z + d / 2, 0.24, 2.52, 0.09, '#28363d', true);
      }
      b.blok(2 * kant, 3.15, z, 0.2, 1.3, 2, '#213346');
      b.tekst(1.89 * kant, 2.83, z, 1.9, 0.36, namen[kant < 0 ? 0 : 1], '#ffffff', '#006e80', -kant * Math.PI / 2);
    }
    for (let i = 0; i < 16; i++) {
      const z = -1.375 - 2.75 * i;
      b.blok(15 * kant, 5.85, z, 0.22, 11.7, 2.75, 'baksteen', true);
      for (const y of [2, 5.9, 9.8]) {
        for (const buiten of [-1, 1]) {
          const rand = kant * (15 + buiten * 0.14);
          b.blok(rand, y, z, 0.055, 2.7, 2.15, wit);
          b.blok(rand + buiten * kant * 0.04, y, z, 0.05, 2.52, 2, buiten < 0 ? '#cce0e4' : '#50606a');
          b.blok(rand + buiten * kant * 0.08, y, z, 0.04, 2.58, 0.07, wit);
          b.blok(rand + buiten * kant * 0.08, y + 0.44, z, 0.04, 0.065, 2, wit);
        }
      }
    }
  }
  for (let z = -15; z >= -31; z -= 2) b.blok(0, 3.78, z, 0.65, 0.05, 1.15, 'licht');
  b.tekst(0, 3.4, -13.8, 3.8, 0.45, 'Lokalen   •   Aula   ↑', '#fff', '#006e80');
  b.tekst(0, 3.4, -32.2, 3.8, 0.45, 'Lokalen   •   Uitgang   ↑', '#fff', '#006e80', Math.PI);
}
