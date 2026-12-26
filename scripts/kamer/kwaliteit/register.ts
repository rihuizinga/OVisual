import type { Geheugen } from '../bron/geheugen.ts';
import { git } from '../bron/git.ts';
import type { Controle, Meting, Probleem, Rommelsoort, Vondst } from '../typen.ts';

const MAX_METINGEN = 2000;
const MAX_OPGELOST = 500;

/** Welke commit deze regel het laatst raakte. Alleen te zeggen voor de hoofdversie. */
function herkomst(project: string, { bestand, regel, rol }: Vondst): string | undefined {
  if (!regel || rol !== 'onbekend') return undefined;
  const hash = git(project, 'blame', '-s', '-L', `${regel},${regel}`, '--', bestand).split(' ')[0];
  return hash && !/^\^?0+$/.test(hash) ? hash.replace('^', '').slice(0, 8) : undefined;
}

const zelfdeTelling = (a: Meting | undefined, b: Meting) =>
  a && JSON.stringify([a.aantallen, a.toetsen, a.opgelost]) === JSON.stringify([b.aantallen, b.toetsen, b.opgelost]);

/**
 * Vergelijkt een nieuwe meting met wat al bekend was. Een probleem gaat pas weg als een echte
 * hermeting het niet meer vindt; wanneer dat was, blijft bewaard.
 */
export function werkBij(
  project: string,
  vondsten: Vondst[],
  controle: Controle | null,
  geheugen: Geheugen,
  nu = new Date().toISOString(),
) {
  const oud = geheugen.lees<Probleem[]>('problemen', []);
  const open = new Map(oud.filter(({ opgelostOp }) => !opgelostOp).map((probleem) => [probleem.id, probleem]));
  const gevonden = new Map(vondsten.map((vondst) => [vondst.id, vondst]));
  const actueel = [...gevonden.values()].map((vondst): Probleem => {
    const eerder = open.get(vondst.id);
    return eerder ? { ...eerder, ...vondst } : { ...vondst, eerstGezien: nu, commit: herkomst(project, vondst) };
  });
  const netOpgelost = [...open.values()].filter(({ id }) => !gevonden.has(id)).map((probleem) => ({ ...probleem, opgelostOp: nu }));
  const opgelost = [...oud.filter(({ opgelostOp }) => opgelostOp), ...netOpgelost].slice(-MAX_OPGELOST);
  const problemen = [...actueel, ...opgelost];

  const geschiedenis = geheugen.lees<Meting[]>('metingen', []);
  const aantallen: Partial<Record<Rommelsoort, number>> = {};
  for (const { soort } of actueel) aantallen[soort] = (aantallen[soort] ?? 0) + 1;
  const meting: Meting = { tijd: nu, aantallen, opgelost: opgelost.length, ...(controle?.toetsen && { toetsen: controle.toetsen }) };
  if (!zelfdeTelling(geschiedenis.at(-1), meting)) {
    geschiedenis.push(meting);
    geheugen.bewaar('metingen', geschiedenis.slice(-MAX_METINGEN));
  }
  geheugen.bewaar('problemen', problemen);
  return { problemen, geschiedenis };
}
