import type { Omtrek, Treinplan } from '../plan/typen';
import { SCHERMMAAT } from '../scherm/tekenRitscherm';
import type { Bouwer } from './bouwer';

/** Maat van het gedeelde beeld: bovenaan het scherm, daaronder de kaart en de bordjes. */
export const BLAD = { breed: 1024, hoog: SCHERMMAAT.hoog + 512, scherm: SCHERMMAAT.hoog };
const [PAPIER, INKT, BLAUW, GEEL, GROEN, ROOD] = ['#cfccc2', '#20262e', '#123a86', '#e3b21a', '#1c7a4a', '#b3282d'];
const LETTER = '"Atkinson Hyperlegible Next Variable", sans-serif';
const KAART = { x: 0, y: BLAD.scherm, b: 640, h: 512 };
const BORD = 192;

type Stift = CanvasRenderingContext2D;

/** Knooppunten van het Nederlandse spoor, ongeveer op hun plek, en welke op elkaar aansluiten. */
const KNOPEN: Record<string, [number, number]> = {
  Groningen: [0.8, 0.08], Leeuwarden: [0.58, 0.09], Zwolle: [0.68, 0.33], Amsterdam: [0.36, 0.41], Amersfoort: [0.53, 0.48],
  Utrecht: [0.44, 0.54], 'Den Haag': [0.17, 0.55], Rotterdam: [0.22, 0.65], Arnhem: [0.68, 0.59], Breda: [0.32, 0.76],
  Eindhoven: [0.54, 0.8], Maastricht: [0.62, 0.95], Hengelo: [0.88, 0.45],
};
const LIJNEN = [
  'Groningen-Zwolle', 'Leeuwarden-Zwolle', 'Zwolle-Amersfoort', 'Amersfoort-Utrecht', 'Amersfoort-Amsterdam', 'Amersfoort-Hengelo',
  'Amsterdam-Utrecht', 'Amsterdam-Den Haag', 'Den Haag-Rotterdam', 'Utrecht-Rotterdam', 'Utrecht-Den Haag', 'Utrecht-Arnhem',
  'Rotterdam-Breda', 'Breda-Eindhoven', 'Utrecht-Eindhoven', 'Eindhoven-Maastricht', 'Zwolle-Arnhem',
];

function tekenKaart(stift: Stift) {
  const { x, y, b, h } = KAART;
  stift.fillStyle = INKT;
  stift.fillRect(x, y, b, h);
  stift.fillStyle = PAPIER;
  stift.fillRect(x + 14, y + 14, b - 28, h - 28);
  stift.fillStyle = BLAUW;
  stift.fillRect(x + 14, y + 14, b - 28, 58);
  stift.fillStyle = '#e8e6df';
  stift.textBaseline = 'middle';
  stift.font = `700 34px ${LETTER}`;
  stift.fillText('Spoor in het kort', x + 34, y + 45);
  const plek = (naam: string) => {
    const [u, v] = KNOPEN[naam]!;
    return [x + 20 + u * (b - 60), y + 74 + v * (h - 100)] as const;
  };
  stift.lineWidth = 7;
  stift.lineCap = 'round';
  LIJNEN.forEach((lijn, i) => {
    const [van, naar] = lijn.split('-') as [string, string];
    stift.strokeStyle = [BLAUW, '#a8842a', '#5b6b7d'][i % 3]!;
    stift.beginPath();
    stift.moveTo(...plek(van));
    stift.lineTo(...plek(naar));
    stift.stroke();
  });
  stift.font = `600 19px ${LETTER}`;
  for (const naam of Object.keys(KNOPEN)) {
    const [px, py] = plek(naam);
    stift.fillStyle = INKT;
    stift.beginPath();
    stift.arc(px, py, 9, 0, 7);
    stift.fill();
    stift.fillStyle = PAPIER;
    stift.beginPath();
    stift.arc(px, py, 4.5, 0, 7);
    stift.fill();
    stift.fillStyle = INKT;
    stift.fillText(naam, px + 14, py - 12);
  }
}

/** Eigen pictogrammen, bewust eenvoudig: alleen vormen, geen bestaande bordjes. */
const BORDJES: [achtergrond: string, teken: (stift: Stift) => void][] = [
  // Nooduitgang: raam met een pijl naar buiten.
  [GROEN, (stift) => {
    stift.strokeRect(38, 44, 76, 104);
    stift.fillRect(76, 88, 62, 16);
    stift.beginPath();
    stift.moveTo(130, 66);
    stift.lineTo(166, 96);
    stift.lineTo(130, 126);
    stift.fill();
  }],
  // Pas op je hoofd en je vingers bij de deur: twee deurbladen met pijlen naar elkaar.
  [GEEL, (stift) => {
    stift.strokeRect(34, 34, 50, 124);
    stift.strokeRect(108, 34, 50, 124);
    for (const [punt, weg] of [[92, -1], [100, 1]] as const) {
      stift.beginPath();
      stift.moveTo(punt, 96);
      stift.lineTo(punt + weg * 26, 76);
      stift.lineTo(punt + weg * 26, 116);
      stift.fill();
    }
  }],
  // Niet roken.
  [ROOD, (stift) => {
    stift.fillRect(44, 88, 88, 18);
    stift.fillRect(138, 88, 12, 18);
    stift.beginPath();
    stift.arc(96, 96, 72, 0, 7);
    stift.moveTo(46, 46);
    stift.lineTo(146, 146);
    stift.stroke();
  }],
  // Geef je plaats aan wie hem nodig heeft: iemand op een stoel.
  [BLAUW, (stift) => {
    stift.beginPath();
    stift.arc(84, 48, 17, 0, 7);
    stift.fill();
    stift.fillRect(70, 72, 28, 54);
    stift.fillRect(70, 108, 66, 20);
    stift.fillRect(118, 108, 18, 48);
    stift.fillRect(46, 70, 12, 88);
  }],
];

const bordplek = (nummer: number) => [KAART.b + (nummer % 2) * BORD, BLAD.scherm + Math.floor(nummer / 2) * BORD] as const;

export function tekenPosters(stift: Stift) {
  tekenKaart(stift);
  BORDJES.forEach(([achtergrond, teken], i) => {
    const [x, y] = bordplek(i);
    stift.save();
    stift.translate(x, y);
    stift.fillStyle = achtergrond;
    stift.fillRect(0, 0, BORD, BORD);
    stift.fillStyle = stift.strokeStyle = achtergrond === GEEL ? INKT : '#e8e6df';
    stift.lineWidth = 9;
    stift.strokeRect(9, 9, BORD - 18, BORD - 18);
    teken(stift);
    stift.restore();
  });
}

const uitsnede = (x: number, y: number, b: number, h: number) =>
  [x / BLAD.breed, 1 - (y + h) / BLAD.hoog, (x + b) / BLAD.breed, 1 - y / BLAD.hoog] as const;
const kaartvak = uitsnede(KAART.x, KAART.y, KAART.b, KAART.h);
const bordvak = (nummer: number) => uitsnede(...bordplek(nummer), BORD, BORD);
export const SCHERMVAK = uitsnede(0, 0, SCHERMMAAT.breed, SCHERMMAAT.hoog);

/** Hangt iets op een dwarswand, leesbaar voor wie in de richting `-kant` kijkt. */
function opDwarswand(uit: Bouwer, langs: number, kant: number, opzij: number, hoogte: number, [breed, hoog]: readonly [number, number]) {
  const x = langs + kant * 0.012;
  const [links, rechts] = [opzij + (kant * breed) / 2, opzij - (kant * breed) / 2];
  const [laag, top] = [hoogte - hoog / 2, hoogte + hoog / 2];
  uit.vlak([x, laag, links], [x, laag, rechts], [x, top, rechts], [x, top, links], [1, 1, 1]);
}

/** Kaart en bordjes op de tussenwanden, en bordjes naast de ramen. */
export function bouwPosters(uit: Bouwer, omtrek: Omtrek, plan: Treinplan) {
  for (const { langs, onder, boven, links, rechts, glas, gat, zwevend } of plan.dwarswanden) {
    if (glas || zwevend || boven - onder < 1.8) continue;
    const hoogte = onder + 1.6;
    const breed = omtrek.breedte(langs, hoogte + 0.24);
    /** Hangt er wand achter over de hele breedte? */
    const past = (opzij: number, half: number) =>
      opzij - half > Math.max(links, -breed) && opzij + half < Math.min(rechts, breed) && Math.abs(opzij) - half > (gat?.half ?? 0);
    for (const kant of [-1, 1]) {
      uit.uitsnede = kaartvak;
      if (past(kant * 0.93, 0.25)) opDwarswand(uit, langs, kant, kant * 0.93, hoogte, [0.5, 0.4]);
      for (const [i, nummer] of [2, 3].entries()) {
        uit.uitsnede = bordvak(nummer);
        const opzij = kant * (-0.86 - i * 0.18);
        if (past(opzij, 0.08)) opDwarswand(uit, langs, kant, opzij, hoogte, [0.15, 0.15]);
      }
    }
  }
  plan.ramen.forEach((raam, i) => {
    const volgende = plan.ramen.filter(({ van, onder }) => van > raam.tot && Math.abs(onder - raam.onder) < 0.5)[0];
    const [van, onder] = [raam.tot + 0.14, raam.boven - 0.32];
    const bijDeur = plan.deuren.some((deur) => deur.van < van + 0.4 && deur.tot > van);
    if (i % 3 !== 0 || bijDeur || (volgende && volgende.van - raam.tot < 0.34)) return;
    uit.uitsnede = bordvak(0);
    for (const kant of [-1, 1] as const) {
      if (plan.toiletten.some((wc) => wc.kant === kant && wc.van < van + 0.2 && wc.tot > van)) continue;
      const bij = (langs: number, h: number) => [langs, h, kant * (omtrek.breedte(langs, h) - 0.014)] as const;
      const [a, b] = kant > 0 ? [van, van + 0.12] : [van + 0.12, van];
      uit.vlak(bij(a, onder), bij(b, onder), bij(b, onder + 0.12), bij(a, onder + 0.12), [1, 1, 1]);
    }
  });
  // Bij elke deur: pas op je vingers.
  uit.uitsnede = bordvak(1);
  for (const { van, onder } of plan.deuren) {
    for (const kant of [-1, 1] as const) {
      const bij = (langs: number, h: number) => [langs, h, kant * (omtrek.breedte(langs, h) - 0.014)] as const;
      const [a, b] = kant > 0 ? [van - 0.14, van - 0.03] : [van - 0.03, van - 0.14];
      uit.vlak(bij(a, onder + 1.45), bij(b, onder + 1.45), bij(b, onder + 1.56), bij(a, onder + 1.56), [1, 1, 1]);
    }
  }
}
