import { DEUR, GOUD, GRIJZE_STEEN, GROEN_LOOD, LICHTE_STEEN, ROOD, ROOM, RUITJES, WIT } from '../kleuren';
import type { Metselaar } from '../vorm/metselaar';
import type { Gat, Verf } from '../vorm/typen';
import { blok, boog, opPlek, plaat, rechthoek, wand } from '../vorm/vormen';
import { DIEP, GOOT, HALF, LAGEN, LIJSTEN, PILASTER_M, PILASTERS, RAMEN } from './maten';

interface Raam {
  x: number;
  breed: number;
  luik: number;
}

const beide = (rij: readonly number[]) => rij.flatMap((x) => [x, -x]);
const glasVan = (laag: number) => (laag === 0 ? RUITJES : GROEN_LOOD);

const raamgat = ({ x, breed }: Raam, laag: number): Gat => {
  const { y, hoog } = LAGEN[laag]!;
  return { omtrek: rechthoek(x, y, breed, hoog), diep: 0.24, vulling: glasVan(laag) };
};

/** Kruiskozijn: een staande en een liggende balk in het glas, met rode luiken ernaast. */
function kozijn(m: Metselaar, { x, breed, luik }: Raam, laag: number) {
  const { y, hoog } = LAGEN[laag]!;
  const [links, rechts, boven] = [x - breed / 2, x + breed / 2, y + hoog];
  const dwars = y + hoog * 0.62;
  for (const [van, tot] of [[links, links + 0.09], [x - 0.07, x + 0.07], [rechts - 0.09, rechts]] as const) {
    blok(m, [van, y, -0.22], [tot, boven, -0.1], ROOM);
  }
  blok(m, [links, dwars - 0.07, -0.22], [rechts, dwars + 0.07, -0.08], ROOM);
  blok(m, [links - 0.12, y - 0.16, 0], [rechts + 0.12, y, 0.14], LICHTE_STEEN);
  for (const kant of [-1, 1]) {
    const midden = x + kant * (breed / 2 + luik / 2 + 0.03);
    luikje(m, midden, y, luik, hoog);
  }
}

/** Luik met klampen; de randen vangen licht, zodat het geen platte rode vlek is. */
function luikje(m: Metselaar, x: number, y: number, breed: number, hoog: number) {
  blok(m, [x - breed / 2, y, 0.02], [x + breed / 2, y + hoog, 0.07], ROOD);
  for (const deel of [0.04, 0.48, 0.92]) {
    blok(m, [x - breed / 2, y + hoog * deel, 0.07], [x + breed / 2, y + hoog * deel + 0.13, 0.1], ROOD);
  }
}

/** Pilaster van om en om brede en smalle blokken. */
function pilaster(m: Metselaar, x: number, van: number, tot: number, fijn: boolean) {
  const half = PILASTER_M / 2;
  if (!fijn) return blok(m, [x - half, van, 0], [x + half, tot, 0.45], GRIJZE_STEEN);
  const aantal = Math.round((tot - van) / 0.42) | 1;
  const stap = (tot - van) / aantal;
  for (let i = 0; i < aantal; i++) {
    const breed = i % 2 === 0 ? 0 : 0.11;
    blok(m, [x - half + breed, van + i * stap, 0], [x + half - breed, van + (i + 1) * stap, 0.5 - breed], GRIJZE_STEEN);
  }
}

/** Doorlopende lijst van drie banden, die om elke pilaster heen springt. */
function lijst(m: Metselaar, y: number, hoog: number, half: number, pilasters: readonly number[], steen: Verf) {
  const banden = [[0, 0.3, 0.12], [0.3, 0.72, 0.06], [0.72, 1, 0.34]] as const;
  for (const [van, tot, uit] of banden) {
    blok(m, [-half, y + van * hoog, 0], [half, y + tot * hoog, uit], steen);
    for (const x of pilasters) {
      blok(m, [x - 0.68, y + van * hoog, 0], [x + 0.68, y + tot * hoog, uit + 0.46], steen);
    }
  }
}

/** Voorgevel aan de Markt, zonder balkon en topstuk. */
export function bouwVoorgevel(m: Metselaar, fijn: boolean) {
  const ramen = RAMEN.flatMap((raam) => [raam, { ...raam, x: -raam.x }]);
  const deuren: Gat[] = [
    { omtrek: boog(0, 0.95, 1.7, 3.2, false), diep: 0.5, vulling: DEUR },
    { omtrek: boog(0, 5.0, 1.5, 3.4, false), diep: 0.4, vulling: DEUR },
  ];
  wand(m, rechthoek(0, 0, HALF * 2, GOOT), [...deuren, ...ramen.flatMap((raam) => [raamgat(raam, 0), raamgat(raam, 1)])], GRIJZE_STEEN);
  for (const raam of ramen) for (const laag of [0, 1]) {
    if (fijn) kozijn(m, raam, laag);
    else for (const kant of [-1, 1]) {
      const { y, hoog } = LAGEN[laag]!;
      plaat(m, rechthoek(raam.x + kant * (raam.breed + raam.luik) / 2, y, raam.luik, hoog), 0, 0.06, ROOD);
    }
  }
  const zuilen = beide(PILASTERS);
  for (const x of zuilen) {
    blok(m, [x - 0.65, 0, 0], [x + 0.65, 1.0, 0.62], GRIJZE_STEEN);
    pilaster(m, x, 1.0, LIJSTEN[0].y, fijn);
    pilaster(m, x, LIJSTEN[0].y + LIJSTEN[0].hoog, LIJSTEN[1].y, fijn);
  }
  for (const { y, hoog } of LIJSTEN) lijst(m, y, hoog, HALF, zuilen, LICHTE_STEEN);
  blok(m, [-HALF, 0, 0], [-0.85, 0.95, 0.14], GRIJZE_STEEN);
  blok(m, [0.85, 0, 0], [HALF, 0.95, 0.14], GRIJZE_STEEN);
}

/** Zijgevel: eenvoudiger, met dezelfde rode luiken. `rechts` is de kant van de Voldersgracht. */
export function bouwZijgevel(m: Metselaar, rechts: boolean, fijn: boolean) {
  const kant = rechts ? 1 : -1;
  m.in(opPlek(kant * HALF, 0, -DIEP / 2, kant * 90), () => {
    const ramen: Raam[] = [-10.2, -6.9, -3.6, 3.6, 6.9, 10.2].map((x) => ({ x, breed: 1.4, luik: 0.7 }));
    wand(m, rechthoek(0, 0, DIEP, GOOT), ramen.flatMap((raam) => [raamgat(raam, 0), raamgat(raam, 1)]), GRIJZE_STEEN);
    for (const raam of ramen) for (const laag of [0, 1]) {
      if (fijn) kozijn(m, raam, laag);
    }
    for (const { y, hoog } of LIJSTEN) lijst(m, y, hoog, DIEP / 2, [], LICHTE_STEEN);
  });
}

/** Bordes met treden, en het balkon met witte balusters boven de deur. */
export function bouwIngang(m: Metselaar, fijn: boolean) {
  blok(m, [-1.9, 0, 0], [1.9, 0.95, 1.7], LICHTE_STEEN);
  if (!fijn) return;
  for (let trede = 1; trede < 6; trede++) {
    blok(m, [-1.9, 0, 1.7], [1.9, 0.95 - trede * 0.16, 1.7 + trede * 0.3], LICHTE_STEEN);
  }
  for (const kant of [-1, 1]) {
    m.in(opPlek(kant * 1.62, 0.95, 1.35), () => {
      m.rond([[0.26, 0], [0.26, 0.2], [0.18, 0.28], [0.17, 2.8], [0.27, 2.95], [0.27, 3.15]], 10, LICHTE_STEEN);
    });
  }
  blok(m, [-1.95, 4.1, 0], [1.95, 4.5, 1.7], LICHTE_STEEN);
  const rij = (aantal: number, plek: (deel: number) => readonly [number, number]) => {
    for (let i = 0; i < aantal; i++) {
      const [x, z] = plek(i / (aantal - 1));
      m.in(opPlek(x, 4.5, z), () => m.rond([[0.08, 0], [0.05, 0.1], [0.1, 0.32], [0.04, 0.62], [0.08, 0.72]], 6, WIT));
    }
  };
  rij(15, (deel) => [-1.75 + 3.5 * deel, 1.55]);
  for (const kant of [-1, 1]) rij(6, (deel) => [kant * 1.8, 0.2 + 1.1 * deel]);
  blok(m, [-1.95, 5.22, 1.42], [1.95, 5.36, 1.68], WIT);
  for (const kant of [-1, 1]) blok(m, [kant * 1.8 - 0.13, 5.22, 0], [kant * 1.8 + 0.13, 5.36, 1.5], WIT);
  // Vergulde schelp boven de balkondeur.
  m.in(opPlek(0, 8.45, 0.12), () => plaat(m, boog(0, 0, 1.3, 0.75, false, 7), 0, 0.12, GOUD));
}
