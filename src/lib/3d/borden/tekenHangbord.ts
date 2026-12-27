import type { Haltevertrek } from '@/services/ov/types';
import { klok, minutenTussen } from '@/lib/nederlandseTijd';
import { wachttijd } from '../bus/halte/tekenBorden';
import { BORDLETTER } from './tekenSpoorbord';
import { legeMelding, type Schermregel } from './tekenVertrekscherm';

type Stift = CanvasRenderingContext2D;

export const REGELBORD_PX = [768, 208] as const;
export const TRAMBORD_PX = [768, 416] as const;
const ORANJE = '#ff9d1e';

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

/** Blauw bord met drie oranje regels op zwart: de eerstvolgende treinen met tijd, bestemming en spoor. */
export function tekenRegelbord(stift: Stift, regels: readonly Schermregel[] | null) {
  const [breed, hoog] = REGELBORD_PX;
  stift.fillStyle = '#0b3b91';
  stift.fillRect(0, 0, breed, hoog);
  stift.fillStyle = '#0a0a0c';
  stift.fillRect(12, 12, breed - 24, hoog - 24);
  stift.textBaseline = 'middle';
  stift.textAlign = 'left';
  if (!regels?.length) return schrijf(stift, legeMelding(regels), 40, hoog / 2, 48, ORANJE, breed - 80);
  regels.slice(0, 3).forEach(({ gepland, verwacht, bestemming, spoor, melding }, i) => {
    const y = 46 + i * 58;
    const later = minutenTussen(gepland, verwacht);
    schrijf(stift, klok(gepland), 32, y, 42, ORANJE);
    if (later > 0) schrijf(stift, `+${later}`, 150, y, 34, ORANJE, 60);
    schrijf(stift, melding ? `${bestemming}: ${melding}` : bestemming, 222, y, 42, ORANJE, 390);
    schrijf(stift, `sp ${spoor}`, 640, y, 42, ORANJE, 96);
  });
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
