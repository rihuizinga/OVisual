import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import type { Plaats } from '../typen';
import { vertrekstand } from '../vertrek';

/** Kun je niet mee, dan zeggen we dat eerlijk: anders zit je te wachten op een trein die niet vertrekt. */
export const kanNietMee = (naam: string) =>
  `Je bent in de ${naam}. Meerijden kan niet, want we weten niet waar hij hierna aankomt. De trein wacht tot je uitstapt.`;

/** Waar je bent als je mee kunt of al rijdt. Dit wordt voorgelezen; in beeld staat het op de schermen in de trein. */
export const inTrein = (zit: boolean, volgende: string) => `Je ${zit ? 'zit' : 'staat'} in de trein. De volgende halte is ${volgende}.`;

/** Het station waar je heen rijdt als je blijft, of null als dat niet kan of nog niet zeker is. */
export const meeNaar = (mijn: object | null) => {
  const mee = mijn && 'mee' in mijn ? (mijn as Haltetrein).mee : null;
  return mee?.kan === 'ja' ? mee.volgende : null;
};

export const uitstappenIn = (naam: string) => `Uitstappen kan straks in ${naam}.`;

/** Je rijdt mee: dat zeggen we voordat het gebeurt. */
export const deurenDicht = (naam: string) => `De deuren gaan dicht. ${uitstappenIn(naam)}`;

/** Gaan de deuren van je trein nu dicht, en neemt hij je mee? Dan de naam van de volgende halte. */
export const vertrektNaar = ({ fase, nog, mee }: Pick<Haltetrein, 'fase' | 'nog' | 'mee'>): string | null =>
  (fase === 'staat' && mee?.kan === 'ja' && vertrekstand(nog).deuren === 'dicht' ? mee.volgende!.naam : null);

/** Het volgende station staat er wel, maar het spoor waar hij aankomt kennen we niet: dan komt de trein nooit weg. */
export const geenSpoor = (naam: string, volgende: string) =>
  `Je bent in de ${naam}. Meerijden kan niet, want het spoor in ${volgende} staat nog niet op onze kaart. De trein wacht tot je uitstapt.`;

export const wachtOp = (naam: string | null) =>
  (naam ? `De trein wacht nog even: station ${naam} is nog niet klaar.` : 'De trein wacht nog even: we zoeken op waar hij heen gaat.');

/** Je koos deze trein, maar toen je bij de deur kwam kon je er niet meer in. */
export const teLaat = (naam: string) => `Je bent net te laat voor de ${naam}.`;

export const uitgestapt = (spoor: string) => `Je staat op spoor ${spoor}.`;

/** Alles wat je moet weten omdat het anders loopt dan je denkt. Kun je mee, dan komt er niets voor de schermen in de trein te hangen. */
function berichtOver(stand: Haltetrein): string | null {
  const { naam, mee, overtijd } = stand;
  const heen = vertrektNaar(stand);
  if (heen) return deurenDicht(heen);
  if (!mee || mee.kan === 'nee') return mee?.volgende ? geenSpoor(naam, mee.volgende.naam) : kanNietMee(naam);
  if (mee.kan === 'ja') return null;
  return overtijd ? wachtOp(mee.volgende?.naam ?? null) : null;
}

/** Zegt alles één keer: dat je een trein in of uit bent, en of je mee kunt. */
export function maakInstapmelder(bijBericht: (tekst: string) => void) {
  let vorige: { rit: string; spoor: string; y: number; gezegd: Set<string> } | null = null;
  return {
    meld(mijn: Haltetrein | null, { y }: Plaats) {
      // Wie wegvliegt, staat niet op het perron.
      if (!mijn && vorige && Math.abs(y - vorige.y) < 1) bijBericht(uitgestapt(vorige.spoor));
      if (!mijn) return void (vorige = null);
      const gezegd = vorige?.rit === mijn.rit ? vorige.gezegd : new Set<string>();
      vorige = { rit: mijn.rit, spoor: mijn.spoor, y, gezegd };
      const bericht = mijn.fase === 'staat' ? berichtOver(mijn) : null;
      if (bericht === null || gezegd.has(bericht)) return;
      gezegd.add(bericht);
      bijBericht(bericht);
    },
    /** Je bent met de trein het station uit; dat is geen uitstappen. */
    vertrokken: () => void (vorige = null),
  };
}
