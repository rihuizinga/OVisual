import type { Seizoen } from '@/lib/tijd/seizoen';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import type { Werk } from '../../navigatie/werk';
import type { Punt } from '../../spoor/spoorpad';
import { Bordenvel } from '../basis/bordenvel';
import { Bouwplaats } from '../basis/bouwplaats';
import type { Stationsmaterialen } from '../basis/materialen';
import { zetGevels } from '../basis/gevelspiegel';
import { rechthoek } from '../basis/stelsel';
import { maakLiftknoppen } from '../bediening/liftknoppen';
import { maakBediening } from '../bediening/maakBediening';
import { maakDeuren } from '../bewegend/deuren';
import { maakKlokken, type Klokken } from '../bewegend/klokken';
import { maakHalborden, type Halborden } from '../bewegend/halborden';
import { maakSchermen, type Schermen } from '../bewegend/schermen';
import { zetPiano } from '../../piano/zetPiano';
import { catalogus } from '../onderdelen/catalogus';
import { richtPerronIn } from '../onderdelen/perroninrichting';
import { bouwLift } from '../verticaal/lift';
import { bouwRoltrappen } from '../verticaal/roltrap';
import { bouwTrap } from '../verticaal/trap';
import { zetBalie } from './balie/balie';
import { bouwGemeente } from './gemeente/gemeente';
import { KANTOORTIJD } from './gemeente/werkplekken';
import { STRAATGAT } from './gemeente/plan';
import { bouwGemeentepui } from './gemeentepui/pui';
import { bouwGevel } from './gevel';
import { bouwNoordhal } from './noordhal/noordhal';
import { HALBORDEN } from './balie/plan';
import { bouwGewelf } from './gewelf';
import { richtHalIn } from './halinrichting';
import { bouwPerron, bouwTunnel } from './perrons';
import {
  GEBOUW,
  maakLiften,
  maakRoltrappen,
  maakTrappen,
  meetSporen,
  PERRONVLOER_Y,
  PLAFOND_Y,
  VIDE,
  type Sporenplan,
  TUSSEN_Y,
  GEVEL_Y,
  HAL,
} from './plan';
import { bouwSchil, VIDEHEKKEN } from './schil';
import { bouwSpoorwerk } from './spoorwerk';
import { maakFietswinkel } from './zaal/toonbank';
import { bouwStallingpoort } from './stallingpoort/poortwand';
import { bouwFietsplaats, HELLINGGAT } from './stalling';
import { bijTuintrap, TUINGAT } from './tuinstalling/plan';
import { bijUitgang, UITGANGGAT } from './zaal/uitgang';
import { bouwTunnelwerk } from './tunnelwerk';
import { hangLiftborden } from './roltrapborden/liftbord';
import { zetRoltrapborden } from './roltrapborden/bouw';
import { zetRoltrappalen } from './versiering/roltrappalen';
import { zetZijglas } from './versiering/zijglas';
import { versierWinter } from './versiering/winter';
import { bouwWinkels, PANDEN, vloergaten } from './winkels';
import { maakOpen, pandgat, type Pandkeuze } from '../winkels/bouwPand';
import { bijZaal, KADEGATEN, opKade } from './kade/vlakken';
import { maakRolluiken } from '../winkels/rolluiken';

/** Trappen, roltrappen en liften; geeft per perron terug welk stuk vloer er dicht is. */
function* bouwVerbindingen(plaats: Bouwplaats): Werk<Map<string, Punt[][]>> {
  const { boven, onder } = maakRoltrappen();
  const dicht = new Map<string, Punt[][]>();
  const meld = (id: string, vlak: Punt[]) => dicht.set(id, [...(dicht.get(id) ?? []), vlak]);
  plaats.laag = 'onder';
  const banden = [...boven, ...onder];
  zetRoltrappalen(plaats);
  zetZijglas(plaats);
  hangLiftborden(plaats);
  plaats.laag = 'onder';
  bouwRoltrappen(plaats, banden).forEach((vlak, i) => meld(banden[i]!.vloerOnder, vlak));
  for (const trap of maakTrappen()) {
    yield;
    meld(trap.vloerOnder, bouwTrap(plaats, trap));
  }
  for (const lift of maakLiften()) {
    yield;
    bouwLift(plaats, lift);
    maakLiftknoppen(plaats, lift);
  }
  return dicht;
}

/** Sporen in de tunnel, met het grindbed op de tunnelvloer. */
function legSporen(plaats: Bouwplaats, plan: Sporenplan) {
  plaats.laag = 'onder';
  const [van, tot] = plan.bereik;
  const lijnen = plan.lijnen.map((_, i) =>
    Array.from({ length: Math.ceil((tot - van) / 6) + 1 }, (_, k): Punt => {
      const u = Math.min(tot, van + k * 6);
      return [plan.spoor(i)(u), u];
    }),
  );
  plaats.los(bouwSpoorwerk(plaats, lijnen));
}

/** In de hal en vlak voor de deuren kijk je door de vide naar beneden, en bij de twee hellingen van de stalling ook. */
const bijOpening = (v: number, u: number) => (v > -31 && v < 27 && u > -50 && u < 22) || (v > -18 && v < 6 && u > 15 && u < 46)
  || bijUitgang(v, u) || bijTuintrap(v, u);

/** Om de hal en de noordhal. Aan de westkant, bij het water, staat er kantoor voor: daar kijk je nergens naar binnen. */
const HALVAK = [-27, -91, 23, 18] as const;
const blind = (v: number, u: number) => v < -50 && u < 8;
/** Wie hierbinnen is ziet de hal en de verdieping eronder tegelijk. */
const ZICHT = {
  v: 0, u: 0, straal: 62, diep: { grens: TUSSEN_Y + 0.1, bijOpening }, laagte: { op: opKade, zaal: bijZaal }, hal: { vak: HALVAK, blind },
};

/** Beide perrons met hun inrichting; `dicht` is de vloer onder trappen en liften. */
function* legPerrons(
  plaats: Bouwplaats,
  plan: Sporenplan,
  dicht: ReadonlyMap<string, Punt[][]>,
  schermen: Schermen,
  klokken: Klokken,
): Werk<void> {
  for (const perron of plan.perrons) {
    yield;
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
}

/** Bij de westwand, naast de looproutes. Wie speelt zit met de rug naar de wand en kijkt de hal in. De plek is gekozen. */
const PIANO = { v: -18.15, y: 0, u: -32.5, graden: 90 };

interface Bouwstof {
  plattegrond: Plattegrond;
  materialen: Stationsmaterialen;
  voorzieningen: readonly Voorziening[];
  eigenInrichting?: Pandkeuze['eigenInrichting'];
  poortjesDicht: boolean;
  seizoen: Seizoen;
  /** Alles staat stil, voor wie om minder beweging vraagt. */
  rustig: boolean;
}

/** Waar binnen het licht brandt: de hal tot en met de noordhal, en de perrons. */
function zetLicht({ licht }: Stationsmaterialen) {
  // Op foto's van de eigenaar zijn wanden en plafond koel wit.
  licht.kleur.value.setRGB(0.965, 0.985, 1);
  zetGevels(licht.gevels, [[HAL[1]!, HAL[2]!], [HAL[2]!, HAL[3]!], [HAL[3]!, HAL[4]!]], GEVEL_Y);
  licht.onderY.value = -0.15;
  licht.halMin.value.set(-28, 0, -91.1);
  licht.halMax.value.set(23.3, 9.3, 18);
  licht.verlicht.value.set(-92, 253);
  licht.spiegelTot.value = PERRONVLOER_Y + 0.5;
  licht.lamplijn.value.set(PLAFOND_Y - PERRONVLOER_Y, 3.7, 1);
}

/** Waar iemand werkt bij wie je iets kunt vragen. De echte tijden kennen we niet: we houden gewone winkeltijden aan. */
const zetBalies = (plaats: Bouwplaats) => {
  const open = maakOpen([]);
  return { informatie: zetBalie(plaats, open), fietswinkel: maakFietswinkel(plaats.stelsel, open) };
};

/** De borden in de hal en die bij de roltrappen naar de perrons krijgen dezelfde treinen. */
function maakBorden(plaats: Bouwplaats): Halborden {
  const [hal, roltrap] = [maakHalborden(plaats, ...HALBORDEN), zetRoltrapborden(plaats)];
  return {
    ...hal,
    zetTreinen(regels) {
      hal.zetTreinen(regels);
      roltrap.zetTreinen(regels);
    },
  };
}

/** Bouwt station Delft. Geeft null als de kaart niet de verwachte twee perrons en vier sporen heeft. */
export function* bouwDelft({ plattegrond, materialen, voorzieningen, eigenInrichting, poortjesDicht, seizoen, rustig }: Bouwstof) {
  const plan = meetSporen(plattegrond);
  if (!plan) return null;
  const plaats = new Bouwplaats(plan.stelsel, materialen, catalogus, new Bordenvel());
  plaats.poortjesDicht = poortjesDicht;
  zetLicht(materialen);

  const [schermen, klokken, deurwerk] = [maakSchermen(plaats, 4), maakKlokken(plaats), maakDeuren(plaats)];
  const rolluiken = maakRolluiken(plaats);
  bouwSchil(plaats, [...PANDEN.map((pand) => pandgat(plaats, pand)), ...vloergaten(voorzieningen)]);
  yield;
  const stalling = bouwFietsplaats(plaats, voorzieningen.some(({ naam }) => /ov-fiets/i.test(naam)));
  yield;
  yield* bouwGewelf(plaats);
  yield;
  bouwGevel(plaats, deurwerk);
  bouwNoordhal(plaats, schermen);
  bouwGemeentepui(plaats, deurwerk);
  yield;
  bouwWinkels(plaats, voorzieningen, { rolluiken, eigenInrichting, deurwerk });
  yield;
  richtHalIn(plaats, schermen, klokken, deurwerk);
  bouwStallingpoort(plaats, deurwerk);
  const balies = zetBalies(plaats);
  const halborden = maakBorden(plaats);
  const piano = zetPiano(plaats, PIANO);
  yield;
  const dicht = yield* bouwVerbindingen(plaats);
  yield;
  bouwTunnel(plaats, plan);
  yield;
  bouwTunnelwerk(plaats, plan);
  yield;
  legSporen(plaats, plan);
  yield* legPerrons(plaats, plan, dicht, schermen, klokken);
  yield;
  const { poorten } = maakBediening(plaats);
  const gemeente = bouwGemeente(plaats, maakOpen(KANTOORTIJD));
  yield;
  versierWinter(plaats, VIDEHEKKEN, seizoen, rustig);
  schermen.bouw(seizoen.winter ? { rustig } : null);
  klokken.bouw();
  deurwerk.bouw();
  rolluiken.bouw();
  return {
    plaats, schermen, deurwerk, poorten, halborden,
    stalling, piano, ...balies, gemeente,
    y: PERRONVLOER_Y,
    gaten: [VIDE, HELLINGGAT, UITGANGGAT, TUINGAT, [...STRAATGAT], ...KADEGATEN],
    openlucht: KADEGATEN.map((gat) => [...gat]),
    vervangt: [GEBOUW],
    sporen: plan.lijnen,
    zicht: ZICHT,
  };
}
