import type { Punt } from '../../../../spoor/spoorpad';
import type { Maaksel, Verf } from '../maaksel';
import { BETON, LEUNING, STAAL } from './kegelbinnen';
import { BOEKEN_U, BOEKEN_V, cirkel, HAL, HAL_Y, LICHTRING, plafond, plek, rond } from './plan';
import { blok, hek, op } from './vormen';

const HOUT: Verf = { kleur: '#986846', soort: 'planken' };
const DAGLICHT: Verf = { kleur: '#a9c6d6', soort: 'pui', gloed: 0.6 };
const BLAUW: Verf = { kleur: '#142a75', gloed: 0.55 };
const BOEKEN: Verf = { kleur: '#19357d', soort: 'boeken', gloed: 0.5 };
const KANTOOR: Verf = { kleur: '#93aab4', soort: 'kantoor', gloed: 0.42 };

const mengpunt = (a: Punt, b: Punt, t: number): Punt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Wand van de vloer tot het schuine plafond; `a` en `b` in `u` en `v`. */
function wand(maak: Maaksel, a: Punt, b: Punt, verf: Verf, vak: Punt = [1.8, 1.1], onder = HAL_Y) {
  const [p, q] = [plek(...a), plek(...b)];
  const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const top = Math.max(plafond(p), plafond(q)) - onder;
  maak.vlak([op(p, onder), op(q, onder), op(q, plafond(q)), op(p, plafond(p))], verf, [lang, top], vak);
}

function vloerEnPlafond(maak: Maaksel) {
  const breed = HAL.map(([u, v], i) => plek(i === 1 || i === 2 ? BOEKEN_U + 0.4 : u, v));
  maak.dek(breed, () => HAL_Y, { kleur: '#bc7f4d', soort: 'gietvloer', gloed: 0.36 });
  maak.dek(breed, plafond, { kleur: '#807870', soort: 'plafond', gloed: 0.2 }, [cirkel(LICHTRING, 40)]);
  // Rond de kegel valt er daglicht naar binnen.
  for (let i = 0; i < 40; i++) {
    const rand = (graden: number, r: number, hoger: number) => op(rond(graden, r), plafond(rond(graden, r)) + hoger);
    const [a, b] = [i * 9, (i + 1) * 9];
    maak.vlak([rand(a, LICHTRING, 0), rand(b, LICHTRING, 0), rand(b, 10.4, 0.45), rand(a, 10.4, 0.45)],
      { kleur: '#e4f2ff', soort: 'daklicht', gloed: 0.85 }, [2.2, 2.6], [1.1, 1.3]);
  }
}

/** Vier verdiepingen boeken tegen een blauwe wand, met loopbruggen, een stalen trap en twee liften. */
function boekenwand(maak: Maaksel) {
  const [van, tot] = BOEKEN_V;
  const LIFT = [3.6, 6.4] as const;
  const [LAAG_M, BRUG_U] = [2.45, 16.1];
  for (let laag = 0; laag < 4; laag++) {
    const y = HAL_Y + laag * LAAG_M;
    for (const [a, b] of [[van, LIFT[0]], [LIFT[1], tot]] as const) {
      const [p, q] = [plek(BOEKEN_U, a), plek(BOEKEN_U, b)];
      maak.muur(p, q, [y, y + 2.1], BOEKEN, [0.9, 0.35]);
      const licht = (v: number) => op(plek(BOEKEN_U - 0.11, v), y + 2.14);
      maak.staaf(licht(a), licht(b), 0.034, { kleur: '#ffefce', soort: 'lichtband' });
      maak.muur(p, q, [y + 2.1, y + LAAG_M], BLAUW);
    }
    if (laag === 0) continue;
    const brug = [plek(BRUG_U, van), plek(BOEKEN_U, van), plek(BOEKEN_U, tot), plek(BRUG_U, tot)];
    for (const h of [0, -0.12]) maak.dek(brug, () => y + h, STAAL);
    const palen = Array.from({ length: 23 }, (_, i) => plek(BRUG_U, van + ((tot - van) * i) / 22));
    hek(maak, palen, () => y, STAAL, STAAL);
    maak.muur(palen[0]!, palen[22]!, [y - 0.14, y + 0.04], STAAL);
    schuineTrap(maak, [BRUG_U - 0.6, laag % 2 ? -14 : 14], [0, laag % 2 ? -1 : 1], [y - LAAG_M, y], 0.5);
  }
  wand(maak, [BOEKEN_U + 0.02, van - 4], [BOEKEN_U + 0.02, 26], BLAUW);
  blok(maak, [17.2, 5], [0.45, 1.5], [HAL_Y, HAL_Y + 2.45], BLAUW);
  for (const v of [4.3, 5.7]) maak.muur(plek(16.72, v - 0.5), plek(16.72, v + 0.5), [HAL_Y, HAL_Y + 2.1], { kleur: '#c4cbd0', gloed: 0.4 });
}

/** Rechte stalen trap langs een wand. Je kijkt ernaar; naar de kantoren ga je niet. */
export function schuineTrap(maak: Maaksel, [u, v]: Punt, [du, dv]: Punt, [laag, hoog]: readonly [number, number], half = 0.65) {
  const [aantal, diep] = [Math.round((hoog - laag) / 0.19), 0.27];
  const punt = (i: number, opzij: number) => plek(u + du * diep * i - dv * opzij, v + dv * diep * i + du * opzij);
  for (let i = 0; i < aantal; i++) {
    const y = laag + ((i + 1) * (hoog - laag)) / aantal;
    maak.dek([punt(i, -half), punt(i + 1.1, -half), punt(i + 1.1, half), punt(i, half)], () => y, { kleur: '#8b8a83', gloed: 0.3 });
  }
  for (const kant of [-half, half]) {
    maak.staaf(op(punt(0, kant), laag), op(punt(aantal, kant), hoog - 0.1), 0.2, { kleur: '#565e66', gloed: 0.3 });
    hek(maak, [0, 0.25, 0.5, 0.75, 1].map((t) => punt(t * aantal, kant)), (i) => laag + ((hoog - laag) * i) / 4, LEUNING, STAAL);
  }
}

/** Drie lagen kantoren achter glas in het zuiden, met betonnen galerijen. */
function kantoren(maak: Maaksel) {
  const [a, b]: [Punt, Punt] = [[-17.9, 27.7], [BOEKEN_U, 24.77]];
  wand(maak, a, b, KANTOOR, [2.4, 3.43]);
  for (const [laag, van] of [[1, 0.02], [2, 0.42]] as const) {
    const y = HAL_Y + laag * 3.43;
    const [p, q] = [mengpunt(a, b, van), b];
    const rand = [plek(p[0], p[1] - 1.3), plek(q[0], q[1] - 1.3)] as const;
    maak.dek([rand[0], rand[1], plek(...q), plek(...p)], () => y, BETON);
    maak.dek([rand[0], rand[1], plek(...q), plek(...p)], () => y - 0.35, BETON);
    maak.muur(rand[0], rand[1], [y - 0.35, y], BETON);
    hek(maak, Array.from({ length: 13 }, (_, i) => mengpunt(rand[0], rand[1], i / 12)), () => y, LEUNING, STAAL);
  }
  schuineTrap(maak, [-15.5, 25.4], [0.997, -0.08], [HAL_Y, HAL_Y + 3.43]);
}

export function bouwZaal(maak: Maaksel) {
  vloerEnPlafond(maak);
  boekenwand(maak);
  kantoren(maak);
  const [noordwest, noordoost, , , zuid, zuidwest, portaalZ, deurZ, deurN, portaalN] = HAL;
  wand(maak, noordwest, [BOEKEN_U, noordoost[1] - 0.95], DAGLICHT);
  wand(maak, [-17.9, 27.7], zuid, HOUT);
  wand(maak, zuid, zuidwest, DAGLICHT);
  wand(maak, zuidwest, portaalZ, HOUT);
  wand(maak, portaalN, noordwest, HOUT);
  wand(maak, portaalZ, deurZ, BETON);
  wand(maak, deurN, portaalN, BETON);
}
