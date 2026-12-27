import { controleplek } from '../../../personage/beweging/controle/kaartcontrole';
import type { Plaats, Stand } from '../../../wereld/typen';
import { hoekNaar, ver } from '../gang';

/** Omkeren in het gangpad doet een conducteur alleen als het echt scheelt, in meters. */
const OMKEREN_M = 8;
/** Zover van het gangpad zit iemand op een gewone stoel; daarbinnen sta je recht tegenover elkaar. */
const [OPZIJ_M, TEGENOVER_M] = [0.3, 0.8];
/** Vanaf hier staat iemand naast het gangpad, zoals op het balkon. */
const ERNAAST_M = 0.45;

/** Wie nu aan de beurt is: de dichtstbijzijnde, liefst verderop in dezelfde richting en op dezelfde verdieping. */
export function kiesVolgende<T>(mensen: readonly T[], waar: (een: T) => Plaats, hier: Plaats, richting: number): T | null {
  const kosten = (een: T) => {
    const plek = waar(een);
    return ver(plek, hier) + ((plek.x - hier.x) * richting < -0.5 ? OMKEREN_M : 0);
  };
  return [...mensen].sort((a, b) => kosten(a) - kosten(b))[0] ?? null;
}

/** Bij jou staat hij een stap verder naar voren: zo zie je zijn gezicht en het raam, en torent hij niet boven je uit. */
const STAP_VERDER_M = 0.55;

/** Waar hij bij jou gaat staan als je zit. */
export function staBijSpeler(ik: Stand, hier: Plaats): Stand {
  const { x, y, z } = staBij(ik, hier);
  const plek = { x: x + Math.sin(ik.hoek) * STAP_VERDER_M, y, z };
  return { ...plek, hoek: hoekNaar(plek, ik) };
}

/** Waar de conducteur in het gangpad gaat staan, met het gezicht naar wie aan de beurt is. In de meters van de trein. */
export function staBij(klant: Stand, hier: Plaats): Stand {
  const opzij = -klant.z * Math.sin(klant.hoek);
  if (Math.abs(opzij) > OPZIJ_M) return controleplek(klant, opzij);
  const naast = Math.abs(klant.z) > ERNAAST_M;
  const plek = { x: naast ? klant.x : klant.x + (hier.x < klant.x ? -1 : 1) * TEGENOVER_M, y: klant.y, z: 0 };
  return { ...plek, hoek: hoekNaar(plek, klant) };
}
