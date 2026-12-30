import { klok, minutenTussen } from '@/lib/nederlandseTijd';
import { BORDLETTER } from './tekenSpoorbord';

type Stift = CanvasRenderingContext2D;

/** Wat er op een vertrekscherm staat; komt altijd uit echte gegevens. */
export interface Schermregel {
  spoor: string;
  gepland: string;
  verwacht: string;
  bestemming: string;
  via: readonly string[];
  treinsoort: string;
  melding?: string;
}

const DONKER = '#0a1640';
const WIT = '#f2f4fa';
const ROOD = '#ff8a80';
const zuiver = (naam: string) => naam.replace(/[^\p{L}\d\s.'()/-]/gu, '').trim();

function tekst(stift: Stift, inhoud: string, x: number, y: number, [dikte, maat]: [number, number], kleur = WIT, breed?: number) {
  stift.fillStyle = kleur;
  stift.font = `${dikte} ${maat}px ${BORDLETTER}`;
  stift.fillText(inhoud, x, y, breed);
}

/** Zonder treinen staat er altijd waarom: `null` is geen gegevens, een lege lijst is een spoor zonder vertrek. */
export function legeMelding(regels: readonly Schermregel[] | null): string {
  return regels ? 'Geen vertrekkende treinen' : 'Vertrektijden nu niet bekend';
}

/** Ronde stationsklok met wijzers op de tijd in Nederland; vierkant vak met `x` en `y` linksboven. */
function tekenKlok(stift: Stift, [x, y, maat]: readonly [number, number, number], nu: number) {
  const [uur, minuut] = klok(new Date(nu).toISOString()).split(':').map(Number) as [number, number];
  stift.save();
  stift.translate(x, y);
  tekenWijzerplaat(stift, maat);
  stift.translate(maat / 2, maat / 2);
  stift.scale(maat / 256, maat / 256);
  stift.fillStyle = '#0d1a4a';
  for (const [deel, breed, lang] of [[(uur % 12) / 12 + minuut / 720, 18, 70], [minuut / 60, 13, 104]] as const) {
    stift.save();
    stift.rotate(deel * 2 * Math.PI);
    stift.fillRect(-breed / 2, -lang, breed, lang + 20);
    stift.restore();
  }
  stift.restore();
}

/** Scherm boven het perron: links het spoor met een klok eronder, rechts de eerstvolgende trein. Vak van 960 bij 288. */
export function tekenPerronscherm(stift: Stift, spoor: string, regels: readonly Schermregel[] | null, nu: number) {
  stift.save();
  stift.textBaseline = 'alphabetic';
  stift.textAlign = 'left';
  stift.fillStyle = '#0b3b91';
  stift.fillRect(0, 0, 960, 288);
  stift.fillStyle = DONKER;
  stift.fillRect(196, 14, 750, 260);
  stift.fillStyle = WIT;
  stift.fillRect(34, 14, 128, 124);
  stift.textAlign = 'center';
  tekst(stift, 'spoor', 98, 40, [700, 26], '#0b3b91');
  tekst(stift, spoor, 98, 126, [700, 100], '#0b3b91', 116);
  tekenKlok(stift, [34, 148, 128], nu);
  stift.textAlign = 'left';
  const [eerste, tweede] = regels?.filter((regel) => regel.spoor === spoor) ?? [];
  if (!eerste) tekst(stift, legeMelding(regels), 226, 162, [600, 52], WIT, 700);
  else {
    tekst(stift, klok(eerste.gepland), 216, 74, [600, 56]);
    const later = minutenTussen(eerste.gepland, eerste.verwacht);
    if (later > 0) tekst(stift, `+${later}`, 380, 74, [600, 48], ROOD);
    stift.textAlign = 'right';
    tekst(stift, eerste.treinsoort, 926, 68, [600, 36], WIT, 360);
    stift.textAlign = 'left';
    tekst(stift, zuiver(eerste.bestemming), 216, 146, [700, 66], WIT, 710);
    const onder = eerste.melding ?? (eerste.via.length > 0 ? `via ${eerste.via.map(zuiver).join(', ')}` : '');
    tekst(stift, onder, 216, 196, [500, 36], eerste.melding ? ROOD : WIT, 710);
  }
  if (tweede) tekst(stift, `hierna ${klok(tweede.gepland)}  ${zuiver(tweede.bestemming)}`, 216, 254, [500, 32], '#b9c6ea', 710);
  stift.restore();
}

const [REGEL_PX, REGELS, KOP_PX] = [66, 7, 60];
/** Om en om licht- en middenblauw, zoals het echte bord. */
const BANDEN = ['#1f5fbf', '#17479b'] as const;

function tekenRegel(stift: Stift, regel: Schermregel, y: number) {
  tekst(stift, klok(regel.gepland), 20, y + 45, [700, 38]);
  const later = minutenTussen(regel.gepland, regel.verwacht);
  if (later > 0) tekst(stift, `+${later}`, 130, y + 44, [700, 28], '#ffd6d1');
  tekst(stift, regel.treinsoort, 196, y + 43, [600, 25], WIT, 128);
  const onder = regel.melding ?? (regel.via.length > 0 ? `via ${regel.via.map(zuiver).join(', ')}` : '');
  tekst(stift, zuiver(regel.bestemming), 338, y + (onder ? 34 : 45), [700, 34], WIT, 500);
  tekst(stift, onder, 338, y + 57, [500, 20], regel.melding ? '#ffd6d1' : '#dbe6fa', 500);
  stift.fillStyle = WIT;
  stift.fillRect(872, y + 7, 72, REGEL_PX - 14);
  stift.textAlign = 'center';
  tekst(stift, regel.spoor, 908, y + 47, [700, 40], '#0b2f7a', 64);
  stift.textAlign = 'left';
}

/** Witte strook onderaan met de eerste storing die in de gegevens staat; zonder storing blijft hij weg. */
function tekenStoring(stift: Stift, regels: readonly Schermregel[]) {
  const regel = regels.find(({ melding }) => melding);
  if (!regel) return;
  const y = KOP_PX + REGELS * REGEL_PX;
  stift.fillStyle = '#ffffff';
  stift.fillRect(0, y, 960, 560 - y);
  stift.fillStyle = '#ffc917';
  stift.beginPath();
  for (const [px, py] of [[28, y + 4], [44, y + 33], [12, y + 33]] as const) stift.lineTo(px, py);
  stift.fill();
  tekst(stift, '!', 25, y + 31, [700, 24], '#14213d');
  const over = `${klok(regel.gepland)} ${zuiver(regel.bestemming)}: ${regel.melding}`;
  tekst(stift, over, 58, y + 27, [600, 22], '#14213d', 880);
}

/** Groot bord in de hal met alle treinen. Vak van 960 bij 560. */
export function tekenHalbord(stift: Stift, alle: readonly Schermregel[] | null, nu: number) {
  stift.save();
  stift.textBaseline = 'alphabetic';
  stift.fillStyle = '#0b2f7a';
  stift.fillRect(0, 0, 960, 560);
  stift.textAlign = 'left';
  tekst(stift, 'Vertrek', 20, 44, [700, 38]);
  tekst(stift, 'Departures', 178, 44, [500, 27], '#b9c6ea');
  stift.textAlign = 'right';
  tekst(stift, klok(new Date(nu).toISOString()), 940, 46, [700, 42]);
  stift.textAlign = 'left';
  const regels = alle ?? [];
  for (let i = 0; i < REGELS; i++) {
    stift.fillStyle = BANDEN[i % 2]!;
    stift.fillRect(0, KOP_PX + i * REGEL_PX, 960, REGEL_PX);
  }
  if (regels.length === 0) {
    stift.textAlign = 'center';
    tekst(stift, legeMelding(alle), 480, 330, [600, 60], WIT, 880);
    stift.textAlign = 'left';
  }
  regels.slice(0, REGELS).forEach((regel, i) => tekenRegel(stift, regel, KOP_PX + i * REGEL_PX));
  tekenStoring(stift, regels);
  stift.restore();
}

/** Wijzerplaat van de stationsklok, zonder wijzers. Vierkant vak. */
export function tekenWijzerplaat(stift: Stift, maat: number, achter = '#0b3b91') {
  stift.save();
  stift.scale(maat / 256, maat / 256);
  stift.fillStyle = achter;
  stift.fillRect(0, 0, 256, 256);
  stift.fillStyle = '#f4f4ee';
  stift.beginPath();
  stift.arc(128, 128, 122, 0, 7);
  stift.fill();
  stift.translate(128, 128);
  stift.fillStyle = '#0d1a4a';
  for (let i = 0; i < 60; i++) {
    const groot = i % 5 === 0;
    stift.fillRect(groot ? -5 : -1.5, -112, groot ? 10 : 3, groot ? 28 : 10);
    stift.rotate(Math.PI / 30);
  }
  stift.restore();
}
