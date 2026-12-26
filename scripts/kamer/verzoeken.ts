import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export interface Verzoek {
  id: string;
  tijd: string;
  tekst: string;
}
const MAX_TEKST = 500;

/** Briefjes voor de hoofdarchitect. We leggen ze alleen neer; of iemand ze oppakt, weet deze kamer niet. */
export function maakVerzoeken(map: string) {
  const bestand = join(map, 'verzoeken.jsonl');
  return {
    lees(): Verzoek[] {
      try {
        return readFileSync(bestand, 'utf8')
          .split('\n')
          .filter(Boolean)
          .map((regel) => JSON.parse(regel) as Verzoek);
      } catch {
        return [];
      }
    },
    leg(tekst: unknown): Verzoek | undefined {
      if (typeof tekst !== 'string' || !tekst.trim() || tekst.length > MAX_TEKST) return undefined;
      const verzoek = { id: randomUUID().slice(0, 8), tijd: new Date().toISOString(), tekst: tekst.trim() };
      mkdirSync(map, { recursive: true });
      appendFileSync(bestand, `${JSON.stringify(verzoek)}\n`);
      return verzoek;
    },
  };
}
export type Verzoeken = ReturnType<typeof maakVerzoeken>;
