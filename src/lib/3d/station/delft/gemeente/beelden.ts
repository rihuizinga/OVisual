import type { Stift } from '../../basis/tekenvel';
import type { Oproep } from './beurt';

const LETTER = '"Helvetica Neue", Arial, sans-serif';
const [NACHTBLAUW, LICHT] = ['#12265c', '#ffffff'];

/** Schot met rijen kleine gaatjes en het nummer van de balie, wit op wit en van binnen verlicht. */
export function tekenCijfer(stift: Stift, nummer: number) {
  stift.fillStyle = '#c4c0b6';
  stift.fillRect(0, 0, 164, 238);
  stift.fillStyle = '#8d8a83';
  for (let y = 6; y < 238; y += 9) {
    for (let x = 6 + (((y - 6) / 9) % 2) * 4.5; x < 164; x += 9) {
      stift.beginPath();
      stift.arc(x, y, 1.7, 0, Math.PI * 2);
      stift.fill();
    }
  }
  stift.fillStyle = LICHT;
  stift.shadowColor = LICHT;
  stift.shadowBlur = 10;
  stift.font = `600 118px ${LETTER}`;
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  for (let i = 0; i < 2; i++) stift.fillText(String(nummer), 82, 104, 150);
}

export function tekenMededeling(stift: Stift) {
  stift.fillStyle = '#e9eef6';
  stift.fillRect(0, 0, 512, 300);
  stift.fillStyle = NACHTBLAUW;
  stift.fillRect(0, 0, 512, 62);
  stift.textAlign = 'left';
  stift.textBaseline = 'middle';
  stift.fillStyle = LICHT;
  stift.font = `600 32px ${LETTER}`;
  stift.fillText('Welkom', 26, 33);
  stift.fillStyle = '#1b2440';
  stift.font = `500 33px ${LETTER}`;
  ['Trek een nummer bij de zuil.', 'Is je nummer aan de beurt?', 'Loop dan naar de balie.'].forEach((regel, i) => {
    stift.fillText(regel, 26, 112 + i * 56, 460);
  });
}

/** Vier nummers met hun balie, de nieuwste bovenaan. Jouw nummer staat in het geel. */
export function tekenOproep(stift: Stift, rij: readonly Oproep[], mijn: string | null) {
  stift.fillStyle = '#dfe4ee';
  stift.fillRect(0, 0, 512, 300);
  stift.textBaseline = 'middle';
  rij.forEach(({ nummer, balie }, i) => {
    const y = 8 + i * 72;
    stift.fillStyle = nummer === mijn ? '#ffd34d' : NACHTBLAUW;
    stift.fillRect(8, y, 496, 66);
    stift.fillStyle = nummer === mijn ? NACHTBLAUW : LICHT;
    stift.font = `700 44px ${LETTER}`;
    stift.textAlign = 'left';
    stift.fillText(nummer, 28, y + 35);
    stift.font = `500 34px ${LETTER}`;
    stift.textAlign = 'right';
    stift.fillText(`balie ${balie}`, 484, y + 35);
  });
}

export function tekenZuil(stift: Stift) {
  stift.fillStyle = '#f3f6fb';
  stift.fillRect(0, 0, 200, 280);
  stift.textAlign = 'center';
  stift.textBaseline = 'middle';
  stift.fillStyle = '#1b2440';
  stift.font = `600 21px ${LETTER}`;
  stift.fillText('Waarvoor kom je?', 100, 30, 184);
  ['Paspoort', 'Rijbewijs', 'Verhuizen', 'Iets anders'].forEach((keuze, i) => {
    stift.fillStyle = NACHTBLAUW;
    stift.fillRect(12, 54 + i * 54, 176, 44);
    stift.fillStyle = LICHT;
    stift.font = `600 22px ${LETTER}`;
    stift.fillText(keuze, 100, 77 + i * 54, 164);
  });
}
