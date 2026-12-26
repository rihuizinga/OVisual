type Stift = CanvasRenderingContext2D;

const LETTER = '"Open Sans", "Noto Sans", system-ui, sans-serif';

/** Posters met eigen beeld en verzonnen teksten; geen echte merken. */
const POSTERS: readonly { lucht: [string, string]; kop: string; regel: string; teken: (stift: Stift) => void }[] = [
  {
    lucht: ['#f7b267', '#f4845f'],
    kop: 'Buiten begint hier',
    regel: 'Wandel mee langs de Schie',
    teken(s) {
      s.fillStyle = '#ffe8c2';
      s.beginPath();
      s.arc(150, 150, 46, 0, 7);
      s.fill();
      s.fillStyle = '#7a3b2e';
      for (let i = 0; i < 5; i++) s.fillRect(20 + i * 50, 230 - (i % 3) * 18, 34, 60 + (i % 3) * 18);
      s.fillStyle = '#2b5876';
      s.fillRect(0, 285, 256, 99);
      s.fillStyle = 'rgba(255,232,194,0.55)';
      for (let i = 0; i < 6; i++) s.fillRect(120 - i * 5, 294 + i * 13, 60 + i * 10, 4);
    },
  },
  {
    lucht: ['#16324f', '#2a628f'],
    kop: 'Nacht van het licht',
    regel: 'Elke vrijdag in de binnenstad',
    teken(s) {
      const kleuren = ['#ffd166', '#ef476f', '#06d6a0', '#8ecae6'];
      for (let i = 0; i < 26; i++) {
        s.fillStyle = kleuren[i % 4]!;
        s.globalAlpha = 0.85;
        s.beginPath();
        s.arc((i * 73) % 256, 90 + ((i * 47) % 230), 4 + (i % 5) * 4, 0, 7);
        s.fill();
      }
      s.globalAlpha = 1;
    },
  },
  {
    lucht: ['#e9f5db', '#a7c957'],
    kop: 'Vers van het veld',
    regel: 'Markthal De Kas, elke dag open',
    teken(s) {
      for (const [x, y, r, k] of [
        [90, 210, 62, '#d62828'],
        [170, 235, 52, '#f77f00'],
        [120, 275, 46, '#6a994e'],
      ] as const) {
        s.fillStyle = k;
        s.beginPath();
        s.arc(x, y, r, 0, 7);
        s.fill();
        s.fillStyle = 'rgba(255,255,255,0.35)';
        s.beginPath();
        s.ellipse(x - r * 0.35, y - r * 0.4, r * 0.2, r * 0.1, -0.7, 0, 7);
        s.fill();
        s.fillStyle = '#386641';
        s.fillRect(x - 3, y - r - 12, 6, 18);
      }
    },
  },
  {
    lucht: ['#f1faee', '#a8dadc'],
    kop: 'Blauw op wit',
    regel: 'Tegels kijken in het museum',
    teken(s) {
      for (let i = 0; i < 12; i++) {
        const [x, y] = [20 + (i % 3) * 73, 100 + Math.floor(i / 3) * 68];
        s.fillStyle = '#fdfdf8';
        s.fillRect(x, y, 68, 63);
        s.strokeStyle = '#1d4e9e';
        s.lineWidth = 3;
        s.beginPath();
        for (let k = 0; k <= 24; k++) {
          const [hoek, r] = [(k / 24) * Math.PI * 2, 12 + 11 * Math.cos((k / 24) * Math.PI * 2 * (3 + (i % 3)))];
          s.lineTo(x + 34 + Math.cos(hoek) * r, y + 31 + Math.sin(hoek) * r);
        }
        s.stroke();
      }
    },
  },
  {
    lucht: ['#3d2645', '#832161'],
    kop: 'Luister onderweg',
    regel: 'Verhalen voor in de trein',
    teken(s) {
      s.strokeStyle = '#ffe3e0';
      s.lineCap = 'round';
      for (let i = 0; i < 15; i++) {
        const h = 26 + 74 * Math.abs(Math.sin(i * 1.3));
        s.lineWidth = 9;
        s.beginPath();
        s.moveTo(24 + i * 15, 215 - h);
        s.lineTo(24 + i * 15, 215 + h);
        s.stroke();
      }
    },
  },
  {
    lucht: ['#dff3f8', '#62b6cb'],
    kop: 'Leer zwemmen',
    regel: 'Ook als je veertig bent',
    teken(s) {
      s.strokeStyle = '#1b4965';
      for (let r = 0; r < 7; r++) {
        s.lineWidth = 7 - r * 0.6;
        s.beginPath();
        for (let x = 0; x <= 256; x += 8) s.lineTo(x, 170 + r * 28 + Math.sin(x / 26 + r) * 9);
        s.stroke();
      }
      s.fillStyle = '#ff9f1c';
      s.beginPath();
      s.arc(150, 140, 22, 0, 7);
      s.fill();
    },
  },
];

export const AANTAL_POSTERS = POSTERS.length;

/** Tekent een poster op 256 bij 384 pixels. */
export function tekenReclame(stift: Stift, nummer: number) {
  const { lucht, kop, regel, teken } = POSTERS[nummer % POSTERS.length]!;
  stift.save();
  const verloop = stift.createLinearGradient(0, 0, 0, 384);
  verloop.addColorStop(0, lucht[0]);
  verloop.addColorStop(1, lucht[1]);
  stift.fillStyle = verloop;
  stift.fillRect(0, 0, 256, 384);
  teken(stift);
  const donker = nummer % POSTERS.length === 1 || nummer % POSTERS.length === 4;
  stift.fillStyle = donker ? '#ffffff' : '#1c2030';
  stift.textAlign = 'left';
  stift.textBaseline = 'alphabetic';
  stift.font = `800 29px ${LETTER}`;
  stift.fillText(kop, 16, 44, 226);
  stift.font = `600 16px ${LETTER}`;
  stift.fillText(regel, 16, 70, 226);
  stift.restore();
}
