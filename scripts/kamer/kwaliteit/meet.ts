import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Geheugen } from '../bron/geheugen.ts';
import { bestandenOnder } from '../bron/werkmap.ts';
import { EIGEN_COMPUTER } from '../logica/elders.ts';
import { LAATJE_VOL, laatjeVan, LAATJES, volsteMap } from '../laatjes.ts';
import { type Boek, ONBEKEND, type Taak, type Vondst } from '../typen.ts';
import { meetDubbel } from './dubbel.ts';
import { maakFunctiemeter } from './functies.ts';
import { meetImports } from './imports.ts';
import { meetRegels } from './regels.ts';

const TELT = /^(src|server|scripts)\/.*\.(tsx?|css|json)$/;

export function soortBoek(pad: string): Boek['soort'] {
  if (/\.test\.tsx?$/.test(pad)) return 'toets';
  if (pad.endsWith('.css')) return 'stijl';
  return /\.tsx?$/.test(pad) ? 'code' : 'gegevens';
}

export const leesInhouden = (wortel: string) =>
  new Map(
    bestandenOnder(wortel)
      .filter((pad) => TELT.test(pad))
      .sort()
      .map((pad) => [pad, readFileSync(join(wortel, pad), 'utf8')]),
  );

export function meetMappen(paden: string[]): Vondst[] {
  const boeken = paden.map((pad) => ({ pad, soort: soortBoek(pad) }) as Boek);
  return LAATJES.flatMap(({ naam }) => {
    const { map, aantal } = volsteMap(boeken.filter(({ pad }) => laatjeVan(pad) === naam));
    if (aantal <= LAATJE_VOL) return [];
    return [
      {
        id: `map:${map}`,
        soort: 'map',
        ernst: 'waarschuwing',
        bestand: map,
        rol: ONBEKEND,
        titel: `Laatje ${naam} zit te vol: ${aantal} bestanden in één map`,
        advies: `Kijk of er een logische groep in zit voor een eigen map. Tot ${LAATJE_VOL} is overzichtelijk; splits niet zomaar.`,
      } satisfies Vondst,
    ];
  });
}

type Uitslagen = Record<string, Vondst[]>;

/** Zo vaak bewaren we tussendoor. Stopt iemand het programma, dan gaat de volgende keer gewoon verder. */
const BEWAAR_NA = 4000;

/**
 * Meet functies en regels. De uitslag hoort bij de inhoud, dus een bestand dat gelijk bleef hoeft nooit opnieuw.
 * Is de tijd (`budget`, in ms) op, dan blijft de rest liggen voor de volgende ronde; `overgeslagen` zegt welke.
 */
export function maakMeter(project: string, geheugen?: Geheugen, budget = Infinity) {
  const meetFuncties = maakFunctiemeter(project);
  const eerder = geheugen?.lees<Uitslagen>('uitslagen', {}) ?? {};
  const overgeslagen = new Set<string>();
  let gebruikt: Uitslagen = {};
  let besteed = 0;
  let onbewaard = 0;

  async function meetNieuw(bestand: string, inhoud: string): Promise<Vondst[]> {
    const begin = performance.now();
    const vondsten = [...meetRegels(bestand, inhoud), ...(await meetFuncties(bestand, inhoud))];
    const duur = performance.now() - begin;
    besteed += duur;
    onbewaard += duur;
    return vondsten;
  }
  async function meet(bestand: string, inhoud: string): Promise<Vondst[]> {
    if (!/\.tsx?$/.test(bestand)) return [];
    const sleutel = `${bestand}:${createHash('sha1').update(inhoud).digest('hex')}`;
    const bekend = gebruikt[sleutel] ?? eerder[sleutel];
    if (!bekend && besteed > budget) {
      overgeslagen.add(bestand);
      return [];
    }
    gebruikt[sleutel] = eerder[sleutel] = bekend ?? (await meetNieuw(bestand, inhoud));
    if (onbewaard > BEWAAR_NA) {
      geheugen?.bewaar('uitslagen', eerder);
      onbewaard = 0;
    }
    return gebruikt[sleutel];
  }
  /** Bewaart alleen wat deze ronde nodig was. */
  function bewaar(): void {
    geheugen?.bewaar('uitslagen', gebruikt);
    gebruikt = {};
  }
  /** Begint een nieuwe ronde, met weer het volle budget. */
  function begin(): void {
    overgeslagen.clear();
    besteed = 0;
  }
  return { meet, bewaar, begin, overgeslagen };
}
export type Meter = ReturnType<typeof maakMeter>;

export async function meetProject(inhouden: Map<string, string>, meter: Meter) {
  const los: Vondst[] = [];
  for (const [pad, inhoud] of inhouden) los.push(...(await meter.meet(pad, inhoud)));
  const { vondsten, graaf } = meetImports(inhouden);
  return { vondsten: [...los, ...vondsten, ...meetDubbel(inhouden), ...meetMappen([...inhouden.keys()])], graaf };
}

/**
 * Nieuwe rommel in de eigen versie van een agent. Alleen wat er in de hoofdversie niet is,
 * telt als van die agent; de rest was er al.
 */
export async function meetWerkmap(taak: Taak, wortel: string, meter: Meter, alBekend: Set<string>): Promise<Vondst[]> {
  const vondsten: Vondst[] = [];
  for (const { pad, soort } of taak.wijzigingen) {
    if (soort === 'verwijderd' || !TELT.test(pad) || !existsSync(join(wortel, pad))) continue;
    vondsten.push(...(await meter.meet(pad, readFileSync(join(wortel, pad), 'utf8'))));
  }
  return vondsten.filter(({ id }) => !alBekend.has(id)).map((vondst) => ({ ...vondst, id: `${taak.id}/${vondst.id}`, rol: taak.rol }));
}

/** Per tweetal agents: in hoeveel bestanden ze allebei bezig zijn. Daar kan het samenvoegen vastlopen. */
export function meetBotsingen(taken: Taak[]): Vondst[] {
  const perBestand = new Map<string, Set<string>>();
  for (const { rol, wijzigingen, samengevoegd } of taken) {
    // Wie verhuisd is, werkt niet meer in de map die hier staat; botsingen daarmee zijn oud nieuws.
    if (samengevoegd || EIGEN_COMPUTER.includes(rol)) continue;
    for (const { pad } of wijzigingen) perBestand.set(pad, (perBestand.get(pad) ?? new Set()).add(rol));
  }
  const paren = [...perBestand].flatMap(([bestand, rollen]) => {
    const namen = [...rollen].sort();
    return namen.flatMap((een, i) => namen.slice(i + 1).map((ander) => ({ een, ander, bestand })));
  });
  return [...Map.groupBy(paren, ({ een, ander }) => `${een}+${ander}`)].map(([paar, samen]) => ({
    id: `botsing:${paar}`,
    soort: 'botsing',
    ernst: 'mogelijk',
    bestand: samen[0]!.bestand,
    rol: ONBEKEND,
    titel: `${paar.replace('+', ' en ')} werken in ${samen.length === 1 ? 'hetzelfde bestand' : `${samen.length} dezelfde bestanden`}`,
    advies: 'De hoofdarchitect let hierop bij het samenvoegen.',
  }));
}
