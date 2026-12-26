import type { Soort } from '../typen.ts';

const PAD = /(?:src|server|scripts|docs|public)\/[\w./@{},-]*?\.(?:tsx?|css|json|md|html|svg)\b|\b(?:CLAUDE|PLAN|README)\.md\b/g;
const MAX_BESTANDEN = 12;

/** Schrijft `a/{b,c}.ts` uit tot losse bestanden. */
function uitschrijven(pad: string): string[] {
  const groep = /^([^{]*)\{([^{}]*)\}(.*)$/.exec(pad);
  if (!groep) return /[{}]/.test(pad) ? [] : [pad];
  return groep[2]!.split(',').flatMap((deel) => uitschrijven(groep[1]! + deel + groep[3]!));
}

const PAD_MET_GROEP = /(?:src|server|scripts|docs)\/[\w./@-]*\{[\w./,-]+\}[\w./-]*\.(?:tsx?|css|json|md)/g;

export function bestandenIn(opdracht: string): string[] {
  const groepen = opdracht.match(PAD_MET_GROEP) ?? [];
  const los = opdracht.replace(PAD_MET_GROEP, ' ').match(PAD) ?? [];
  return [...new Set([...groepen, ...los].flatMap(uitschrijven))].filter((pad) => !pad.includes('..')).slice(0, MAX_BESTANDEN);
}

/** Tekst tussen `<<'E'` en `E` is inhoud, geen opdracht. */
const zonderInhoud = (opdracht: string) => opdracht.replace(/<<-?\s*['"]?(\w+)['"]?([^\n]*)\n[\s\S]*?\n\1\b/g, '$2');

const REPO_DOEL = /(?:>|>>|\btee(?: -a)?)\s*(?:[\w./$-]*\/)?(?:(?:src|server|scripts|docs|public)\/|[\w-]+\.(?:tsx?|css)\b)/;

const HERKENNING: [Soort, RegExp][] = [
  ['bewaart', /\bgit\b[^\n;&|]*\bcommit\b/],
  ['toets', /(?:^|[;&|(\n]\s*|\bnpx\s+|\w=\S*\s+)(?:vitest|eslint|tsc|npm (?:run )?(?:-\w+ )?(?:test|check|lint|typecheck))(?![\w.-])/],
  ['verwijdert', /\bgit rm\b|(^|[;&\n]\s*)rm (-\w+ )*(src|server|scripts|docs)\//],
  ['schrijft', REPO_DOEL],
  ['schrijft', /\bsed -i|\bgit (mv|apply)\b|\bperl -[pi]+/],
  ['bekijkt', /\bnode\b[^\n;&|]*(?:browser|shot|foto)\w*\.(?:cjs|mjs|js|ts)\b|\bplaywright\b/],
  ['wacht', /^\s*sleep \d+\s*$/],
  ['opdracht', /\b(python3?|node|npx|npm|curl)\b/],
  ['leest', /\b(cat|sed -n|head|tail|less|grep|rg|find|ls|wc|git (log|diff|show|status|blame))\b/],
];

/** Wat een opdracht in de terminal is, zonder de opdracht zelf te bewaren. */
export function herkenOpdracht(opdracht: string): { soort: Soort; bestanden: string[] } {
  const kern = zonderInhoud(opdracht);
  const soort = HERKENNING.find(([, patroon]) => patroon.test(kern))?.[0] ?? 'opdracht';
  return { soort, bestanden: soort === 'opdracht' || soort === 'bekijkt' ? [] : bestandenIn(kern) };
}
