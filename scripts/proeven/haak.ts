// Lokaal de klaargezette bestanden, op GitHub de hele wijziging sinds de opgegeven basis.
import { execFileSync, spawnSync } from 'node:child_process';
import zwaar from './zwaar.json' with { type: 'json' };

const campus = 'src/lib/3d/omgeving/bijzonder/campus/';
const basis = process.argv[2] ? [process.argv[2], 'HEAD'] : ['--cached'];
const gewijzigd = execFileSync('git', ['diff', ...basis, '--name-only', '-z', '--no-renames'], { encoding: 'utf8' })
  .split('\0')
  .filter((pad) => /^(src|server|public)\//.test(pad) && !/\.mdx?$/i.test(pad));

function voerUit(args: string[]) {
  const uit = spawnSync('npx', ['vitest', ...args], { stdio: 'inherit' });
  if (uit.status !== 0) process.exit(uit.status ?? 1);
}

if (!gewijzigd.length) {
  console.log('Geen spel- of appbestanden gewijzigd. Vitest blijft uit.');
  process.exit(0);
}

// Via de wereldbouwer zou zelfs een boekenkast anders winkel- en treintests kunnen selecteren.
const hier = gewijzigd.filter((pad) => pad.startsWith(campus));
const elders = gewijzigd.filter((pad) => !pad.startsWith(campus));
const licht = !process.argv.includes('--uitgave');
const later = licht ? Object.keys(zwaar).filter((pad) => !gewijzigd.includes(pad)) : [];
const zonder = later.map((pad) => `--exclude=${pad}`);

if (hier.length) voerUit(['run', campus, ...zonder]);
if (elders.length) {
  // Bij een gemengde wijziging heeft de campus hierboven al gedraaid.
  if (hier.length) zonder.push(`--exclude=${campus}**`);
  if (elders.every((pad) => /\.(test|spec)\.tsx?$/.test(pad))) {
    voerUit(['run', '--passWithNoTests', ...elders]);
  } else {
    voerUit(['related', '--run', '--passWithNoTests', ...zonder, ...elders]);
  }
}
