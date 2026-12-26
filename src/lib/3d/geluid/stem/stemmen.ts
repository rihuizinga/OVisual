import type { Bank } from './bezetting';
import { leesPak, regelnaam, type Pak } from './pak';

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

  const haalPak = (gesprek: string) =>
    haal(`${import.meta.env.BASE_URL}stemmen/${gesprek}.stem`).then((data) => data && leesPak(data), () => null);

  function laad(gesprek: string): Promise<Pak | null> {
    const bezig = pakken.get(gesprek) ?? haalPak(gesprek).then((pak) => {
      bewaar(klaar, gesprek, pak, MAX_PAKKEN);
      return pak;
    });
    bewaar(pakken, gesprek, bezig, MAX_PAKKEN);
    return bezig;
  }

  return {
    /** Eén bestand per gesprek, met elke zin alleen in de stem die hem zegt. */
    laad,
    /** Hoe lang een zin duurt op gewone snelheid; null als er (nog) geen opname in deze stem is. */
    duur: (gesprek: string, bank: Bank, tekst: string) => klaar.get(gesprek)?.zoek(regelnaam(bank, tekst))?.duur ?? null,
    /** Pakt een zin uit; alvast aanroepen maakt dat hij straks meteen klinkt. */
    pakUit(ctx: BaseAudioContext, gesprek: string, bank: Bank, tekst: string): Promise<AudioBuffer | null> {
      const naam = `${gesprek}:${regelnaam(bank, tekst)}`;
      const zin = klaar.get(gesprek)?.zoek(regelnaam(bank, tekst));
      if (!zin) return Promise.resolve(null);
      const bezig = zinnen.get(naam) ?? ctx.decodeAudioData(zin.klank).catch(() => null);
      bewaar(zinnen, naam, bezig, MAX_ZINNEN);
      return bezig;
    },
  };
}

export type Stemmen = ReturnType<typeof maakStemmen>;
