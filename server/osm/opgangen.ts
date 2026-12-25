import type { Opgang } from '../../src/services/ov/types.ts';
import { binnen } from './meetkunde.ts';
import type { Padnet } from './verdiepingen.ts';

/** Trappen die op een perron beginnen en waarvan beide verdiepingen bekend zijn. */
export function zoekOpgangen({ knopen, lijnstukken }: Padnet, perrons: [number, number][][], perronniveau: number): Opgang[] {
  return lijnstukken.flatMap(({ van, naar, trap }): Opgang[] => {
    const [a, b] = [knopen.get(van)!, knopen.get(naar)!];
    if (!trap || a.niveau === b.niveau) return [];
    const begin = [a, b].find((knoop) => Math.abs(knoop.niveau - perronniveau) < 0.5 && perrons.some((perron) => binnen(knoop, perron)));
    if (!begin) return [];
    const [laag, hoog] = a.niveau < b.niveau ? [a, b] : [b, a];
    return [{
      laag: { lat: laag.lat, lng: laag.lng },
      hoog: { lat: hoog.lat, lng: hoog.lng },
      richting: begin === laag ? 'omhoog' : 'omlaag',
    }];
  });
}
