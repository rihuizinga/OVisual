import * as THREE from 'three';
import { vi } from 'vitest';
import type { TreinOpPerron, Vertrek } from '@/services/ov/types';
import type { maakDelft } from '../../winkel/station/test/delfthulp';
import kaart from '../../station/delft/testkaart.json';
import type { PadPlek } from '../../spoor/spoorpad';
import { SPOOR_Y } from '../../spoor/wereld';
import { kiesConducteursdeur, maakDeuren } from '../../trein/deurplekken';
import { maakTreinen } from '../../trein/halte/maakTreinen';
import { maakLoopdeel, wereldstelsel, type Treinindeling } from '../../trein/loopvlakken';
import { proefdeel } from '../../trein/plan/proeftrein';
import { toiletwanden } from '../../trein/plan/toilet';
import type { Treinwereld } from '../../trein/treinwereld';
import { Spoorbocht } from '../../trein/vorm/spoorbocht';
import { laadTreinwereld } from '../../trein/voorwerk';
import type { Plaats } from '../../wereld/typen';

/** Een trein met de echte vloeren, stoelen en deuren, maar zonder tekening: die staat niet in de repo. */
export function maakProeftrein(beeld: string, naam: string, basis: number): Treinwereld {
  const { plan } = proefdeel(beeld);
  const { lengte } = plan;
  const indeling: Treinindeling = {
    vloeren: plan.vloeren, deuren: plan.deuren, stoelen: plan.stoelen, bakken: [...plan.prullenbakken, ...toiletwanden(plan)],
  };
  const bocht = new Spoorbocht(lengte);
  const eigen = kiesConducteursdeur(plan.deuren, lengte);
  const deurbeeld = {
    deuren: plan.deuren.map(() => new THREE.Vector2()), perron: new THREE.Vector2(), lampen: new THREE.Object3D(),
  };
  let [kant, neus, rijdt]: [1 | -1 | null, number, boolean] = [null, NaN, false];
  const deuren = maakDeuren({ bocht, deuren: plan.deuren, eigen, beeld: deurbeeld, naam }, () => rijdt, () => kant);
  let delen: ReturnType<typeof maakLoopdeel> | null = null;
  const loopdeel = () => (delen ??= maakLoopdeel(wereldstelsel(bocht), indeling, { kant, naam, open: deuren.open }));
  return {
    groep: new THREE.Group(), lengte, deuren: deuren.dienst, bedienbaar: [], zetScherm: () => {},
    get kant() { return kant; },
    get vloeren() { return loopdeel().vloeren; },
    get hindernissen() { return loopdeel().hindernissen; },
    get zitplekken() { return loopdeel().zitplekken; },
    get conducteursdeur() { return deuren.conducteursdeur(); },
    deurstaten: deuren.deurstaten, inDeuropening: deuren.inDeuropening, volgVertrek: deuren.volgVertrek,
    naarWereld: (plek: Parameters<Treinwereld['naarWereld']>[0]) => bocht.naarWereld(plek),
    naarTrein: (plek: Plaats) => bocht.naarTrein(plek),
    hoekInWereld: (langs: number, hoek: number) => bocht.hoek(langs, [Math.sin(hoek), -Math.cos(hoek)]),
    zetKant(nieuw: typeof kant) {
      [kant, delen] = [nieuw, null];
    },
    zetOp(plekOp: (langs: number) => PadPlek, nu: number) {
      rijdt = !Number.isNaN(neus) && Math.abs(nu - neus) > 0.001;
      if (!rijdt && neus === nu) return;
      [neus, delen] = [nu, null];
      bocht.leg((langs) => {
        const plek = plekOp(nu - langs);
        return { ...plek, dx: -plek.dx, dz: -plek.dz };
      }, basis + SPOOR_Y);
    },
    zetRichting: () => {}, zetBasis: () => {}, beweegt: () => false, opruimen: () => {},
    ververs: (sec: number, ik: Plaats, mensen: readonly Plaats[] = []) => deuren.stap(sec, [ik, ...mensen]),
  } as unknown as Treinwereld;
}

const MINUUT_MS = 60_000;
/** Om en om naar het noorden en het zuiden, zoals in Delft. */
const NAAR = { '1': 52.1, '2': 51.9 } as const;
const RITTEN = [
  [2, '1', 'Dordrecht'], [3.5, '2', 'Amsterdam Centraal'], [5.5, '1', 'Vlissingen'], [7, '2', 'Lelystad Centrum'], [9, '1', 'Dordrecht'],
] as const;

const vertrekVan = ([over, spoor, bestemming]: (typeof RITTEN)[number]) => ({
  rit: `${spoor}-${over}`, naam: 'Sprinter', bestemming, via: ['Rotterdam Centraal'].slice(Number(spoor) - 1), spoor, vervalt: false,
  richting: { lat: NAAR[spoor], lng: kaart.station.lng }, verwacht: new Date(Date.now() + over * MINUUT_MS).toISOString(),
}) as Vertrek & { spoor: string };

/** De echte treinen van de wereld, met proeftreinen. De test zelf moet `trein/voorwerk` vervangen met `vi.mock`. */
export function laatTreinenRijden({ station, navigatie }: ReturnType<typeof maakDelft>, beeld: string) {
  vi.mocked(laadTreinwereld).mockImplementation(async (_, opzet) => maakProeftrein(beeld, opzet!.naam!, opzet!.basis!));
  const haalTrein = async () => ({ delen: [{ type: 'SNG' }] }) as unknown as TreinOpPerron;
  const treinen = maakTreinen({ station, navigatie, plattegrond: kaart as never, haalTrein, loop: () => {} });
  const vertrekken = RITTEN.map(vertrekVan);
  treinen.zetVertrekken(vertrekken);
  return { treinen, vertrekken };
}
