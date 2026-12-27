import { maakToeval } from '@/lib/3d/mensen/bezetting';
import { reisinformatieUiterlijk, schoonmakerUiterlijk, serviceUiterlijk, winkelUiterlijk } from '@/lib/3d/personage/werkkleding';
import { toonRij } from '../hulp/rij';

/** Schoonmakers met elk gereedschap, en mensen van de winkel, de service en de reisinformatie. */
export function toon(canvas: HTMLCanvasElement) {
  const toeval = maakToeval(Number(new URLSearchParams(location.search).get('stel') ?? 4) * 7919);
  toonRij(
    canvas,
    [
      [schoonmakerUiterlijk(toeval, 'kar'), { gebaar: 'staan' }],
      [schoonmakerUiterlijk(toeval, 'dweil'), { gebaar: 'schoonmaken' }],
      [schoonmakerUiterlijk(toeval, 'grijper'), { gebaar: 'schoonmaken' }],
      [schoonmakerUiterlijk(toeval, 'doek'), { gebaar: 'schoonmaken' }],
      [schoonmakerUiterlijk(toeval, 'kar'), { gebaar: 'schoonmaken' }],
      [winkelUiterlijk(toeval), { gebaar: 'pakken' }],
      [winkelUiterlijk(toeval), { gebaar: 'handenwassen' }],
      [serviceUiterlijk(toeval), { gebaar: 'praten' }],
      [reisinformatieUiterlijk(toeval), { gebaar: 'praten' }],
    ],
    2.2,
  );
}
