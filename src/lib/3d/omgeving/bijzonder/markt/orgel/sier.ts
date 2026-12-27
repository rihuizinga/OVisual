type Stift = CanvasRenderingContext2D;

export const VERF = {
  room: '#f1e6cb', schaduw: '#8a6a48', oranje: '#dc7a2c', koraal: '#d2503e', turkoois: '#2f9d95', paars: '#7d4b88', groen: '#4d8a3c',
  goud: '#d9a93c', rood: '#a3212a', roze: '#e6a9ac', blauw: '#a9cbdc', lila: '#bda9d2', wit: '#fbf6ea', nacht: '#2a1a16',
} as const;

const RONDJE = 2 * Math.PI;

export function rond(stift: Stift, x: number, y: number, straal: number, kleur: string) {
  stift.fillStyle = kleur;
  stift.beginPath();
  stift.arc(x, y, straal, 0, RONDJE);
  stift.fill();
}

/** Dikke barokke krul die naar binnen rolt en dunner wordt. `kant` 1 rolt tegen de klok in, `draai` is waar hij begint. */
export function krul(stift: Stift, x: number, y: number, straal: number, kleur: string, kant = 1, draai = 0) {
  const punt = (deel: number, dichter: number) => {
    const hoek = draai + kant * deel * RONDJE * 1.6;
    const ver = straal * (1 - 0.8 * deel) * dichter;
    return [x + Math.cos(hoek) * ver, y + Math.sin(hoek) * ver] as const;
  };
  const lijn = (verf: string, dik: number, dichter = 1) => {
    stift.strokeStyle = verf;
    for (let i = 0; i < 30; i++) {
      stift.lineWidth = straal * dik * (1 - i / 38);
      stift.beginPath();
      stift.moveTo(...punt(i / 30, dichter));
      stift.lineTo(...punt((i + 1) / 30, dichter));
      stift.stroke();
    }
  };
  stift.lineCap = 'round';
  lijn(VERF.schaduw, 0.4);
  lijn(kleur, 0.31);
  lijn(VERF.wit, 0.07, 1.06);
}

/** Los blad dat van een krul afbuigt. */
export function blad(stift: Stift, x: number, y: number, lang: number, hoek: number, kleur: string) {
  const [dx, dy] = [Math.cos(hoek) * lang, Math.sin(hoek) * lang];
  for (const [dik, verf] of [[0.42, VERF.schaduw], [0.3, kleur]] as const) {
    stift.fillStyle = verf;
    stift.beginPath();
    stift.moveTo(x, y);
    stift.quadraticCurveTo(x + dx / 2 - dy * dik, y + dy / 2 + dx * dik, x + dx, y + dy);
    stift.quadraticCurveTo(x + dx / 2 + dy * dik, y + dy / 2 - dx * dik, x, y);
    stift.fill();
  }
}

/** Roos met een paar blaadjes groen. */
export function roos(stift: Stift, x: number, y: number, straal: number, kleur: string) {
  const rondom = (hoek: number, ver: number, maat: number, verf: string) =>
    rond(stift, x + Math.cos(hoek) * straal * ver, y + Math.sin(hoek) * straal * ver, straal * maat, verf);
  for (const hoek of [0.5, 2.6, 4.4]) rondom(hoek, 0.95, 0.42, VERF.groen);
  for (let i = 0; i < 6; i++) rondom((i / 6) * RONDJE, 0.52, 0.5, kleur);
  stift.strokeStyle = 'rgba(60, 20, 20, 0.45)';
  stift.lineWidth = straal * 0.1;
  for (const [deel, begin] of [[0.72, 0.3], [0.46, 2.4], [0.22, 4.2]] as const) {
    stift.beginPath();
    stift.arc(x, y, straal * deel, begin, begin + 4.4);
    stift.stroke();
  }
}

/** Druiven, een sinaasappel, een peer en blad. */
export function fruit(stift: Stift, x: number, y: number, maat: number) {
  for (const kant of [-1, 1]) rond(stift, x + kant * maat * 1.1, y, maat * 0.5, VERF.groen);
  rond(stift, x - maat * 0.55, y, maat * 0.42, VERF.oranje);
  rond(stift, x + maat * 0.6, y, maat * 0.4, VERF.goud);
  for (let rij = 0; rij < 3; rij++) for (let i = 0; i <= 2 - rij; i++) {
    rond(stift, x + (i - (2 - rij) / 2) * maat * 0.4, y + maat * (0.3 - rij * 0.34), maat * 0.23, VERF.paars);
  }
}
