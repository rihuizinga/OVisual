import { maakToeval, type Stift } from '../../basis/tekenvel';

export const MOZAIEK_PX = [768, 512] as const;
const [KOLOMMEN, RIJEN] = [22, 15];
const LICHT = ['#f4f3ee', '#efeee9', '#e6e6e3', '#d9dadb', '#cdd0d3', '#f7f6f2'];
const DONKER = ['#1c3a86', '#1b2a55', '#16181c', '#16181c', '#3b3f45'];
/** Deel van de scherven dat donker is. */
const DONKER_DEEL = 0.17;
/** Zo ver trekt een scherf zich terug van de voeg. */
const VOEG = 0.09;

type Hoek = readonly [x: number, y: number];

/** Gebroken tegels in grillige vormen: vooral wit en lichtgrijs, met losse donkerblauwe en zwarte stukken. Sluit rondom aan. */
export function tekenMozaiek(stift: Stift) {
  const [breed, hoog] = MOZAIEK_PX;
  const toeval = maakToeval(41);
  stift.fillStyle = '#b4b6b8';
  stift.fillRect(0, 0, breed, hoog);
  const [db, dh] = [breed / KOLOMMEN, hoog / RIJEN];
  const schuif = Array.from({ length: KOLOMMEN * (RIJEN + 1) }, () => [(toeval() - 0.5) * 0.8, (toeval() - 0.5) * 0.8] as const);
  const punt = (i: number, j: number): Hoek => {
    const [sx, sy] = schuif[j * KOLOMMEN + (i % KOLOMMEN)]!;
    return [(i + sx) * db, (j + sy) * dh];
  };
  const scherf = (hoeken: readonly Hoek[]) => {
    const kleuren = toeval() < DONKER_DEEL ? DONKER : LICHT;
    stift.fillStyle = kleuren[Math.floor(toeval() * kleuren.length)]!;
    const [mx, my] = [0, 1].map((as) => hoeken.reduce((som, hoek) => som + hoek[as]!, 0) / hoeken.length) as [number, number];
    // De stukken op de rand tekenen we aan beide kanten, zodat je de naad niet ziet.
    for (const weg of [0, -breed]) {
      stift.beginPath();
      for (const [x, y] of hoeken) stift.lineTo(x + (mx - x) * VOEG + weg, y + (my - y) * VOEG);
      stift.fill();
    }
  };
  for (let j = 0; j < RIJEN; j++) {
    for (let i = 0; i < KOLOMMEN; i++) {
      const [a, b, c, d] = [punt(i, j), punt(i + 1, j), punt(i + 1, j + 1), punt(i, j + 1)];
      const breuk = toeval();
      if (breuk < 0.35) for (const deel of [[a, b, c], [a, c, d]]) scherf(deel);
      else if (breuk < 0.7) for (const deel of [[a, b, d], [b, c, d]]) scherf(deel);
      else scherf([a, b, c, d]);
    }
  }
}
