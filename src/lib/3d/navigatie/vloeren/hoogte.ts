import { PERRON_Y, SPOOR_Y, VERDIEPING_M } from '../../spoor/wereld';

/** Wereldhoogte van een verdieping: 0 is de straat. */
export const hoogteVanNiveau = (niveau: number): number => niveau * VERDIEPING_M;

/** Bovenkant van een treinperron. Ook een perron op straathoogte steekt boven de straat uit, want het spoor ligt in het ballastbed. */
export const hoogteVanPerron = (perronniveau: number): number => hoogteVanNiveau(perronniveau) + PERRON_Y;

export const hoogteVanSpoor = (perronniveau: number): number => hoogteVanNiveau(perronniveau) + SPOOR_Y;

/** Hoogte van een punt op een trap die op het perron uitkomt; tussen twee verdiepingen loopt hij gelijkmatig. */
export function hoogteOpTrap(niveau: number, perronniveau: number): number {
  const opPerron = Math.max(0, 1 - Math.abs(niveau - perronniveau));
  return hoogteVanNiveau(niveau) + PERRON_Y * opPerron;
}
