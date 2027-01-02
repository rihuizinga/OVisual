import type { Maaksel, Verf } from '../maaksel';
import { STAAL } from './kegelbinnen';
import {
  BALIE, KAST, KASTEN, KOLOMMEN, LANGE_TAFEL, PLANTEN, POTEN, RONDE_TAFELS, STOELEN, TAFEL_R, type Stoel,
} from './meubels';
import { HAL_Y, KEGEL_ONDER, plafond, plek, rond } from './plan';
import { bouwKantine } from './koffiebar';
import { kamerplant } from '../../../../school/planten';
import { schoolstoel } from '../../../../school/stoelen';
import { draaivorm, type Vorm } from '../../../../station/basis/vormen';
import { blok, op, zet, zetIn, zuil } from './vormen';

const BLANK: Verf = { kleur: '#cca271', soort: 'eiken' };
const POOT: Verf = { kleur: '#646e75', soort: 'staal' };
const BLAUW: Verf = { kleur: '#1c2958', gloed: 0.4 };
const KLEUREN = ['#d9a441', '#d9a441', '#b8412c', '#d9a441', '#2b2d33'];

function stoel(maak: Maaksel, plaats: Stoel, nr: number) {
  const donker = plaats.id.startsWith('bieb-werk-') || plaats.id.startsWith('bieb-studie-');
  const kleur = donker ? '#302d30' : KLEUREN[nr % KLEUREN.length]!;
  zetIn(maak, 'stoel' + kleur, () => schoolstoel(kleur, '#9da1a4'), [plaats.x, plaats.y, plaats.z], -plaats.hoek - Math.PI / 2,
    { gloed: 0.36 });
}

/** Ronde tafel met een gefreesde rand op een trompetvoet. */
const tafelvorm = (): Vorm[] => [
  draaivorm([[0, 0.715], [TAFEL_R - 0.05, 0.715], [TAFEL_R, 0.73], [TAFEL_R, 0.742], [TAFEL_R - 0.012, 0.75], [0, 0.75]], [0, 0, 0],
    { kleur: '#cca271' }, 40),
  draaivorm([[0.2, 0.7], [0.06, 0.66], [0.04, 0.5], [0.04, 0.12], [0.07, 0.05], [0.28, 0.02], [0.29, 0], [0, 0]], [0, 0, 0],
    { kleur: '#646e75', metaal: 0.8 }, 24),
];

/** De ronde blauwe balie, naar buiten hellend en met een licht blad. */
function balie(maak: Maaksel) {
  const { u, v, straal: [r0, r1], hoek: [van, tot], hoog } = BALIE;
  const delen = 48;
  const punt = (i: number, r: number, y: number) => {
    const h = ((van + ((tot - van) * i) / delen) * Math.PI) / 180;
    return op(plek(u + Math.sin(h) * r, v - Math.cos(h) * r), HAL_Y + y);
  };
  for (let i = 0; i < delen; i++) {
    const band = (r: number, laag: number, top: number, verf: Verf) =>
      maak.vlak([punt(i, r, laag), punt(i + 1, r, laag), punt(i + 1, r, top), punt(i, r, top)], verf);
    band(r1, 0, 0.5, BLAUW);
    band(r1 - 0.035, 0.5, 0.81, { kleur: '#d9cdb5', gloed: 0.45 });
    band(r1, 0.81, hoog, BLAUW);
    if (i % 3 === 0) maak.staaf(punt(i, r1, 0.48), punt(i, r1, 0.83), 0.045, STAAL);
    maak.vlak([punt(i, r1, 0.5), punt(i + 1, r1, 0.5), punt(i + 1, r1 - 0.04, 0.5), punt(i, r1 - 0.04, 0.5)], STAAL);
    band(r1 - 0.3, hoog - 0.3, hoog, BLAUW);
    maak.vlak([punt(i, r0, 0), punt(i + 1, r0, 0), punt(i + 1, r0, hoog - 0.3), punt(i, r0, hoog - 0.3)], BLAUW);
    maak.vlak([punt(i, r0, hoog - 0.3), punt(i + 1, r0, hoog - 0.3), punt(i + 1, r1 - 0.3, hoog - 0.3), punt(i, r1 - 0.3,
      hoog - 0.3)], BLANK);
    maak.vlak([punt(i, r1 - 0.3, hoog), punt(i + 1, r1 - 0.3, hoog), punt(i + 1, r1, hoog), punt(i, r1, hoog)],
      { kleur: '#3a4fae', gloed: 0.4 });
  }
}

/** Los van de rest: zo duurt geen enkele stap lang genoeg om iets van te merken. */
export function bouwStoelen(maak: Maaksel) {
  STOELEN.filter((s) => !s.id.startsWith('bieb-bank-')).forEach((plaats, nr) => stoel(maak, plaats, nr));
}

export function bouwInrichting(maak: Maaksel) {
  bouwKantine(maak);
  for (const tafel of RONDE_TAFELS) zet(maak, 'ronde tafel', tafelvorm, tafel, HAL_Y);
  PLANTEN.forEach((plaats, nr) =>
    zet(maak, 'plant' + nr % 3, () => kamerplant(2.1, '#8d8a80', nr % 3), plaats, HAL_Y, { draai: nr }));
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
    zuil(maak, kolom, 0.21, [HAL_Y, top - 0.5], STAAL);
    zuil(maak, kolom, 0.095, [top - 0.52, top], STAAL);
    zuil(maak, kolom, 0.23, [HAL_Y, HAL_Y + 0.16], POOT);
    maak.kegel(plek(...kolom), [top - 0.5, 0.21], [top - 0.46, 0.095], 14, { kleur: '#ffefdc', soort: 'lichtband' });
  }
  for (const { onder, boven, r } of POTEN) maak.staaf(op(rond(onder, r + 0.6), HAL_Y), op(rond(boven, r - 0.1),
    KEGEL_ONDER + 0.1), 0.42, STAAL);
}
