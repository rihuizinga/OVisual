import type { Product } from '@/lib/winkel/producten';

export type Stift = CanvasRenderingContext2D;

/** Tekenvlak van één product, in centimeters; y loopt omlaag. */
export interface Doek {
  stift: Stift;
  b: number;
  h: number;
  product: Product;
}

/** Vaste reeks per product: een zaadje of vlekje ligt elke keer op dezelfde plek. */
export function strooi(naam: string) {
  let stand = 7;
  for (const letter of naam) stand = (stand * 31 + letter.charCodeAt(0)) % 2147483647;
  return () => ((stand = (stand * 16807) % 2147483647) - 1) / 2147483646;
}

export function vak(stift: Stift, kleur: string | CanvasGradient, x: number, y: number, b: number, h: number, rond = 0) {
  stift.fillStyle = kleur;
  stift.beginPath();
  stift.roundRect(x, y, b, h, rond);
  stift.fill();
}

export function bol(stift: Stift, kleur: string, x: number, y: number, rx: number, ry = rx, draai = 0) {
  stift.fillStyle = kleur;
  stift.beginPath();
  stift.ellipse(x, y, rx, ry, draai, 0, Math.PI * 2);
  stift.fill();
}

export function verloop(stift: Stift, [x0, y0, x1, y1]: readonly [number, number, number, number], ...kleuren: string[]) {
  const over = stift.createLinearGradient(x0, y0, x1, y1);
  kleuren.forEach((kleur, i) => over.addColorStop(i / (kleuren.length - 1), kleur));
  return over;
}

/** Lichter of donkerder; `deel` van -1 (zwart) tot 1 (wit). */
export function meng(kleur: string, deel: number): string {
  const doel = deel > 0 ? 255 : 0;
  const kanaal = (i: number) => {
    const waarde = parseInt(kleur.slice(1 + i * 2, 3 + i * 2), 16);
    return Math.round(waarde + (doel - waarde) * Math.abs(deel)).toString(16).padStart(2, '0');
  };
  return `#${kanaal(0)}${kanaal(1)}${kanaal(2)}`;
}

/** Zwarte of witte letters, wat het best te lezen is. */
export function leesbaar(kleur: string): string {
  const [r, g, b] = [0, 1, 2].map((i) => parseInt(kleur.slice(1 + i * 2, 3 + i * 2), 16)) as [number, number, number];
  return r * 0.3 + g * 0.59 + b * 0.11 > 150 ? '#1d1b22' : '#ffffff';
}

/** Rond een product valt het licht weg aan de zijkanten. */
export function rondeSchaduw({ stift, b, h }: Doek, kracht = 0.3) {
  const over = stift.createLinearGradient(0, 0, b, 0);
  over.addColorStop(0, `rgba(0,0,0,${kracht})`);
  over.addColorStop(0.22, 'rgba(255,255,255,0.1)');
  over.addColorStop(0.3, 'rgba(255,255,255,0.28)');
  over.addColorStop(0.38, 'rgba(255,255,255,0)');
  over.addColorStop(0.7, 'rgba(0,0,0,0)');
  over.addColorStop(1, `rgba(0,0,0,${kracht})`);
  stift.fillStyle = over;
  stift.fillRect(0, 0, b, h);
}
