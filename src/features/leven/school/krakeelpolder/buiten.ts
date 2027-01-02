import { CylinderGeometry } from 'three';
import { doos, profiel, verf, zacht, type Verf, type Vorm } from '@/lib/3d/station/basis/vormen';
import { werkplaatsdeur } from '@/lib/3d/school/entree';
import { draai, type Bouw } from '@/lib/3d/school/bouw';
import { gevel, STAAL, WIT, zadeldak } from '@/lib/3d/school/muren';

const WITTE_STEEN = '#ded6c8';

/** Het hek aan de Pootstraat, met de muurtjes en de vlaggen ernaast. Je loopt ertussendoor en gaat daarna links. */
function poort(b: Bouw) {
  const hier = draai(b, -43, 9, -Math.PI / 2);
  for (const [x, breed] of [[-9, 10.4], [7.6, 7.6]] as const) {
    hier.blok(x, 1.2, 0, breed, 2.4, 0.35, 'geelsteen', true);
    hier.blok(x, 2.45, 0, breed + 0.1, 0.12, 0.45, '#8a6c44');
  }
  for (const kant of [-1, 1]) {
    for (let i = 0; i < 9; i++) hier.blok(kant * 3.7, 1.05, -0.3 - i * 0.28, 0.04, 2, 0.04, '#b9bdbe');
    for (const y of [0.2, 2]) hier.blok(kant * 3.7, y, -1.4, 0.06, 0.06, 2.6, '#b9bdbe', true);
    const x = kant * 4.6;
    hier.blok(x, 0.1, 2.4, 0.8, 0.2, 0.8, STAAL, true);
    hier.blok(x, 2, 2.4, 0.05, 4, 0.05, STAAL);
    hier.blok(x + 0.4, 2.6, 2.4, 0.8, 2.7, 0.03, '#f6f4ee');
    for (const z of [2.44, 2.36]) {
      const ry = z > 2.4 ? 0 : Math.PI;
      hier.tekst(x + 0.4, 3, z, 0.7, 0.24, 'Repair', '#274a8a', '#f6f4ee', ry);
      hier.tekst(x + 0.4, 2.7, z, 0.7, 0.24, 'Café', '#d9553b', '#f6f4ee', ry);
    }
  }
  b.tekst(-49.8, 2.5, 3, 2.6, 0.4, 'Pootstraat', WIT, '#1f4f9a', Math.PI / 2);
  b.blok(-49.9, 1.25, 3, 0.06, 2.5, 0.06, STAAL, true);
}

/** Witte lokalenvleugel bij de poort. Op de kopgevel staat een eigen, vrolijke muurschildering. */
function witteVleugel(b: Bouw) {
  b.blok(-31, 3.7, -4.7, 13.4, 7.4, 31.8, 'beton' + WITTE_STEEN, true);
  b.blok(-31, 7.5, -4.7, 13.7, 0.2, 32.1, '#8d8b85');
  gevel(draai(b, -37.8, -4.7, -Math.PI / 2), 31, { steen: WITTE_STEEN, lagen: 2, vak: 3, raam: 1.5, stijl: '#4b4a47' });
  gevel(draai(b, -24.2, 5.8, Math.PI / 2), 10.4, { steen: WITTE_STEEN, lagen: 2, vak: 3, raam: 1.5, stijl: '#4b4a47' });
  const verf = ['#2f8f9a', '#e2a72e', '#7a4f9a', '#4c9a55', '#d5573b', '#f0d9b0'];
  for (let i = 0; i < 46; i++) {
    const [x, y] = [-36.8 + (i * 5.3) % 11.6, 0.7 + (i * 2.9) % 6];
    b.blok(x, y, 11.27 + (i % 5) * 0.012, 1.2 + (i % 4) * 0.5, 0.9 + (i % 3) * 0.5, 0.05, verf[i % 6]!, false, 0, i * 0.7);
  }
  b.blok(-31, 3.6, 11.24, 12.6, 7, 0.04, '#dfe9d8');
}

function bomen(b: Bouw) {
  for (const [x, z] of [[-16, 13], [-4, 15], [9, 13.4], [22, 15], [34, 12]] as const) {
    b.blok(x, 0, z, 1.6, 0.05, 1.6, '#4f4234');
    b.boom(x, z);
  }
}

/** Garages met daarachter de rode daken van de Justus van Schoonhovenstraat. */
function overkant(b: Bouw) {
  b.blok(0, 1.4, 21.4, 80, 2.8, 4, 'geelsteen', true);
  b.blok(0, 2.9, 21.4, 80.4, 0.2, 4.4, '#6c6a64');
  for (let x = -36; x <= 36; x += 4) b.blok(x, 1.15, 19.36, 3.2, 2.2, 0.06, x % 8 ? '#4a5a52' : '#6b4a3a');
  b.blok(0, 3.5, 30, 84, 7, 8, 'baksteen');
  b.blok(0, 7.1, 30, 84.6, 0.2, 8.6, '#8f8a80');
  zadeldak(draai(b, 0, 30), 7.2, 84, 8, 3.2, '#c8643f');
  for (let x = -40; x <= 40; x += 3.3) b.blok(x, 4.8, 25.96, 1.4, 1.5, 0.06, WIT);
}

/** Gewone gezinsauto: ronde neus en kont, een kap met ramen, en wielen met velgen. */
export function bouwAuto(kleur: string): Vorm[] {
  const [lak, glas, zwart]: Verf[] = [{ kleur, ruw: 0.2, metaal: 0.15 }, { kleur: '#1f2a31', ruw: 0.05, metaal: 0.3 },
    { kleur: '#17181a', ruw: 0.8 }];
  const kap = [[-1.55, 0.86], [-1.2, 1.38], [-0.7, 1.46], [0.25, 1.44], [0.95, 0.88]] as const;
  const delen = [
    zacht([4.25, 0.5, 1.76], [0, 0.36, 0], lak!, 0.2), zacht([4.1, 0.3, 1.66], [0.02, 0.62, 0], lak!, 0.14),
    profiel(kap.map(([x, y]) => [x, y] as const), 1.5, [0, 0, 0], glas!).rotateY(Math.PI / 2), zacht([1.5, 0.05, 1.42], [-0.3, 1.42, 0],
      lak!, 0.02),
    zacht([0.2, 0.2, 1.72], [2.06, 0.33, 0], zwart!, 0.05), zacht([0.2, 0.2, 1.72], [-2.06, 0.33, 0], zwart!, 0.05),
  ];
  for (const j of [-1, 1]) {
    for (const x of [-1.3, 1.35]) {
      delen.push(verf(new CylinderGeometry(0.32, 0.32, 0.2, 24).rotateX(Math.PI / 2).translate(x, 0.32, j * 0.8), zwart!));
      delen.push(verf(new CylinderGeometry(0.2, 0.2, 0.21, 12).rotateX(Math.PI / 2).translate(x, 0.32, j * 0.8), { kleur: '#a9aeb2',
        ruw: 0.3, metaal: 0.8 }));
    }
    delen.push(zacht([0.06, 0.13, 0.4], [2.1, 0.66, j * 0.6], { kleur: '#f2f0e6', ruw: 0.1 }, 0.025), zacht([0.06, 0.14, 0.34], [-2.1,
      0.68, j * 0.64], { kleur: '#a3161c', ruw: 0.2 }, 0.025));
    for (const x of [-1, -0.25, 0.5]) delen.push(doos([0.05, 0.5, 0.01], [x, 0.9, j * 0.752], lak!));
    delen.push(zacht([0.12, 0.1, 0.16], [0.75, 0.92, j * 0.92], lak!, 0.03));
  }
  return delen;
}

function auto(b: Bouw, x: number, z: number, kleur: string, ry = 0) {
  b.blok(x, 0.6, z, 4.2, 0.9, 1.7, 'geen' + kleur, true, ry);
  b.vorm('auto' + kleur, () => bouwAuto(kleur), x, 0, z, ry);
  b.blok(x, 0.012, z, 4.7, 0.002, 2.2, 'schaduw', false, ry);
}

export function buiten(b: Bouw) {
  b.blok(-6, -0.12, 0, 150, 0.1, 130, 'gras');
  b.blok(-2, -0.06, 11, 92, 0.1, 22.4, 'tegel');
  b.blok(-50, -0.05, -6, 13, 0.1, 70, 'klinker');
  b.blok(-44.6, -0.02, -6, 0.3, 0.12, 70, '#bdb9ae');
  poort(b);
  witteVleugel(b);
  overkant(b);
  bomen(b);
  auto(b, 12, 17.3, '#e9e9e6');
  auto(b, -12, 17.4, '#31435a');
  auto(b, -53, -12, '#40484f', Math.PI / 2);
  werkplaatsdeur(b);
  // De gevel van de werkplaatsen: laag, met een donkere rand en lichtstraten op het dak.
  for (const [van, tot] of [[7.4, 35.9], [-24.3, -7.4]] as const) {
    const [x, breed] = [(van + tot) / 2, tot - van];
    b.blok(x, 0.5, 0, breed, 1, 0.3, 'baksteen', true);
    b.blok(x, 1.75, 0, breed, 1.5, 0.05, 'glas', true);
    for (let i = 0; i <= breed / 1.5; i++) b.blok(van + i * 1.5, 1.75, 0, 0.08, 1.6, 0.14, WIT);
    b.blok(x, 2.9, 0, breed, 0.8, 0.34, '#5d5a55');
  }
  b.blok(5.8, 3.75, -18.6, 60.6, 0.25, 37.6, '#7d7468');
  for (const x of [-16, 1, 20]) for (const z of [-9, -28]) b.blok(x, 4.3, z, 11, 0.9, 7, '#8f8a80');
  // Het hoge gebouw aan het eind van de binnenplaats.
  gevel(draai(b, 36, 7, -Math.PI / 2), 13, { steen: '#a59b8a', lagen: 5, vak: 1.7, raam: 1.4 });
  b.blok(43, 9, 0, 13.6, 18, 27, 'beton#a59b8a', true);
}
