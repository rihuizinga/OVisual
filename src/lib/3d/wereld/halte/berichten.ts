import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import type { Plaats } from '../typen';
import { vertrekstand } from '../vertrek';

export const ingestapt = (naam: string) => `Je bent in de ${naam}.`;

/** Kun je niet mee, dan zeggen we dat eerlijk: anders zit je te wachten op een trein die niet vertrekt. */
export const kanNietMee = (naam: string) =>
  `Je bent in de ${naam}. Meerijden kan niet, want we weten niet waar hij hierna aankomt. De trein wacht tot je uitstapt.`;

export const volgendeHalte = (naam: string) => `Je kunt meerijden. De volgende halte is ${naam}.`;

export const uitstappenIn = (naam: string) => `Uitstappen kan straks in ${naam}.`;

/** Je rijdt mee: dat zeggen we voordat het gebeurt. */
export const deurenDicht = (naam: string) => `De deuren gaan dicht. ${uitstappenIn(naam)}`;

/** Gaan de deuren van je trein nu dicht, en neemt hij je mee? Dan de naam van de volgende halte. */
export const vertrektNaar = ({ fase, nog, mee }: Pick<Haltetrein, 'fase' | 'nog' | 'mee'>): string | null =>
  (fase === 'staat' && mee?.kan === 'ja' && vertrekstand(nog).deuren === 'dicht' ? mee.volgende!.naam : null);

export const wachtOp = (naam: string | null) =>
  (naam ? `De trein wacht nog even: station ${naam} is nog niet klaar.` : 'De trein wacht nog even: we zoeken op waar hij heen gaat.');

/** Je koos deze trein, maar toen je bij de deur kwam kon je er niet meer in. */
export const teLaat = (naam: string) => `Je bent net te laat voor de ${naam}.`;

export const uitgestapt = (spoor: string) => `Je staat op spoor ${spoor}.`;

function berichtOver(stand: Haltetrein): string {
  const { naam, mee, overtijd } = stand;
  const heen = vertrektNaar(stand);
  if (heen) return deurenDicht(heen);
  if (!mee || mee.kan === 'nee') return kanNietMee(naam);
  if (mee.kan === 'ja') return volgendeHalte(mee.volgende!.naam);
  return overtijd ? wachtOp(mee.volgende?.naam ?? null) : ingestapt(naam);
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
      // Rijdt de trein, of kom je er net mee aan, dan weet je al waar je bent.
      if (mijn.fase !== 'staat') return void gezegd.add(ingestapt(mijn.naam));
      const bericht = berichtOver(mijn);
      if (gezegd.has(bericht)) return;
      gezegd.add(bericht);
      bijBericht(bericht);
    },
    /** Je bent met de trein het station uit; dat is geen uitstappen. */
    vertrokken: () => void (vorige = null),
  };
}
