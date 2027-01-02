import type * as THREE from 'three';
import { maakToeval, patroon, type Stift } from '../station/basis/tekenvel';

/** Alle tekeningen sluiten aan op zichzelf. Waar een tint overheen komt, is de tekening bijna wit. */
type Toeval = () => number;
const grijs = (licht: number, sterkte: number) => `rgba(${licht},${licht},${licht},${sterkte})`;

/** Strijkt over de rand heen ook aan de andere kant, zodat je geen naad ziet. */
function vlek(stift: Stift, x: number, y: number, r: number, kleur: string, maat = 512) {
  for (const dx of [-maat, 0, maat]) for (const dy of [-maat, 0, maat]) {
    if (x + dx + r < 0 || x + dx - r > maat || y + dy + r < 0 || y + dy - r > maat) continue;
    const verloop = stift.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
    verloop.addColorStop(0, kleur);
    verloop.addColorStop(1, kleur.replace(/[\d.]+\)$/, '0)'));
    stift.fillStyle = verloop;
    stift.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
  }
}

function spikkels(stift: Stift, toeval: Toeval, aantal: number, groot: number, sterkte: number, maat = 512) {
  for (let i = 0; i < aantal; i++) {
    stift.fillStyle = grijs(toeval() < 0.5 ? 0 : 255, toeval() * sterkte);
    stift.fillRect(toeval() * maat, toeval() * maat, 1 + toeval() * groot, 1 + toeval() * groot);
  }
}

const STEENROOD = [[126, 68, 52], [112, 58, 46], [138, 78, 58], [98, 52, 44], [146, 88, 66], [88, 50, 46]] as const;

const STEENGEEL = [[186, 152, 100], [174, 138, 88], [196, 164, 112], [162, 128, 82], [204, 174, 122]] as const;

/** Handvormsteen in halfsteensverband: 21 bij 5 centimeter met een lichte voeg, en geen steen gelijk. */
const metselwerk = (kleuren: readonly (readonly [number, number, number])[]): THREE.CanvasTexture => patroon([1024, 1024], [1.76, 1],
  (stift) => {
  const toeval = maakToeval(41);
  const [b, h] = [128, 64];
  stift.fillStyle = '#a39a8c';
  stift.fillRect(0, 0, 1024, 1024);
  spikkels(stift, toeval, 9000, 2, 0.16, 1024);
  for (let rij = 0; rij < 16; rij++) for (let i = 0; i < 8; i++) {
    const [r, g, bl] = kleuren[Math.floor(toeval() * kleuren.length)]!;
    const licht = (toeval() - 0.5) * 18;
    for (const x of [i * b + (rij % 2) * b / 2, (rij % 2 && i === 7) ? -b / 2 : 2000]) {
      const [y, scheef] = [rij * h, toeval() * 3];
      stift.fillStyle = `rgb(${r + licht},${g + licht},${bl + licht})`;
      stift.beginPath();
      stift.roundRect(x + 4, y + 5 + scheef / 2, b - 8, h - 11, 5);
      stift.fill();
      stift.fillStyle = 'rgba(255,214,186,.14)';
      stift.fillRect(x + 8, y + 6, b - 16, 4);
      stift.fillStyle = 'rgba(20,8,4,.32)';
      stift.fillRect(x + 6, y + h - 10, b - 12, 4);
      for (let k = 0; k < 26; k++) {
        stift.fillStyle = toeval() < 0.6 ? `rgba(30,12,8,${toeval() * 0.25})` : `rgba(226,178,146,${toeval() * 0.2})`;
        stift.fillRect(x + 8 + toeval() * (b - 22), y + 8 + toeval() * (h - 20), 2 + toeval() * 9, 1 + toeval() * 3);
      }
    }
  }
});

export const bakstenen = () => metselwerk(STEENROOD);
/** De gele steen van de muurtjes en garages aan de Pootstraat. */
export const geleStenen = () => metselwerk(STEENGEEL);

/** Geschilderd stucwerk: de korrel van de roller met hier en daar een zachte vlek. */
export const stucwerk = (): THREE.CanvasTexture => patroon([512, 512], [1.8, 1.8], (stift) => {
  const toeval = maakToeval(43);
  stift.fillStyle = '#f6f6f5';
  stift.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) vlek(stift, toeval() * 512, toeval() * 512, 60 + toeval() * 120,
    toeval() < 0.5 ? 'rgba(90,86,78,.018)' : 'rgba(255,255,255,.06)');
  spikkels(stift, toeval, 26000, 1.5, 0.05);
});

/** Gemarmerd linoleum: korte vegen in lichtere en donkere tinten, allemaal ongeveer dezelfde kant op. */
export const linoleum = (): THREE.CanvasTexture => patroon([512, 512], [1.5, 1.5], (stift) => {
  const toeval = maakToeval(47);
  stift.fillStyle = '#ececea';
  stift.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 30; i++) vlek(stift, toeval() * 512, toeval() * 512, 60 + toeval() * 120,
    toeval() < 0.5 ? 'rgba(60,54,46,.03)' : 'rgba(255,255,255,.07)');
  stift.lineCap = 'round';
  for (let i = 0; i < 1500; i++) {
    const [x, y, lang, hoek] = [toeval() * 512, toeval() * 512, 5 + toeval() * 24, 0.6 + (toeval() - 0.5) * 1.1];
    stift.strokeStyle = toeval() < 0.5 ? `rgba(40,34,28,${0.03 + toeval() * 0.08})` : `rgba(255,255,255,${0.06 + toeval() * 0.16})`;
    stift.lineWidth = 1 + toeval() * 3.5;
    for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
      if (x + dx < -40 || x + dx > 552 || y + dy < -40 || y + dy > 552) continue;
      stift.beginPath();
      stift.moveTo(x + dx, y + dy);
      stift.lineTo(x + dx + Math.cos(hoek) * lang, y + dy + Math.sin(hoek) * lang);
      stift.stroke();
    }
  }
});

/** Systeemplafond: platen van zestig centimeter met gaatjes, in een smal wit rooster. */
export const systeemplafond = (): THREE.CanvasTexture => patroon([512, 512], [1.2, 1.2], (stift) => {
  const toeval = maakToeval(53);
  stift.fillStyle = '#f2f1ee';
  stift.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) {
    stift.fillStyle = grijs(toeval() < 0.5 ? 0 : 255, 0.03);
    stift.fillRect((i % 2) * 256, Math.floor(i / 2) * 256, 256, 256);
  }
  for (let i = 0; i < 3600; i++) {
    stift.fillStyle = grijs(50, 0.08 + toeval() * 0.24);
    stift.fillRect(toeval() * 512, toeval() * 512, 1 + toeval() * 2.4, 1 + toeval() * 1.6);
  }
  for (const op of [0, 256]) for (const langs of [true, false]) {
    for (const [van, breed, kleur] of [[0, 12, '#fbfbf9'], [12, 3, 'rgba(60,58,54,.45)'], [0, 1.5, 'rgba(60,58,54,.3)']] as const) {
      stift.fillStyle = kleur;
      stift.fillRect(langs ? op + van : 0, langs ? 0 : op + van, langs ? breed : 512, langs ? 512 : breed);
    }
  }
});

/** Eikenhouten delen met nerf, naden en af en toe een noest. De nerf loopt langs de eerste as. */
export const eikenhout = (): THREE.CanvasTexture => patroon([1024, 512], [2, 0.96], (stift) => {
  const toeval = maakToeval(59);
  const TINTEN = [[196, 146, 92], [184, 133, 82], [204, 156, 102], [174, 124, 76], [190, 140, 90]];
  for (let rij = 0; rij < 8; rij++) {
    const naad = Math.floor(toeval() * 900) + 60;
    for (const [x, breed] of [[0, naad], [naad, 1024 - naad]] as const) {
      const [r, g, b] = TINTEN[Math.floor(toeval() * TINTEN.length)] as [number, number, number];
      stift.fillStyle = `rgb(${r},${g},${b})`;
      stift.fillRect(x, rij * 64, breed, 64);
      for (let k = 0; k < 46; k++) {
        stift.strokeStyle = toeval() < 0.7 ? `rgba(84,48,20,${toeval() * 0.24})` : `rgba(255,226,180,${toeval() * 0.18})`;
        stift.lineWidth = 0.6 + toeval() * 1.6;
        const y = rij * 64 + 3 + toeval() * 58;
        stift.beginPath();
        stift.moveTo(x + 2, y);
        stift.bezierCurveTo(x + breed * 0.3, y + (toeval() - 0.5) * 7, x + breed * 0.7, y + (toeval() - 0.5) * 7, x + breed - 2, y);
        stift.stroke();
      }
      if (toeval() < 0.35) vlek(stift, x + breed * (0.2 + toeval() * 0.6), rij * 64 + 32, 9 + toeval() * 6, 'rgba(70,36,14,.6)', 1024);
      stift.fillStyle = 'rgba(40,20,8,.55)';
      stift.fillRect(x, rij * 64, 2, 64);
    }
    stift.fillStyle = 'rgba(40,20,8,.55)';
    stift.fillRect(0, rij * 64, 1024, 2);
    stift.fillStyle = 'rgba(255,232,196,.22)';
    stift.fillRect(0, rij * 64 + 2, 1024, 1.5);
  }
});

/** Gebakken pannen in rijen, met schaduw onder elke rand. */
export const dakpannen = (): THREE.CanvasTexture => patroon([512, 512], [1.84, 2.4], (stift) => {
  const toeval = maakToeval(61);
  for (let rij = 0; rij < 8; rij++) for (let i = 0; i < 8; i++) {
    const [x, y, licht] = [i * 64, rij * 64, 205 + toeval() * 44];
    const bol = stift.createLinearGradient(x, 0, x + 64, 0);
    for (const [op, deel] of [[0, 0.5], [0.16, 1], [0.45, 0.84], [0.8, 0.66], [1, 0.5]] as const) bol.addColorStop(op,
      `rgb(${licht * deel},${licht * deel},${licht * deel})`);
    stift.fillStyle = bol;
    stift.fillRect(x, y, 64, 64);
    const rand = stift.createLinearGradient(0, y, 0, y + 64);
    rand.addColorStop(0, 'rgba(0,0,0,.62)');
    rand.addColorStop(0.2, 'rgba(0,0,0,0)');
    rand.addColorStop(0.95, 'rgba(255,255,255,.12)');
    rand.addColorStop(1, 'rgba(0,0,0,.4)');
    stift.fillStyle = rand;
    stift.fillRect(x, y, 64, 64);
  }
  spikkels(stift, toeval, 5000, 3, 0.1);
});

/** Lichte betonplaten met fijne steentjes en een smalle naad, zoals in de gevel uit de jaren zestig. */
export const gevelplaat = (): THREE.CanvasTexture => patroon([512, 512], [2.7, 1.8], (stift) => {
  const toeval = maakToeval(67);
  stift.fillStyle = '#eceae5';
  stift.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 20; i++) vlek(stift, toeval() * 512, toeval() * 512, 40 + toeval() * 80, 'rgba(70,66,56,.07)');
  spikkels(stift, toeval, 24000, 2, 0.14);
  for (const x of [0, 256]) {
    stift.fillStyle = 'rgba(40,38,34,.5)';
    stift.fillRect(x, 0, 3, 512);
    for (let i = 0; i < 12; i++) {
      stift.fillStyle = `rgba(60,54,44,${toeval() * 0.07})`;
      stift.fillRect(x + toeval() * 250, 0, 2 + toeval() * 9, 512);
    }
  }
  stift.fillStyle = 'rgba(40,38,34,.5)';
  stift.fillRect(0, 0, 512, 3);
});

/** Geweven stof voor banken en stoelzittingen. */
export const weefsel = (): THREE.CanvasTexture => patroon([256, 256], [0.24, 0.24], (stift) => {
  const toeval = maakToeval(71);
  stift.fillStyle = '#dededc';
  stift.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) for (let x = 0; x < 256; x += 4) {
    stift.fillStyle = (x + y) / 4 % 2 ? grijs(255, 0.2 + toeval() * 0.25) : grijs(20, 0.1 + toeval() * 0.18);
    stift.fillRect(x, y, 3.4, 3.4);
  }
});
