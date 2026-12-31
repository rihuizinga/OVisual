import type { Punt } from '../../../../spoor/spoorpad';
import type { Maaksel, Verf } from '../maaksel';
import { STAAL } from './kegelbinnen';
import {
  BALIE, KAST, KASTEN, KOLOMMEN, LANGE_TAFEL, PLANTEN, POTEN, RONDE_TAFELS, STOELEN, TAFEL_R, type Stoel,
} from './meubels';
import { HAL_Y, KEGEL_ONDER, plafond, plek, rond } from './plan';
import { blok, op, zuil } from './vormen';

const BLANK: Verf = { kleur: '#cca271', soort: 'eiken' };
const POOT: Verf = { kleur: '#646e75', soort: 'staal' };
const BLAUW: Verf = { kleur: '#1b397d', gloed: 0.4 };
const KLEUREN = ['#d9a441', '#d9a441', '#b8412c', '#d9a441', '#2b2d33'];

function stoel(maak: Maaksel, plaats: Stoel, nr: number) {
  const kleur = KLEUREN[nr % KLEUREN.length]!;
  const verf: Verf = { kleur, gloed: 0.36 };
  const [sin, cos] = [Math.sin(plaats.hoek), Math.cos(plaats.hoek)];
  const punt = (voor: number, opzij: number, y: number) =>
    [plaats.x + sin * voor + cos * opzij, plaats.y + y, plaats.z - cos * voor + sin * opzij] as const;
  maak.vlak([punt(-0.2, -0.21, 0.45), punt(-0.2, 0.21, 0.45), punt(0.22, 0.21, 0.46), punt(0.22, -0.21, 0.46)], verf);
  maak.vlak([punt(-0.21, -0.2, 0.6), punt(-0.21, 0.2, 0.6), punt(-0.26, 0.19, 0.88), punt(-0.26, -0.19, 0.88)], verf);
  for (const [voor, opzij] of [[-0.2, -0.19], [-0.2, 0.19], [0.2, -0.19], [0.2, 0.19]] as const) {
    maak.staaf(punt(voor, opzij, 0), punt(voor, opzij, voor < 0 ? 0.85 : 0.45), 0.025, POOT);
  }
}

function plant(maak: Maaksel, [u, v]: Punt, nr: number) {
  const [x, z] = plek(u, v);
  maak.kegel([x, z], [HAL_Y, 0.2], [HAL_Y + 0.42, 0.28], 10, { kleur: '#8d8a80', gloed: 0.3 });
  for (let i = 0; i < 11; i++) {
    const [h, ver, top] = [i * 2.4 + nr, 0.25 + (i % 3) * 0.16, 1.05 + ((i * 7) % 5) * 0.14];
    const [dx, dz] = [Math.sin(h), Math.cos(h)];
    const y = HAL_Y + 0.4;
    const blad = (r: number, hoog: number, breed: number) => [x + dx * r - dz * breed, y + hoog, z + dz * r + dx * breed] as const;
    maak.vlak([blad(0.03, 0, 0), blad(ver * 0.6, top * 0.55, 0.09), blad(ver, top * 0.95, 0), blad(ver * 0.6, top * 0.55, -0.09)],
      { kleur: i % 2 ? '#3f6b33' : '#54803c', gloed: 0.3 });
  }
}

function rondeTafel(maak: Maaksel, [u, v]: Punt) {
  const rand = Array.from({ length: 14 }, (_, i): Punt => {
    const h = (i / 14) * Math.PI * 2;
    return plek(u + Math.sin(h) * TAFEL_R * 1.15, v + Math.cos(h) * TAFEL_R);
  });
  maak.dek(rand, () => HAL_Y + 0.75, BLANK);
  maak.dek(rand, () => HAL_Y + 0.71, BLANK);
  zuil(maak, [u, v], 0.05, [HAL_Y, HAL_Y + 0.72], POOT);
}

/** De ronde blauwe balie, naar buiten hellend en met een licht blad. */
function balie(maak: Maaksel) {
  const { u, v, straal: [r0, r1], hoek: [van, tot], hoog } = BALIE;
  const delen = 22;
  const punt = (i: number, r: number, y: number) => {
    const h = ((van + ((tot - van) * i) / delen) * Math.PI) / 180;
    return op(plek(u + Math.sin(h) * r, v - Math.cos(h) * r), HAL_Y + y);
  };
  for (let i = 0; i < delen; i++) {
    maak.vlak([punt(i, r1 - 0.25, 0), punt(i + 1, r1 - 0.25, 0), punt(i + 1, r1, hoog), punt(i, r1, hoog)], BLAUW);
    maak.vlak([punt(i, r0, 0), punt(i + 1, r0, 0), punt(i + 1, r0, hoog - 0.3), punt(i, r0, hoog - 0.3)], BLAUW);
    maak.vlak([punt(i, r0, hoog - 0.3), punt(i + 1, r0, hoog - 0.3), punt(i + 1, r1 - 0.3, hoog - 0.3), punt(i, r1 - 0.3,
      hoog - 0.3)], BLANK);
    maak.vlak([punt(i, r1 - 0.3, hoog), punt(i + 1, r1 - 0.3, hoog), punt(i + 1, r1, hoog), punt(i, r1, hoog)],
      { kleur: '#3a4fae', gloed: 0.4 });
  }
}

export function bouwInrichting(maak: Maaksel) {
  STOELEN.forEach((plaats, nr) => stoel(maak, plaats, nr));
  RONDE_TAFELS.forEach((tafel) => rondeTafel(maak, tafel));
  PLANTEN.forEach((plaats, nr) => plant(maak, plaats, nr));
  balie(maak);
  const { u, v, half, hoog } = LANGE_TAFEL;
  blok(maak, [u, v], half, [HAL_Y + hoog - 0.09, HAL_Y + hoog], BLANK);
  for (const kant of [-1, 1]) blok(maak, [u + kant * (half[0] - 0.15), v], [0.1, half[1] - 0.05], [HAL_Y, HAL_Y + hoog - 0.09], BLANK);
  for (const { van, tot, v: rij } of KASTEN) {
    blok(maak, [(van + tot) / 2, rij], [(tot - van) / 2, KAST.half], [HAL_Y, HAL_Y + KAST.hoog], { kleur: '#3c4149',
      soort: 'boeken', gloed: 0.42 },
      { kleur: '#8f979d', gloed: 0.3 });
  }
  for (const kolom of KOLOMMEN) {
    const top = plafond(plek(...kolom));
    const armatuur = top - 0.38;
    zuil(maak, kolom, 0.21, [HAL_Y, top], STAAL);
    zuil(maak, kolom, 0.23, [HAL_Y, HAL_Y + 0.16], POOT);
    maak.kegel(plek(...kolom), [armatuur - 0.18, 0.21], [armatuur, 0.46], 16, STAAL);
    zuil(maak, kolom, 0.46, [armatuur, armatuur + 0.065], { kleur: '#ffefdc', soort: 'lichtband' });
  }
  for (const { onder, boven, r } of POTEN) maak.staaf(op(rond(onder, r + 0.6), HAL_Y), op(rond(boven, r - 0.1),
    KEGEL_ONDER + 0.1), 0.42, STAAL);
}
