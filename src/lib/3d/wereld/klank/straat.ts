import type { Geluid } from '@/lib/3d/geluid/maakGeluid';
import type { Kortsoort, Plek } from '@/lib/3d/geluid/typen';
import type { Autogeluid } from '@/lib/3d/auto';
import type { Plaats } from '@/lib/3d/wereld/typen';

/** Wat er met een fiets gebeurt; dezelfde namen als `Fietsgeluid`. */
export type Fietsklank = 'bel' | 'slot' | 'standaard' | 'rek' | 'incheck' | 'uitcheck';
const FIETS: Record<Fietsklank, Kortsoort> = {
  bel: 'fietsbel', slot: 'fietsslot', standaard: 'fietsstandaard', rek: 'fietsenrek', incheck: 'incheck', uitcheck: 'uitcheck',
};

/** Wat er met een bus gebeurt. `knielt` is de bus die naar de stoep zakt, `halte` de gong voor de volgende halte. */
export type Busklank = 'deur' | 'knielt' | 'halte' | 'stopknop';
const BUS: Record<Busklank, Kortsoort> = { deur: 'busdeur', knielt: 'busknielt', halte: 'haltegong', stopknop: 'stopknop' };

const AUTO: Record<Autogeluid, Kortsoort> = {
  deur: 'autodeur', claxon: 'claxon', knipper: 'knipperlicht', klap: 'autoklap', plons: 'plons', bons: 'bons',
};

export interface Rijdendeauto {
  plek: Plaats;
  snelheid: number;
  elektrisch: boolean;
}

export interface Rijdendefiets {
  plek: Plaats;
  /** Meters per seconde. */
  snelheid: number;
  /** Weet je het niet, dan trapt iemand zolang hij rijdt. */
  trapt?: boolean;
  remt?: boolean;
}

export interface Rijdendebus {
  plek: Plaats;
  snelheid: number;
  /** Zit jij erin? Dan klinkt de motor om je heen in plaats van van buiten. */
  binnen?: boolean;
}

/** De fiets van een ander hoor je zachter dan die van jezelf. */
const ANDER = 0.5;
const [ROLT_MS, REMT_MS] = [0.4, 0.5];
const NERGENS: Plaats = { x: 0, y: -1000, z: 0 };

type Klinker = Pick<Geluid, 'speel' | 'voegToe' | 'voegTorenToe' | 'voegOrgelToe' | 'poortalarm'>;

/** Haalt alles in één keer weer weg. */
const samen = (weg: readonly (() => void)[]) => () => weg.forEach((stop) => stop());

/** Klank voor wat er op straat en op de Markt staat of rijdt. Elke `volg` en `voeg` geeft terug hoe je het weghaalt. */
export function maakStraatklank(geluid: Klinker) {
  return {
    /** Trappen, uitrollen en remmen. `stand` geeft null als er even niemand op rijdt of als je ernaast loopt. */
    volgFiets(wie: string | number, stand: () => Rijdendefiets | null, { ander = false } = {}) {
      const deel = (soort: 'fietstrap' | 'fiets' | 'fietsrem', sterkte: (fiets: Rijdendefiets) => number) => geluid.voegToe({
        soort, wie, volume: ander ? ANDER : 1, plek: () => stand()?.plek ?? NERGENS,
        sterkte() {
          const fiets = stand();
          return fiets && fiets.snelheid > ROLT_MS ? sterkte(fiets) : 0;
        },
      });
      return samen([
        deel('fietstrap', ({ snelheid, trapt = true }) => (trapt ? snelheid : 0)),
        deel('fiets', ({ snelheid, trapt = true }) => (trapt ? 0 : snelheid)),
        deel('fietsrem', ({ snelheid, remt = false }) => (remt && snelheid > REMT_MS ? 1 : 0)),
      ]);
    },
    fiets: (wat: Fietsklank, plek: Plaats) => geluid.speel(FIETS[wat], plek),
    /** Een elektrische bus: zoemt bij de halte, trekt hoorbaar op en ruist op zijn banden. */
    volgBus(wie: string | number, stand: () => Rijdendebus) {
      const deel = (binnen: boolean) => geluid.voegToe({
        soort: 'busElektrisch', wie, zone: binnen ? 'trein' : 'station', plek: () => stand().plek, sterkte: () => stand().snelheid,
        volume: () => Number((stand().binnen ?? false) === binnen),
      });
      return samen([deel(false), deel(true)]);
    },
    bus: (wat: Busklank, plek: Plaats, binnen = false) => geluid.speel(BUS[wat], plek, binnen ? 'trein' : 'station'),
    /** Een auto: motor of zoem, met de banden erbij. `stand` geeft null als er niemand rijdt. */
    volgAuto(wie: string | number, stand: () => Rijdendeauto | null) {
      const deel = (elektrisch: boolean) => geluid.voegToe({
        soort: elektrisch ? 'autoZoem' : 'auto', wie, plek: () => stand()?.plek ?? NERGENS, sterkte: () => Math.abs(stand()?.snelheid ?? 0),
        volume: () => Number(stand()?.elektrisch === elektrisch),
      });
      return samen([deel(false), deel(true)]);
    },
    auto: (wat: Autogeluid, plek: Plaats) => geluid.speel(AUTO[wat], plek),
    /** Kerktoren: een eigen wijsje en de klok op de echte tijd. */
    voegTorenToe: geluid.voegTorenToe,
    /** Stemmen, glazen en kopjes; `mensen` is hoeveel er nu zitten. */
    voegTerrasToe: (plek: Plek, mensen: () => number) => samen([
      geluid.voegToe({ soort: 'geroezemoes', plek, sterkte: mensen }),
      geluid.voegToe({ soort: 'servies', plek, sterkte: () => Math.min(1, mensen() / 6) }),
    ]),
    voegDuivenToe: (plek: Plek, aanwezig: () => boolean = () => true) =>
      geluid.voegToe({ soort: 'duiven', plek, sterkte: () => Number(aanwezig()) }),
    duivenVliegenOp: (plek: Plaats) => geluid.speel('duifvlucht', plek),
    /** Een draaiorgel dat speelt zolang het orgel dat zegt; zie `geluid/orgel/orgelstand.ts`. */
    voegOrgelToe: geluid.voegOrgelToe,
    /** Een hond blaft een paar keer. */
    blaf: (plek: Plaats) => geluid.speel('hond', plek),
    /** Iemand kwam zonder inchecken door een poortje; geef `{ soort: 'poortalarm', plek }`. */
    poortalarm: geluid.poortalarm,
  };
}
export type Straatklank = ReturnType<typeof maakStraatklank>;
