import { basename } from 'node:path/posix';
import { ONBEKEND, type Vondst } from '../typen.ts';
import { kenmerk } from './regels.ts';

/** Zoveel dezelfde regels achter elkaar is geen toeval meer. */
const BLOK = 12;
const TELT_NIET = /^(import\b|export \{|[{}()[\],;]*$|\/\/|\*|\/\*)/;

/** Zoekt stukken code van minstens twaalf dezelfde regels in twee bestanden. Eén melding per paar bestanden. */
export function meetDubbel(inhouden: Map<string, string>): Vondst[] {
  const gezien = new Map<string, { bestand: string; regel: number }>();
  const paren = new Map<string, Vondst>();
  for (const [bestand, inhoud] of inhouden) {
    if (!/\.tsx?$/.test(bestand) || bestand.includes('.test.')) continue;
    const regels = inhoud
      .split('\n')
      .map((tekst, i) => ({ tekst: tekst.trim(), nummer: i + 1 }))
      .filter(({ tekst }) => !TELT_NIET.test(tekst));
    for (let i = 0; i + BLOK <= regels.length; i++) {
      const sleutel = kenmerk(
        regels
          .slice(i, i + BLOK)
          .map(({ tekst }) => tekst)
          .join('\n'),
      );
      const eerder = gezien.get(sleutel);
      if (!eerder) gezien.set(sleutel, { bestand, regel: regels[i]!.nummer });
      else if (eerder.bestand !== bestand) {
        const id = `dubbel:${eerder.bestand}+${bestand}`;
        if (!paren.has(id))
          paren.set(id, {
            id,
            soort: 'dubbel',
            ernst: 'technische schuld',
            bestand,
            regel: regels[i]!.nummer,
            rol: ONBEKEND,
            titel: `Zelfde stuk code als in ${basename(eerder.bestand)}, regel ${eerder.regel}`,
            advies: 'Zet het gedeelde stuk op één plek en gebruik het twee keer.',
          });
      }
    }
  }
  return [...paren.values()];
}
