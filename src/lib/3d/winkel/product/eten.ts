import { schrijf } from '../vorm/vel';
import { bol, leesbaar, meng, strooi, vak, verloop, type Doek, type Stift } from './pen';

const [KORST, KRUIM] = ['#b87a3d', '#f3dfb6'];

/** Kartelrand van sla, van boven naar beneden. */
function sla(stift: Stift, x: number, y0: number, y1: number, dik: number, los: () => number) {
  for (let y = y0; y < y1; y += dik * 0.7) {
    bol(stift, los() > 0.5 ? '#6db33f' : '#8fce57', x + (los() - 0.5) * dik * 0.9, y, dik * 0.62, dik * 0.5, los() * 3);
  }
}

/** Kartonnen puntzak met venster: je kijkt tegen de doorgesneden kant van twee halve sandwiches. */
export function tekenDriehoek({ stift, b, h, product: { tint: [vulling, etiket], naam, merk, id } }: Doek) {
  const los = strooi(id);
  vak(stift, meng(etiket, -0.05), 0, 0, b, h);
  const [y0, y1] = [h * 0.07, h * 0.97];
  for (const helft of [0, 1]) {
    const [x, breed] = [b * (0.07 + helft * 0.44), b * 0.42];
    vak(stift, KORST, x, y0, breed, y1 - y0);
    for (const kant of [0.06, 0.64]) {
      vak(stift, KRUIM, x + breed * kant, y0, breed * 0.3, y1 - y0);
      for (let i = 0; i < 30; i++) bol(stift, '#e0c48e', x + breed * (kant + los() * 0.28), y0 + los() * (y1 - y0), 0.07, 0.05);
    }
    vak(stift, meng(vulling, -0.08), x + breed * 0.36, y0, breed * 0.28, y1 - y0);
    sla(stift, x + breed * 0.37, y0, y1, breed * 0.13, los);
    for (let y = y0 + 0.6; y < y1; y += 1.5 + los()) bol(stift, vulling, x + breed * 0.53, y, breed * 0.13, 0.7, los());
    if (!/kaas|hummus/.test(id)) for (let y = y0 + 1; y < y1; y += 3.4) bol(stift, '#d8412f', x + breed * 0.45, y, breed * 0.08, 0.8);
  }
  // Glans op het venster.
  stift.fillStyle = 'rgba(255,255,255,0.22)';
  stift.beginPath();
  for (const [x, y] of [[0.2, 0.07], [0.42, 0.07], [0.12, 0.97], [0.07, 0.97], [0.07, 0.6]] as const) stift.lineTo(b * x, h * y);
  stift.fill();
  const [ey, eh] = [h * 0.55, h * 0.31];
  vak(stift, etiket, 0, ey, b, eh);
  vak(stift, 'rgba(255,255,255,0.92)', b * 0.07, ey + eh * 0.5, b * 0.86, eh * 0.42, 0.3);
  schrijf(stift, merk, [b * 0.09, ey + eh * 0.07, b * 0.82, eh * 0.38], { kleur: leesbaar(etiket), dikte: 800 });
  schrijf(stift, naam.replace('broodje ', ''), [b * 0.12, ey + eh * 0.53, b * 0.76, eh * 0.36], { kleur: '#1d1b22', dikte: 700 });
  vak(stift, etiket, 0, 0, b, h * 0.06);
}

function korst({ stift, b, h, product: { id } }: Doek, kleur: string) {
  const los = strooi(id);
  vak(stift, verloop(stift, [0, 0, 0, h], meng(kleur, -0.1), meng(kleur, 0.22), kleur, meng(kleur, -0.35)), 0, 0, b, h);
  for (let i = 0; i < 70; i++) {
    bol(stift, meng(kleur, los() * 0.5 - 0.3), los() * b, los() * h, 0.25 + los() * 0.4, 0.15 + los() * 0.2, los() * 3);
  }
}

function belegd(doek: Doek) {
  const { stift, b, h, product: { tint: [vulling, etiket], naam, merk, id } } = doek;
  const los = strooi(id);
  korst(doek, '#cf9145');
  for (let i = 0; i < 6; i++) vak(stift, 'rgba(120,66,22,0.35)', b * (0.06 + i * 0.17), h * 0.08, b * 0.03, h * 0.28, 0.2);
  vak(stift, '#f0d9a8', 0, h * 0.46, b, h * 0.2);
  for (let x = 0; x < b; x += 0.7) bol(stift, los() > 0.5 ? '#6db33f' : '#8fce57', x, h * (0.5 + los() * 0.08), 0.6, 0.5, los() * 3);
  for (let x = 0.5; x < b; x += 1.6) bol(stift, x % 3 > 1.5 ? '#d8412f' : vulling, x, h * 0.57, 0.9, 0.35);
  // Papieren wikkel om het midden.
  vak(stift, etiket, b * 0.3, 0, b * 0.4, h);
  vak(stift, meng(etiket, -0.2), b * 0.3, 0, b * 0.012, h);
  schrijf(stift, merk, [b * 0.32, h * 0.24, b * 0.36, h * 0.26], { kleur: leesbaar(etiket), dikte: 800 });
  schrijf(stift, naam, [b * 0.32, h * 0.5, b * 0.36, h * 0.22], { kleur: leesbaar(etiket), dikte: 600 });
}

/** Belegd stokbrood, of iets warms uit de oven of het vet. */
export function tekenBrood(doek: Doek) {
  const { stift, b, h, product: { id, tint: [kleur, accent], schap } } = doek;
  const los = strooi(id);
  if (schap === 'vers' || schap === 'grill' || id === 'focaccia') return belegd(doek);
  korst(doek, kleur);
  if (id === 'croissant') {
    for (let i = 0; i < 8; i++) bol(stift, meng(kleur, i % 2 ? -0.28 : 0.2), b * (0.06 + i * 0.126), h * 0.5, b * 0.03, h * 0.55, 0.18);
  }
  if (id === 'chocobroodje') for (const y of [0.35, 0.6]) vak(stift, accent, 0, h * y, b, h * 0.07);
  if (id.startsWith('kaas')) for (let i = 0; i < 9; i++) bol(stift, accent, los() * b, los() * h * 0.6, 0.9, 0.35, los());
  if (id === 'appelflap') for (let i = 0; i < 120; i++) bol(stift, accent, los() * b, los() * h * 0.7, 0.12);
  if (id === 'donut') {
    vak(stift, '#d29a55', 0, h * 0.6, b, h * 0.4);
    const hagel = ['#ffffff', '#ffe169', '#7ad3ff', '#8be08b'];
    for (let i = 0; i < 60; i++) vak(stift, hagel[i % 4]!, los() * b, los() * h * 0.55, 0.5, 0.14, 0.05);
  }
  if (id === 'broodje-rookworst') {
    vak(stift, accent, 0, h * 0.4, b, h * 0.26);
    vak(stift, meng(accent, 0.3), 0, h * 0.44, b, h * 0.05);
    vak(stift, '#e2b01f', 0, h * 0.37, b, h * 0.04);
  }
  if (id.includes('burger')) {
    const vlees = id === 'burger-kaas' || id === 'hamburger' ? '#5a2f18' : accent;
    vak(stift, '#5b9b3c', 0, h * 0.46, b, h * 0.08);
    vak(stift, vlees, 0, h * 0.54, b, h * 0.14);
    if (/kaas|^hamburger/.test(id)) vak(stift, '#f7c33c', 0, h * 0.51, b, h * 0.045);
    if (id === 'burger-plant') vak(stift, '#d8412f', 0, h * 0.5, b, h * 0.045);
    for (let i = 0; i < 40; i++) bol(stift, '#f8e8c0', los() * b, los() * h * 0.3, 0.16, 0.1, los() * 3);
  }
}

export function tekenFruit({ stift, b, h, product: { id, tint: [kleur, accent] } }: Doek) {
  const los = strooi(id);
  if (id === 'banaan') {
    vak(stift, verloop(stift, [0, 0, b, 0], '#6b5a20', accent, kleur, kleur, kleur, accent, '#4a3d17'), 0, 0, b, h);
    for (let i = 0; i < 26; i++) bol(stift, 'rgba(110,80,20,0.5)', b * (0.12 + los() * 0.76), los() * h, 0.2 + los() * 0.3, 0.12);
    return;
  }
  vak(stift, kleur, 0, 0, b, h);
  if (id === 'krentenbol') {
    for (let i = 0; i < 34; i++) bol(stift, accent, los() * b, los() * h * 0.8, 0.32, 0.24, los() * 3);
    return;
  }
  if (id === 'appel') {
    for (let i = 0; i < 40; i++) bol(stift, i % 3 ? 'rgba(240,190,90,0.1)' : 'rgba(150,20,20,0.12)', los() * b, h * 0.5, 0.4, h * 0.5);
    bol(stift, accent, b * 0.5, 0, b * 0.3, h * 0.12);
    return;
  }
  for (let i = 0; i < 160; i++) bol(stift, i % 2 ? 'rgba(255,220,150,0.35)' : 'rgba(170,80,0,0.28)', los() * b, los() * h, 0.1);
}
