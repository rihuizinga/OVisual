import { join } from 'node:path';
import type { Geheugen } from '../bron/geheugen.ts';
import { boom, git, HOOFDTAK } from '../bron/git.ts';
import { vingerafdruk } from '../bron/werkmap.ts';
import { type Controle, type Meting, ONBEKEND, type Probleem, type Rommelsoort, type Vondst } from '../typen.ts';

const MAX_METINGEN = 2000;
const MAX_OPGELOST = 500;

/** Welke commit deze regel het laatst raakte. Alleen te zeggen als het bestand gelijk is aan de hoofdversie. */
function herkomst(project: string, meetmap: string, { bestand, regel, rol }: Vondst): string | undefined {
  if (!regel || rol !== ONBEKEND) return undefined;
  const bewaard = boom(project, HOOFDTAK).get(bestand);
  if (!bewaard || bewaard !== vingerafdruk(join(meetmap, bestand)).hash) return undefined;
  const hash = git(project, 'blame', '-s', '-L', `${regel},${regel}`, HOOFDTAK, '--', bestand).split(' ')[0];
  return hash && !/^\^?0+$/.test(hash) ? hash.replace('^', '').slice(0, 8) : undefined;
}

/** Telt wat er in de hoofdversie ligt. */
export function tel(vondsten: Vondst[]): Meting['aantallen'] {
  const aantallen: Partial<Record<Rommelsoort, number>> = {};
  for (const { soort, rol } of vondsten) if (rol === ONBEKEND) aantallen[soort] = (aantallen[soort] ?? 0) + 1;
  return aantallen;
}

const kern = ({ aantallen, toetsen, bijAgents }: Meting) => JSON.stringify([aantallen, toetsen, bijAgents]);

/** Een probleem in werk van een agent heet `<taak>/<probleem>`. */
const taakVan = (id: string) => /^([\w-]+)\/(?=\w+:)/.exec(id)?.[1];

/**
 * Vergelijkt een nieuwe meting met wat al bekend was. Een probleem geldt pas als opgelost als een
 * echte hermeting het niet meer vindt. Verhuisde het bij het samenvoegen naar de hoofdversie, of is
 * de werkmap weg en dus niet gemeten, dan vergeten we het zonder te doen alsof iemand het oploste.
 */
export function werkBij(
  project: string,
  meetmap: string,
  vondsten: Vondst[],
  controle: Controle | null,
  geheugen: Geheugen,
  { gemeten, overgeslagen }: { gemeten: Set<string>; overgeslagen: Set<string> },
  nu: string,
) {
  const oud = geheugen.lees<Probleem[]>('problemen', []);
  const open = new Map(oud.filter(({ opgelostOp }) => !opgelostOp).map((probleem) => [probleem.id, probleem]));
  const gevonden = new Map(vondsten.map((vondst) => [vondst.id, vondst]));
  const actueel = [...gevonden.values()].map((vondst): Probleem => {
    const eerder = open.get(vondst.id);
    return eerder ? { ...eerder, ...vondst } : { ...vondst, eerstGezien: nu, commit: herkomst(project, meetmap, vondst) };
  });
  // Nog niet opnieuw bekeken: dan blijft staan wat we wisten.
  const wacht = [...open.values()].filter(({ id, bestand }) => overgeslagen.has(bestand) && !gevonden.has(id));
  actueel.push(...wacht);
  const netOpgelost = [...open.values()]
    .filter((probleem) => {
      const { id, soort } = probleem;
      if (wacht.includes(probleem)) return false;
      // Een botsing gaat voorbij door samenvoegen of verhuizen; dat is geen opgelost probleem.
      if (soort === 'botsing') return false;
      // Zonder verse controle weten we niet of het echt is opgelost.
      if (!controle && (soort === 'toets' || soort === 'type' || soort === 'lint')) return false;
      const taak = taakVan(id);
      return !gevonden.has(id) && (!taak || (gemeten.has(taak) && !gevonden.has(id.slice(taak.length + 1))));
    })
    .map((probleem) => ({ ...probleem, opgelostOp: nu }));
  const problemen = [...actueel, ...[...oud.filter(({ opgelostOp }) => opgelostOp), ...netOpgelost].slice(-MAX_OPGELOST)];

  const metingen = geheugen.lees<Meting[]>('metingen', []);
  const meting: Meting = {
    tijd: nu,
    aantallen: tel(actueel),
    bijAgents: actueel.filter(({ rol }) => rol !== ONBEKEND).length,
    ...(controle?.toetsen && { toetsen: controle.toetsen }),
  };
  const vorige = metingen.at(-1);
  if (!vorige || kern(vorige) !== kern(meting)) {
    metingen.push(meting);
    geheugen.bewaar('metingen', metingen.slice(-MAX_METINGEN));
  }
  if (JSON.stringify(problemen) !== JSON.stringify(oud)) geheugen.bewaar('problemen', problemen);
  const historie = Object.values(geheugen.lees<Record<string, Meting>>('historie', {}));
  const eersteLive = metingen[0]!.tijd;
  return {
    problemen,
    geschiedenis: [...historie.filter(({ tijd }) => tijd < eersteLive), ...metingen].sort((a, b) => a.tijd.localeCompare(b.tijd)),
  };
}
