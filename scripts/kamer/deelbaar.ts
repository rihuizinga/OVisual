import { isDeelbaar } from './bron/verslagen.ts';
import { schoneTekst, vindGevoelig } from './bron/schoon.ts';
import type { Gebeurtenis, Stand } from './typen.ts';

const MAX_GEBEURTENISSEN = 2500;

/**
 * Een kopie zonder iets wat niet gedeeld mag worden: geen code, geen paden op de computer,
 * geen nummers van sessies. Agents en gebeurtenissen krijgen nieuwe, betekenisloze nummers.
 */
export function maakDeelbaar(stand: Stand): Stand {
  const nummers = new Map(stand.taken.map(({ id }, i) => [id, id === 'hoofd' ? 'hoofd' : `taak-${i}`]));
  const nummer = (id: string) => nummers.get(id) ?? 'onbekend';
  const gebeurtenissen = stand.gebeurtenissen.slice(-MAX_GEBEURTENISSEN).map((g, i): Gebeurtenis => ({
    id: `g${i}`,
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
  };
  const gevoelig = vindGevoelig(JSON.stringify(deelbaar));
  if (gevoelig.length > 0) throw new Error(`Niet deelbaar: er staan nog ${gevoelig.length} gevoelige stukjes tekst in.`);
  return deelbaar;
}
