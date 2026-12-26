import type { Raam, Vlak } from './typen';

/** Straal van de hoeken van een raam: ruim bij een smalle deurruit, bescheiden bij een breed raam. */
export function hoekstraal({ van, tot, onder, boven }: Vlak): number {
  const [breed, hoog] = [tot - van, boven - onder];
  return breed < 0.6 * hoog ? Math.min(0.16, breed * 0.42) : Math.min(0.1, hoog * 0.3);
}

/** Afstand tot de rand van een rechthoek met ronde hoeken, in meters: binnen negatief, buiten positief. */
export function randafstand({ van, tot, onder, boven }: Vlak, straal: number, langs: number, hoogte: number): number {
  const x = Math.abs(langs - (van + tot) / 2) - (tot - van) / 2 + straal;
  const y = Math.abs(hoogte - (onder + boven) / 2) - (boven - onder) / 2 + straal;
  return Math.hypot(Math.max(x, 0), Math.max(y, 0)) + Math.min(Math.max(x, y), 0) - straal;
}

/** Punten rondom een raam, `extra` meter naar buiten; elke ring heeft evenveel punten, zodat ringen op elkaar passen. */
export function randpunten(raam: Raam, extra = 0, perHoek = 4): (readonly [langs: number, hoogte: number])[] {
  const straal = hoekstraal(raam);
  const uit: (readonly [number, number])[] = [];
  const hoeken = [[raam.tot, raam.boven, 0], [raam.van, raam.boven, 1], [raam.van, raam.onder, 2], [raam.tot, raam.onder, 3]] as const;
  for (const [x, y, kwart] of hoeken) {
    const [mx, my] = [x + (kwart === 0 || kwart === 3 ? -straal : straal), y + (kwart < 2 ? -straal : straal)];
    for (let i = 0; i < perHoek; i++) {
      const hoek = ((kwart + i / (perHoek - 1)) * Math.PI) / 2;
      uit.push([mx + Math.cos(hoek) * (straal + extra), my + Math.sin(hoek) * (straal + extra)]);
    }
  }
  return uit;
}
