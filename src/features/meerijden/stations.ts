import type * as THREE from 'three';
import { ruimOp } from '@/lib/3d/omgeving/ruimOp';
import type { Materialen } from '@/lib/3d/spoor/materialen';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import { bouwStation } from '@/lib/3d/station/bouwStation';
import { ovService } from '@/services/ov/ovService';
import type { Plattegrond, Stopmoment } from '@/services/ov/types';
import type { Baan } from '@/lib/3d/rit/baan';
import type { Blok } from '@/lib/3d/rit/bouwBlok';
import { perronkant } from '@/lib/3d/rit/perronkant';

interface Stationsblok extends Blok {
  kappen: THREE.Object3D[];
  kant: 1 | -1 | null;
}

const LAAD_BINNEN_M = 2500;
const OPNIEUW_NA_MS = 15_000;

/** Kijkt langs het midden van de trein waar het perron ligt. */
function kantBij(baan: Baan, langs: number, { station, perrons }: Plattegrond) {
  const { plekOp } = baan.stuk(Math.max(0, langs - 50), langs + 50, station);
  const naar = maakProjectie(station);
  const plekken = Array.from({ length: 9 }, (_, i) => plekOp(langs + (i - 4) * 8));
  return perronkant(plekken, perrons.filter(({ soort }) => soort === 'trein').map(({ vlak }) => vlak.map(naar)));
}

/** Bouwt de stations waar deze trein stopt, vlak voordat je er bent. */
export function maakStations(baan: Baan, stops: { stop: Stopmoment; langs: number }[]) {
  const geladen = new Map<string, Stationsblok | null>();
  let kappenZichtbaar = true;
  let gestopt = false;

  const zetKappen = ({ kappen }: Stationsblok) => kappen.forEach((kap) => (kap.visible = kappenZichtbaar));

  async function laad({ halteId, spoor }: Stopmoment, langs: number, materialen: Materialen, klaar: (blok: Blok) => void) {
    geladen.set(halteId, null);
    // Zolang de plattegrond ontbreekt rijden we gewoon door; je ziet dan alleen de luchtfoto.
    const plattegrond = await ovService.plattegrond(halteId).catch(() => {
      setTimeout(() => geladen.get(halteId) === null && geladen.delete(halteId), OPNIEUW_NA_MS);
      return null;
    });
    if (!plattegrond || gestopt || !geladen.has(halteId)) return;
    const { groep, kappen } = bouwStation(plattegrond, maakProjectie(plattegrond.station), spoor ? [spoor] : [], materialen);
    // Zonder bekend spoor is niet zeker langs welk perron de trein staat.
    const kant = spoor ? kantBij(baan, langs, plattegrond) : null;
    const blok = { groep, kappen, kant, midden: plattegrond.station, opruimen: () => ruimOp(groep) };
    geladen.set(halteId, blok);
    zetKappen(blok);
    klaar(blok);
  }

  const zichtbaar = () => [...geladen.values()].filter((blok) => blok !== null);

  return {
    zichtbaar,
    /** Aan welke kant het perron ligt, 1 is rechts in de rijrichting. Null zolang dat niet bekend is. */
    kant: (nummer: number) => geladen.get(stops[nummer]?.stop.halteId ?? '')?.kant ?? null,
    /** Van bovenaf zitten de perronkappen in de weg. */
    toonKappen(aan: boolean) {
      kappenZichtbaar = aan;
      zichtbaar().forEach(zetKappen);
    },
    zorgVoor(langs: number, materialen: Materialen, klaar: (blok: Blok) => void) {
      for (const { stop, langs: plek } of stops) {
        const dichtbij = Math.abs(plek - langs) < LAAD_BINNEN_M;
        if (dichtbij && !geladen.has(stop.halteId)) void laad(stop, plek, materialen, klaar);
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
