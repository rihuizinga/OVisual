import type { Plattegrond } from '@/services/ov/types';
import type { Grond } from '../../../wegen/grond';
import ingepakt from './delftkaart.txt?raw';

/** Alleen voor tests: de echte kaart rond station Delft van 26 december 2026 (BGT en OpenStreetMap), 190 meter alle kanten op. */
export async function leesDelft(): Promise<Grond & { plattegrond: Plattegrond }> {
  const bytes = Uint8Array.from(atob(ingepakt), (teken) => teken.charCodeAt(0));
  const lezer = new DecompressionStream('gzip');
  const schrijver = lezer.writable.getWriter();
  void schrijver.write(bytes).then(() => schrijver.close());
  return JSON.parse(await new Response(lezer.readable).text()) as Grond & { plattegrond: Plattegrond };
}
