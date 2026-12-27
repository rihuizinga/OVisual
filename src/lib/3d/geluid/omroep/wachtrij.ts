import type { Omroep } from './stationsomroep';

const MAX_WACHTEND = 6;
/** Hier moet een grapje voor wijken. */
const DRINGEND = 4;
/** Loopt een vertraging elke minuut op, dan melden we dat niet elke minuut. */
const ZELFDE_NIEUWS_MIN = 2;

const nieuwsVan = ({ onderwerp, belang }: Omroep) => `${onderwerp}|${belang}`;

export interface Wachtrijkeuzes {
  /** Hetzelfde bericht klinkt binnen zoveel minuten niet nog eens. */
  herhaalNaMin?: number;
  /** Stilte tussen twee berichten. */
  tussenpozeSec?: number;
}

/** Zet omroepen op volgorde van belang, zonder herhaling. Kent geen geluid en geen klok: `nu` krijgt hij mee, in milliseconden. */
export function maakWachtrij({ herhaalNaMin = 5, tussenpozeSec = 6 }: Wachtrijkeuzes = {}) {
  const gezegd = new Map<string, number>();
  let wachtend: Omroep[] = [];
  let vrijVanaf = -Infinity;

  const binnen = (sleutel: string, nu: number, min: number) => nu - (gezegd.get(sleutel) ?? -Infinity) < min * 60_000;
  const onlangs = (omroep: Omroep, nu: number) =>
    binnen(omroep.tekst, nu, herhaalNaMin) || binnen(nieuwsVan(omroep), nu, Math.min(ZELFDE_NIEUWS_MIN, herhaalNaMin));
  const verlopen = ({ tot }: Omroep, nu: number) => tot !== undefined && tot < nu;

  return {
    /** Geeft terug of het bericht in de rij kwam. */
    meld(omroep: Omroep, nu: number): boolean {
      if (verlopen(omroep, nu) || onlangs(omroep, nu)) return false;
      wachtend = wachtend.filter(({ onderwerp }) => onderwerp !== omroep.onderwerp);
      const plek = wachtend.findIndex(({ belang }) => belang < omroep.belang);
      wachtend.splice(plek < 0 ? wachtend.length : plek, 0, omroep);
      wachtend.length = Math.min(wachtend.length, MAX_WACHTEND);
      return wachtend.includes(omroep);
    },
    /** Het volgende bericht, of null als het nog stil moet blijven. Wat je krijgt, geldt als gezegd. */
    volgende(nu: number): Omroep | null {
      if (nu < vrijVanaf) return null;
      wachtend = wachtend.filter((omroep) => !verlopen(omroep, nu));
      const omroep = wachtend.shift() ?? null;
      for (const [sleutel, toen] of gezegd) if (nu - toen > herhaalNaMin * 60_000) gezegd.delete(sleutel);
      if (omroep) {
        gezegd.set(omroep.tekst, nu).set(nieuwsVan(omroep), nu);
        vrijVanaf = Infinity;
      }
      return omroep;
    },
    /** Het lopende bericht is klaar; na een korte stilte mag het volgende. */
    klaar(nu: number) {
      vrijVanaf = nu + tussenpozeSec * 1000;
    },
    /** Andere plek, ander nieuws: wat wacht voor het station hoort niet in de trein. */
    wis(plek?: Omroep['plek']) {
      wachtend = plek ? wachtend.filter((omroep) => omroep.plek !== plek) : [];
    },
    aantal: () => wachtend.length,
    dringend: () => (wachtend[0]?.belang ?? 0) >= DRINGEND,
  };
}

export type Wachtrij = ReturnType<typeof maakWachtrij>;
