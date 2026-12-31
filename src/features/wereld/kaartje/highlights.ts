import { BIEB, STARTPUNTEN, WERK } from '@/features/vliegen/kaart/punten';

// Alleen de ingebouwde bezienswaardigheden en activiteiten. De zoekkaart blijft apart.
export const highlights = [
  BIEB,
  ...STARTPUNTEN.filter(p => p.soort === 'kerk' || p.soort === 'plein' || p.soort === 'uitje'),
  ...WERK.filter(p => p.soort === 'school'),
];

type Punt = { index: number; x: number; y: number; afstand: number };
export type Vak = { links: number; top: number; breed: number; x: number; y: number; index: number };

export function kiesLabels(punten: Punt[], w: number, h: number, breedte: (i: number) => number) {
  const vakken: Vak[] = [];
  const max = Math.min(w, h) < 600 ? 4 : 6;
  // Geef de plek waar je naar kijkt voorrang. 'afstand' is in vierkante meters.
  const score = (p: Punt) => p.afstand + 1200 ** 2 * ((p.x - .5) ** 2 + (p.y - .5) ** 2);
  const kandidaten = punten.filter(p => p.afstand < 1800 ** 2).sort((a, b) => score(a) - score(b));
  for (const p of kandidaten) {
    const x = p.x * w, y = p.y * h;
    if (x < 6 || x > w - 6 || y < 68 || y > h - 54 || (x < 102 && y < 210)) continue;
    if (vakken.some(v => Math.hypot(v.x - x, v.y - y) < 38)) continue;
    const breed = Math.min(breedte(p.index), w * .48, 210);
    const links = Math.max(8, Math.min(x - breed / 2, w - breed - 8));
    for (const dy of [-52, 52, -82, 82]) {
      const top = y + dy;
      if (top < 76 || top > h - 82 || (links < 102 && top < 220)) continue;
      if (vakken.some(v => {
        if (links > v.links + v.breed + 10 || links + breed + 10 < v.links) return false;
        // Reserveer ook de ruimte tussen het opschrift en de stip voor de lijn.
        return Math.min(top, y) - 19 < Math.max(v.top, v.y) + 19
          && Math.max(top, y) + 19 > Math.min(v.top, v.y) - 19;
      })) continue;
      vakken.push({ links, top, breed, x, y, index: p.index });
      break;
    }
    if (vakken.length === max) break;
  }
  return vakken;
}
