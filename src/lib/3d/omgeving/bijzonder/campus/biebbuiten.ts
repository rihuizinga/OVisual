import type { Punt } from '../../../spoor/spoorpad';
import { rondom, type Maaksel, type Verf } from './maaksel';
import { OPRIT, oprithoogte } from './bieb/lopen';
import { cirkel, DEUR } from './bieb/plan';
import { dakhoogte, GRASDAK, KEGEL, TRAP } from './maten';

const BETON: Verf = { kleur: '#a3a5a3' };
const TREDE: Verf = { kleur: '#a0a2a3' };
const STOOTBORD: Verf = { kleur: '#7b7d80' };
const STAAL: Verf = { kleur: '#a9b0a6', gloed: 0.2 };
const RAND: Verf = { kleur: '#c4c7c6' };
const GLAS: Verf = { kleur: '#5d8a8c', soort: 'glas' };

const tussen = (a: Punt, b: Punt, t: number): Punt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** De muren langs de trap zijn van beton, de lange buitenkanten van glas. */
const LANG_M = 20;

/** Schuin grasdak op glazen gevels, met een lichte rand eromheen. */
function dak(maak: Maaksel) {
  // Midden in het gras komt de kegel erdoor; daar is het open naar de hal.
  maak.dek(GRASDAK, dakhoogte, { kleur: '#5f7f33', soort: 'gras' }, [cirkel(13.2, 40)]);
  maak.dek(OPRIT, oprithoogte, { kleur: '#5f7f33', soort: 'gras' });
  for (const [a, b] of rondom(GRASDAK)) {
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ya, yb] = [dakhoogte(a), dakhoogte(b)];
    const glas = lang > LANG_M && ![a, b].some((hoek) => hoek === GRASDAK[8] || hoek === GRASDAK[11]);
    maak.vlak([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]]], glas ? GLAS : BETON, [lang, Math.max(ya, yb)],
      glas ? [1.8, 1.05] : undefined);
    maak.staaf([a[0], ya, a[1]], [b[0], yb, b[1]], 0.55, RAND);
  }
  // Aan de hoge kant ligt een brede lichte strook met ronde lampen erin.
  const [noord, zuid] = [GRASDAK[2]!, GRASDAK[4]!];
  const strook = [noord, GRASDAK[3]!, zuid, [zuid[0] - 5, zuid[1] + 0.7], [noord[0] - 5, noord[1] + 3.4]] as const;
  maak.dek(strook, (p) => dakhoogte(p) + 0.12, RAND);
  for (let i = 0; i < 12; i++) {
    const [x, z] = tussen(noord, zuid, (i + 0.8) / 12.4);
    const y = dakhoogte([x - 2.4, z]) + 0.1;
    maak.kegel([x - 2.4, z], [y, 0.55], [y + 0.35, 0.5], 8, { kleur: '#6f757a', gloed: 0.6 });
  }
}

/** Twee rijen stapstenen over het gras. */
function stapstenen(maak: Maaksel) {
  const [x0, z0] = KEGEL.midden;
  const steen = (x: number, z: number, [a, b]: readonly [number, number]) =>
    maak.dek([[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]], (p) => dakhoogte(p) + 0.05, RAND);
  for (let i = 0; i < 44; i++) steen(x0 + 15.5, z0 - 26 + i * 1.2, [0.9, 0.3]);
  for (let i = 0; i < 46; i++) steen(x0 - 30 + i * 1.2, z0 + 19 - i * 0.2, [0.3, 0.9]);
}

/** Betonnen kegel met een open stalen punt, en een ring van glas waar hij door het gras komt. */
function kegel(maak: Maaksel) {
  const { midden, onder, boven, rand, top } = KEGEL;
  const [x, z] = midden;
  maak.kegel(midden, [8, onder], [rand, boven], 40, { kleur: '#c3c6c6', gloed: 0.3 });
  maak.kegel(midden, [rand, boven], [rand, boven - 0.7], 40, RAND);
  maak.kegel(midden, [rand, boven - 0.7], [rand - 0.8, 0], 24, { kleur: '#5b5f63', gloed: 0.3 });
  const delen = 28;
  const op = (i: number, r: number) => {
    const h = (i / delen) * 2 * Math.PI;
    const p: Punt = [x + Math.sin(h) * r, z + Math.cos(h) * r];
    return [p[0], dakhoogte(p) + 0.08, p[1]] as const;
  };
  for (let i = 0; i < delen; i++) {
    maak.vlak([op(i, onder - 1.4), op(i, onder + 1.5), op(i + 1, onder + 1.5), op(i + 1, onder - 1.4)], { kleur: '#39474c', gloed: 0.5 });
    const [a, b] = [op(i, onder + 1.7), op(i + 1, onder + 1.7)];
    maak.staaf([a[0], a[1] + 1, a[2]], [b[0], b[1] + 1, b[2]], 0.06, STAAL);
    maak.staaf(a, [a[0], a[1] + 1, a[2]], 0.05, STAAL);
  }
  const poten = Array.from({ length: 6 }, (_, i) => (i / 6) * 2 * Math.PI);
  const poot = (h: number, y: number) => {
    const r = (boven - 0.4) * (1 - (y - rand) / (top - rand));
    return [x + Math.sin(h) * r, y, z + Math.cos(h) * r] as const;
  };
  const ring = rand + (top - rand) * 0.45;
  poten.forEach((h, i) => {
    maak.staaf(poot(h, rand), [x, top, z], 0.34, STAAL);
    maak.staaf(poot(h, ring), poot(poten[(i + 1) % 6]!, ring), 0.16, STAAL);
    maak.staaf(poot(h, ring), [x, ring, z], 0.1, STAAL);
  });
  maak.staaf([x, rand - 0.5, z], [x, top, z], 0.6, STAAL);
}

/** Brede grijze trap naar de ingang, tussen de twee punten van het dak. */
function trap(maak: Maaksel) {
  const { onder: [l0, r0], deur: [l1, r1], treden, hoog, deel } = TRAP;
  const lijn = (t: number) => [tussen(l0, l1, t), tussen(r0, r1, t)] as const;
  const vlak = (t0: number, t1: number, y: number) => {
    const [[a, b], [c, d]] = [lijn(t0), lijn(t1)];
    maak.dek([a, b, d, c], () => y, TREDE);
  };
  for (let i = 0; i < treden; i++) {
    const [t, y] = [(i / treden) * deel, ((i + 1) / treden) * hoog];
    const [l, r] = lijn(t);
    maak.muur(l, r, [y - hoog / treden, y], STOOTBORD);
    vlak(t, ((i + 1) / treden) * deel, y);
  }
  vlak(deel, 1, hoog);
  // Echt zijn het draaideuren. Hier staat het midden open, zodat je zo naar binnen loopt.
  for (const [van, tot] of [[0, DEUR[0]], [DEUR[1], 1]] as const) {
    maak.muur(tussen(l1, r1, van), tussen(l1, r1, tot), [hoog, hoog + 3.2], { kleur: '#3c4448', soort: 'glas', gloed: 0.5 }, [1.6, 3.2]);
  }
  maak.muur(l1, r1, [hoog + 3.2, dakhoogte(l1)], BETON);
  // Een hek langs de rand van het gras.
  for (const [a, b] of [[l0, l1], [r0, r1]] as const) {
    for (let i = 0; i < 20; i++) {
      const [p, q] = [tussen(a, b, i / 20), tussen(a, b, (i + 1) / 20)];
      const [yp, yq] = [dakhoogte(p) + 0.2, dakhoogte(q) + 0.2];
      maak.staaf([p[0], yp + 0.9, p[1]], [q[0], yq + 0.9, q[1]], 0.07, STAAL);
      maak.staaf([p[0], yp, p[1]], [p[0], yp + 0.9, p[1]], 0.05, STAAL);
    }
  }
}

export function bouwBieb(maak: Maaksel) {
  dak(maak);
  stapstenen(maak);
  kegel(maak);
  trap(maak);
}
