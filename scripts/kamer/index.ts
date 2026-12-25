// Tekent hoe opgeruimd de code is: node scripts/kamer/index.ts <bestand.svg>
import { writeFileSync } from 'node:fs';
import { meetKamer } from './meet.ts';
import { tekenKamer } from './teken.ts';

const doel = process.argv[2] ?? 'kamer.svg';
const kamer = await meetKamer();
writeFileSync(doel, tekenKamer(kamer));
console.log(JSON.stringify(kamer));
