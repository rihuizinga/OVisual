import type { Bedienbaar, Plaats, Zitplek } from '../../wereld/typen';
import type { Vloervlak } from '../plan/typen';
import type { TreinPlek } from '../vorm/spoorbocht';
import { bijToilet, wcZitplek, type Omrekenen, type Vak } from './bijToilet';
import type { Cabine } from './cabine';
import { bijCoupe, type Deurvrijgave } from './bijCoupe';
import type { Coupeplekken } from './coupe';
import { maakBezoek, type Bezoek, type Bezoeksoort, type Toiletbezoek } from './toiletbezoek';
import { maakStanden } from './standen';
import { maakToiletstand, type Gebeurtenis, type Toiletstand } from './toiletstand';

/** Een toilet zoals reizigers en schoonmakers het gebruiken. */
export interface Toiletkamer extends Pick<Toiletstand,
  'neemIn' | 'verlaat' | 'maakSchoon' | 'bezet' | 'gast' | 'deurOpen' | 'openVanBuiten' | 'openVanBinnen' | 'sluit' | 'zetSlot'
  | 'spoel' | 'kraan' | 'zeep' | 'droog' | 'pakPapier' | 'gooiWeg' | 'handen' | 'vellen' | 'vulling'> {
  id: string;
  /** Voor de deur in de gang, en binnen op de vloer. */
  voorDeur: () => Plaats;
  binnen: () => Plaats;
  isBinnen: (plek: Plaats) => boolean;
  /** Bestaat alleen als de deur op slot is; houd de camera dan buiten. */
  zitplek: () => Zitplek | null;
  /**
   * Laat een reiziger of schoonmaker zelf gaan: deur, slot, spoelen, handen wassen en weer weg. Begint op `voorDeur`.
   * Null als er al iemand is of wacht. `duur` in seconden.
   */
  bezoek: (wie: string, soort?: Bezoeksoort, duur?: number) => Toiletbezoek | null;
}

/** Iemand in of bij de trein. Met `wie` weet het toilet of het de bezoeker zelf is. */
export interface Aanwezige extends Plaats {
  wie: string;
}

type InTrein = TreinPlek & { wie: string };

interface Opzet {
  naam: string;
  cabines: readonly Cabine[];
  vloeren: readonly Vloervlak[];
  coupe: Coupeplekken;
  deuren: Deurvrijgave;
  om: Omrekenen;
  naarTrein: (plek: Plaats) => TreinPlek;
}

/** Iemand wil op de wc gaan zitten. Zet het beeld op `camera`, in de gang: binnen kijken we niet mee. */
export interface Zitverzoek {
  zitplek: Zitplek;
  camera: Plaats;
}

type Zitluisteraar = (verzoek: Zitverzoek) => void;
type Luisteraar = (wat: Gebeurtenis, plek: Plaats) => void;

const DEUR_RUIM = 0.3;
const BEZOEK_SEC = 25;

function maakKamer(
  nummer: number, { naam, cabines, vloeren, om, naarTrein }: Opzet, standen: ReturnType<typeof maakStanden>, meld: Luisteraar,
  zitters: ReadonlySet<Zitluisteraar>,
) {
  const cabine = cabines[nummer]!;
  const { van, tot, wand, vloer, deur } = cabine;
  const vlak = vloeren.find((stuk) => stuk.soort === 'toilet' && stuk.van >= van && stuk.tot <= tot)!;
  const vak: Vak = { van: vlak.van, tot: vlak.tot, links: vlak.links, rechts: vlak.rechts };
  const midden = { langs: (deur.van + deur.tot) / 2, hoogte: vloer };
  const id = `${naam}-toilet-${nummer}`;
  const stand = maakToiletstand(id, standen, (wat) => meld(wat, om.plek({ ...midden, opzij: wand + 0.4 })));
  let ikBinnen = false;
  let bezoek: Bezoek | null = null;
  let [anderBinnen, anderInDeur] = [false, false];

  const ophoogte = ({ hoogte }: TreinPlek) => Math.abs(hoogte - vloer) < 2;
  const isBinnen = (plek: TreinPlek) => plek.langs > van && plek.langs < tot && plek.opzij > wand && ophoogte(plek);
  const inDeur = (plek: TreinPlek) =>
    plek.langs > deur.van - 0.1 && plek.langs < deur.tot + 0.1 && Math.abs(plek.opzij - wand) < DEUR_RUIM && ophoogte(plek);
  const kamer: Toiletkamer = {
    ...stand, id,
    voorDeur: () => om.plek({ ...midden, opzij: wand - 0.45 }),
    binnen: () => om.plek({ langs: (vak.van + vak.tot) / 2, opzij: (vak.links + vak.rechts) / 2, hoogte: vloer }),
    isBinnen: (plek) => isBinnen(naarTrein(plek)),
    zitplek: () => wcZitplek(stand, cabine, om),
    bezoek(wie, soort = 'reiziger', duur = BEZOEK_SEC) {
      if (bezoek || stand.bezet() || anderBinnen) return null;
      return (bezoek = maakBezoek({
        wie, soort, duur, stand, cabine, vak, om, anderBinnen: () => anderBinnen, anderInDeur: () => anderInDeur,
      }));
    },
  };
  const zit = () => {
    const zitplek = zitters.size ? kamer.zitplek() : null;
    const camera = om.plek({ langs: midden.langs, opzij: wand - 0.9, hoogte: vloer + 1.6 });
    return zitplek && (() => zitters.forEach((luister) => luister({ zitplek, camera })));
  };
  return {
    kamer, stand, bezig: () => bezoek !== null,
    bedienbaar: bijToilet(stand, cabine, vak, om, { binnen: () => ikBinnen, zit }),
    volg(sec: number, ik: TreinPlek, mensen: readonly InTrein[]) {
      ikBinnen = isBinnen(ik);
      const zelf = bezoek?.plek();
      const anderen = [ik, ...mensen.filter(({ wie }) => wie !== bezoek?.wie)];
      [anderBinnen, anderInDeur] = [anderen.some(isBinnen), anderen.some(inDeur)];
      const allen = zelf ? [...anderen, zelf] : anderen;
      stand.volg(sec, { inDeur: allen.some(inDeur), binnen: allen.some(isBinnen) });
      bezoek?.stap(sec);
      if (bezoek?.klaar()) bezoek = null;
    },
  };
}

/** Alles in de trein wat je kunt aanraken: de standen, de lijst voor de wereld en wat er bijhoudt wie waar is. */
export function maakBediening(opzet: Opzet) {
  const standen = maakStanden();
  const luisteraars = new Set<Luisteraar>();
  const zitters = new Set<Zitluisteraar>();
  const meld: Luisteraar = (wat, plek) => luisteraars.forEach((luister) => luister(wat, plek));
  const kamers = opzet.cabines.map((_, i) => maakKamer(i, opzet, standen, meld, zitters));
  const coupe = bijCoupe({ ...opzet, plekken: opzet.coupe, standen, meld });

  return {
    standen,
    bedienbaar: [...kamers.flatMap(({ bedienbaar }): Bedienbaar[] => bedienbaar), ...coupe.bedienbaar],
    bijStoel: coupe.bijStoel,
    /** Gebruik de boekhouding van de wereld voor afval; `wie` is de speler. */
    koppelAfval: coupe.koppelAfval,
    opruimen: coupe.opruimen,
    toiletten: kamers.map(({ kamer }) => kamer),
    toiletOpen: (nummer: number) => kamers[nummer]?.stand.deurOpen() ?? false,
    bezig: () => standen.bezig() || kamers.some(({ bezig }) => bezig()),
    /** Hoor wat er gebeurt en waar, voor het geluid. Geeft terug hoe je stopt met luisteren. */
    bijGebeurtenis(luister: Luisteraar) {
      luisteraars.add(luister);
      return () => void luisteraars.delete(luister);
    },
    /** Zolang iemand luistert, kun je achter slot op de wc gaan zitten. Geeft terug hoe je stopt met luisteren. */
    bijZitten(luister: Zitluisteraar) {
      zitters.add(luister);
      return () => void zitters.delete(luister);
    },
    /** `mensen` geldt alleen voor deze stap: wie er niet meer in staat, is weg. */
    stap(sec: number, ik: Plaats, mensen: readonly Aanwezige[] = []) {
      const hier = opzet.naarTrein(ik);
      const inTrein = mensen.map((een) => ({ ...opzet.naarTrein(een), wie: een.wie }));
      for (const { volg } of kamers) volg(sec, hier, inTrein);
      coupe.volg();
      standen.stap(sec);
    },
  };
}

export type Bediening = ReturnType<typeof maakBediening>;
