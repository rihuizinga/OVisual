import { maakToeval } from '@/lib/rekenen/toeval';
import { politieUiterlijk, serviceUiterlijk } from '@/lib/3d/personage/werkkleding';
import { toonRij, type Rol } from '../hulp/rij';

/** Wie er in uniform op het station is: twee van de service en twee agenten. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 5) * 7919);
  const mensen = [serviceUiterlijk, serviceUiterlijk, politieUiterlijk, politieUiterlijk].map((maak) => maak(toeval));
  return toonRij(canvas, mensen.map((mens): Rol => [mens, { gebaar: 'staan' }]));
}
