import type { Buur, Looppunt, Looppunten } from '../looppunten';
import type { Werk } from '../werk';
import type { Deurvraag } from '../zoektocht';
import { isOpen } from '../zoektocht';

/** Na zoveel punten is het zoeken vanaf het begin weer aan de beurt. */
const HAP = 4;
/** Zijn we zo ver gekomen, dan is het geen losse stoep meer. Verder zoeken vanaf het doel kost dan meer dan het oplevert. */
const GEEN_EILAND = 600;

/** Loopt vanaf het doel alle kanten op, tot bij het begin of ver genoeg. Onwaar: het doel is een eiland waar je niet af komt. */
function* vanafDoel(
  punten: Looppunten, doel: Looppunt, isBegin: (punt: Looppunt) => boolean, mag: Deurvraag, kan: (punt: Looppunt, buur: Buur) => boolean,
): Werk<boolean> {
  const gezien = new Set([doel]);
  let gedaan = 0;
  for (const punt of gezien) {
    if (isBegin(punt) || gedaan >= GEEN_EILAND) return true;
    if (++gedaan % HAP === 0) yield;
    for (const buur of punten.buren(punt)) {
      const { naar } = buur;
      if (gezien.has(naar) || !mag(naar.deel) || !isOpen(naar, mag) || !punten.kan(punt, buur) || !isOpen(buur, mag)) continue;
      if (!kan(punt, buur)) continue;
      gezien.add(naar);
    }
  }
  return false;
}

/**
 * Zoekt, en kijkt om en om ook vanaf het doel. Ligt dat op een stoep zonder verlaging, dan weten we al na die ene stoep dat er
 * geen weg is, en niet pas als de hele stad is afgezocht.
 */
export function* zoekTegemoet(zoek: Werk<boolean>, ...vraag: Parameters<typeof vanafDoel>): Werk<boolean> {
  let doel: Werk<boolean> | null = vanafDoel(...vraag);
  for (let stap = zoek.next(); ; stap = zoek.next()) {
    if (stap.done) return stap.value;
    const terug = doel?.next();
    if (terug?.done && !terug.value) return false;
    if (terug?.done) doel = null;
    yield;
  }
}
