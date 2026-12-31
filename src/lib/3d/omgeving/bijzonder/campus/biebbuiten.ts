import type { Punt } from '../../../spoor/spoorpad';
import { rondom, type Maaksel, type Verf } from './maaksel';
import { OPRIT, oprithoogte } from './bieb/lopen';
import { bouwPortaal, bouwTrap } from './entree';
import { cirkel, plek } from './bieb/plan';
import { dakhoogte, GRASDAK, KEGEL, TRAP } from './maten';

const BETON: Verf = { kleur: '#c9b9a2', soort: 'kalksteen' };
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
  const nisrand = GRASDAK.slice(8);
  maak.dek(nisrand, dakhoogte, { kleur: '#747e7b', soort: 'metaal' });
  const [links, rechts] = TRAP.deur;
  const y = TRAP.hoog + 3.46;
  maak.vlak([[links[0], y, links[1]], [rechts[0], y, rechts[1]],
    [rechts[0], dakhoogte(rechts), rechts[1]], [links[0], dakhoogte(links), links[1]]],
  { kleur: '#7b8886', soort: 'metaal' }, [6.94, 1], [1.15, 1]);
  maak.staaf([links[0], dakhoogte(links), links[1]], [rechts[0], dakhoogte(rechts), rechts[1]], 0.1, STAAL);
  maak.dek(OPRIT, oprithoogte, { kleur: '#5f7f33', soort: 'gras' });
  for (const [a, b] of rondom(GRASDAK)) {
    // Laat de lage kant rechts van de trap over de hele breedte aansluiten op het gras.
    if (OPRIT.includes(a) && OPRIT.includes(b)) continue;
    const lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ya, yb] = [dakhoogte(a), dakhoogte(b)];
    // Drie korte gevelstukken vormen de nis. Alleen de dakrand loopt boven de doorgang door.
    const nis = GRASDAK.indexOf(a) >= 8 && GRASDAK.indexOf(b) >= 8;
    const voet = nis ? TRAP.hoog + 3.2 : 0;
    const glas = lang > LANG_M && ![a, b].some((hoek) => hoek === GRASDAK[8] || hoek === GRASDAK[11]);
    maak.vlak([[a[0], voet, a[1]], [b[0], voet, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]]],
      glas ? GLAS : BETON, [lang, Math.max(ya, yb) - voet],
      glas ? [1.8, 1.05] : [1.44, 0.72], glas ? undefined : [ya - voet, yb - voet]);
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

/** Drie reeksen losse betonplaten. Bij elk kruispunt loopt één rij ononderbroken door. */
function stapstenen(maak: Maaksel) {
  const gelegd: Punt[] = [];
  function pad([u, v]: Punt, [eindU, eindV]: Punt) {
    const lengte = Math.hypot(eindU - u, eindV - v);
    const [du, dv] = [(eindU - u) / lengte, (eindV - v) / lengte];
    const aantal = Math.round(lengte / 1.18);
    const eerder = gelegd.length;
    for (let i = 0; i <= aantal; i++) {
      const t = lengte * i / aantal;
      const hoek = (a: number, b: number) => plek(u + du * (t + a) - dv * b, v + dv * (t + a) + du * b);
      const midden = hoek(0, 0);
      if (gelegd.some(([x, z], j) => j < eerder && Math.hypot(midden[0] - x, midden[1] - z) < 1.79)) continue;
      gelegd.push(midden);
      const rand = [hoek(-0.49, -0.74), hoek(0.49, -0.74), hoek(0.49, 0.74), hoek(-0.49, 0.74)];
      maak.dek(rand, (p) => dakhoogte(p) + 0.035, { kleur: i % 3 ? '#9d9e91' : '#96978b', soort: 'graniet' });
    }
  }
  pad([24, 15.8], [-37, 24.3]);
  pad([19.5, -29], [16.5, 25]);
  pad([-15.25, -1.5], [-28.5, 28]);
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

/** Leuningen boven de stenen wangen van de buitentrap. */
function leuningen(maak: Maaksel) {
  const { onder: [l0, r0], deur: [l1, r1] } = TRAP;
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
  bouwTrap(maak);
  bouwPortaal(maak);
  leuningen(maak);
}
