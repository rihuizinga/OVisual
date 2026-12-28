import { expect, test } from 'vitest';
import { POORTBORD_BREED, tekenPoortbord, type Poortbord } from './tekenPoortbord';

/** Een stift die onthoudt welke tekst waar komt. */
function leesBord(bord: Poortbord) {
  const teksten: [string, number][] = [];
  const stift = new Proxy({} as Record<string, unknown>, {
    get: (doel, naam: string) => (naam === 'fillText' ? (tekst: string, x: number) => void teksten.push([tekst, x])
      : doel[naam] ?? (() => {})),
  });
  tekenPoortbord(stift as unknown as CanvasRenderingContext2D, bord);
  return teksten;
}

const BORDEN = [['links', '1', '2'], ['rechts', '3', '4']] as const;

test.each(BORDEN)('bord naar %s: sporen van laag naar hoog en twee regels tekst', (kant, a, b) => {
  const teksten = leesBord({ kant, sporen: [a, b], regels: ['Den Haag', 'Centraal'] });
  const x = (wat: string) => teksten.find(([tekst]) => tekst === wat)![1];
  expect(x(a)).toBeLessThan(x(b));
  expect(teksten.filter(([tekst]) => tekst === 'spoor')).toHaveLength(2);
  expect(x('Den Haag')).toBe(x('Centraal'));
  // De pijl staat aan de buitenkant, dus de tekst staat juist aan de andere kant van de sporen.
  expect(x('Centraal') > x(b)).toBe(kant === 'links');
  expect(teksten.every(([, plek]) => plek >= 0 && plek <= POORTBORD_BREED)).toBe(true);
});
