import { buis, doos, stang, zacht, type Verf, type Vorm } from '../station/basis/vormen';
import type { Bouw } from './bouw';

export const WIT = '#f3eee2';
export const PLINT = '#8f9195';
export const STAAL = '#2b3138';
export const KOZIJN = '#f4efe3';
/** Zo hoog is een verdieping van binnen. */
export const HOOG = 3.4;

export interface Deur {
  /** Hart van de deur, op de as waarlangs de muur loopt. */
  op: number;
  breed?: number;
  kleur?: string;
  /** Een dichte deur is alleen te zien. */
  dicht?: boolean;
  naam?: string;
}
interface Muur { kleur?: string; hoog?: number; dik?: number; deuren?: readonly Deur[]; glas?: boolean; plint?: boolean }

/** Geef een losse kleur een stof; wat al een stof heeft, blijft zoals het is. */
export const stof = (naam: string, kleur: string) => (kleur.startsWith('#') ? naam + kleur : kleur);

const GREEP: Verf = { kleur: '#a9aeb2', ruw: 0.28, metaal: 0.85 };

/** Deurkruk, scharnieren en een smal raam in een dichte deur. De vorm kijkt naar twee kanten. */
function beslag(breed: number): Vorm[] {
  return [-1, 1].flatMap((kant) => [
    buis(0.026, 0.016, [0, 0, 0], GREEP, 14).rotateX(Math.PI / 2).translate(breed / 2 - 0.14, 1.06, kant * 0.045 - 0.008),
    stang([breed / 2 - 0.14, 1.06, kant * 0.045], [breed / 2 - 0.14, 1.06, kant * 0.085], 0.01, GREEP, 6),
    stang([breed / 2 - 0.14, 1.06, kant * 0.085], [breed / 2 - 0.27, 1.06, kant * 0.085], 0.01, GREEP, 8),
    doos([breed - 0.16, 0.24, 0.004], [0, 0.04, kant * 0.037], GREEP),
    doos([0.16, 1.1, 0.006], [-breed / 2 + 0.3, 0.95, kant * 0.036], { kleur: '#3d4c52', ruw: 0.12 }),
    zacht([0.2, 1.14, 0.004], [-breed / 2 + 0.3, 0.93, kant * 0.0355], { kleur: '#d8d3c4', ruw: 0.5 }, 0.001),
  ]);
}

/** Een stuk muur van a tot b. `vast` ligt dwars op de as. */
type Stuk = (a: number, b: number, y: number, h: number, dik: number, kleur: string, vast: boolean, opzij?: number) => void;

type Zet = (naam: string, maak: () => Vorm[], op: number, opzij: number, draai: number) => void;

function deurblad(stuk: Stuk, zet: Zet, bord: (op: number, y: number, tekst: string) => void, deur: Deur, hoog: number) {
  const { op, breed = 1.3, kleur = '#2c2b69', dicht, naam } = deur;
  const [a, b] = [op - breed / 2, op + breed / 2];
  for (const rand of [a, b]) stuk(rand - 0.045, rand + 0.045, 1.2, 2.4, 0.22, kleur, !dicht);
  stuk(a, b, 2.4, 0.09, 0.22, kleur, false);
  stuk(a, b, 0.006, 0.012, 0.2, '#6d7073', false);
  if (dicht) {
    stuk(a + 0.05, b - 0.05, 1.18, 2.34, 0.19, kleur, false);
    zet('beslag' + breed, () => beslag(breed).map((deel) => deel.scale(1, 1, 2.7)), op, 0, 0);
  } else {
    if (hoog > 2.6) stuk(a, b, 2.95, 0.94, 0.06, 'glas', false);
    // De open deur staat tegen de muur, aan beide kanten één als hij breed is.
    for (const kant of breed > 1.7 ? [-1, 1] : [-1]) {
      const blad = breed > 1.7 ? breed / 2 : breed;
      zet(['blad', blad, kleur].join(), () => [zacht([blad - 0.1, 2.32, 0.042], [0, 0.02, 0], { kleur, ruw: 0.4 }, 0.008), ...beslag(blad)],
        op + kant * (breed / 2 + blad / 2 + 0.04), 0.15, kant < 0 ? 0 : Math.PI);
    }
  }
  if (naam) bord(op, 2.72, naam);
}

/** Muur langs x of z, met deuropeningen. Binnen in het gebouw heeft hij een grijze onderkant, net als in de school. */
export function muur(b: Bouw, x1: number, z1: number, x2: number, z2: number, opzet: Muur = {}) {
  const { kleur = WIT, hoog = HOOG, dik = 0.16, deuren = [], glas = false, plint = true } = opzet;
  const langsX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
  const [van, tot] = langsX ? [Math.min(x1, x2), Math.max(x1, x2)] : [Math.min(z1, z2), Math.max(z1, z2)];
  const stuk: Stuk = (a, e, y, h, d, verf, vast, opzij = 0) => langsX
    ? b.blok((a + e) / 2, y, z1 + opzij, e - a, h, d, verf, vast)
    : b.blok(x1 + opzij, y, (a + e) / 2, d, h, e - a, verf, vast);
  const bord = (op: number, y: number, tekst: string) => {
    for (const kant of [-1, 1]) {
      const breed = Math.min(2, 0.4 + tekst.length * 0.11);
      if (langsX) b.tekst(op, y, z1 + kant * 0.14, breed, 0.24, tekst, '#ffffff', '#0a6b77', kant > 0 ? 0 : Math.PI);
      else b.tekst(x1 + kant * 0.14, y, op, breed, 0.24, tekst, '#ffffff', '#0a6b77', kant * Math.PI / 2);
    }
  };
  const zet: Zet = (naam, maak, op, opzij, draai) => langsX
    ? b.vorm(naam, maak, op, 0, z1 + opzij, draai) : b.vorm(naam, maak, x1 + opzij, 0, op, Math.PI / 2 + draai);
  const verf = stof('stuc', kleur);
  const vlak = (a: number, e: number) => {
    if (e - a < 0.05) return;
    if (!glas) {
      stuk(a, e, hoog / 2, hoog, dik, verf, true);
      if (plint) {
        stuk(a, e, 0.55, 1.1, dik + 0.01, 'stuc' + PLINT, false);
        stuk(a, e, 0.045, 0.09, dik + 0.035, '#4b4e52', false);
      }
      return;
    }
    stuk(a, e, hoog / 2, hoog, 0.05, 'glas', true);
    for (const y of [0.1, 2.45, hoog - 0.08]) stuk(a, e, y, 0.12, 0.12, kleur, false);
    const vakken = Math.max(1, Math.round((e - a) / 1.5));
    for (let i = 0; i <= vakken; i++) {
      const op = a + (e - a) * i / vakken;
      stuk(op - 0.05, op + 0.05, hoog / 2, hoog, 0.14, kleur, false);
    }
  };
  let begin = van;
  for (const deur of [...deuren].filter(({ dicht }) => !dicht).sort((p, q) => p.op - q.op)) {
    const half = (deur.breed ?? 1.3) / 2;
    vlak(begin, deur.op - half);
    stuk(deur.op - half, deur.op + half, (hoog + 2.48) / 2, hoog - 2.48, dik * 0.9, glas ? 'glas' : verf, false);
    begin = deur.op + half;
  }
  vlak(begin, tot);
  for (const deur of deuren) deurblad(stuk, zet, bord, deur, hoog);
}

/** Ledpaneel van zestig centimeter in het systeemplafond, met een dunne aluminium rand. */
const paneel = (): Vorm[] => [
  doos([0.6, 0.02, 0.6], [0, -0.012, 0], { kleur: '#c9cccd', ruw: 0.4, metaal: 0.5 }), doos([0.55, 0.008, 0.55], [0, -0.018, 0],
    { kleur: '#fff4e0', ruw: 0.6, gloed: 0.85 }),
];

/** Vloer met plafond en lampen. Zonder `plafond` blijft de ruimte naar boven open. `hoog` is dan hoe ver het binnen is. */
export function vloer(b: Bouw, x1: number, z1: number, x2: number, z2: number, kleur: string, plafond = HOOG, hoog = plafond) {
  const [x, z, w, d] = [(x1 + x2) / 2, (z1 + z2) / 2, Math.abs(x2 - x1), Math.abs(z2 - z1)];
  b.blok(x, -0.02, z, w, 0.04, d, stof('lino', kleur));
  b.ruimte(x, z, w + 0.02, d + 0.02, hoog);
  if (!plafond) return;
  b.blok(x, plafond + 0.06, z, w, 0.12, d, 'plafond#f4f2ec');
  const [n, m] = [Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(d / 3))];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    b.vorm('paneel', paneel, x - w / 2 + (i + 0.5) * w / n, plafond, z - d / 2 + (j + 0.5) * d / m);
  }
}

interface Gevel { steen?: string; van?: number; lagen?: number; vak?: number; raam?: number; stijl?: string }

/**
 * Buitenmuur met rijen ramen, langs x vanaf het midden van `b`. De voorkant wijst naar +z. De onderste laag houdt je tegen.
 */
export function gevel(b: Bouw, breed: number, opzet: Gevel = {}) {
  const { steen = 'baksteen', van = 0, lagen = 3, vak = 1.6, raam = 1.05, stijl = KOZIJN } = opzet;
  for (let laag = 0; laag < lagen; laag++) {
    const y = van + laag * 3.6;
    b.blok(0, y + 1.8, 0, breed, 3.6, 0.3, stof('beton', steen), y === 0);
    const n = Math.floor((breed - 0.6) / vak);
    for (let i = 0; i < n; i++) b.vorm(['raam', raam, stijl].join(), () => kozijn(raam, stijl), (i - (n - 1) / 2) * vak, y, 0);
  }
}

/** Raam met een diep kozijn, een bovenlicht, een roede en een stenen dorpel. */
function kozijn(raam: number, kleur: string): Vorm[] {
  const lat: Verf = { kleur, ruw: 0.45 };
  const ruit: Verf = { kleur: '#3c4f59', ruw: 0.05, metaal: 0.35 };
  const half = raam / 2;
  const delen = [
    doos([raam, 2.34, 0.01], [0, 0.78, 0.155], ruit), zacht([raam + 0.24, 0.07, 0.2], [0, 0.66, 0.21], { kleur: '#c9c3b4', ruw: 0.9 },
      0.012),
    doos([raam + 0.16, 0.08, 0.1], [0, 3.1, 0.19], lat), doos([raam, 0.06, 0.07], [0, 2.3, 0.18], lat), doos([raam, 0.05, 0.08], [0,
      0.73, 0.185], lat),
  ];
  for (const kant of [-1, 1]) {
    delen.push(doos([0.08, 2.45, 0.1], [kant * (half + 0.02), 0.73, 0.19], lat), doos([0.045, 1.5, 0.05], [kant * (half - 0.06), 0.78,
      0.18], lat));
  }
  if (raam > 1.2) delen.push(doos([0.06, 2.34, 0.06], [0, 0.78, 0.18], lat));
  return delen;
}

/** Zadeldak langs x, met de nok in het midden. `spits` is de hoogte van de nok. */
export function zadeldak(b: Bouw, y: number, breed: number, diep: number, spits: number, kleur = '#45484d') {
  const schuin = Math.atan2(spits, diep / 2);
  const lang = Math.hypot(spits, diep / 2) + 0.3;
  for (const kant of [-1, 1]) {
    // Een kwartslag gedraaid, want een blok kantelt alleen om zijn eigen z.
    b.blok(0, y + spits / 2, kant * diep / 4, lang, 0.16, breed + 0.5, stof('dakpan', kleur), false, Math.PI / 2, kant * schuin);
  }
  for (const eind of [-1, 1]) for (let i = 0; i < 12; i++) {
    b.blok(eind * (breed / 2 - 0.15), y + (i + 0.5) * spits / 12, 0, 0.3, spits / 12, diep * (1 - (i + 0.5) / 12), 'baksteen');
  }
}
