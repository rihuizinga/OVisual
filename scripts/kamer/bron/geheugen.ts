import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Kleine JSON-bestanden in `.huiskamer/`; die map staat niet in git. */
export function maakGeheugen(project: string) {
  const map = join(project, '.huiskamer');
  return {
    lees<T>(naam: string, anders: T): T {
      try {
        return JSON.parse(readFileSync(join(map, `${naam}.json`), 'utf8')) as T;
      } catch {
        return anders;
      }
    },
    /** Eerst helemaal schrijven, dan pas omwisselen: een half bestand kan niet. */
    bewaar(naam: string, inhoud: unknown): void {
      mkdirSync(map, { recursive: true });
      const tijdelijk = join(map, `${naam}.${process.pid}.tmp`);
      writeFileSync(tijdelijk, JSON.stringify(inhoud));
      renameSync(tijdelijk, join(map, `${naam}.json`));
    },
    map,
  };
}
export type Geheugen = ReturnType<typeof maakGeheugen>;
