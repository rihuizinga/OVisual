// Zet de straten van Delft uit onze eigen kaart in een los bestand, voor voorkant.py: node scripts/omgeving/straten.ts uit.json
import { readFileSync, writeFileSync } from 'node:fs';
import { pakUit } from '../../src/lib/wegen/inpakken.ts';

const map = new URL('../../src/services/omgeving/kaarten/', import.meta.url);
const delen = ['DT', 'DT-centrum', 'DT-noord'].flatMap((naam) => {
  const { grond } = JSON.parse(readFileSync(new URL(`${naam}.json`, map), 'utf8')) as { grond: Parameters<typeof pakUit>[0] };
  const { wegdelen, terrein } = pakUit(grond);
  return [...wegdelen, ...terrein];
});
writeFileSync(process.argv[2]!, JSON.stringify(delen));
