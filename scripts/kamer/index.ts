// Tekent de huiskamer als foto: node scripts/kamer/index.ts <bestand.svg> [liggend]
import { writeFileSync } from 'node:fs';
import { maakVerzamelaar } from './stand.ts';
import { oordeel } from './tekening/kamer.ts';
import { tekenKamer } from './tekening/teken.ts';

const doel = process.argv[2] ?? 'kamer.svg';
const stand = await maakVerzamelaar(process.cwd())('momentopname');
writeFileSync(doel, tekenKamer(stand, process.argv[3] === 'liggend' ? 'liggend' : 'staand'));
const open = stand.problemen.filter(({ opgelostOp }) => !opgelostOp);
console.log(`${doel}: ${oordeel(open)}`);
for (const { bestand, regel, titel, rol } of open) {
  console.log(`- ${bestand}${regel ? `:${regel}` : ''} ${titel}${rol === 'onbekend' ? '' : ` (${rol})`}`);
}
