// Levende huiskamer, alleen op deze computer: npm run huiskamer
import { draaiControle } from './kwaliteit/controle.ts';
import { meetHistorie } from './kwaliteit/historie.ts';
import { maakInzage } from './bron/inzage.ts';
import { maakBalie } from './balie.ts';
import { bouwScherm } from './pagina.ts';
import { maakVerzamelaar } from './stand.ts';
import { maakVerzoeken } from './verzoeken.ts';

const RONDE = 3000;
const poort = Number(process.env.HUISKAMER_PORT ?? 5280);
const project = process.cwd();
const kamer = maakVerzamelaar(project);
const inzage = maakInzage(project, kamer.meetmap, () => balie.stand(), kamer.logs);
const verzoeken = maakVerzoeken(kamer.geheugen.map);

let klus: Promise<void> | undefined;
/** Eén controle tegelijk; een tweede klik wacht niet, maar krijgt te horen dat er al een loopt. */
function start(naam: string, werk: () => Promise<unknown>): boolean {
  if (klus) return false;
  balie.meld({ bezig: naam });
  klus = werk()
    .then(
      () => undefined,
      (fout: unknown) => console.error(`${naam} ging mis:`, fout),
    )
    .finally(() => {
      klus = undefined;
      balie.meld({ bezig: null });
    });
  return true;
}

const balie = maakBalie({
  poort,
  eerste: await kamer.verzamel(),
  scherm: await bouwScherm(),
  inzage,
  acties: {
    controle: () => start('Alle controles', () => draaiControle(kamer.meetmap, kamer.geheugen)),
    toetsen: () => start('De tests', () => draaiControle(kamer.meetmap, kamer.geheugen, true)),
    meten: () => start('Opnieuw meten', async () => balie.ververs(await kamer.verzamel())),
  },
  verzoeken,
});

async function ronde(): Promise<void> {
  try {
    balie.ververs(await kamer.verzamel());
  } catch (fout) {
    console.error('Meten lukte deze ronde niet:', fout);
  }
  setTimeout(() => void ronde(), balie.kijkers() > 0 ? RONDE : RONDE * 10);
}

balie.open();
await meetHistorie(project, kamer.geheugen);
void ronde();
