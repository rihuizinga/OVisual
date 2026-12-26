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

/** Scherm boven het perron: links het spoor, rechts de eerstvolgende trein. Vak van 960 bij 288. */
export function tekenPerronscherm(stift: Stift, spoor: string, regels: readonly Schermregel[] | null, nu: number) {
  stift.save();
  stift.textBaseline = 'alphabetic';
  stift.textAlign = 'left';
  stift.fillStyle = '#0b3b91';
  stift.fillRect(0, 0, 960, 288);
  stift.fillStyle = DONKER;
  stift.fillRect(196, 14, 750, 260);
  stift.fillStyle = WIT;
  stift.fillRect(20, 44, 156, 156);
  tekst(stift, 'spoor', 60, 80, [700, 30], '#0b3b91');
  stift.textAlign = 'center';
  tekst(stift, spoor, 98, 182, [700, 104], '#0b3b91', 140);
  tekst(stift, klok(new Date(nu).toISOString()), 98, 256, [600, 44]);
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

/** Groot bord in de hal met alle treinen. Vak van 960 bij 560. */
export function tekenHalbord(stift: Stift, alle: readonly Schermregel[] | null, nu: number) {
  stift.save();
  stift.textBaseline = 'alphabetic';
  stift.fillStyle = '#0b3b91';
  stift.fillRect(0, 0, 960, 560);
  stift.textAlign = 'left';
  tekst(stift, 'Vertrek', 26, 56, [700, 44]);
  tekst(stift, 'Departures', 210, 56, [500, 30], '#b9c6ea');
  stift.textAlign = 'right';
  tekst(stift, klok(new Date(nu).toISOString()), 934, 58, [700, 48]);
  stift.textAlign = 'left';
  stift.fillStyle = DONKER;
  stift.fillRect(12, 78, 936, 470);
  const regels = alle ?? [];
  if (regels.length === 0) {
    stift.textAlign = 'center';
    tekst(stift, legeMelding(alle), 480, 330, [600, 60], WIT, 880);
    stift.textAlign = 'left';
  }
  regels.slice(0, 7).forEach((regel, i) => {
    const y = 78 + i * 67;
    if (i % 2 === 1) {
      stift.fillStyle = '#13225a';
      stift.fillRect(12, y, 936, 67);
    }
    tekst(stift, klok(regel.gepland), 28, y + 46, [600, 38]);
    const later = minutenTussen(regel.gepland, regel.verwacht);
    if (later > 0) tekst(stift, `+${later}`, 138, y + 46, [600, 30], ROOD);
    tekst(stift, zuiver(regel.bestemming), 210, y + 34, [600, 34], WIT, 440);
    const onder = regel.melding ?? (regel.via.length > 0 ? `via ${regel.via.map(zuiver).join(', ')}` : '');
    tekst(stift, onder, 210, y + 59, [500, 20], regel.melding ? ROOD : '#b9c6ea', 440);
    tekst(stift, regel.treinsoort, 670, y + 46, [500, 28], WIT, 170);
    stift.fillStyle = WIT;
    stift.fillRect(866, y + 9, 66, 50);
    stift.textAlign = 'center';
    tekst(stift, regel.spoor, 899, y + 48, [700, 40], '#0b3b91', 60);
    stift.textAlign = 'left';
  });
  stift.restore();
}

/** Wijzerplaat van de stationsklok, zonder wijzers. Vierkant vak. */
export function tekenWijzerplaat(stift: Stift, maat: number) {
  stift.save();
  stift.scale(maat / 256, maat / 256);
  stift.fillStyle = '#0b3b91';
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
