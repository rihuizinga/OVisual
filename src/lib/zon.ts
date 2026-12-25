import type { Coordinaat } from '@/services/ov/types';

const RAD = Math.PI / 180;

export interface Zonnestand {
  /** Graden boven de horizon; negatief als de zon onder is. */
  hoogte: number;
  /** Kompasrichting in graden, met de klok mee vanaf het noorden. */
  azimut: number;
}

/** Stand van de zon, op ongeveer een halve graad nauwkeurig. */
export function zonnestand(moment: number, { lat, lng }: Coordinaat): Zonnestand {
  const dagen = moment / 86_400_000 - 10_957.5;
  const anomalie = (357.529 + 0.98560028 * dagen) * RAD;
  const lengte = (280.459 + 0.98564736 * dagen + 1.915 * Math.sin(anomalie) + 0.02 * Math.sin(2 * anomalie)) * RAD;
  const helling = 23.439 * RAD;
  const klimming = Math.atan2(Math.cos(helling) * Math.sin(lengte), Math.cos(lengte));
  const declinatie = Math.asin(Math.sin(helling) * Math.sin(lengte));
  const uurhoek = (280.46062 + 360.98564737 * dagen + lng) * RAD - klimming;
  const breedte = lat * RAD;
  const hoogte = Math.asin(Math.sin(breedte) * Math.sin(declinatie) + Math.cos(breedte) * Math.cos(declinatie) * Math.cos(uurhoek));
  const zuid = Math.atan2(Math.sin(uurhoek), Math.cos(uurhoek) * Math.sin(breedte) - Math.tan(declinatie) * Math.cos(breedte));
  return { hoogte: hoogte / RAD, azimut: (((zuid / RAD + 180) % 360) + 360) % 360 };
}
