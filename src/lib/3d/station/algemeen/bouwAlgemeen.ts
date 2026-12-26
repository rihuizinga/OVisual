import type { Plattegrond, Voorziening } from '@/services/ov/types';
import type { Punt } from '../../spoor/spoorpad';
import type { Vloer } from '../../wereld/typen';
import { Bordenvel } from '../basis/bordenvel';
import { Bouwplaats } from '../basis/bouwplaats';
import type { Stationsmaterialen } from '../basis/materialen';
import { rechthoek } from '../basis/stelsel';
import { maakDeuren } from '../bewegend/deuren';
import { maakSchermen } from '../bewegend/schermen';
import { catalogus } from '../onderdelen/catalogus';
import { vakOm, voegGatenSamen, zoekHal, type Halplan, type Vak } from './halplan';
import { zetLiften } from './liften';
import { meetKaart, type Stationskaart } from './meetKaart';
import { neemVloeren } from './neemVloeren';
import { zetPlekken } from './plekken';
import { bouwLichtSpoor } from './sporen';
import { tekenGangen, tekenHal, tekenPerron } from './tekenVloeren';
import { stukOnder, tekenTrap, type Kaarttrap } from './trappen';
import { maakVlakvraag, type Vlakvraag } from './vlakvraag';

interface Bouwstof {
  plattegrond: Plattegrond;
  materialen: Stationsmaterialen;
  voorzieningen: readonly Voorziening[];
}

const isLift = ({ naam }: Voorziening) => /^lift/i.test(naam);

/** Vloer van de hal, met openingen boven de trappen. */
function legHal(plaats: Bouwplaats, hal: Halplan, gaten: readonly Vak[]): Vloer {
  plaats.vloer({
    id: 'hal', soort: 'hal', laag: 'steen',
    vlak: rechthoek(hal.v[0], hal.u[0], hal.v[1], hal.u[1]),
    gaten: gaten.map((gat) => rechthoek(...gat)),
    hoogte: () => hal.y,
  });
  return plaats.vloeren.at(-1)!;
}

/** Plekken van liften: uit de lijst van NS, aangevuld met liften op de kaart die daar niet bij staan. */
function vindLiften({ vloeren, naar }: Stationskaart, voorzieningen: readonly Voorziening[]): Punt[] {
  const plekken = voorzieningen.filter(isLift).flatMap(({ plek }) => (plek ? [naar([plek.lat, plek.lng])] : []));
  for (const { soort, vlak } of vloeren) {
    if (soort !== 'lift') continue;
    const midden: Punt = [(vlak[0]![0] + vlak[2]![0]) / 2, (vlak[0]![1] + vlak[2]![1]) / 2];
    if (!plekken.some(([x, z]) => Math.hypot(x - midden[0], z - midden[1]) < 6)) plekken.push(midden);
  }
  return plekken;
}

/** Hoe een verdieping heet op de liftknop. */
function verdiepingsnaam({ perrons }: Stationskaart, id: string): string {
  const sporen = perrons.find((perron) => perron.id === id)?.sporen;
  if (sporen) return sporen.length > 0 ? `spoor ${sporen.join(' en ')}` : 'het perron';
  return id === 'hal' ? 'de hal' : 'de gang';
}

/** Openingen in de straat boven trappen die onder de grond gaan. */
function straatgaten(trappen: readonly Kaarttrap[]): Punt[][] {
  return trappen.flatMap((trap) => {
    const stuk = trap.loop[0]![1] > 1.5 ? [] : stukOnder(trap, 0.1, 0);
    return stuk.length > 0 ? [rechthoek(...vakOm(stuk))] : [];
  });
}

function tekenPerrons(plaats: Bouwplaats, { perrons, perronY }: Stationskaart) {
  for (const perron of perrons) {
    const vloer = plaats.vloeren.find(({ id }) => id === perron.id);
    if (!vloer) continue;
    tekenPerron(plaats, { ...perron, vloer });
    if (!perron.klein) plaats.perrons.push({ id: perron.id, sporen: perron.sporen, vlak: vloer.vlak, y: perronY });
  }
}

/** Hal, liften en vloeren op hun plek; daarna ligt vast waar je kunt lopen. */
function legVloeren(plaats: Bouwplaats, kaart: Stationskaart, trappen: readonly Kaarttrap[], voorzieningen: readonly Voorziening[]) {
  const winkels = voorzieningen.flatMap(({ soort, plek }) => (plek && soort !== 'dienst' ? [kaart.naar([plek.lat, plek.lng])] : []));
  const hal = zoekHal({ ...kaart, vloeren: plaats.vloeren }, winkels);
  const stukken = hal ? trappen.map((trap) => stukOnder(trap, hal.y)).filter((stuk) => stuk.length > 0) : [];
  const trapgaten = voegGatenSamen(stukken.map((stuk) => vakOm(stuk, 0.05)));
  const vloer = hal && legHal(plaats, hal, trapgaten);
  const vraag: Vlakvraag = maakVlakvraag(plaats.vloeren);
  const wensen = vindLiften(kaart, voorzieningen).map((plek, i) => ({ id: `kaart${i}`, plek }));
  const { schachten, gemist } = zetLiften(plaats, vraag, wensen, (_, id) => verdiepingsnaam(kaart, id));
  if (hal && vloer) tekenHal(plaats, hal, { trapgaten, schachten: schachten.map((schacht) => vakOm(schacht)) }, vloer, vraag);
  return { hal, vraag, gemist };
}

/**
 * Bouwt een station uit de kaart en de lijst van NS alleen. Perrons, trappen, gangen en de plek van liften komen uit de bron;
 * hoogtes, breedtes en de omtrek van de hal zijn een schatting. Geeft null als er te weinig bekend is.
 */
export function bouwAlgemeen({ plattegrond, materialen, voorzieningen }: Bouwstof) {
  const kaart = meetKaart(plattegrond);
  if (!kaart) return null;
  const { stelsel } = kaart;
  const plaats = new Bouwplaats(stelsel, materialen, catalogus, new Bordenvel());
  materialen.licht.onderY.value = -0.15;
  const [schermen, deurwerk] = [maakSchermen(plaats, 4), maakDeuren(plaats)];
  const genomen = neemVloeren(plaats, kaart, vindLiften(kaart, voorzieningen));
  const { trappen, los } = genomen;
  const { hal, vraag, gemist } = legVloeren(plaats, kaart, trappen, voorzieningen);
  tekenGangen(plaats, plaats.vloeren.filter(({ soort }) => soort === 'gang'), vraag, hal, kaart.perronY);
  tekenPerrons(plaats, kaart);
  for (const trap of trappen) tekenTrap(plaats, trap);
  const sporen = kaart.treinsporen.map((lijn) => lijn.map(stelsel.naarLokaal));
  plaats.los(bouwLichtSpoor(materialen, sporen, kaart.basis));
  zetPlekken(plaats, vraag, kaart, genomen);
  schermen.bouw();
  deurwerk.bouw();
  return {
    plaats, schermen, deurwerk, y: kaart.perronY,
    /** Wat niet lukte, om na te kijken: perrons zonder weg ernaartoe en liften die nergens passen. */
    gemist: { perrons: los, liften: gemist },
    gaten: straatgaten(trappen),
    vervangt: hal ? [rechthoek(hal.v[0], hal.u[0], hal.v[1], hal.u[1])] : [],
    sporen,
    zicht: { v: 0, u: 0, straal: Infinity },
  };
}
