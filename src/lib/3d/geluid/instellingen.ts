import { KANALEN } from './mix/mengtafel';
import { begrens } from './mix/plaatsing';
import type { Kanaal } from './typen';

const SLEUTEL = 'ovisual.geluid';

export interface Geluidskeuze {
  /** Alles uit. Omroepteksten blijven wel in beeld. */
  stil: boolean;
  /** Per kanaal van 0 tot 1. */
  volumes: Record<Kanaal, number>;
}

const STANDAARD: Geluidskeuze = { stil: false, volumes: { omroepen: 0.85, omgeving: 0.8, gesprekken: 0.8 } };

function lees(opslag: Storage | undefined): Geluidskeuze {
  try {
    const bewaard = JSON.parse(opslag?.getItem(SLEUTEL) ?? '{}') as { stil?: unknown; volumes?: Partial<Record<Kanaal, unknown>> } | null;
    const volumes = Object.fromEntries(KANALEN.map((kanaal) => {
      const waarde = bewaard?.volumes?.[kanaal];
      return [kanaal, typeof waarde === 'number' ? begrens(waarde, 0, 1) : STANDAARD.volumes[kanaal]];
    })) as Record<Kanaal, number>;
    return { stil: bewaard?.stil === true, volumes };
  } catch {
    return STANDAARD;
  }
}

/** Onthoudt de volumes op dit apparaat. Past bij `useSyncExternalStore`: `stand` en `volg`. */
export function maakInstellingen(opslag: Storage | undefined = globalThis.localStorage) {
  let stand = lees(opslag);
  const luisteraars = new Set<() => void>();

  function zet(nieuw: Geluidskeuze) {
    stand = nieuw;
    try {
      opslag?.setItem(SLEUTEL, JSON.stringify(nieuw));
    } catch {
      // Zonder opslag geldt de keuze alleen voor nu.
    }
    luisteraars.forEach((meld) => meld());
  }

  return {
    stand: (): Geluidskeuze => stand,
    zetVolume(kanaal: Kanaal, volume: number) {
      zet({ ...stand, volumes: { ...stand.volumes, [kanaal]: begrens(volume, 0, 1) } });
    },
    zetStil: (stil: boolean) => zet({ ...stand, stil }),
    volg(meld: () => void) {
      luisteraars.add(meld);
      return () => void luisteraars.delete(meld);
    },
  };
}

export type Instellingen = ReturnType<typeof maakInstellingen>;
