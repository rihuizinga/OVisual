// De tests bij het vastleggen: alles wat bij de gewijzigde bestanden hoort, behalve de zware proeven.
// Die draait GitHub altijd, voordat iets naar main gaat. Wijzig je zelf een zware proef, dan draait hij hier ook.
import { execFileSync, spawnSync } from 'node:child_process';
import zwaar from './zwaar.json' with { type: 'json' };

// Op GitHub vergelijken we de hele push, lokaal de klaargezette wijzigingen.
const basis = process.argv[2] ? [process.argv[2], 'HEAD'] : ['--cached'];
const gewijzigd = execFileSync('git', ['diff', ...basis, '--name-only', '-z', '--diff-filter=ACMR'], { encoding: 'utf8' })
  .split('\0')
  .filter((bestand) => /\.(ts|tsx|css|json)$/.test(bestand));

if (gewijzigd.length > 0) {
  const later = Object.keys(zwaar).filter((bestand) => !gewijzigd.includes(bestand));
  console.log(`Zware proeven die alleen GitHub draait, als ze hierbij horen: ${later.length} in scripts/proeven/zwaar.json`);
  const zonder = later.map((bestand) => `--exclude=${bestand}`);
  const uitslag = spawnSync('npx', ['vitest', 'related', '--run', '--passWithNoTests', ...zonder, ...gewijzigd], { stdio: 'inherit' });
  process.exit(uitslag.status ?? 1);
}
