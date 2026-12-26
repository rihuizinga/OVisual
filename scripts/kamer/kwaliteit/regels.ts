import { createHash } from 'node:crypto';
import { ONBEKEND, type Vondst } from '../typen.ts';

export const MAX_BREEDTE = 140;

/** Kort kenmerk van een stukje tekst, zodat een probleem dezelfde blijft als het een regel opschuift. */
export const kenmerk = (tekst: string) => createHash('sha1').update(tekst.trim()).digest('hex').slice(0, 8);

const OPMERKING = /(?:\/\/|\/\*|^\s*\*).*?\b(TODO|FIXME)\b/;

/** Te brede regels en openstaande plakbriefjes in één bestand. */
export function meetRegels(bestand: string, inhoud: string): Vondst[] {
  return inhoud.split('\n').flatMap((regel, i): Vondst[] => {
    const plek = { bestand, regel: i + 1, rol: ONBEKEND };
    const vondsten: Vondst[] = [];
    if (regel.length > MAX_BREEDTE) {
      vondsten.push({
        ...plek,
        id: `regel:${bestand}:${kenmerk(regel)}`,
        soort: 'regel',
        ernst: 'waarschuwing',
        titel: `Regel van ${regel.length} tekens`,
        advies: `Breek de regel af; tot ${MAX_BREEDTE} tekens leest prettig.`,
      });
    }
    const briefje = OPMERKING.exec(regel)?.[1];
    if (briefje) {
      vondsten.push({
        ...plek,
        id: `todo:${bestand}:${kenmerk(regel)}`,
        soort: 'todo',
        ernst: 'technische schuld',
        titel: `Briefje in de code: hier moet nog iets gebeuren (${briefje})`,
        advies: 'Maak het af, of zet het in PLAN.md.',
      });
    }
    return vondsten;
  });
}
