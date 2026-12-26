// @vitest-environment node
import { existsSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { draaiControle } from '../kwaliteit/controle.ts';
import { meetImports } from '../kwaliteit/imports.ts';
import { rommelOp } from '../logica/status.ts';
import { tekenKamer } from '../tekening/teken.ts';
import { maakProefproject } from './proefproject.ts';

let proef: ReturnType<typeof maakProefproject>;
beforeEach(() => (proef = maakProefproject()));
afterEach(() => proef.ruimOp());

/** In een werkmap van git staan de pakketten in de hoofdmap. */
const PAKKETTEN = [process.cwd(), process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, '')]
  .map((map) => join(map, 'node_modules'))
  .find((map) => existsSync(join(map, '.bin/vitest')))!;
const toets = (uitkomst: number) =>
  `import { expect, test } from 'vitest';\ntest('de deur gaat open', () => expect(1).toBe(${uitkomst}));\n`;

test('een echte test die mislukt geeft een kapotte lamp; pas een geslaagde hercontrole haalt die weg', { timeout: 120_000 }, async () => {
  symlinkSync(PAKKETTEN, join(proef.project, 'node_modules'));
  const kamer = proef.kamer();
  const kapot = async () => {
    const stand = await kamer.verzamel();
    const lampen = rommelOp(stand, Date.now()).filter(({ soort }) => soort === 'toets');
    return { stand, titels: lampen.map(({ titel }) => titel), lamp: tekenKamer(stand).includes('lamp kapot') };
  };
  proef.schrijfHoofd('src/deur.test.ts', toets(2));
  await draaiControle(proef.project, kamer.geheugen, true);
  expect(await kapot()).toMatchObject({ titels: ['Test mislukt: de deur gaat open'], lamp: true });

  // Hersteld, maar nog niet opnieuw getest: de lamp blijft kapot.
  proef.schrijfHoofd('src/deur.test.ts', toets(1));
  expect((await kapot()).lamp).toBe(true);

  await draaiControle(proef.project, kamer.geheugen, true);
  const { stand, titels, lamp } = await kapot();
  expect({ titels, lamp, toetsen: stand.controle?.toetsen }).toEqual({ titels: [], lamp: false, toetsen: { geslaagd: 1, mislukt: 0 } });
  expect(stand.problemen.find(({ soort }) => soort === 'toets')?.opgelostOp).toBeTruthy();
});

test('bestanden die in één keer worden opgehaald, liggen niet als stof in de kamer', () => {
  const bestanden = new Map([
    ['src/main.tsx', "import './g/index';"],
    ['src/g/index.ts', "const a = import.meta.glob<Gesprek[]>(['./v/**/*.ts', '!./v/oud.ts'], { import: 'default' });"],
    ...['src/g/v/een.ts', 'src/g/v/diep/twee.ts', 'src/g/v/oud.ts', 'src/g/los.ts'].map((pad) => [pad, ''] as const),
  ]);
  const los = meetImports(bestanden).vondsten.map(({ bestand }) => bestand);
  expect(los.sort()).toEqual(['src/g/los.ts', 'src/g/v/oud.ts']);
});
