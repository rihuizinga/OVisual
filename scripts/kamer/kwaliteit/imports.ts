import { posix } from 'node:path';
import { ONBEKEND, type Vondst } from '../typen.ts';

interface Verwijzing {
  doel: string;
  /** Alleen een type: verdwijnt bij het bouwen en kan dus geen kring geven. */
  alleenType: boolean;
}

const IMPORT = /(?:^|\n)\s*(import|export)(\s+type)?\b[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g;
const LATER = /\bimport\(\s*['"]([^'"]+)['"]\s*\)|new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g;

function zoekBestand(van: string, naar: string, bestaat: (pad: string) => boolean): string | undefined {
  const kaal = naar.split('?')[0]!;
  if (!kaal.startsWith('.') && !kaal.startsWith('@/')) return undefined;
  const pad = kaal.startsWith('@/') ? `src/${kaal.slice(2)}` : posix.normalize(posix.join(posix.dirname(van), kaal));
  return [pad, `${pad}.ts`, `${pad}.tsx`, `${pad}/index.ts`, `${pad}/index.tsx`].find(bestaat);
}

export function verwijzingen(van: string, inhoud: string, bestaat: (pad: string) => boolean): Verwijzing[] {
  const vast = [...inhoud.matchAll(IMPORT)].map((m) => ({ naar: m[3] ?? m[4]!, alleenType: Boolean(m[2]) }));
  const later = [...inhoud.matchAll(LATER)].map((m) => ({ naar: m[1] ?? m[2]!, alleenType: false }));
  return [...vast, ...later].flatMap(({ naar, alleenType }) => {
    const doel = zoekBestand(van, naar, bestaat);
    return doel && doel !== van ? [{ doel, alleenType }] : [];
  });
}

const VERZAMEL = /\bimport\.meta\.glob(?:<[^(]*>)?\(\s*(\[[^\]]*\]|['"][^'"]+['"])/g;

const patroon = (tekst: string) =>
  new RegExp(`^${tekst.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\/|\*/g, (ster) => (ster === '*' ? '[^/]*' : '(?:.*/)?'))}$`);

/** Bestanden die met `import.meta.glob` in één keer worden opgehaald, zoals alle gesprekken. */
export function verzameld(van: string, inhoud: string, bestanden: string[]): string[] {
  return [...inhoud.matchAll(VERZAMEL)].flatMap(([, lijst]) => {
    const paden = [...lijst!.matchAll(/['"](!?)([^'"]+)['"]/g)]
      .filter(([, , pad]) => pad!.startsWith('.'))
      .map(([, niet, pad]) => ({ niet: niet === '!', past: patroon(posix.join(posix.dirname(van), pad!)) }));
    const [wel, niet] = [paden.filter((pad) => !pad.niet), paden.filter((pad) => pad.niet)];
    return bestanden.filter((pad) => pad !== van && wel.some(({ past }) => past.test(pad)) && !niet.some(({ past }) => past.test(pad)));
  });
}

/** Groepen bestanden die elkaar in een rondje nodig hebben (Tarjan). */
export function vindKringen(graaf: Map<string, string[]>): string[][] {
  const nummer = new Map<string, number>();
  const laagste = new Map<string, number>();
  const stapel: string[] = [];
  const kringen: string[][] = [];
  const bezoek = (punt: string) => {
    nummer.set(punt, nummer.size);
    laagste.set(punt, nummer.get(punt)!);
    stapel.push(punt);
    for (const buur of graaf.get(punt) ?? []) {
      if (!nummer.has(buur)) bezoek(buur);
      if (stapel.includes(buur)) laagste.set(punt, Math.min(laagste.get(punt)!, laagste.get(buur)!));
    }
    if (laagste.get(punt) !== nummer.get(punt)) return;
    const groep = stapel.splice(stapel.indexOf(punt));
    if (groep.length > 1) kringen.push(groep.sort());
  };
  for (const punt of graaf.keys()) if (!nummer.has(punt)) bezoek(punt);
  return kringen;
}

/** Bestanden die van buitenaf gestart worden en dus door niemand geïmporteerd hoeven te worden. */
const BEGIN =
  /^(src\/main\.tsx|server\/index\.ts|scripts\/([\w-]+\/)?[\w-]+\.ts|src\/proef\/.*|scripts\/kamer\/scherm\/begin\.ts)$|\.d\.ts$/;

export function meetImports(inhouden: Map<string, string>): { vondsten: Vondst[]; graaf: Map<string, string[]> } {
  const graaf = new Map<string, string[]>();
  const echt = new Map<string, string[]>();
  const gebruikt = new Set<string>();
  const alle = [...inhouden.keys()];
  for (const [bestand, inhoud] of inhouden) {
    if (!/\.tsx?$/.test(bestand)) continue;
    const lijst = verwijzingen(bestand, inhoud, (pad) => inhouden.has(pad));
    graaf.set(bestand, [...new Set(lijst.map(({ doel }) => doel))]);
    echt.set(
      bestand,
      lijst.filter(({ alleenType }) => !alleenType).map(({ doel }) => doel),
    );
    if (!bestand.includes('.test.')) verzameld(bestand, inhoud, alle).forEach((doel) => gebruikt.add(doel));
    // De eigen test telt niet: een bestand dat alleen getest wordt, gebruikt niemand.
    lijst.filter(({ doel }) => bestand.replace('.test.', '.') !== doel).forEach(({ doel }) => gebruikt.add(doel));
  }
  const kringen = vindKringen(echt).map((groep): Vondst => ({
    id: `kring:${groep.join('+')}`,
    soort: 'kring',
    ernst: 'technische schuld',
    bestand: groep[0]!,
    rol: ONBEKEND,
    titel: `${groep.length} bestanden hebben elkaar in een rondje nodig: ${groep.map((pad) => posix.basename(pad)).join(', ')}`,
    advies: 'Zet wat ze delen in een eigen bestand.',
  }));
  const los = [...graaf.keys()]
    .filter((pad) => !gebruikt.has(pad) && !BEGIN.test(pad) && !pad.includes('.test.'))
    .map((pad): Vondst => ({
      id: `ongebruikt:${pad}`,
      soort: 'ongebruikt',
      ernst: 'mogelijk',
      bestand: pad,
      rol: ONBEKEND,
      titel: 'Geen ander bestand gebruikt dit',
      advies: 'Kijk of het weg kan, of nog aangesloten moet worden.',
    }));
  return { vondsten: [...kringen, ...los], graaf };
}
