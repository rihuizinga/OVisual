import type { Coordinaat } from '@/services/ov/types';

const BRON = 'https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/standaard/EPSG:3857';
/** Je ziet een paar kilometer om je heen; de tegels staan kleiner dan ze zijn, zodat ze scherp blijven. */
export const [ZOOM, TEGEL_PX] = [14, 192];

export interface Kaarttegel {
  adres: string;
  /** Afstand tot het midden van het scherm, in pixels. */
  links: number;
  boven: number;
}

/** De stukken kaart die een scherm van deze maat vullen, met `midden` precies in het midden. De stukken bij het midden komen eerst. */
export function kaarttegels({ lat, lng }: Coordinaat, breed: number, hoog: number): Kaarttegel[] {
  const aantal = 2 ** ZOOM;
  const x = ((lng + 180) / 360) * aantal;
  const y = ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * aantal;
  const [halfX, halfY] = [breed / 2 / TEGEL_PX, hoog / 2 / TEGEL_PX];
  const tegels: Kaarttegel[] = [];
  for (let kolom = Math.floor(x - halfX); kolom < x + halfX; kolom++) {
    for (let rij = Math.floor(y - halfY); rij < y + halfY; rij++) {
      tegels.push({ adres: `${BRON}/${ZOOM}/${kolom}/${rij}.png`, links: (kolom - x) * TEGEL_PX, boven: (rij - y) * TEGEL_PX });
    }
  }
  const ver = ({ links, boven }: Kaarttegel) => Math.hypot(links + TEGEL_PX / 2, boven + TEGEL_PX / 2);
  return tegels.sort((a, b) => ver(a) - ver(b));
}
