import { leesPak, type Pak } from './pak';

/** De ingesproken stemmen; zie `scripts/stemmen/banken.ts`. */
export type Bank = 'laag' | 'hoog';

interface Stem {
  bank: Bank;
  /** Sneller afspelen: hoger en vlotter. */
  tempo: number;
}

/**
 * Er is één vrije stem, dus hoogstens drie sprekers die je echt uit elkaar houdt. Ze horen bij niemand in het bijzonder en doen geen
 * bestaand mens na. Alle anderen praten met tekst en zachte, onverstaanbare klanken.
 */
export const STEMMEN = {
  man: { bank: 'laag', tempo: 1.02 }, vrouw: { bank: 'hoog', tempo: 1 }, oudere: { bank: 'laag', tempo: 0.88 },
} as const satisfies Record<string, Stem>;

export interface Spreker {
  id: string | number;
  /** Alleen voor wie je verstaanbaar wilt laten praten. */
  stem?: keyof typeof STEMMEN;
}

export const stemVan = ({ stem }: Spreker): Stem | null => (stem ? STEMMEN[stem] : null);

/** Zoveel gesprekken en zinnen blijven bewaard. */
const [MAX_PAKKEN, MAX_ZINNEN] = [6, 12];

export type Haal = (adres: string) => Promise<ArrayBuffer | null>;

const haalVanSite: Haal = async (adres) => {
  const antwoord = await fetch(adres);
  return antwoord.ok ? antwoord.arrayBuffer() : null;
};

function bewaar<K, V>(kaart: Map<K, V>, sleutel: K, waarde: V, max: number) {
  kaart.delete(sleutel);
  kaart.set(sleutel, waarde);
  for (const oudste of kaart.keys()) {
    if (kaart.size <= max) return;
    kaart.delete(oudste);
  }
}

/** Haalt gesprekken op en pakt zinnen uit. Is er geen opname, dan is het antwoord null en praat iemand met babbelklanken. */
export function maakStemmen(haal: Haal = haalVanSite) {
  const pakken = new Map<string, Promise<Pak | null>>();
  const klaar = new Map<string, Pak | null>();
  const zinnen = new Map<string, Promise<AudioBuffer | null>>();
  const sleutel = (gesprek: string, bank: Bank) => `${gesprek}.${bank}`;

  function laad(gesprek: string, bank: Bank): Promise<Pak | null> {
    const naam = sleutel(gesprek, bank);
    const bezig = pakken.get(naam) ?? haal(`/stemmen/${naam}.stem`).then((data) => data && leesPak(data), () => null).then((pak) => {
      bewaar(klaar, naam, pak, MAX_PAKKEN);
      return pak;
    });
    bewaar(pakken, naam, bezig, MAX_PAKKEN);
    return bezig;
  }

  return {
    laad,
    /** Hoe lang een zin duurt op gewone snelheid; null als er (nog) geen opname is. */
    duur: (gesprek: string, bank: Bank, tekst: string) => klaar.get(sleutel(gesprek, bank))?.zoek(tekst)?.duur ?? null,
    /** Pakt een zin uit; alvast aanroepen maakt dat hij straks meteen klinkt. */
    pakUit(ctx: BaseAudioContext, gesprek: string, bank: Bank, tekst: string): Promise<AudioBuffer | null> {
      const naam = `${sleutel(gesprek, bank)}:${tekst}`;
      const zin = klaar.get(sleutel(gesprek, bank))?.zoek(tekst);
      if (!zin) return Promise.resolve(null);
      const bezig = zinnen.get(naam) ?? ctx.decodeAudioData(zin.klank).catch(() => null);
      bewaar(zinnen, naam, bezig, MAX_ZINNEN);
      return bezig;
    },
  };
}

export type Stemmen = ReturnType<typeof maakStemmen>;
