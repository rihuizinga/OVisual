import type { Bedienbaar, Plaats, Zitplek } from '../../wereld/typen';
import type { Vloervlak } from '../plan/typen';
import type { TreinPlek } from '../vorm/spoorbocht';
import { bijToilet, wcZitplek, type Omrekenen, type Vak } from './bijToilet';
import type { Cabine } from './cabine';
import { bijCoupe, type Deurvrijgave } from './bijCoupe';
import type { Coupeplekken } from './coupe';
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
}

interface Opzet {
  naam: string;
  cabines: readonly Cabine[];
  vloeren: readonly Vloervlak[];
  coupe: Coupeplekken;
  deuren: Deurvrijgave;
  om: Omrekenen;
  naarTrein: (plek: Plaats) => TreinPlek;
}

type Luisteraar = (wat: Gebeurtenis, plek: Plaats) => void;

const DEUR_RUIM = 0.3;

function maakKamer(
  nummer: number, { naam, cabines, vloeren, om, naarTrein }: Opzet, standen: ReturnType<typeof maakStanden>, meld: Luisteraar,
) {
  const cabine = cabines[nummer]!;
  const { van, tot, wand, vloer, deur } = cabine;
  const vlak = vloeren.find((stuk) => stuk.soort === 'toilet' && stuk.van >= van && stuk.tot <= tot)!;
  const vak: Vak = { van: vlak.van, tot: vlak.tot, links: vlak.links, rechts: vlak.rechts };
  const midden = { langs: (deur.van + deur.tot) / 2, hoogte: vloer };
  const id = `${naam}-toilet-${nummer}`;
  const stand = maakToiletstand(id, standen, (wat) => meld(wat, om.plek({ ...midden, opzij: wand + 0.4 })));
  let ikBinnen = false;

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
  };
  return {
    kamer, stand,
    bedienbaar: bijToilet(stand, cabine, vak, om, () => ikBinnen),
    volg(sec: number, ik: TreinPlek, mensen: readonly TreinPlek[]) {
      ikBinnen = isBinnen(ik);
      const allen = [ik, ...mensen];
      stand.volg(sec, { inDeur: allen.some(inDeur), binnen: allen.some(isBinnen) });
    },
  };
}

/** Alles in de trein wat je kunt aanraken: de standen, de lijst voor de wereld en wat er bijhoudt wie waar is. */
export function maakBediening(opzet: Opzet) {
  const standen = maakStanden();
  const luisteraars = new Set<Luisteraar>();
  const meld: Luisteraar = (wat, plek) => luisteraars.forEach((luister) => luister(wat, plek));
  const kamers = opzet.cabines.map((_, i) => maakKamer(i, opzet, standen, meld));
  const coupe = bijCoupe({ ...opzet, plekken: opzet.coupe, standen, meld });
  let mensen: readonly TreinPlek[] = [];

  return {
    standen,
    bedienbaar: [...kamers.flatMap(({ bedienbaar }): Bedienbaar[] => bedienbaar), ...coupe.bedienbaar],
    /** Gebruik de boekhouding van de wereld voor afval; `wie` is de speler. */
    koppelAfval: coupe.koppelAfval,
    opruimen: coupe.opruimen,
    toiletten: kamers.map(({ kamer }) => kamer),
    toiletOpen: (nummer: number) => kamers[nummer]?.stand.deurOpen() ?? false,
    bezig: standen.bezig,
    /** Hoor wat er gebeurt en waar, voor het geluid. Geeft terug hoe je stopt met luisteren. */
    bijGebeurtenis(luister: Luisteraar) {
      luisteraars.add(luister);
      return () => void luisteraars.delete(luister);
    },
    zetMensen: (plekken: readonly Plaats[]) => void (mensen = plekken.map(opzet.naarTrein)),
    stap(sec: number, ik: Plaats) {
      const hier = opzet.naarTrein(ik);
      for (const { volg } of kamers) volg(sec, hier, mensen);
      coupe.volg();
      standen.stap(sec);
    },
  };
}

export type Bediening = ReturnType<typeof maakBediening>;
