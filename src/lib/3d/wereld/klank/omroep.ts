import { rijdtBinnen, staatKlaar, vertrekt, type Omroep } from '@/lib/3d/geluid/omroep/stationsomroep';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import type { Plaats } from '@/lib/3d/wereld/typen';
import type { Vertrek } from '@/services/ov/types';

export type Omroeptrein = Pick<Haltetrein, 'rit' | 'fase' | 'langs' | 'nog' | 'kop' | 'staart' | 'ikBinnen'>;
type Moment = 'binnen' | 'klaar' | 'vertrek';

const KIJK_S = 0.5;
/** Zo ver voor het stilstaan begint het bericht: dan is de stem klaar als de trein er is. */
const KOMT_M = 280;
/** Seconden voor het vertrek: na het bericht volgt pas het fluitje. Eerder kan er nog verteld worden welke trein dit is. */
const [VERTREK_S, VERTREK_LAATST_S, KLAAR_S] = [33, 22, 48];
/** Bij welke trein je hoort: hetzelfde perron, niet een verdieping erboven, en niet ergens anders op straat. */
const [NAAST_M, NIVEAU_M] = [35, 4];
/** Daarna is het bericht oud nieuws. */
const GELDIG_MS = 15_000;

function momentVan({ fase, langs, nog }: Omroeptrein): Moment | null {
  if (fase === 'komt') return langs > -KOMT_M ? 'binnen' : null;
  if (fase !== 'staat') return null;
  if (nog > KLAAR_S) return 'klaar';
  return nog <= VERTREK_S && nog > VERTREK_LAATST_S ? 'vertrek' : null;
}

/** Afstand tot de lijn waar de trein op rijdt, tot voorbij zijn stopplek. */
function vanSpoor(ik: Plaats, { kop, staart, fase }: Omroeptrein): number {
  const [a, b] = [kop(), staart()];
  const [dx, dz] = [a.x - b.x, a.z - b.z];
  const lengte = Math.hypot(dx, dz) || 1;
  const langs = ((ik.x - b.x) * dx + (ik.z - b.z) * dz) / lengte;
  const verste = lengte + (fase === 'komt' ? KOMT_M : 0);
  const naast = Math.min(verste, Math.max(0, langs)) / lengte;
  return Math.hypot(ik.x - b.x - dx * naast, ik.z - b.z - dz * naast);
}

const SCHRIJF: Record<Moment, (vertrek: Vertrek) => Omroep> = {
  binnen: rijdtBinnen, klaar: (vertrek) => staatKlaar(vertrek, false), vertrek: vertrekt,
};

/** Gaat er vandaag iets mis, dan is het op het hele station geen moment voor grapjes. Gepland werk telt niet. */
const isOnrustig = (vertrekken: readonly Vertrek[]) =>
  vertrekken.some(({ reden, vervalt }) => reden === 'storing' || (vervalt && reden !== 'werk'));

/** Roept de echte treinen om die binnenrijden, klaarstaan of vertrekken, op het perron waar jij bent. */
export function maakHalteomroep(roepOm: (omroep: Omroep) => void, treinen: () => readonly Omroeptrein[], klok: () => number = Date.now) {
  const gezegd = new Map<string, Set<Moment>>();
  let bord = new Map<string, Vertrek>();
  let [wacht, onrustig] = [0, false];

  function kijk(ik: Plaats) {
    const er = treinen();
    for (const rit of gezegd.keys()) if (!er.some((trein) => trein.rit === rit)) gezegd.delete(rit);
    for (const trein of er) {
      const [moment, vertrek] = [momentVan(trein), bord.get(trein.rit)];
      const eerder = gezegd.get(trein.rit) ?? new Set();
      // Welke trein het is, hoorde je al toen hij binnenreed.
      if (!moment || !vertrek || trein.ikBinnen || eerder.has(moment) || (moment === 'klaar' && eerder.has('binnen'))) continue;
      if (Math.abs(ik.y - trein.kop().y) > NIVEAU_M || vanSpoor(ik, trein) > NAAST_M) continue;
      gezegd.set(trein.rit, eerder.add(moment));
      const { grap, ...omroep } = SCHRIJF[moment](vertrek);
      roepOm({ ...omroep, tot: klok() + GELDIG_MS, ...(grap && !onrustig && { grap }) });
    }
  }

  return {
    zetVertrekken(vertrekken: readonly Vertrek[]) {
      bord = new Map(vertrekken.map((vertrek) => [vertrek.rit, vertrek]));
      onrustig = isOnrustig(vertrekken);
    },
    ververs(sec: number, ik: Plaats) {
      wacht -= sec;
      if (wacht > 0) return;
      wacht = KIJK_S;
      kijk(ik);
    },
  };
}
