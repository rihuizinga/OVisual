import type { Rijmeter } from '@/lib/3d/wereld/typen';
import type { Praatstand, Wolk } from '@/lib/3d/reizigers';
import type { Ritbron } from '@/lib/3d/trein/meerijden/meereis';
import type { Opzet as Bediening } from '@/lib/3d/wereld/bediening';
import type { Dingplekken } from '@/lib/3d/wereld/gebruik/aanwijzer';
import type { Gebruiksstand } from '@/lib/3d/wereld/gebruik/maakGebruik';
import type { Laadnieuws } from '@/lib/3d/wereld/laden/klaarzetter';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Wegen } from '@/services/omgeving/zoekkaart';
import type { TreinOpPerron, Vertrek } from '@/services/ov/types';

export interface Wereldmelding {
  school?: string | null;
  /** Waar je bent, in één zin. */
  waar: string;
  vliegt: boolean;
  /** Je wilt landen, maar hier is geen plek die we kennen. */
  kanNietLanden: boolean;
  /** Waar je vanzelf naartoe loopt. */
  doel: string | null;
  ingecheckt: boolean;
  /** De trein die met jou erin rijdt, en waar hij hierna stopt; null op een station. */
  trein: string | null;
  volgende: string | null;
  /** De conducteur staat voor je en kijkt je aan. */
  tegenover: boolean;
  /** Wat er op het bord staat waar je oog nu bij is; alleen om voor te lezen, want je ziet het op het bord zelf. */
  leest: string | null;
}

export const BEGINMELDING: Wereldmelding = {
  waar: '', vliegt: false, kanNietLanden: false, doel: null, ingecheckt: false, trein: null, volgende: null,
  tegenover: false, leest: null,
};

/** Wat de wereld zelf ophaalt terwijl je rondloopt en meerijdt. Elke vraag gaat over het station met deze code. */
export interface Wereldbron {
  /** Welke trein er komt, met zijn rijtuigen; null als dat niet bekend is. */
  haalTrein: (code: string, vertrek: Vertrek) => Promise<TreinOpPerron | null>;
  /** De rest van de rit vanaf dit station. */
  etappe: (code: string, vertrek: Vertrek) => ReturnType<Ritbron['etappe']>;
  lijn: Ritbron['lijn'];
  /** De kaart van een station waar je heen rijdt; null als die er niet is. */
  haalStation: (code: string, naam: string) => Promise<Stationsgegevens | null>;
  /** Alle wegen rond een station, om de weg te wijzen; null als we die niet hebben. */
  wegen: (code: string) => Promise<Wegen | null>;
}

export interface Luisteraars {
  bron: Wereldbron;
  bijMelding: (melding: Wereldmelding) => void;
  /** Kort bericht, bijvoorbeeld als er geen weg is. */
  bijBericht: (tekst: string) => void;
  bijDuim: Bediening['bijDuim'];
  /** Wat je nu kunt gebruiken, alleen als dat verandert. */
  bijGebruik: (stand: Gebruiksstand) => void;
  /** Waar de dingen die je kunt gebruiken in beeld staan, elk beeld. */
  bijPlekken: (plekken: Dingplekken) => void;
  /** Het gesprek dat je nu voert; null als het klaar is. */
  bijGesprek: (stand: Praatstand | null) => void;
  /** Wat er boven iemands hoofd staat, elk beeld. */
  bijWolk: (wolk: Wolk | null) => void;
  /** De snelheidsmeter, elk beeld dat je autorijdt of fietst; één keer null als je stopt. */
  bijMeter?: (meter: Rijmeter | null) => void;
  /** Wat er al staat zolang de wereld wordt klaargezet. */
  bijLaden?: (nieuws: Laadnieuws) => void;
  /** Even een zacht scherm bij een sprong, zoals door het dak naar buiten. */
  bijSprong: () => void;
  /** Je bent met de trein op een ander station. */
  bijStation: (station: Pick<Stationsgegevens, 'code' | 'naam'>) => void;
}
