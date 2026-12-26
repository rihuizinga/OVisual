// Maakt één los bestand van de huiskamer: node scripts/kamer/export.ts <bestand.html> [--controle]
import { writeFileSync } from 'node:fs';
import { vindGevoelig } from './bron/schoon.ts';
import { maakDeelbaar } from './deelbaar.ts';
import { draaiControle } from './kwaliteit/controle.ts';
import { meetHistorie } from './kwaliteit/historie.ts';
import { bouwScherm, maakPagina } from './pagina.ts';
import { maakVerzamelaar } from './stand.ts';

const doel = process.argv[2] ?? 'huiskamer.html';
const kamer = maakVerzamelaar(process.cwd());
await meetHistorie(process.cwd(), kamer.geheugen);
if (process.argv.includes('--controle')) await draaiControle(kamer.meetmap, kamer.geheugen);
const [stand, scherm] = [await kamer.verzamel('momentopname'), await bouwScherm()];
const pagina = maakPagina(scherm, maakDeelbaar(stand));
if (vindGevoelig(pagina).length > 0) throw new Error('Niet bewaard: de pagina bevat gegevens die niet gedeeld mogen worden.');
writeFileSync(doel, pagina);
console.log(`${doel}: ${Math.round(pagina.length / 1024)} kB, stand van ${stand.gemaakt}`);
