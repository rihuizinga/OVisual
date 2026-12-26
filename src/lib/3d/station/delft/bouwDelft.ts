import type { Plattegrond, Voorziening } from '@/services/ov/types';
import type { Punt } from '../../spoor/spoorpad';
import { Bordenvel } from '../basis/bordenvel';
import { Bouwplaats } from '../basis/bouwplaats';
import type { Stationsmaterialen } from '../basis/materialen';
import { rechthoek } from '../basis/stelsel';
import * as THREE from 'three';
import { spoorBinnen } from '../basis/materialen';
import { bouwSporen } from '../../spoor/bouwSporen';
import type { Materialen } from '../../spoor/materialen';
import { maakLiftknoppen } from '../bediening/liftknoppen';
import { maakBediening } from '../bediening/maakBediening';
import { maakDeuren } from '../bewegend/deuren';
import { maakKlokken } from '../bewegend/klokken';
import { maakSchermen } from '../bewegend/schermen';
import { catalogus } from '../onderdelen/catalogus';
import { richtPerronIn } from '../onderdelen/perroninrichting';
import { bouwLift } from '../verticaal/lift';
import { bouwRoltrappen } from '../verticaal/roltrap';
import { bouwTrap } from '../verticaal/trap';
import { bouwGevel } from './gevel';
import { bouwGewelf } from './gewelf';
import { richtHalIn } from './halinrichting';
import { bouwPerron, bouwTunnel } from './perrons';
import {
  GEBOUW,
  HAL_Y,
  maakLiften,
  maakRoltrappen,
  maakTrappen,
  meetSporen,
  PERRONVLOER_Y,
  PLAFOND_Y,
  SPOORVLOER_Y,
  VIDE,
  type Sporenplan,
} from './plan';
import { bouwSchil } from './schil';
import { bouwTunnelwerk } from './tunnelwerk';
import { bouwVoorplein } from './voorplein';
import { bouwWinkels, PANDEN } from './winkels';
import type { Winkelregels } from '../winkels/zetWinkelIn';
import { pandgat } from '../winkels/bouwPand';
import { maakRolluiken } from '../winkels/rolluiken';

/** Trappen, roltrappen en liften; geeft per perron terug welk stuk vloer er dicht is. */
function bouwVerbindingen(plaats: Bouwplaats): Map<string, Punt[][]> {
  const { boven, onder } = maakRoltrappen();
  const dicht = new Map<string, Punt[][]>();
  const meld = (id: string, vlak: Punt[]) => dicht.set(id, [...(dicht.get(id) ?? []), vlak]);
  plaats.laag = 'onder';
  const banden = [...boven, ...onder];
  bouwRoltrappen(plaats, banden).forEach((vlak, i) => meld(banden[i]!.vloerOnder, vlak));
  for (const trap of maakTrappen()) meld(trap.vloerOnder, bouwTrap(plaats, trap));
  for (const lift of maakLiften()) {
    bouwLift(plaats, lift);
    maakLiftknoppen(plaats, lift);
  }
  return dicht;
}

/** Sporen in de tunnel, met het grindbed op de tunnelvloer. */
function legSporen(plaats: Bouwplaats, plan: Sporenplan, spoorstof: Materialen) {
  plaats.laag = 'onder';
  const [van, tot] = plan.bereik;
  const lijnen = plan.lijnen.map((_, i) =>
    Array.from({ length: Math.ceil((tot - van) / 6) + 1 }, (_, k): Punt => {
      const u = Math.min(tot, van + k * 6);
      return [plan.spoor(i)(u), u];
    }),
  );
  const groep = new THREE.Group().add(...bouwSporen(lijnen, spoorBinnen(spoorstof, plaats.materialen.licht)));
  groep.position.y = SPOORVLOER_Y;
  plaats.los(groep);
}

interface Bouwstof {
  plattegrond: Plattegrond;
  materialen: Stationsmaterialen;
  spoorstof: Materialen;
  voorzieningen: readonly Voorziening[];
  winkelregels: Winkelregels;
}

/** Bouwt station Delft. Geeft null als de kaart niet de verwachte twee perrons en vier sporen heeft. */
export function bouwDelft({ plattegrond, materialen, spoorstof, voorzieningen, winkelregels }: Bouwstof) {
  const plan = meetSporen(plattegrond);
  if (!plan) return null;
  const plaats = new Bouwplaats(plan.stelsel, materialen, catalogus, new Bordenvel(), winkelregels);
  const { licht } = materialen;
  licht.onderY.value = -0.15;
  licht.halMin.value.set(-28, 0, -46.5);
  licht.halMax.value.set(23.3, 9.3, 18);
  licht.verlicht.value.set(-92, 253);
  licht.spiegelTot.value = PERRONVLOER_Y + 0.5;
  licht.lamplijn.value.set(PLAFOND_Y - PERRONVLOER_Y, 3.7, 1);

  const [schermen, klokken, deurwerk] = [maakSchermen(plaats, 4), maakKlokken(plaats), maakDeuren(plaats)];
  const rolluiken = maakRolluiken(plaats);
  bouwSchil(
    plaats,
    PANDEN.map((pand) => pandgat(plaats, pand)),
  );
  bouwGewelf(plaats);
  bouwGevel(plaats, deurwerk);
  bouwWinkels(plaats, rolluiken, voorzieningen);
  richtHalIn(plaats, schermen, klokken, deurwerk);
  bouwVoorplein(plaats);
  const dicht = bouwVerbindingen(plaats);
  bouwTunnel(plaats, plan);
  bouwTunnelwerk(plaats, plan);
  legSporen(plaats, plan, spoorstof);
  for (const perron of plan.perrons) {
    const k = perron.kant;
    bouwPerron(plaats, perron, dicht.get(perron.id) ?? []);
    // Vrij: de trappen zelf, de aanloop ernaartoe en de ruimte rond de lift.
    const vrijhouden = [rechthoek(Math.min(k * 7.4, k * 12.4), -19.5, Math.max(k * 7.4, k * 12.4), 27.5)];
    const [west, oost] = k < 0 ? ['4', '3'] : ['2', '1'];
    richtPerronIn(
      plaats,
      { ...perron, laag: 'onder', y: PERRONVLOER_Y, plafond: PLAFOND_Y, sporen: [west!, oost!], vrijhouden, uitgang: 4 },
      schermen,
      klokken,
    );
  }
  maakBediening(plaats);
  schermen.bouw();
  klokken.bouw();
  deurwerk.bouw();
  rolluiken.bouw();
  return {
    plaats,
    schermen,
    deurwerk,
    y: PERRONVLOER_Y,
    gaten: [VIDE],
    vervangt: [GEBOUW],
    sporen: plan.lijnen,
    /** Wie hierbinnen is ziet de hal en de verdieping eronder tegelijk. */
    zicht: { v: 0, u: 0, straal: 62, hal: HAL_Y },
  };
}
