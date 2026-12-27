import { klem } from '@/lib/rekenen/getal';
import type { Voertuigsoort } from '../soort/typen';
import type { Busweg } from '../weg/busweg';
import { volgSnelheid, type Snelheidskaart } from '../weg/snelheid';

/** Zo lang staat de bus voor zijn vertrektijd al bij de halte, en zo lang minstens bij elke halte; schattingen. */
export const VOORAF_S = 45;
const [MINSTENS_S, ONDERWEG_S] = [12, 18];
/** Door de knieën zakken en de deuren openen, in seconden. */
const [KNIEL_S, DEUR_S] = [1.1, 1.5];
/** Zo ver blijft hij af van wie er voor hem staat, en zoveel ruimte wil hij om weg te rijden. */
const [AFSTAND_M, WEGRIJDEN_M] = [3, 6];
const HARD_REMMEN = 3;

export type Busfase = 'rijdt' | 'staat' | 'klaar';

export interface Busstand {
  fase: Busfase;
  /** Hoe ver de vooras op de weg is. */
  langs: number;
  /** Meters per seconde. */
  snel: number;
  /** Nummer van de halte waar hij staat, of waar hij naartoe rijdt. */
  stop: number;
  /** Van 0 (dicht) tot 1 (open). */
  deuren: number;
  /** Van 0 (recht) tot 1 (door de knieën). */
  kniel: number;
  /** Gaat hij weg? Dan gaan de deuren dicht en stapt niemand meer in. */
  vertrekt: boolean;
}

export interface Omstandigheid {
  /** Wanneer hij van de eerste halte weggaat, in milliseconden. */
  vertrek: number;
  /** Zoveel meter is er vrij voor de neus. */
  ruimte: number;
  /** Staat er iemand in de deur? */
  inDeur: boolean;
  /** Mag hij nog niet weg, bijvoorbeeld omdat jij erin zit en hij jou niet kan meenemen? */
  wacht: boolean;
}

export type Busgebeurtenis = 'deur' | 'knielt';

/** Waar een bus nu hoort te zijn als hij over zoveel seconden bij de halte moet staan. */
function beginplek(kaart: Snelheidskaart, begin: number, stop: number, over: number): number {
  let [laag, hoog] = [begin, stop];
  if (over <= 0) return stop;
  while (hoog - laag > 0.5) {
    const midden = (laag + hoog) / 2;
    if (kaart.duurt(midden, stop) > over) laag = midden;
    else hoog = midden;
  }
  return laag;
}

/** Eén bus: aankomen, knielen, deuren open, wachten op de vertrektijd en verder rijden. Weet niets van beeld. */
export function maakBusrit(
  weg: Busweg, kaart: Snelheidskaart, { kniel, begin }: Pick<Voertuigsoort, 'kniel' | 'begin'>, vertrek: number, nu: number,
  bij: (wat: Busgebeurtenis) => void,
) {
  const knielt = kniel > 0;
  const eerste = weg.stops[0]!;
  const langs = beginplek(kaart, begin, eerste, (vertrek - nu) / 1000 - VOORAF_S);
  const staatAl = langs >= eerste;
  const stand: Busstand = {
    fase: staatAl ? 'staat' : 'rijdt', langs, snel: staatAl ? 0 : kaart.mag(langs, eerste), stop: 0,
    deuren: Number(staatAl), kniel: Number(staatAl), vertrekt: false,
  };
  let staatSinds = staatAl ? MINSTENS_S : 0;
  let wilOpen = staatAl;

  function rijd(sec: number, { ruimte }: Omstandigheid) {
    const stop = weg.stops[stand.stop];
    const vrij = Math.sqrt(2 * HARD_REMMEN * Math.max(0, ruimte - AFSTAND_M));
    const mag = kaart.mag(stand.langs, stop);
    stand.snel = volgSnelheid(stand.snel, Math.min(mag, vrij), sec, vrij < mag);
    stand.langs += stand.snel * sec;
    if (stop !== undefined && stand.langs >= stop - 0.03) {
      Object.assign(stand, { fase: 'staat', langs: stop, snel: 0, vertrekt: false });
      [staatSinds, wilOpen] = [0, true];
      if (knielt) bij('knielt');
    } else if (stand.langs >= weg.lengte - 1) stand.fase = 'klaar';
  }

  /** Eerst knielen en dan de deuren open; eerst de deuren dicht en dan weer recht. */
  function beweegDeuren(sec: number, open: boolean) {
    if (open !== wilOpen) bij('deur');
    wilOpen = open;
    const [was, richting] = [stand.deuren, open ? 1 : -1];
    if (!open || stand.kniel >= 1) stand.deuren = klem(stand.deuren + (richting * sec) / DEUR_S);
    // Een tram knielt niet: die is meteen klaar.
    if (open || stand.deuren === 0) stand.kniel = klem(stand.kniel + (knielt ? (richting * sec) / KNIEL_S : richting));
    if (open && was === 0 && stand.deuren > 0) bij('deur');
  }

  function sta(sec: number, nu: number, { vertrek: om, ruimte, inDeur, wacht }: Omstandigheid) {
    staatSinds += sec;
    const klaar = stand.stop === 0 ? staatSinds > MINSTENS_S && nu >= om : staatSinds > ONDERWEG_S;
    stand.vertrekt = klaar && !wacht && !inDeur;
    beweegDeuren(sec, !stand.vertrekt);
    if (!stand.vertrekt || stand.deuren > 0 || stand.kniel > 0 || ruimte < WEGRIJDEN_M) return;
    Object.assign(stand, { fase: 'rijdt', stop: stand.stop + 1 });
  }

  return {
    stand: stand as Readonly<Busstand>,
    stap(sec: number, nu: number, om: Omstandigheid) {
      if (stand.fase === 'rijdt') rijd(sec, om);
      else if (stand.fase === 'staat') sta(sec, nu, om);
    },
  };
}

export type Busrit = ReturnType<typeof maakBusrit>;
