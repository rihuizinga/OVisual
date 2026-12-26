import { createHash } from 'node:crypto';
import { isDeelbaar, magGedeeld } from './bron/verslagen.ts';
import { schoneTekst, vindGevoelig } from './bron/schoon.ts';
import type { Gebeurtenis, Stand } from './typen.ts';

/** Zegt niets over het echte nummer, maar is bij elke foto hetzelfde. Zo past nieuws bij wat een pagina al heeft. */
const vastNummer = (id: string) => createHash('sha256').update(id).digest('hex').slice(0, 10);

const MAX_GEBEURTENISSEN = 2500;

/**
 * Een kopie zonder iets wat niet gedeeld mag worden: geen code, geen paden op de computer,
 * geen nummers van sessies. Agents en gebeurtenissen krijgen nieuwe, betekenisloze nummers.
 */
export function maakDeelbaar(stand: Stand): Stand {
  const nummers = new Map(stand.taken.map(({ id }) => [id, id === 'hoofd' ? 'hoofd' : `taak-${vastNummer(id)}`]));
  const nummer = (id: string) => nummers.get(id) ?? 'onbekend';
  const gebeurtenissen = stand.gebeurtenissen.slice(-MAX_GEBEURTENISSEN).map((g): Gebeurtenis => ({
    id: vastNummer(g.id),
    tijd: g.tijd,
    agent: nummer(g.agent),
    rol: g.rol,
    taak: '',
    soort: g.soort,
    bestanden: g.bestanden.slice(0, 4),
    status: g.status,
    omschrijving: schoneTekst(g.omschrijving),
    ...(g.git && { git: g.git }),
    ...(g.toetsuitslag && { toetsuitslag: g.toetsuitslag }),
  }));
  const problemen = stand.problemen.map((probleem) => {
    const [agent, rest] = probleem.id.includes('/')
      ? [probleem.id.split('/')[0]!, probleem.id.slice(probleem.id.indexOf('/') + 1)]
      : ['', probleem.id];
    return { ...probleem, titel: schoneTekst(probleem.titel), id: nummers.has(agent) ? `${nummer(agent)}/${rest}` : probleem.id };
  });
  const taken = stand.taken.map((taak) => ({ ...taak, id: nummer(taak.id), omschrijving: schoneTekst(taak.omschrijving) }));
  const deelbaar: Stand = {
    ...stand,
    bron: 'momentopname',
    gebeurtenissen,
    problemen,
    taken,
    verslagen: stand.verslagen.filter(isDeelbaar),
    overzicht: stand.overzicht && { ...stand.overzicht, regels: stand.overzicht.regels.filter(magGedeeld) },
    wensen: stand.wensen && {
      ...stand.wensen,
      wensen: stand.wensen.wensen.filter(({ tekst, uitleg = '', rollen }) => [tekst, uitleg, ...rollen].every(magGedeeld)),
    },
    prio: stand.prio.map(({ rol, taken: lijst }) => ({ rol, taken: lijst.filter(({ tekst }) => magGedeeld(tekst)) })),
  };
  const gevoelig = vindGevoelig(JSON.stringify(deelbaar));
  if (gevoelig.length > 0) throw new Error(`Niet deelbaar: er staan nog ${gevoelig.length} gevoelige stukjes tekst in.`);
  return deelbaar;
}
