import type * as THREE from 'three';
import { ruimOp } from '@/lib/3d/omgeving/ruimOp';
import type { Materialen } from '@/lib/3d/spoor/materialen';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { bouwStation } from '@/lib/3d/station/bouwStation';
import { ovService } from '@/services/ov/ovService';
import type { Stopmoment } from '@/services/ov/types';
import type { Blok } from './bouwBlok';

interface Stationsblok extends Blok {
  kappen: THREE.Object3D[];
}

const LAAD_BINNEN_M = 2500;
const OPNIEUW_NA_MS = 15_000;

/** Bouwt de stations waar deze trein stopt, vlak voordat je er bent. */
export function maakStations(stops: { stop: Stopmoment; langs: number }[]) {
  const geladen = new Map<string, Stationsblok | null>();
  let kappenZichtbaar = true;
  let gestopt = false;

  const zetKappen = ({ kappen }: Stationsblok) => kappen.forEach((kap) => (kap.visible = kappenZichtbaar));

  async function laad({ halteId, spoor }: Stopmoment, materialen: Materialen, klaar: (blok: Blok) => void) {
    geladen.set(halteId, null);
    // Zolang de plattegrond ontbreekt rijden we gewoon door; je ziet dan alleen de luchtfoto.
    const plattegrond = await ovService.plattegrond(halteId).catch(() => {
      setTimeout(() => geladen.get(halteId) === null && geladen.delete(halteId), OPNIEUW_NA_MS);
      return null;
    });
    if (!plattegrond || gestopt || !geladen.has(halteId)) return;
    const { groep, kappen } = bouwStation(plattegrond, maakProjectie(plattegrond.station), spoor ? [spoor] : [], materialen);
    const blok = { groep, kappen, midden: plattegrond.station, opruimen: () => ruimOp(groep) };
    geladen.set(halteId, blok);
    zetKappen(blok);
    klaar(blok);
  }

  const zichtbaar = () => [...geladen.values()].filter((blok) => blok !== null);

  return {
    zichtbaar,
    /** Van bovenaf zitten de perronkappen in de weg. */
    toonKappen(aan: boolean) {
      kappenZichtbaar = aan;
      zichtbaar().forEach(zetKappen);
    },
    zorgVoor(langs: number, materialen: Materialen, klaar: (blok: Blok) => void) {
      for (const { stop, langs: plek } of stops) {
        const dichtbij = Math.abs(plek - langs) < LAAD_BINNEN_M;
        if (dichtbij && !geladen.has(stop.halteId)) void laad(stop, materialen, klaar);
        if (dichtbij || !geladen.has(stop.halteId)) continue;
        geladen.get(stop.halteId)?.opruimen();
        geladen.delete(stop.halteId);
      }
    },
    stop() {
      gestopt = true;
      geladen.clear();
    },
  };
}

export type Stationslader = ReturnType<typeof maakStations>;
