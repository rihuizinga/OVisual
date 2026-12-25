// ESLint bewaakt TypeScript; dit script bewaakt de HTML- en CSS-bestanden.
import { globSync, readFileSync } from 'node:fs';

const LIMIETEN = [
  { patroon: 'index.html', max: 40 },
  { patroon: 'src/**/*.css', max: 300 },
];

const fouten = LIMIETEN.flatMap(({ patroon, max }) =>
  globSync(patroon)
    .map((bestand) => ({ bestand, regels: readFileSync(bestand, 'utf8').trimEnd().split('\n').length }))
    .filter(({ regels }) => regels > max)
    .map(({ bestand, regels }) => `${bestand}: ${regels} regels (max. ${max})`),
);

if (fouten.length > 0) {
  console.error(`Bestanden te groot, splits ze op:\n${fouten.join('\n')}`);
  process.exit(1);
}
