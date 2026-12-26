// Schrijft alleen wat verandert, voor de database van de gedeelde pagina: node scripts/kamer/live.ts <uit.json>
import { renameSync, writeFileSync } from 'node:fs';
import { vindGevoelig } from './bron/schoon.ts';
import { maakDeelbaar } from './deelbaar.ts';
import { bytes, MAX_BYTES, maakVers } from './logica/vers.ts';
import { maakVerzamelaar } from './stand.ts';

/** Na veel nieuw werk duurt meten lang. Wat hier niet in past, volgt de volgende keer; bezorgen gaat voor. */
const MEETTIJD = 10_000;
const doel = process.argv[2] ?? 'kamer-nu.json';
const kamer = maakVerzamelaar(process.cwd(), undefined, undefined, { budget: MEETTIJD });
const vers = maakVers(maakDeelbaar(await kamer.verzamel('momentopname')));
const tekst = JSON.stringify(vers);
if (vindGevoelig(tekst).length > 0) throw new Error('Niet bewaard: er staan gegevens in die niet gedeeld mogen worden.');
writeFileSync(`${doel}.tmp`, tekst);
renameSync(`${doel}.tmp`, doel);
kamer.onthoud();
if (kamer.nogTeMeten()) console.log(`${kamer.nogTeMeten()} bestanden worden de volgende keer gemeten.`);
if (vers.ingekort) console.log('Let op: de lijsten zijn ingekort, de aantallen kloppen.');
if (bytes(vers) > MAX_BYTES) console.log(`Let op: meer dan ${MAX_BYTES} bytes, ook na inkorten.`);
console.log(`${doel}: ${Math.round(bytes(vers) / 1024)} kB, stand van ${vers.gemaakt}, in ${Math.round(performance.now() / 100) / 10} s`);
