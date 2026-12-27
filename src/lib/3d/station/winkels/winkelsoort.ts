import type { Winkelsoort } from '../../winkel/indeling/typen';
import type { Inrichting, Zaak } from './zaak';

/** Zaken die van binnen echt kunnen werken, met de naam die `bouwWinkel` ervoor heeft. */
const PER_INRICHTING: Partial<Record<Inrichting, Winkelsoort>> = {
  supermarkt: 'supermarkt',
  kiosk: 'kiosk',
  koffie: 'koffie',
  automatiek: 'snacks',
  winkel: 'winkel',
};

/** Ketens met een eigen binnenkant. Alleen op naam: een andere burgerzaak of drogist ziet er anders uit. */
const PER_NAAM: readonly [RegExp, Winkelsoort][] = [
  [/^the d.ner company/i, 'grill'],
  [/^burger king/i, 'burger'],
  [/^yo! sushi/i, 'sushi'],
  [/^julia['’]?s/i, 'pasta'],
  [/^etos/i, 'drogist'],
  [/^hema/i, 'warenhuis'],
  [/bakker|patisserie/i, 'bakker'],
];

export const winkelsoort = ({ naam, inrichting }: Pick<Zaak, 'naam' | 'inrichting'>): Winkelsoort | null =>
  PER_NAAM.find(([patroon]) => patroon.test(naam))?.[1] ?? PER_INRICHTING[inrichting] ?? null;
