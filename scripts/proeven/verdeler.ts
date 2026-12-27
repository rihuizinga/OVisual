import { relative } from 'node:path';
import { BaseSequencer, type TestSpecification } from 'vitest/node';
import zwaar from './zwaar.json' with { type: 'json' };

const LICHT_S = 1;
const tijden: Record<string, number> = zwaar;

/** Verdeelt namen met hun duur over groepen: de langste eerst, telkens bij de groep met het minste werk. */
export function verdeel(duur: Map<string, number>, groepen: number): string[][] {
  const delen = Array.from({ length: groepen }, () => ({ som: 0, namen: [] as string[] }));
  const volgorde = [...duur].sort(([a, s], [b, t]) => t - s || (a < b ? -1 : 1));
  for (const [naam, seconden] of volgorde) {
    const minst = delen.reduce((beste, deel) => (deel.som < beste.som ? deel : beste));
    minst.som += seconden;
    minst.namen.push(naam);
  }
  return delen.map((deel) => deel.namen);
}

/** Geeft elk deel op GitHub ongeveer evenveel werk, in plaats van evenveel bestanden. */
export class Verdeler extends BaseSequencer {
  override async shard(bestanden: TestSpecification[]): Promise<TestSpecification[]> {
    const { shard, root } = this.ctx.config;
    if (!shard) return bestanden;
    const naamVan = (bestand: TestSpecification) => relative(root, bestand.moduleId).replaceAll('\\', '/');
    const duur = new Map(bestanden.map((bestand) => [naamVan(bestand), tijden[naamVan(bestand)] ?? LICHT_S]));
    const mijn = new Set(verdeel(duur, shard.count)[shard.index - 1]);
    return bestanden.filter((bestand) => mijn.has(naamVan(bestand)));
  }
}
