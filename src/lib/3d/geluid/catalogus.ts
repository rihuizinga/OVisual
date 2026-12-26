import { LUSSEN } from './bron/lussen';
import { ALLE_STAPKLANKEN } from './bron/kort';
import { TREIN_BEREIK, TREIN_NODIG } from './bron/trein';
import { klankenVan, type Klanknaam } from './klank/voorraad';
import type { Bereik } from './mix/plaatsing';
import { GROEPEN, SOORTEN, type Soortnaam } from './soorten/alle';
import type { Aard } from './soorten/soort';
import type { Bijzonder } from './typen';

/** Elk geluid van de wereld, in gewone taal. Eigen, berekende klanken: geen opnames en niets van NS of andere bedrijven. */
export interface Geluidskaartje {
  groep: string;
  /** `eigen` heeft een eigen manier van aanroepen, zoals treinen en voetstappen. */
  aard: Aard | 'eigen';
  /** Wat je hoort. */
  uitleg: string;
  /** Wat er in de wereld gebeurt als dit klinkt. */
  bij: string;
  /** Null als het overal om je heen is, zoals regen. */
  bereik: Bereik | null;
  klanken: readonly Klanknaam[];
}

type Los = 'trein' | 'voetstap' | 'babbel' | 'stationsgong' | 'treingong';
export type Geluidsnaam = Soortnaam | Bijzonder | Los;

const OVERAL_SOORTEN: ReadonlySet<Bijzonder> = new Set(['wind', 'regen', 'vogels', 'interieur']);

const UITLEG: Record<Bijzonder, readonly [uitleg: string, bij: string]> = {
  geroezemoes: ['Stemmen door elkaar, zonder verstaanbare woorden', 'er staan mensen te praten'],
  roltrap: ['Brommende roltrap met tikkende treden', 'een roltrap draait'],
  liftmotor: ['Motor van de lift', 'de lift beweegt'],
  ventilatie: ['Zacht blazende ventilatie', 'er is een luchtrooster in de buurt'],
  koffer: ['Wieltjes van een koffer, met elke tegelnaad', 'iemand loopt met een koffer'],
  stappen: ['Voetstappen van iemand anders', 'iemand loopt vlak bij je'],
  interieur: ['Rijden en ventilatie, zoals binnen in de trein', 'je zit in een trein'],
  wind: ['Wind met vlagen', 'het waait, of je vliegt hoog'],
  regen: ['Regen met losse druppels', 'het regent'],
  vogels: ['Fluitende vogels', 'het is dag en droog'],
  rails: ['Zingende rails', 'er komt een trein aan'],
  toren: ['Carillon en klokslagen op de echte tijd', 'het is een kwartier, half of heel uur'],
};

const LOS: Record<Los, Omit<Geluidskaartje, 'groep' | 'aard'>> = {
  trein: {
    uitleg: 'Trein: rollen, motor, remmen en lassen; elke soort klinkt anders', bij: 'een trein komt aan, staat stil of vertrekt',
    bereik: TREIN_BEREIK, klanken: [...TREIN_NODIG, 'lasklap', 'remlucht'],
  },
  voetstap: { uitleg: 'Je eigen voetstappen', bij: 'je loopt', bereik: null, klanken: ALLE_STAPKLANKEN },
  babbel: {
    uitleg: 'Vriendelijke klanken bij een spreekwolkje', bij: 'iemand zegt iets', bereik: { dichtbij: 1.8, ver: 14 },
    klanken: ['babbel0', 'babbel1', 'babbel2', 'babbel3', 'babbel4', 'schrik0', 'schrik1'],
  },
  stationsgong: { uitleg: 'Gong van twee tonen', bij: 'er komt een omroep op het station', bereik: null, klanken: ['stationsgong'] },
  treingong: { uitleg: 'Gong van drie tonen', bij: 'er komt een omroep in de trein', bereik: null, klanken: ['treingong'] },
};

const beschreven = Object.entries(GROEPEN).flatMap(([groep, soorten]) => (Object.keys(soorten) as Soortnaam[]).map((naam) => {
  const { aard, uitleg, bij, bereik } = SOORTEN[naam];
  return [naam, { groep, aard, uitleg, bij, bereik, klanken: klankenVan(naam) }] as const;
}));
const bijzonder = (Object.keys(UITLEG) as Bijzonder[]).map((naam) => {
  const [uitleg, bij] = UITLEG[naam];
  const bereik = OVERAL_SOORTEN.has(naam) ? null : LUSSEN[naam].bereik;
  return [naam, { groep: 'Wereld', aard: 'eigen', uitleg, bij, bereik, klanken: LUSSEN[naam].nodig }] as const;
});
const los = Object.entries(LOS).map(([naam, kaartje]) => [naam, { groep: 'Wereld', aard: 'eigen', ...kaartje }] as const);

export const CATALOGUS = Object.fromEntries([...beschreven, ...bijzonder, ...los]) as Record<Geluidsnaam, Geluidskaartje>;
