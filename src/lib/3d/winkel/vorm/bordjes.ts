import { euro } from '@/lib/winkel/geld';
import { metHoofdletter, product } from '@/lib/winkel/producten';
import { bol, leesbaar, meng, vak, verloop } from '../product/pen';
import { schrijf, type Beeld, type Vel } from './vel';

/** Prijskaartje op de rand van de plank. */
export const prijskaart = (vel: Vel, id: string): Beeld => vel.beeld(`prijs ${id}`, 224, 64, (stift, b, h) => {
  const { naam, prijs } = product(id);
  vak(stift, '#ffffff', 0, 0, b, h);
  const regels = naam.length > 12 ? 2 : 1;
  schrijf(stift, metHoofdletter(naam), [8, 5, b * 0.56, h * 0.5], { kleur: '#2b2b31', dikte: 600, kant: 'left', regels });
  for (let i = 0; i < 17; i++) vak(stift, '#2b2b31', 8 + i * 4, h * 0.68, i % 3 ? 1 : 2, h * 0.22);
  schrijf(stift, euro(prijs).slice(2), [b * 0.6, 4, b * 0.37, h - 8], { kleur: '#16161a', dikte: 800 });
});

/** Verlicht bord boven een wand. */
export const wandbord = (vel: Vel, tekst: string, vlak: string): Beeld => vel.beeld(`bord ${tekst}`, 512, 88, (stift, b, h) => {
  vak(stift, vlak, 0, 0, b, h);
  schrijf(stift, tekst, [28, h * 0.14, b - 56, h * 0.72], { kleur: leesbaar(vlak), kant: 'left' });
});

/** Hangend bordje met een pijl. */
export const wijsbord = (vel: Vel, tekst: string, vlak: string): Beeld => vel.beeld(`wijs ${tekst}`, 384, 96, (stift, b, h) => {
  vak(stift, vlak, 0, 0, b, h);
  schrijf(stift, tekst, [24, h * 0.16, b - 48, h * 0.68], { kleur: leesbaar(vlak) });
});

interface Aanbieding {
  kop: string;
  regel: string;
  vlak: string;
  id: string;
}

export const AANBIEDINGEN: readonly Aanbieding[] = [
  { kop: 'Goedemorgen', regel: 'Koffie met een croissant', vlak: '#f2a541', id: 'croissant' },
  { kop: 'Voor onderweg', regel: 'Broodje, fruit en iets te drinken', vlak: '#3d9a6a', id: 'broodje-kaas' },
  { kop: 'Lekker koud', regel: 'Vers geperst en gekoeld', vlak: '#e4572e', id: 'smoothie-aardbei' },
];

/** Affiche met een eigen tekst en een groot product. */
export const affiche = (vel: Vel, nummer: number, producten: CanvasImageSource, plek: Beeld): Beeld => {
  const { kop, regel, vlak } = AANBIEDINGEN[nummer]!;
  return vel.beeld(`affiche ${kop}`, 320, 440, (stift, b, h) => {
    vak(stift, verloop(stift, [0, 0, 0, h], meng(vlak, 0.18), vlak, meng(vlak, -0.18)), 0, 0, b, h);
    bol(stift, meng(vlak, 0.35), b * 0.5, h * 0.6, b * 0.4);
    const { maat, vorm } = product(AANBIEDINGEN[nummer]!.id);
    const verhouding = vorm === 'broodje' ? maat[0] / maat[1] : vorm === 'fles' ? 0.5 : 0.62;
    const [w, hoog] = verhouding > 1 ? [b * 0.72, (b * 0.72) / verhouding] : [h * 0.44 * verhouding, h * 0.44];
    const canvas = producten as HTMLCanvasElement;
    const [u, v, cb, ch] = plek;
    const uit = [u * canvas.width, (1 - v - ch) * canvas.height, cb * canvas.width, ch * canvas.height] as const;
    stift.save();
    stift.translate(b * 0.5, h * 0.6);
    stift.rotate(-0.1);
    stift.beginPath();
    stift.roundRect(-w / 2, -hoog / 2, w, hoog, verhouding > 1 ? hoog * 0.45 : 14);
    stift.clip();
    stift.drawImage(canvas, ...uit, -w / 2, -hoog / 2, w, hoog);
    stift.restore();
    schrijf(stift, kop, [b * 0.08, h * 0.05, b * 0.84, h * 0.2], { kleur: leesbaar(vlak), dikte: 800, regels: kop.includes(' ') ? 2 : 1 });
    schrijf(stift, regel, [b * 0.08, h * 0.86, b * 0.84, h * 0.1], { kleur: leesbaar(vlak), dikte: 600, regels: 2 });
  });
};

/** Menubord achter de balie. */
export const menubord = (vel: Vel, naam: string, kaart: readonly string[], vlak: string): Beeld =>
  vel.beeld(`menu ${naam}`, 768, 288, (stift, b, h) => {
    vak(stift, '#1c1d20', 0, 0, b, h);
    schrijf(stift, naam, [24, 14, b * 0.5, h * 0.17], { kleur: meng(vlak, 0.35), dikte: 800, kant: 'left' });
    // Een korte kaart krijgt grote letters over de hele breedte.
    const kort = kaart.length <= 6;
    const [lang, regel] = [kort ? b - 48 : b * 0.43, kort ? (h * 0.7) / kaart.length : h * 0.118];
    kaart.slice(0, 12).forEach((id, i) => {
      const [x, y] = [24 + Math.floor(i / 6) * (b / 2), h * 0.26 + (i % 6) * regel];
      const { naam: wat, prijs } = product(id);
      const inkt = { kleur: '#f4efe6', dikte: 700 };
      schrijf(stift, metHoofdletter(wat), [x, y, lang * 0.76, regel * 0.85], { ...inkt, dikte: 600, kant: 'left' });
      schrijf(stift, euro(prijs).slice(2), [x + lang * 0.78, y, lang * 0.22, regel * 0.85], { ...inkt, kant: 'right' });
    });
  });

/** Lichte houtnerf, met de draad overeind of liggend. */
export const hout = (vel: Vel, overeind = false): Beeld => vel.beeld(`hout ${overeind}`, 256, 256, (stift, b, h) => {
  vak(stift, '#d5b387', 0, 0, b, h);
  if (overeind) stift.transform(0, 1, 1, 0, 0, 0);
  for (let i = 0; i < 110; i++) {
    const y = ((i * 73) % 256) + Math.sin(i) * 3;
    stift.strokeStyle = i % 3 ? 'rgba(140,95,50,0.09)' : 'rgba(255,240,210,0.13)';
    stift.lineWidth = 0.8 + (i % 3) * 0.7;
    stift.beginPath();
    for (let x = 0; x <= b; x += 16) stift.lineTo(x, y + Math.sin(x * 0.013 + i) * 1.8);
    stift.stroke();
  }
});

/** Donkere houten vloer, drie planken per vak. */
export const planken = (vel: Vel, soort: number): Beeld => vel.beeld(`planken ${soort}`, 192, 192, (stift, b, h) => {
  for (let i = 0; i < 3; i++) {
    const y = (i * h) / 3;
    vak(stift, ['#a07a54', '#94704c', '#a9835c', '#8c6946'][(i + soort * 2) % 4]!, 0, y, b, h / 3);
    for (let k = 0; k < 14; k++) {
      const op = y + ((k * 29 + soort * 13 + i * 7) % 62) + 1;
      vak(stift, k % 3 ? 'rgba(70,40,18,0.12)' : 'rgba(255,225,185,0.1)', 0, op, b, 1 + (k % 2));
    }
    vak(stift, 'rgba(40,24,12,0.55)', 0, y, b, 1.5);
    vak(stift, 'rgba(40,24,12,0.45)', ((i * 2 + soort) % 3) * (b / 3) + 6, y, 1.5, h / 3);
  }
});

/** Grote grijze tegel met fijne spikkels en een voeg. */
export const tegel = (vel: Vel, soort: number): Beeld => vel.beeld(`tegel ${soort}`, 128, 128, (stift, b, h) => {
  vak(stift, ['#c9c7c1', '#c4c2bd', '#cdcbc5'][soort]!, 0, 0, b, h);
  for (let i = 0; i < 260; i++) {
    const [x, y] = [(i * 37 + soort * 11) % b, (i * 61 + i * i * 7) % h];
    vak(stift, i % 2 ? 'rgba(90,88,84,0.16)' : 'rgba(255,255,255,0.28)', x, y, 1.6, 1.6);
  }
  stift.strokeStyle = 'rgba(95,93,90,0.75)';
  stift.lineWidth = 2.5;
  stift.strokeRect(1, 1, b - 2, h - 2);
});
