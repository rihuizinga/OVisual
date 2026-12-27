import { winkelmerk } from '../../merken/winkels';
import type { Openingstijd, Voorziening } from '@/services/ov/types';

/** Bepaalt hoe een zaak er van binnen uitziet. */
export type Inrichting = 'supermarkt' | 'kiosk' | 'koffie' | 'automatiek' | 'grill' | 'balie' | 'boeken' | 'bloemen' | 'winkel';

export interface Zaak {
  id: string;
  naam: string;
  inrichting: Inrichting;
  /** Kleur van de gevel en van de letters. */
  vlak: string;
  letters: string;
  uren: readonly Openingstijd[];
  /** De bron zegt dat deze zaak er is, maar niet waar: de plek is dan gekozen. */
  geschat: boolean;
}

/** Herkent aan de naam wat voor zaak het is; de eerste die past telt. */
const SOORTEN: readonly [RegExp, Inrichting][] = [
  [/bakker|patisserie/i, 'koffie'],
  [/to go$|supermarkt|spar|jumbo/i, 'supermarkt'],
  [/kiosk|servicepoint/i, 'kiosk'],
  [/smullers|febo/i, 'automatiek'],
  [/d.ner|burger|kfc|salsa|hoi anh|julia|sushi/i, 'grill'],
  [/gwk|travelex|service|ns |ticket/i, 'balie'],
  [/bruna|boek|ako/i, 'boeken'],
  [/bloem|fleur/i, 'bloemen'],
];

/** Alleen waar de bron geen kleur geeft: een kleur die bij de naam past. */
const EIGEN_KLEUR: Record<string, string> = { 'The Döner Company': '#7a1f1a' };

/** Witte letters, tenzij het vlak daarvoor te licht is. */
export function letterkleur(vlak: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(vlak.slice(i, i + 2), 16)) as [number, number, number];
  return r * 0.3 + g * 0.59 + b * 0.11 > 165 ? '#1d2226' : '#ffffff';
}

export function maakZaak({ id, naam, soort, kleur, uren, plek }: Voorziening): Zaak {
  const inrichting =
    SOORTEN.find(([patroon]) => patroon.test(naam))?.[1] ?? (soort === 'eten' ? 'koffie' : soort === 'winkel' ? 'winkel' : 'balie');
  const vlak = winkelmerk(naam)?.vlak ?? kleur ?? EIGEN_KLEUR[naam] ?? '#2f3a41';
  return { id, naam, inrichting, vlak, letters: letterkleur(vlak), uren, geschat: plek === null };
}
