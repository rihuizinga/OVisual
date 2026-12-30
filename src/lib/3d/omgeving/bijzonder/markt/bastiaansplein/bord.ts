import { opVel, PUT, vul, type Stift } from './perspectief';

const ONDER = 760;
const KRIJT = 'rgba(228, 236, 228, 0.85)';
/** Wat er op het bord staat: scheikunde boven, wiskunde eronder. */
const FORMULES: readonly (readonly [tekst: string, x: number, y: number])[] = [
  ['H₃C', -118, 298], ['CH₂', -22, 298], ['NaCl + AgO', 40, 298], ['OCH₃', 92, 326], ['OH', 132, 348], ['OH', 88, 406], ['OH', 140, 396],
  ['√x', -112, 440], ['+1', 26, 420], ['−1', 26, 455], ['nα + sin β', 12, 492], ['f(x) + A²', 62, 550], ['a² + b² = c²', 16, 584],
  ['E = mc²', -116, 520], ['½ mv²', -116, 610], ['πr²', -112, 690],
];

/** De ronde zuil achterin: licht in het midden, donker naar de zijkanten. */
function tekenZuil(stift: Stift) {
  const [half, top] = opVel(PUT.halfAchter, 0, PUT.achter);
  const rond = stift.createLinearGradient(-half, 0, half, 0);
  for (const [bij, kleur] of [[0, '#6d727a'], [0.12, '#a9aeb5'], [0.5, '#c2c7cc'], [0.85, '#a3a8b0'], [1, '#5c616a']] as const) {
    rond.addColorStop(bij, kleur);
  }
  vul(stift, [[-half, top], [half, top], [half - 22, ONDER], [-half + 30, ONDER]], rond);
}

function tekenKrijt(stift: Stift) {
  stift.fillStyle = stift.strokeStyle = KRIJT;
  stift.lineWidth = 2;
  stift.font = 'italic 23px "Comic Sans MS", "Bradley Hand", cursive';
  for (const [tekst, x, y] of FORMULES) stift.fillText(tekst, x, y);
  const lijn = (punten: readonly (readonly [number, number])[]) => {
    stift.beginPath();
    punten.forEach(([x, y]) => stift.lineTo(x, y));
    stift.stroke();
  };
  // Een zeshoek met een staartje, een golf, een spiraal en een kolfje.
  lijn([[40, 318], [56, 309], [76, 309], [88, 318], [76, 327], [56, 327], [40, 318]]);
  lijn([[44, 372], [64, 360], [84, 374], [104, 360], [126, 374], [146, 362]]);
  lijn(Array.from({ length: 40 }, (_, i) => [48 + i * 1.9, 432 - Math.sin(i / 5) * 20]));
  lijn([[42, 432], [132, 432]]);
  lijn(Array.from({ length: 90 }, (_, i) => [102 + Math.cos(i / 3) * 26, 612 + i * 0.75 + Math.sin(i / 3) * 7]));
  lijn([[52, 676], [52, 692], [36, 718], [80, 718], [64, 692], [64, 676]]);
  for (const draai of [0, 1.05, 2.1]) {
    stift.beginPath();
    stift.ellipse(26, 640, 32, 12, draai, 0, Math.PI * 2);
    stift.stroke();
  }
}

function tekenLadder(stift: Stift) {
  for (const [kleur, dik] of [['#5e3c1c', 13], ['#b98546', 8]] as const) {
    stift.strokeStyle = kleur;
    stift.lineWidth = dik;
    for (const [boven, onder] of [[-63, -84], [23, -20]] as const) {
      stift.beginPath();
      stift.moveTo(boven, 194);
      stift.lineTo(onder, ONDER);
      stift.stroke();
    }
    stift.lineWidth = dik * 0.75;
    for (let y = 222; y < ONDER; y += 33) {
      const deel = (y - 194) / (ONDER - 194);
      stift.beginPath();
      stift.moveTo(-63 - 21 * deel, y);
      stift.lineTo(23 - 43 * deel, y);
      stift.stroke();
    }
  }
}

/** Een meisje dat op de ladder staat te schrijven, van achteren gezien. */
function tekenMeisje(stift: Stift) {
  const huid = '#cf9f86';
  // Benen en schoenen, rok, riem, shirt.
  vul(stift, [[-70, 500], [-44, 500], [-46, 586], [-66, 586]], huid);
  vul(stift, [[-36, 500], [-8, 500], [-16, 584], [-32, 584]], huid);
  vul(stift, [[-70, 580], [-44, 580], [-44, 614], [-74, 616]], '#6f4334');
  vul(stift, [[-34, 578], [-14, 578], [-14, 616], [-38, 616]], '#6f4334');
  vul(stift, [[-66, 420], [-8, 420], [0, 502], [-78, 502]], '#56738f');
  vul(stift, [[-66, 412], [-8, 412], [-8, 423], [-66, 423]], '#4a3226');
  vul(stift, [[-76, 332], [-48, 324], [-20, 324], [4, 334], [10, 364], [-6, 372], [-8, 414], [-66, 414], [-68, 374], [-88, 362]],
    '#e4e6e2');
  vul(stift, [[-52, 330], [-46, 330], [-50, 412], [-58, 412]], 'rgba(120, 130, 135, 0.28)');
  stift.strokeStyle = huid;
  stift.lineWidth = 15;
  // De ene arm houdt zich vast, de andere schrijft.
  for (const arm of [[[-80, 364], [-82, 398], [-72, 412]], [[4, 362], [20, 378], [30, 336]]] as const) {
    stift.beginPath();
    arm.forEach(([x, y]) => stift.lineTo(x, y));
    stift.stroke();
  }
  vul(stift, [[22, 312], [27, 310], [42, 334], [37, 338]], '#f2f2ee');
  vul(stift, [[-42, 300], [-24, 300], [-22, 328], [-46, 328]], huid);
  for (const [x, y, straal] of [[-32, 282, 24], [-58, 288, 13]] as const) {
    stift.beginPath();
    stift.arc(x, y, straal, 0, Math.PI * 2);
    stift.fillStyle = '#7a5236';
    stift.fill();
  }
}

/** Achterin de put: een zuil met een schoolbord in een gele lijst, een ladder en iemand die schrijft. */
export function tekenBord(stift: Stift) {
  tekenZuil(stift);
  // Het bord hangt midden op de zuil.
  stift.translate(-22, 0);
  vul(stift, [[-145, 232], [22, 246], [198, 226], [152, ONDER], [-112, ONDER]], '#c9a03a');
  vul(stift, [[182, 238], [198, 226], [152, ONDER], [130, ONDER]], '#8b5a26');
  const groen = stift.createLinearGradient(0, 250, 0, ONDER);
  groen.addColorStop(0, '#4a5f54');
  groen.addColorStop(1, '#2f3f39');
  vul(stift, [[-124, 254], [22, 267], [168, 250], [130, ONDER], [-98, ONDER]], groen);
  tekenKrijt(stift);
  tekenLadder(stift);
  tekenMeisje(stift);
  stift.translate(22, 0);
}
