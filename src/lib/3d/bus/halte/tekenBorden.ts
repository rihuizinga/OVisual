import { klok, minutenTussen } from '@/lib/nederlandseTijd';
import type { Haltevertrek } from '@/services/ov/types';
import { BORDLETTER } from '../../borden/tekenSpoorbord';
import { kennenWe, TE_LAAT_S } from '../rit/planning';
import type { Stift } from '../../station/basis/tekenvel';

export const SCHERM = { b: 380, h: 172 } as const;
export const HALTEBORD = { b: 124, h: 200 } as const;
/** Zoveel ritten passen op een scherm. */
const REGELS = 3;
const NIET_TE_ZIEN = 'hier nog niet te zien';
const [DONKER, WIT, ZACHT, ROOD] = ['#0d1018', '#eef0f4', '#aab4c8', '#ff8a80'];
/** Voor een lijn waarvan we de kleur niet weten. */
const LIJNGRIJS = '#4a5568';

const letter = (dikte: number, maat: number) => `${dikte} ${maat}px ${BORDLETTER}`;

/** Wat er rechts staat: minuten als we het echt weten, anders de tijd uit de dienstregeling. */
export function wachttijd({ gepland, verwacht, live, vervalt }: Haltevertrek, nu: number): string {
  if (vervalt) return 'rijdt niet';
  if (!live) return klok(gepland);
  const over = minutenTussen(new Date(nu).toISOString(), verwacht);
  return over < 1 ? 'nu' : `${over} min`;
}

/** Zonder ritten staat er altijd waarom: `null` is geen gegevens. */
export const leegScherm = (alle: readonly Haltevertrek[] | null) => (alle ? 'Geen vertrek binnenkort' : 'Tijden nu niet bekend');

/** Staat deze rit er in de wereld nog, of komt hij nog, ook al is het zijn tijd geweest? */
export type Nogvraag = (rit: string) => boolean;

/** De eerstvolgende ritten van een perron. Een rit gaat pas van het bord als hij weg is, of als hij niet meer komt. */
export const bijPerron = (alle: readonly Haltevertrek[] | null, perron: string, nu: number, nogNietWeg: Nogvraag): Haltevertrek[] =>
  (alle ?? []).filter((rit) => rit.perron === perron && (nogNietWeg(rit.rit) || Date.parse(rit.verwacht) > nu - TE_LAAT_S * 1000))
    .slice(0, REGELS);

/** Rijdt deze rit in het echt wel, maar kunnen we hem hier niet laten zien, dan staat dat erbij. */
export const kanttekening = (rit: Haltevertrek) => (rit.vervalt || kennenWe(rit) ? null : NIET_TE_ZIEN);

function lijnvlak(stift: Stift, lijn: string, kleur: string | null, [x, y, b, h]: readonly [number, number, number, number]) {
  stift.fillStyle = kleur ?? LIJNGRIJS;
  stift.beginPath();
  stift.roundRect(x, y, b, h, 5);
  stift.fill();
  stift.fillStyle = WIT;
  stift.textAlign = 'center';
  stift.fillText(lijn, x + b / 2, y + h * 0.77, b - 6);
}

/** Donker scherm met de klok, de perronletter en de eerstvolgende ritten. */
export function tekenScherm(stift: Stift, perron: string, ritten: readonly Haltevertrek[], leeg: string, nu: number) {
  const { b, h } = SCHERM;
  stift.fillStyle = DONKER;
  stift.fillRect(0, 0, b, h);
  stift.textBaseline = 'alphabetic';
  stift.textAlign = 'left';
  stift.fillStyle = WIT;
  stift.font = letter(700, 24);
  stift.fillText(`Perron ${perron}`, 12, 31);
  stift.textAlign = 'right';
  stift.fillText(klok(new Date(nu).toISOString()), b - 12, 31);
  if (ritten.length === 0) {
    stift.textAlign = 'center';
    stift.font = letter(600, 24);
    stift.fillText(leeg, b / 2, 104, b - 24);
  }
  ritten.forEach((rit, i) => {
    const y = 44 + i * 42;
    stift.font = letter(700, 24);
    lijnvlak(stift, rit.lijn, rit.kleur, [12, y, 58, 34]);
    stift.fillStyle = rit.vervalt ? ROOD : rit.live ? WIT : ZACHT;
    stift.textAlign = 'right';
    stift.font = letter(700, 23);
    stift.fillText(wachttijd(rit, nu), b - 12, y + 26, 84);
    stift.fillStyle = WIT;
    stift.textAlign = 'left';
    stift.font = letter(600, 22);
    const erbij = kanttekening(rit);
    stift.fillText(rit.bestemming, 80, y + (erbij ? 17 : 26), 196);
    if (!erbij) return;
    stift.fillStyle = ZACHT;
    stift.font = letter(600, 15);
    stift.fillText(erbij, 80, y + 34, 196);
  });
}

function busje(stift: Stift, x: number, y: number) {
  stift.fillStyle = WIT;
  stift.beginPath();
  stift.roundRect(x, y, 34, 28, 5);
  stift.fill();
  stift.fillStyle = '#123a7c';
  stift.fillRect(x + 4, y + 5, 26, 11);
  stift.beginPath();
  for (const wx of [9, 25]) stift.arc(x + wx, y + 22, 2.6, 0, 7);
  stift.fill();
  stift.fillStyle = WIT;
  for (const wx of [5, 24]) stift.fillRect(x + wx, y + 27, 5, 6);
}

/** Met een beugel op het dak is het een tram. */
function beugel(stift: Stift, x: number, y: number) {
  stift.strokeStyle = WIT;
  stift.lineWidth = 2;
  stift.beginPath();
  for (const [i, [bx, by]] of ([[17, 0], [11, -5], [17, -10], [8, -10], [26, -10]] as const).entries()) {
    if (i === 0) stift.moveTo(x + bx, y + by);
    else stift.lineTo(x + bx, y + by);
  }
  stift.stroke();
}

/** Bord op de haltepaal: een bus of tram, de perronletter en de lijnen die hier volgens de dienstregeling vertrekken. */
export function tekenHaltebord(stift: Stift, naam: string, perron: string, lijnen: readonly string[], soort: 'bus' | 'tram') {
  const { b, h } = HALTEBORD;
  stift.fillStyle = '#e8eaee';
  stift.fillRect(0, 0, b, h);
  stift.fillStyle = '#123a7c';
  stift.fillRect(0, 0, b, 78);
  busje(stift, 12, 20);
  if (soort === 'tram') beugel(stift, 12, 20);
  stift.textBaseline = 'alphabetic';
  stift.textAlign = 'center';
  stift.fillStyle = WIT;
  stift.font = letter(700, 58);
  stift.fillText(perron, 86, 60);
  stift.fillStyle = '#123a7c';
  stift.font = letter(700, 15);
  stift.fillText(naam, b / 2, 98, b - 10);
  stift.font = letter(700, 24);
  if (lijnen.length === 0) {
    stift.font = letter(600, 14);
    stift.fillText('geen vaste lijn', b / 2, 140, b - 12);
  }
  lijnen.forEach((lijn, i) => {
    const [kolom, rij] = [i % 2, Math.floor(i / 2)];
    lijnvlak(stift, lijn, '#123a7c', [8 + kolom * 56, 110 + rij * 40, 52, 34]);
  });
}
