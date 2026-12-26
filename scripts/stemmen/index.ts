/**
 * Spreekt de gesprekken in met Piper. Alleen zinnen die veranderd zijn, worden opnieuw gemaakt.
 *
 *   STEMMEN_MODELLEN=<map met nl_BE-rdh/ enz.> STEMMEN_PYTHON=<python met piper-tts> \
 *     node scripts/stemmen/index.ts [--schat] [--uit map] [gesprek ...]
 *
 * De omroep in de wereld maak je met het gesprek `omroep`; dat bestand is klein en staat wel in git.
 *
 * Elke zin komt er alleen in de stem die hem zegt, met één bestand per gesprek. Welke gesprekken, staat in
 * `src/lib/3d/geluid/stem/bezetting.ts`. `--schat` maakt niets en zegt hoe groot alles wordt. De rest van de uitvoer staat niet in git.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { kenmerk, regelnaam, schrijfPak } from '../../src/lib/3d/geluid/stem/pak.ts';
import type { Gezicht } from '../../src/lib/3d/wereld/typen.ts';
import { BANKEN } from './banken.ts';
import { laadTeksten, type Regel, type Teksten } from './teksten.ts';

/** Verhoog dit als het inspreken zelf verandert. */
const VERSIE = 1;
const APPMAP = resolve('public/stemmen');
/** Gemeten in de proef: letters per seconde, en bytes per seconde opus met alles eromheen. */
const [LETTERS_PER_S, BYTES_PER_S] = [19, 2600];

/** Een klein beetje maar: het gezicht mag je horen, niet overheersen. */
const STEMMING: Record<Gezicht, { toon: number; tempo: number }> = {
  neutraal: { toon: 1, tempo: 1 }, blij: { toon: 1.03, tempo: 1.05 }, verbaasd: { toon: 1.05, tempo: 1.02 },
  boos: { toon: 0.99, tempo: 1.07 }, verdrietig: { toon: 0.97, tempo: 0.91 },
};
/** Wat de stem anders verkeerd leest. */
const UITSPRAAK: readonly [RegExp, string][] = [[/\bOV\b/g, 'oo-vee'], [/\bNS\b/g, 'en-es'], [/\s*…\s*/g, '... ']];

const { values: keuze, positionals: gevraagd } = parseArgs({
  allowPositionals: true,
  options: { schat: { type: 'boolean' }, uit: { type: 'string', default: APPMAP } },
});

function opdracht({ tekst, zeg = tekst, gezicht, bank }: Regel, voorraad: string) {
  const { model, toon, hoofd, tempo } = BANKEN[bank];
  const stemming = STEMMING[gezicht];
  const gesproken = UITSPRAAK.reduce((zin, [wat, wordt]) => zin.replace(wat, wordt), zeg).trim();
  const werk = { model, tekst: gesproken, toon: toon * stemming.toon, hoofd, tempo: tempo * stemming.tempo };
  return { ...werk, naar: join(voorraad, `${kenmerk(JSON.stringify([VERSIE, werk]))}.opus`) };
}

function schat(teksten: Teksten) {
  const regels = [...teksten.values()].flat();
  const sec = regels.reduce((som, { tekst }) => som + tekst.length, 0) / LETTERS_PER_S;
  const mb = (sec * BYTES_PER_S) / 1e6;
  console.log(`${teksten.size} bestanden, ${regels.length} zinnen, ${Math.round(sec / 60)} minuten: ${mb.toFixed(1)} MB`);
}

function spreek(teksten: Teksten, uit: string) {
  const voorraad = resolve('node_modules/.cache/stemmen');
  [voorraad, uit].forEach((map) => mkdirSync(map, { recursive: true }));
  const boek = join(voorraad, 'duren.json');
  const duren = (existsSync(boek) ? JSON.parse(readFileSync(boek, 'utf8')) : {}) as Record<string, number>;
  const alles = [...teksten].map(([id, regels]) => (
    { id, zinnen: regels.map((regel) => ({ tekst: regelnaam(regel.bank, regel.tekst), werk: opdracht(regel, voorraad) })) }));
  const nieuw = [...new Map(alles.flatMap(({ zinnen }) => zinnen).map(({ werk }) => [werk.naar, werk])).values()]
    .filter(({ naar }) => !existsSync(naar) || !duren[naar]);
  console.log(`${nieuw.length} zinnen in te spreken`);
  if (nieuw.length > 0) {
    const { STEMMEN_PYTHON: python = 'python3', STEMMEN_MODELLEN: modellen } = process.env;
    if (!modellen) throw new Error('Zet STEMMEN_MODELLEN op de map met stemmen');
    const lijst = join(voorraad, 'werk.json');
    writeFileSync(lijst, JSON.stringify(nieuw));
    const gemaakt = execFileSync('nice', ['-n', '19', python, resolve('scripts/stemmen/spreek.py'), resolve(modellen), lijst],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1e8 });
    for (const regel of gemaakt.trim().split('\n')) {
      const { naar, duur } = JSON.parse(regel) as { naar: string; duur: number };
      duren[naar] = duur;
    }
    writeFileSync(boek, JSON.stringify(duren));
  }
  for (const { id, zinnen } of alles) {
    const pak = schrijfPak(zinnen.map(({ tekst, werk }) => ({ tekst, duur: duren[werk.naar]!, klank: readFileSync(werk.naar) })));
    writeFileSync(join(uit, `${id}.stem`), pak);
  }
}

const alle = await laadTeksten();
const onbekend = gevraagd.filter((id) => !alle.has(id));
if (onbekend.length > 0) throw new Error(`Niet in de set: ${onbekend.join(', ')}`);
const teksten = gevraagd.length > 0 ? new Map([...alle].filter(([id]) => gevraagd.includes(id))) : alle;
if (keuze.schat) schat(teksten);
else spreek(teksten, keuze.uit);
