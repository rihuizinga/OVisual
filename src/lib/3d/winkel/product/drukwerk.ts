import { schrijf } from '../vorm/vel';
import { tekenMotief } from './motief';
import { tekenSushi, tekenTompouce } from './gerecht';
import { MARKTWAAR } from './marktwaar';
import { bol, leesbaar, meng, strooi, vak, verloop, type Doek } from './pen';

function krant({ stift, b, h, product: { tint: [papier, inkt], merk, id } }: Doek) {
  const los = strooi(id);
  vak(stift, papier, 0, 0, b, h);
  const sport = id === 'krant-sport';
  if (sport) vak(stift, inkt, 0, 0, b, h * 0.17);
  schrijf(stift, merk, [b * 0.05, h * 0.03, b * 0.9, h * 0.12], { kleur: sport ? '#ffffff' : inkt, dikte: 800 });
  vak(stift, '#3a3a3a', b * 0.05, h * 0.175, b * 0.9, 0.12);
  schrijf(stift, sport ? 'Laatste sprint beslist etappe' : 'Trein rijdt vandaag op tijd', [b * 0.05, h * 0.19, b * 0.9, h * 0.13],
    { kleur: '#1c1c1c', dikte: 800, regels: 2, kant: 'left' });
  vak(stift, verloop(stift, [0, h * 0.35, 0, h * 0.65], '#a9c4d8', '#e6e2cf', '#7f9a68'), b * 0.05, h * 0.35, b * 0.58, h * 0.28);
  vak(stift, '#ffc917', b * 0.12, h * 0.5, b * 0.44, h * 0.08, 0.6);
  vak(stift, '#1d3f8a', b * 0.12, h * 0.555, b * 0.44, h * 0.025);
  for (let kolom = 0; kolom < 3; kolom++) {
    const begin = kolom === 2 ? 0.35 : 0.67;
    const x = b * (0.05 + kolom * 0.31);
    for (let y = h * begin; y < h * 0.96; y += 0.62) vak(stift, 'rgba(40,40,40,0.5)', x, y, b * (0.2 + los() * 0.07), 0.22);
  }
  // Vouw in het midden.
  vak(stift, 'rgba(0,0,0,0.12)', 0, h * 0.495, b, h * 0.012);
}

function blad({ stift, b, h, product: { tint: [vlak, accent], merk, naam, id } }: Doek) {
  vak(stift, verloop(stift, [0, 0, 0, h], meng(vlak, 0.3), vlak, meng(vlak, -0.3)), 0, 0, b, h);
  if (id === 'puzzelboek') {
    const maat = b * 0.11;
    for (let i = 0; i < 36; i++) {
      const [x, y] = [b * 0.17 + (i % 6) * maat, h * 0.36 + Math.floor(i / 6) * maat];
      vak(stift, (i * 7) % 5 === 0 ? '#1d1b22' : '#ffffff', x, y, maat * 0.94, maat * 0.94);
    }
  } else if (id === 'reisblad') {
    bol(stift, '#fff2b0', b * 0.72, h * 0.36, b * 0.1);
    bol(stift, meng(vlak, -0.45), b * 0.25, h * 0.86, b * 0.42, h * 0.21);
    bol(stift, meng(vlak, -0.55), b * 0.8, h * 0.95, b * 0.5, h * 0.25);
  } else {
    for (let i = 0; i < 14; i++) {
      const [x, y] = [b * (0.12 + ((i * 29) % 76) / 100), h * (0.42 + ((i * 17) % 46) / 100)];
      for (let k = 0; k < 6; k++) bol(stift, ['#ef5d8f', '#f7b32b', '#ffffff'][i % 3]!, x + Math.cos(k) * 0.9, y + Math.sin(k) * 0.9, 0.7);
      bol(stift, '#f3d34a', x, y, 0.5);
    }
  }
  schrijf(stift, merk, [b * 0.06, h * 0.04, b * 0.88, h * 0.18], { kleur: accent, dikte: 800 });
  schrijf(stift, naam, [b * 0.06, h * 0.23, b * 0.88, h * 0.06], { kleur: leesbaar(vlak), dikte: 600 });
}

function treintje({ stift, b, h, product: { merk, naam } }: Doek) {
  vak(stift, '#e9f3fb', 0, 0, b, h);
  vak(stift, '#7fb069', 0, h * 0.74, b, h * 0.26);
  vak(stift, '#ffc917', b * 0.1, h * 0.38, b * 0.8, h * 0.34, 1.6);
  vak(stift, '#0a3a8c', b * 0.1, h * 0.58, b * 0.8, h * 0.08);
  for (let i = 0; i < 5; i++) vak(stift, '#22384f', b * (0.17 + i * 0.135), h * 0.43, b * 0.1, h * 0.12, 0.3);
  for (let i = 0; i < 4; i++) bol(stift, '#2a2a30', b * (0.2 + i * 0.2), h * 0.75, 0.7);
  schrijf(stift, `${merk} · ${naam}`, [b * 0.08, h * 0.07, b * 0.84, h * 0.2], { kleur: '#0a3a8c', dikte: 800 });
}

/** Alles in een doosje of van papier: repen, koekjes, kranten, tijdschriften en cadeautjes. */
export function tekenDrukwerk(doek: Doek) {
  const { stift, b, h, product } = doek;
  const { schap, tint: [inhoud, vlak], merk, naam, id } = product;
  if (id.startsWith('krant')) return krant(doek);
  if (schap === 'lezen') return blad(doek);
  if (id === 'treintje') return treintje(doek);
  if (id === 'tompouce') return tekenTompouce(doek);
  if (MARKTWAAR[id]) return MARKTWAAR[id](doek);
  vak(stift, verloop(stift, [0, 0, 0, h], meng(vlak, 0.12), vlak, meng(vlak, -0.2)), 0, 0, b, h);
  const letters = leesbaar(vlak);
  if (b > h * 1.6) {
    if (schap === 'sushi') return tekenSushi(doek);
    // Een reep ligt plat: naam links, plaatje rechts.
    vak(stift, inhoud, b * 0.68, 0, b * 0.32, h);
    schrijf(stift, merk, [b * 0.04, h * 0.08, b * 0.6, h * 0.5], { kleur: letters, dikte: 800, kant: 'left' });
    schrijf(stift, naam, [b * 0.04, h * 0.58, b * 0.6, h * 0.34], { kleur: letters, dikte: 600, kant: 'left' });
    for (let i = 0; i < 4; i++) {
      vak(stift, meng(inhoud, 0.18), b * (0.7 + (i % 2) * 0.14), h * (0.1 + Math.floor(i / 2) * 0.42), b * 0.12, h * 0.36, 0.2);
    }
    return;
  }
  vak(stift, meng(inhoud, 0.1), b * 0.08, h * 0.44, b * 0.84, h * 0.4, b * 0.05);
  tekenMotief(stift, product, b * 0.5, h * 0.64, Math.min(b * 0.24, h * 0.13));
  schrijf(stift, merk, [b * 0.08, h * 0.08, b * 0.84, h * 0.2], { kleur: letters, dikte: 800 });
  schrijf(stift, naam, [b * 0.08, h * 0.29, b * 0.84, h * 0.11], { kleur: letters, dikte: 600, regels: naam.length > 14 ? 2 : 1 });
}
