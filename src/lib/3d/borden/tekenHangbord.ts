import type { Haltevertrek } from '@/services/ov/types';
import { klok, minutenTussen } from '@/lib/nederlandseTijd';
import { wachttijd } from '../bus/halte/tekenBorden';
import { BORDLETTER } from './tekenSpoorbord';
import { legeMelding, type Schermregel } from './tekenVertrekscherm';

type Stift = CanvasRenderingContext2D;

export const REGELBORD_PX = [1152, 336] as const;
export const TRAMBORD_PX = [768, 416] as const;
const ORANJE = '#ffa21a';
/** Dikte van de blauwe rand, en de afstand tussen de lampjes. */
const [RAND_PX, PUNT_PX] = [34, 7];

/** De trams die nog komen, op volgorde. Null als de tijden niet bekend zijn. */
export function komendeTrams(ritten: readonly Haltevertrek[] | null, nu: number): Haltevertrek[] | null {
  return ritten?.filter(({ soort, verwacht }) => soort === 'tram' && Date.parse(verwacht) > nu - 30_000)
    .sort((a, b) => a.verwacht.localeCompare(b.verwacht)) ?? null;
}

function schrijf(stift: Stift, inhoud: string, x: number, y: number, maat: number, kleur: string, breed?: number) {
  stift.fillStyle = kleur;
  stift.font = `600 ${maat}px ${BORDLETTER}`;
  stift.fillText(inhoud, x, y, breed);
}

/** Donkere lijnen over de letters: zo lijken ze van lampjes gemaakt, met genoeg over om ze te lezen. */
function maakPunten(stift: Stift, x: number, y: number, breed: number, hoog: number) {
  stift.fillStyle = '#0a0a0c';
  for (let a = x; a < x + breed; a += PUNT_PX) stift.fillRect(a, y, 2, hoog);
  for (let b = y; b < y + hoog; b += PUNT_PX) stift.fillRect(x, b, breed, 2);
}

/** Blauw bord met drie amberkleurige puntregels op zwart: de eerstvolgende treinen met tijd, bestemming en spoor. */
export function tekenRegelbord(stift: Stift, regels: readonly Schermregel[] | null) {
  const [breed, hoog] = REGELBORD_PX;
  stift.fillStyle = '#0b3b91';
  stift.fillRect(0, 0, breed, hoog);
  stift.fillStyle = '#0a0a0c';
  stift.fillRect(RAND_PX, RAND_PX, breed - 2 * RAND_PX, hoog - 2 * RAND_PX);
  stift.textBaseline = 'middle';
  stift.textAlign = 'left';
  if (!regels?.length) schrijf(stift, legeMelding(regels), 64, hoog / 2, 76, ORANJE, breed - 128);
  regels?.slice(0, 3).forEach(({ gepland, verwacht, bestemming, spoor, melding }, i) => {
    const y = 80 + i * 90;
    const later = minutenTussen(gepland, verwacht);
    schrijf(stift, klok(gepland), 54, y, 70, ORANJE);
    if (later > 0) schrijf(stift, `+${later}`, 244, y, 56, ORANJE, 90);
    // Op zo'n korte regel past geen reden; die staat op de blauwe schermen.
    const rijdt = !melding?.startsWith('Rijdt niet');
    schrijf(stift, bestemming, 346, y, 70, ORANJE, rijdt ? 570 : 460);
    if (rijdt) schrijf(stift, `sp ${spoor}`, 944, y, 70, ORANJE, 154);
    else schrijf(stift, 'rijdt niet', 830, y, 62, ORANJE, 268);
  });
  maakPunten(stift, RAND_PX, RAND_PX, breed - 2 * RAND_PX, hoog - 2 * RAND_PX);
}

/** Scherm met de vertrektijden van de trams: lijn, bestemming en wachttijd. */
export function tekenTrambord(stift: Stift, ritten: readonly Haltevertrek[] | null, nu: number) {
  const [breed, hoog] = TRAMBORD_PX;
  stift.fillStyle = '#0b2f7a';
  stift.fillRect(0, 0, breed, hoog);
  stift.textBaseline = 'middle';
  stift.textAlign = 'left';
  schrijf(stift, 'Vertrek trams', 24, 40, 40, '#ffffff');
  schrijf(stift, klok(new Date(nu).toISOString()), 640, 40, 40, '#ffffff');
  stift.fillStyle = '#f2f5f9';
  stift.fillRect(0, 78, breed, hoog - 78);
  const trams = komendeTrams(ritten, nu);
  if (!trams?.length) {
    return schrijf(stift, trams ? 'Geen vertrekkende trams' : 'Vertrektijden nu niet bekend', 40, 246, 46, '#14213d', breed - 80);
  }
  trams.slice(0, 5).forEach((tram, i) => {
    const y = 112 + i * 66;
    stift.fillStyle = tram.kleur ?? '#14213d';
    stift.fillRect(24, y - 25, 78, 50);
    stift.textAlign = 'center';
    schrijf(stift, tram.lijn, 63, y + 2, 38, '#ffffff', 70);
    stift.textAlign = 'left';
    schrijf(stift, tram.bestemming, 124, y + 2, 40, '#14213d', 450);
    schrijf(stift, wachttijd(tram, nu), 600, y + 2, 40, '#14213d', 148);
  });
}
