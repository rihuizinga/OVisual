// Voor de koerier. Verwerkt de lijst `kamer` uit de database: node scripts/kamer/ophalen.ts <gedownload bestand>
import { readFileSync } from 'node:fs';
import { werkmappen } from './bron/git.ts';
import { haalOp } from './bron/verhuisd.ts';

const project = process.cwd();
const gedaan = haalOp(werkmappen(project)[0]?.pad ?? project, readFileSync(process.argv[2]!, 'utf8'));
console.log(`goed: ${gedaan.length} nieuw${gedaan.length ? ` (${gedaan.join(', ')})` : ''}`);
