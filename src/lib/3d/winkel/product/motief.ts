import type { Product } from '@/lib/winkel/producten';
import { bol, meng, strooi, type Stift } from './pen';
import { tekenVerzorging } from './verzorging';

function vrucht(stift: Stift, kleur: string, x: number, y: number, r: number, blad = '#3f8f3a') {
  bol(stift, kleur, x, y, r);
  bol(stift, meng(kleur, 0.45), x - r * 0.35, y - r * 0.35, r * 0.28, r * 0.18, -0.6);
  bol(stift, blad, x + r * 0.3, y - r * 1.02, r * 0.42, r * 0.18, -0.5);
}

function aardbei(stift: Stift, x: number, y: number, r: number) {
  stift.fillStyle = '#d8203c';
  stift.beginPath();
  stift.moveTo(x - r, y - r * 0.5);
  stift.bezierCurveTo(x - r, y - r * 1.2, x + r, y - r * 1.2, x + r, y - r * 0.5);
  stift.bezierCurveTo(x + r, y + r * 0.4, x + r * 0.3, y + r * 1.1, x, y + r * 1.2);
  stift.bezierCurveTo(x - r * 0.3, y + r * 1.1, x - r, y + r * 0.4, x - r, y - r * 0.5);
  stift.fill();
  for (let i = 0; i < 9; i++) {
    bol(stift, '#ffe08a', x + ((i % 3) - 1) * r * 0.5, y - r * 0.4 + Math.floor(i / 3) * r * 0.45, r * 0.07, r * 0.11);
  }
  for (let i = -2; i <= 2; i++) bol(stift, '#3f9a3c', x + i * r * 0.28, y - r * 1.02, r * 0.2, r * 0.36, i * 0.5);
}

function citrus(stift: Stift, kleur: string, x: number, y: number, r: number) {
  bol(stift, kleur, x, y, r);
  bol(stift, '#fff6dc', x, y, r * 0.86);
  for (let i = 0; i < 8; i++) {
    const hoek = (i / 8) * Math.PI * 2;
    bol(stift, kleur, x + Math.cos(hoek) * r * 0.46, y + Math.sin(hoek) * r * 0.46, r * 0.36, r * 0.15, hoek);
  }
}

function golven(stift: Stift, kleur: string, x: number, y: number, r: number) {
  stift.strokeStyle = kleur;
  stift.lineWidth = r * 0.24;
  for (let rij = -1; rij <= 1; rij++) {
    stift.beginPath();
    for (let i = 0; i <= 16; i++) stift.lineTo(x - r * 1.3 + (i / 16) * r * 2.6, y + rij * r * 0.55 + Math.sin(i * 0.8 + rij) * r * 0.18);
    stift.stroke();
  }
}

function bonen(stift: Stift, kleur: string, x: number, y: number, r: number) {
  for (const [dx, dy, hoek] of [[-0.55, 0.2, 0.5], [0.5, 0.25, -0.4], [0, -0.45, 1.2]] as const) {
    bol(stift, kleur, x + dx * r, y + dy * r, r * 0.55, r * 0.38, hoek);
    bol(stift, meng(kleur, 0.35), x + dx * r, y + dy * r, r * 0.48, r * 0.05, hoek);
  }
}

function brokjes(stift: Stift, kleuren: readonly string[], x: number, y: number, r: number, naam: string) {
  const los = strooi(naam);
  for (let i = 0; i < 16; i++) {
    const [hoek, ver] = [los() * 6.3, Math.sqrt(los()) * r];
    bol(stift, kleuren[i % kleuren.length]!, x + Math.cos(hoek) * ver * 1.2, y + Math.sin(hoek) * ver, r * 0.3, r * 0.2, los() * 3);
  }
}

function bliksem(stift: Stift, kleur: string, x: number, y: number, r: number) {
  stift.fillStyle = kleur;
  stift.beginPath();
  for (const [px, py] of [[0.3, -1.2], [-0.6, 0.2], [-0.05, 0.2], [-0.3, 1.2], [0.6, -0.25], [0.05, -0.25]] as const) {
    stift.lineTo(x + px * r, y + py * r);
  }
  stift.fill();
}

/** Klein plaatje dat laat zien wat erin zit. */
export function tekenMotief(stift: Stift, { id, tint }: Product, x: number, y: number, r: number) {
  if (tekenVerzorging(stift, id, [x, y, r], tint[0] === '#ffffff' ? tint[1] : tint[0])) return;
  const soort = id.replace(/^(smoothie|broodje|reep|chips|salade)-/, '');
  if (soort === 'aardbei') return aardbei(stift, x, y, r);
  if (/sinaasappel|sinas|citroen/.test(soort)) return citrus(stift, soort.startsWith('citroen') ? '#f4d21f' : '#f58a1f', x, y, r);
  if (/mango|perzik|ijsthee/.test(soort)) return vrucht(stift, '#f39a2d', x, y, r);
  if (/kwark/.test(soort)) return brokjes(stift, ['#3b4ea8', '#53419a'], x, y, r, id);
  if (/groen|thee|hummus/.test(soort)) {
    for (const hoek of [-0.7, 0, 0.7]) {
      bol(stift, '#3f8f3a', x + Math.sin(hoek) * r * 0.7, y - Math.cos(hoek) * r * 0.3, r * 0.3, r * 0.85, hoek);
    }
    return;
  }
  if (/water/.test(soort)) return golven(stift, tint[1], x, y, r);
  if (/koffie|espresso|cappuccino|latte/.test(soort)) return bonen(stift, '#4a2817', x, y, r);
  if (/energie/.test(soort)) return bliksem(stift, tint[1], x, y, r);
  if (/melk|yoghurt|choco/.test(soort)) {
    // Vlekken van een koe.
    for (const [dx, dy, s] of [[-0.6, -0.2, 0.6], [0.45, 0.35, 0.7], [0.4, -0.7, 0.4]] as const) {
      bol(stift, tint[1], x + dx * r, y + dy * r, r * s, r * s * 0.7, dx);
    }
    return;
  }
  if (/noot|noten|muesli/.test(soort)) return brokjes(stift, ['#b5793f', '#8a5528', '#d9a566'], x, y, r, id);
  if (/winegums/.test(soort)) return brokjes(stift, ['#ee4f4f', '#f7c325', '#52b347', '#f08a24'], x, y, r, id);
  if (/drop/.test(soort)) return brokjes(stift, ['#1d1b20', '#3a3540', '#0f0e12'], x, y, r, id);
  if (/popcorn/.test(soort)) return brokjes(stift, ['#fff8df', '#ffe9a8', '#f7d36a'], x, y, r, id);
  if (/naturel|paprika|chips/.test(soort)) return brokjes(stift, ['#f7cf5a', '#eab93f', '#fbe08a'], x, y, r, id);
  bol(stift, tint[1], x, y, r);
  bol(stift, meng(tint[1], 0.4), x - r * 0.3, y - r * 0.3, r * 0.35);
}
