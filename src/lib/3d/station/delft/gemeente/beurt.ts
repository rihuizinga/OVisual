/** Waarvoor je naar de balie gaat, met de letter van het nummer en wat de balie je zegt. Er wordt nooit naar gegevens gevraagd. */
export const VRAGEN = {
  paspoort: { naam: 'Paspoort', letter: 'A', antwoord: 'Neem een pasfoto en je oude paspoort mee. Dan regelen we de rest hier.' },
  rijbewijs: { naam: 'Rijbewijs', letter: 'B', antwoord: 'Neem een pasfoto en je oude rijbewijs mee. Dan regelen we de rest hier.' },
  verhuizen: { naam: 'Verhuizen', letter: 'C', antwoord: 'Fijn, een nieuw huis! Je geeft het hier door, of thuis via internet.' },
  anders: { naam: 'Iets anders', letter: 'D', antwoord: 'Vertel het rustig. Ik zoek op wie je verder kan helpen.' },
} as const;
export type Vraag = keyof typeof VRAGEN;

export interface Oproep {
  nummer: string;
  balie: number;
}

/** `kies`: je staat bij de zuil. `wacht`: je hebt een nummer. `opgeroepen`: je mag naar de balie. `antwoord`: de balie helpt je. */
export type Stand = 'rust' | 'kies' | 'wacht' | 'opgeroepen' | 'antwoord';

/** Verzonnen nummers, alleen om te laten zien hoe het werkt. */
const BEGIN: readonly Oproep[] = [
  { nummer: 'A 14', balie: 3 }, { nummer: 'B 07', balie: 8 }, { nummer: 'A 13', balie: 5 }, { nummer: 'C 02', balie: 11 },
];
/** Alleen aan deze balies werkt iemand, dus alleen daar word je geroepen. */
export const BEMAND: readonly number[] = BEGIN.map(({ balie }) => balie);
/** Eerst zijn er nog twee anderen; om de zoveel seconden is er iemand aan de beurt. */
const [VOOR_JOU, TUSSEN_S] = [2, 7];
const ANTWOORD_S = 9;
/** Zo lang mag je erover doen voordat alles opnieuw begint. */
const VERGEET_S: Partial<Record<Stand, number>> = { kies: 40, opgeroepen: 240 };

const opvolger = (nummer: string) => `${nummer[0]} ${String((Number(nummer.slice(2)) % 99) + 1).padStart(2, '0')}`;

/**
 * Een nummer trekken, wachten, opgeroepen worden en geholpen worden. `roep` klinkt bij elke nieuwe oproep. Zonder personeel (`open`)
 * roept niemand je.
 */
export function maakBeurt(roep: (jij: boolean) => void, open: () => boolean = () => true) {
  let stand: Stand = 'rust';
  let [tijd, wachtenden, versie] = [0, 0, 0];
  let vraag: Vraag = 'paspoort';
  let mijn: string | null = null;
  let rij: readonly Oproep[] = BEGIN;
  let laatste: Record<string, string> = { A: 'A 14', B: 'B 07', C: 'C 02', D: 'D 05' };

  const ga = (naar: Stand) => { [stand, tijd] = [naar, 0]; };
  const trek = (letter: string) => {
    const nummer = opvolger(laatste[letter]!);
    laatste = { ...laatste, [letter]: nummer };
    return nummer;
  };
  function volgende() {
    const jij = wachtenden === 0;
    const nummer = jij ? mijn! : trek(VRAGEN[vraag].letter === 'A' ? 'B' : 'A');
    // Wie het langst geleden iemand riep, is weer vrij.
    rij = [{ nummer, balie: rij.at(-1)!.balie }, ...rij.slice(0, 3)];
    versie++;
    if (jij) ga('opgeroepen');
    else [wachtenden, tijd] = [wachtenden - 1, 0];
    roep(jij);
  }

  return {
    open,
    stand: () => stand,
    nummer: () => mijn,
    rij: () => rij,
    /** Telt op zodra er iets anders op het scherm moet staan. */
    versie: () => versie,
    balie: () => (stand === 'opgeroepen' || stand === 'antwoord' ? rij[0]!.balie : null),
    antwoord: () => VRAGEN[vraag].antwoord,
    begin: () => ga('kies'),
    stop() { mijn = null; ga('rust'); },
    kies(keuze: Vraag) {
      vraag = keuze;
      mijn = trek(VRAGEN[keuze].letter);
      wachtenden = VOOR_JOU;
      ga('wacht');
    },
    vertel: () => ga('antwoord'),
    ververs(sec: number) {
      if (stand === 'rust') return;
      // Gaat het personeel weg, dan vervalt je nummer; wie al geholpen wordt, krijgt zijn antwoord nog.
      if (stand !== 'antwoord' && !open()) return this.stop();
      tijd += sec;
      if (stand === 'wacht') {
        if (tijd > TUSSEN_S) volgende();
      } else if (tijd > (VERGEET_S[stand] ?? ANTWOORD_S)) this.stop();
    },
  };
}
export type Beurt = ReturnType<typeof maakBeurt>;
