import type { Punt } from '../../../spoor/spoorpad';
import { DEUR, traplijn } from './bieb/plan';
import type { Maaksel, Plek3, Verf } from './maaksel';
import { TRAP } from './maten';

const ALU: Verf = { kleur: '#818e90', soort: 'metaal' };
const KOZIJN: Verf = { kleur: '#282e32' };
const RUIT: Verf = { kleur: '#16252a', soort: 'rookglas', gloed: 0.45 };
const LAMP: Verf = { kleur: '#ffe6ba', gloed: 1 };
const STEEN: Verf = { kleur: '#81796e', soort: 'graniet' };
const NEUS: Verf = { kleur: '#b8b2a5', soort: 'graniet' };
const { hoog, treden, deel } = TRAP;
const meng = (a: Punt, b: Punt, t: number): Punt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const op = ([x, z]: Punt, y: number): Plek3 => [x, y, z];
const afstand = (a: Punt, b: Punt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Van links naar rechts over het bordes, met de deur op diepte 1. */
const punt = (t: number, diepte = 1) => meng(...traplijn(diepte), t);
const bij = (t: number, y: number, diepte = 1) => op(punt(t, diepte), hoog + y);

function bestrating(maak: Maaksel, van: number, tot: number, y: number, verf: Verf) {
  const [[a, b], [c, d]] = [traplijn(van), traplijn(tot)];
  const lengte = (afstand(a, c) + afstand(b, d)) / 2;
  const breed = (afstand(a, b) + afstand(c, d)) / 2;
  maak.vlak([op(a, y), op(b, y), op(d, y), op(c, y)], verf, [breed, lengte], [1.32, 0.68]);
}

/** Donker stootbord, afgesleten voorrand en een bordes van kleinere platen. */
export function bouwTrap(maak: Maaksel) {
  const stap = deel / treden;
  for (let i = 0; i < treden; i++) {
    const t = i * stap;
    const y = ((i + 1) * hoog) / treden;
    const [a, b] = traplijn(t);
    maak.muur(a, b, [y - hoog / treden, y - 0.036], { kleur: '#544f49', soort: 'graniet' }, [1.32, 1]);
    maak.muur(a, b, [y - 0.036, y], NEUS, [1.32, 1]);
    bestrating(maak, t, t + 0.0016, y, NEUS);
    bestrating(maak, t + 0.0016, t + stap, y, STEEN);
  }
  bestrating(maak, deel, 1, hoog, { kleur: '#948b7d', soort: 'graniet' });
}

/** Donkere dagkanten, een glasstrook boven de vrije doorgang en smalle metalen stijlen. */
function pui(maak: Maaksel) {
  for (const [van, tot] of [[0, DEUR[0]], [DEUR[1], 1]] as const) {
    maak.muur(punt(van), punt(tot), [hoog, hoog + 2.64], RUIT, [0.94, 2.64]);
    maak.muur(punt(van, 0.999), punt(tot, 0.999), [hoog, hoog + 0.18], ALU);
    for (const t of [van, (van + tot) / 2, tot]) {
      maak.staaf(bij(t, 0, 0.999), bij(t, 3.26, 0.999), 0.085, KOZIJN);
    }
    for (let i = 0; i < 8; i++) {
      const t = van + (i + 0.5) * (tot - van) / 8;
      maak.staaf(bij(t, 1.32, 0.998), bij(t, 1.36, 0.998), 0.049, { kleur: '#d8e1de' });
    }
  }
  maak.muur(punt(0), punt(1), [hoog + 2.64, hoog + 3.26], RUIT, [0.92, 0.62]);
  maak.staaf(bij(0, 2.64), bij(1, 2.64), 0.12, KOZIJN);
  maak.staaf(bij(0.35, 2.57), bij(0.65, 2.57), 0.035, LAMP);
  maak.dek([punt(0.22, 0.965), punt(0.78, 0.965), punt(0.78), punt(0.22)], () => hoog + 0.012, KOZIJN);
}

export function bouwPortaal(maak: Maaksel) {
  pui(maak);
  const voor = 0.958;
  const [a, b] = traplijn(voor);
  const [c, d] = TRAP.deur;
  maak.dek([a, b, d, c], () => hoog + 3.22, KOZIJN);
  maak.dek([a, b, d, c], () => hoog + 3.46, ALU);
  maak.muur(a, b, [hoog + 3.22, hoog + 3.46], ALU, [1.15, 0.24]);
  for (const [p, q] of [[a, c], [b, d]] as const) {
    maak.muur(p, q, [hoog, hoog + 3.46], KOZIJN);
  }
  for (const t of [0.17, 0.39, 0.61, 0.83]) {
    maak.staaf(bij(t - 0.04, 3.19, 0.975), bij(t + 0.04, 3.19, 0.975), 0.044, LAMP);
  }
  // Het paarse vaandel links, met een witte vink en een lichte onderrand.
  const vlag = (t: number, y: number) => bij(t, y, voor - 0.002);
  maak.muur(punt(0.036, voor), punt(0.157, voor), [hoog + 0.52, hoog + 3.22], { kleur: '#514783', gloed: 0.32 });
  maak.staaf(vlag(0.058, 2.29), vlag(0.088, 2.08), 0.065, LAMP);
  maak.staaf(vlag(0.088, 2.08), vlag(0.139, 2.72), 0.065, LAMP);
  maak.muur(punt(0.036, voor - 0.001), punt(0.157, voor - 0.001), [hoog + 0.52, hoog + 1.13], { kleur: '#e5e2dc' });
}
