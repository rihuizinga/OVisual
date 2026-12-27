// Tekent de huiskamer als foto: node scripts/kamer/index.ts <bestand.svg> [liggend] [--controle]
import { writeFileSync } from 'node:fs';
import { draaiControle } from './kwaliteit/controle.ts';
import { oordeel } from './logica/bordstand.ts';
import { maakVerzamelaar } from './stand.ts';
import { tekenKamer } from './tekening/teken.ts';

const doel = process.argv[2] ?? 'kamer.svg';
const kamer = maakVerzamelaar(process.cwd());
if (process.argv.includes('--controle')) await draaiControle(kamer.meetmap, kamer.geheugen);
const stand = await kamer.verzamel('momentopname');
writeFileSync(doel, tekenKamer(stand, process.argv.includes('liggend') ? 'liggend' : 'staand'));
const open = stand.problemen.filter(({ opgelostOp }) => !opgelostOp);
console.log(`${doel}: ${oordeel(open, stand.github, Date.parse(stand.gemaakt)).join('. ')}`);
for (const { bestand, regel, titel, rol } of open) {
  console.log(`- ${bestand}${regel ? `:${regel}` : ''} ${titel}${rol === 'onbekend' ? '' : ` (${rol})`}`);
}
