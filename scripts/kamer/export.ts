// Maakt één los bestand van de huiskamer: node scripts/kamer/export.ts <bestand.html>
import { writeFileSync } from 'node:fs';
import { vindGevoelig } from './bron/schoon.ts';
import { maakDeelbaar } from './deelbaar.ts';
import { bouwScherm, maakPagina } from './pagina.ts';
import { maakVerzamelaar } from './stand.ts';

const doel = process.argv[2] ?? 'huiskamer.html';
const [stand, scherm] = [await maakVerzamelaar(process.cwd())('momentopname'), await bouwScherm()];
const pagina = maakPagina(scherm, maakDeelbaar(stand));
if (vindGevoelig(pagina).length > 0) throw new Error('Niet bewaard: de pagina bevat gegevens die niet gedeeld mogen worden.');
writeFileSync(doel, pagina);
console.log(`${doel}: ${Math.round(pagina.length / 1024)} kB, stand van ${stand.gemaakt}`);
