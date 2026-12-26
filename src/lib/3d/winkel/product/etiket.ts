import type { Vorm } from '@/lib/winkel/producten';
import { schrijf } from '../vorm/vel';
import { tekenBrood, tekenDriehoek, tekenFruit } from './eten';
import { tekenMotief } from './motief';
import { bol, leesbaar, meng, rondeSchaduw, vak, verloop, type Doek, type Stift } from './pen';
import { tekenDrukwerk } from './drukwerk';
import type { Product } from '@/lib/winkel/producten';
import { isRond } from './vormen';

function fles(doek: Doek) {
  const { stift, b, h, product: { tint: [inhoud, etiket], naam, merk } } = doek;
  vak(stift, verloop(stift, [0, 0, 0, h], meng(inhoud, 0.25), inhoud, meng(inhoud, -0.18)), 0, 0, b, h);
  // Boven de vloeistof is het plastic leeg.
  vak(stift, meng(inhoud, 0.55), 0, h * 0.1, b, h * 0.08);
  vak(stift, meng(etiket, etiket === '#ffffff' ? -0.12 : 0), 0, 0, b, h * 0.105);
  const [y, hoog] = [h * 0.36, h * 0.42];
  vak(stift, etiket, 0, y, b, hoog);
  vak(stift, meng(etiket, -0.25), 0, y, b, hoog * 0.03);
  vak(stift, meng(etiket, -0.25), 0, y + hoog * 0.97, b, hoog * 0.03);
  const letters = leesbaar(etiket);
  schrijf(stift, merk, [b * 0.14, y + hoog * 0.07, b * 0.72, hoog * 0.3], { kleur: letters, dikte: 800 });
  tekenMotief(stift, doek.product, b * 0.5, y + hoog * 0.56, Math.min(b * 0.14, hoog * 0.15));
  schrijf(stift, naam, [b * 0.16, y + hoog * 0.76, b * 0.68, hoog * 0.16], { kleur: letters, dikte: 600 });
  rondeSchaduw(doek, 0.32);
}

function blik(doek: Doek) {
  const { stift, b, h, product: { tint: [vlak, accent], naam, merk } } = doek;
  vak(stift, verloop(stift, [0, 0, b, 0], '#8d939b', '#eef1f4', '#9aa1a9'), 0, 0, b, h);
  vak(stift, verloop(stift, [0, h * 0.06, 0, h * 0.94], meng(vlak, 0.12), vlak, meng(vlak, -0.3)), 0, h * 0.065, b, h * 0.87);
  stift.fillStyle = accent;
  stift.beginPath();
  stift.moveTo(0, h * 0.62);
  stift.bezierCurveTo(b * 0.35, h * 0.5, b * 0.6, h * 0.82, b, h * 0.64);
  stift.lineTo(b, h * 0.74);
  stift.bezierCurveTo(b * 0.6, h * 0.92, b * 0.35, h * 0.6, 0, h * 0.74);
  stift.fill();
  schrijf(stift, merk, [b * 0.14, h * 0.17, b * 0.72, h * 0.24], { kleur: accent, dikte: 800, regels: merk.includes(' ') ? 2 : 1 });
  tekenMotief(stift, doek.product, b * 0.5, h * 0.53, b * 0.1);
  schrijf(stift, naam, [b * 0.2, h * 0.79, b * 0.6, h * 0.1], { kleur: leesbaar(vlak), dikte: 600 });
  rondeSchaduw(doek, 0.35);
}

function beker(doek: Doek) {
  const { stift, b, h, product } = doek;
  const { tint: [inhoud, etiket], naam, merk, schap } = product;
  const heet = schap === 'heet';
  const papier = heet ? etiket : product.id === 'mok' ? inhoud : meng(inhoud, 0.1);
  vak(stift, papier, 0, 0, b, h);
  if (heet) vak(stift, '#c69b6d', 0, h * 0.42, b, h * 0.34);
  else vak(stift, etiket, 0, h * 0.34, b, h * 0.5);
  vak(stift, product.id === 'mok' ? papier : heet ? '#26221f' : '#f7f7f4', 0, 0, b, h * 0.13);
  const [y, hoog] = heet ? [h * 0.44, h * 0.3] : [h * 0.36, h * 0.46];
  const letters = heet ? '#3a2317' : leesbaar(etiket);
  schrijf(stift, merk, [b * 0.18, y + hoog * 0.05, b * 0.64, hoog * 0.4], { kleur: letters, dikte: 800 });
  schrijf(stift, naam, [b * 0.18, y + hoog * 0.68, b * 0.64, hoog * 0.26], { kleur: letters, dikte: 600 });
  if (!heet) tekenMotief(stift, product, b * 0.5, h * 0.235, h * 0.07);
  rondeSchaduw(doek, 0.25);
}

function bak(doek: Doek) {
  const { stift, b, h, product } = doek;
  const { tint: [inhoud, etiket], naam, merk } = product;
  vak(stift, meng(inhoud, -0.1), 0, 0, b, h);
  const kleuren = [inhoud, '#6aa84f', meng(inhoud, 0.35), '#d9483b', '#f3e3b0'];
  for (let i = 0; i < 90; i++) bol(stift, kleuren[i % 5]!, ((i * 37) % 100) * b * 0.01, ((i * 61) % 100) * h * 0.01, h * 0.12, h * 0.07, i);
  vak(stift, 'rgba(255,255,255,0.75)', 0, 0, b, h * 0.2);
  vak(stift, etiket, b * 0.18, h * 0.12, b * 0.64, h * 0.66, h * 0.06);
  schrijf(stift, merk, [b * 0.22, h * 0.17, b * 0.56, h * 0.28], { kleur: leesbaar(etiket), dikte: 800 });
  schrijf(stift, naam, [b * 0.22, h * 0.48, b * 0.56, h * 0.24], { kleur: leesbaar(etiket), dikte: 600 });
  rondeSchaduw(doek, 0.3);
}

function zak(doek: Doek) {
  const { stift, b, h, product } = doek;
  const { tint: [inhoud, vlak], naam, merk } = product;
  vak(stift, verloop(stift, [0, 0, b, h], meng(vlak, 0.15), vlak, meng(vlak, -0.25)), 0, 0, b, h);
  bol(stift, meng(inhoud, 0.15), b * 0.5, h * 0.66, b * 0.37, h * 0.2);
  bol(stift, leesbaar(vlak) === '#ffffff' ? meng(vlak, -0.35) : meng(vlak, 0.5), b * 0.5, h * 0.66, b * 0.33, h * 0.175);
  tekenMotief(stift, product, b * 0.5, h * 0.66, Math.min(b * 0.22, h * 0.14));
  schrijf(stift, merk, [b * 0.1, h * 0.13, b * 0.8, h * 0.2], { kleur: leesbaar(vlak), dikte: 800 });
  schrijf(stift, naam, [b * 0.14, h * 0.34, b * 0.72, h * 0.09], { kleur: leesbaar(vlak), dikte: 600 });
  // Naden boven en onder, en glans van folie.
  for (const y of [0, h * 0.95]) for (let x = 0; x < b; x += 0.5) vak(stift, 'rgba(255,255,255,0.28)', x, y, 0.2, h * 0.05);
  stift.fillStyle = 'rgba(255,255,255,0.2)';
  for (const [x, w] of [[0.1, 0.07], [0.82, 0.05]] as const) {
    stift.beginPath();
    stift.moveTo(b * x, h * 0.08);
    stift.quadraticCurveTo(b * (x + w * 2), h * 0.5, b * x, h * 0.92);
    stift.quadraticCurveTo(b * (x + w * 0.7), h * 0.5, b * x, h * 0.08);
    stift.fill();
  }
}

const TEKENING: Record<Vorm, (doek: Doek) => void> = {
  fles, blik, beker, bak, zak, driehoek: tekenDriehoek, doos: tekenDrukwerk, bol: tekenFruit, banaan: tekenFruit,
  broodje: tekenBrood, croissant: tekenBrood, donut: tekenBrood, flap: tekenBrood,
};

/** Tekent het etiket van een product in een vierkant vakje; in de winkel krijgt het zijn echte verhouding terug. */
export function tekenProduct(stift: Stift, product: Product, px: number) {
  const { vorm, maat: [breed, hoog, diep] } = product;
  const b = breed * 100 * (isRond(vorm) ? Math.PI / 2 : 1);
  const h = 100 * (vorm === 'driehoek' ? Math.hypot(hoog, diep) : hoog);
  stift.save();
  stift.scale(px / b, px / h);
  TEKENING[vorm]({ stift, b, h, product });
  stift.restore();
}
