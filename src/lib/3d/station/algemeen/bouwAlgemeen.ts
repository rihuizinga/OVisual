import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { maakSpoorruimte } from '../../navigatie/vloeren/spoorruimte';
import type { Punt } from '../../spoor/spoorpad';
import { Bordenvel } from '../basis/bordenvel';
import { Bouwplaats } from '../basis/bouwplaats';
import type { Stationsmaterialen } from '../basis/materialen';
import { rechthoek } from '../basis/stelsel';
import { maakBediening } from '../bediening/maakBediening';
import { maakDeuren } from '../bewegend/deuren';
import { maakKlokken } from '../bewegend/klokken';
import { maakSchermen } from '../bewegend/schermen';
import type { Identiteit } from '../identiteit';
import { catalogus } from '../onderdelen/catalogus';
import { richtPerronIn } from '../onderdelen/perroninrichting';
import type { Pandkeuze } from '../winkels/bouwPand';
import { bouwRotterdamhal } from '../rotterdam/bouwRotterdamhal';
import { maakRolluiken } from '../winkels/rolluiken';
import { legHal, richtHalIn, zoekTrapgaten, type Halwerk } from './hal/bouwHal';
import { vakOm, zoekHal, type Halplan } from './halplan';
import { bouwKoker } from './koker';
import { zetLiften } from './lift/liften';
import { meetKaart, type Stationskaart } from './meetKaart';
import { neemVloeren, type Genomen } from './neemVloeren';
import { zetPalen } from './palen';
import { bouwKap } from './perron/kap';
import { leesKioskwensen, zetKiosken } from './perron/kiosk';
import { bouwHallendak, zoekHallendaken } from './perron/hallendak';
import { maakStrook } from './perron/strook';
import { looptDood, vindBuiten, zetPlekken } from './plekken';
import { bouwLichtSpoor } from './sporen';
import { tekenGangen, tekenPerron } from './tekenVloeren';
import { stukOnder, tekenTrap, type Kaarttrap } from './trappen';
import { hellinggaten } from './helling/helling';
import { maakVlakvraag, type Vlakvraag } from './vlakvraag';
import { kopomtrek } from './kophal/kopvloer';
import { tekenKophal } from './kophal/legKophal';
import { bouwKopgebouw } from './kophal/bouwKopgebouw';
import { isKopvloer, legKopvloer, richtKophalIn } from './kophal/kopinrichting';
import { zetKopborden } from './kophal/kopborden';
import { legOpstap, maakVoorhal, zetTunnelpoort } from './voorhal/plaatsVoorhal';
import { legDrempels, voorhalomtrek } from './voorhal/binnenhal';
import type { Voorhal } from './voorhal/voorhallen';

interface Bouwstof {
  plattegrond: Plattegrond;
  materialen: Stationsmaterialen;
  identiteit: Identiteit;
  voorzieningen: readonly Voorziening[];
  eigenInrichting?: Pandkeuze['eigenInrichting'];
  poortjesDicht: boolean;
  voorhal?: Voorhal;
  /** De kaart is omgenummerd vanaf de straat (`bron/verdiepingen.ts`), dus het spoor ligt erboven. */
  hoogspoor?: boolean;
  meldReden?: (reden: string) => void;
}

const isLift = ({ naam }: Voorziening) => /^lift/i.test(naam);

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

const omtrek = ({ v, u }: Halplan) => rechthoek(v[0], u[0], v[1], u[1]);

const ligtInHal = ({ v, u }: Halplan, { punten }: Kaarttrap) => {
  const [tv, tu] = punten[0]!;
  return tv > v[0] && tv < v[1] + 1 && tu > u[0] && tu < u[1];
};

/** Openingen in de straat boven trappen die onder de grond gaan. */
function straatgaten(trappen: readonly Kaarttrap[]): Punt[][] {
  return trappen.flatMap((trap) => {
    const stuk = trap.loop[0]![1] > 1.5 ? [] : stukOnder(trap, 0.1, 0);
    return stuk.length > 0 ? [rechthoek(...vakOm(stuk))] : [];
  });
}

function* tekenPerrons(plaats: Bouwplaats, { perrons, perronY, treinsporen }: Stationskaart, vraag: Vlakvraag) {
  const { tot } = maakSpoorruimte(treinsporen);
  for (const perron of perrons) {
    const vloer = plaats.vloeren.find(({ id }) => id === perron.id);
    if (!vloer) continue;
    tekenPerron(plaats, { ...perron, vloer }, vraag, tot);
    yield;
    if (!perron.klein) plaats.perrons.push({ id: perron.id, sporen: perron.sporen, vlak: vloer.vlak, y: perronY });
  }
}

/** Hal, liften en vloeren op hun plek; daarna ligt vast waar je kunt lopen. */
function* legVloeren(werk: Halwerk, genomen: Genomen, voorzieningen: readonly Voorziening[]) {
  const { trappen } = genomen;
  const { plaats, kaart } = werk;
  const zaken = voorzieningen.flatMap(({ soort, plek }) => (plek && soort !== 'dienst' ? [kaart.naar([plek.lat, plek.lng])] : []));
  const { voorhal } = werk;
  const hal = voorhal ? maakVoorhal(plaats, voorhal) : zoekHal({ ...kaart, vloeren: plaats.vloeren }, zaken);
  if (voorhal) trappen.push(legOpstap(plaats, voorhal, kaart.perronY));
  if (voorhal) legDrempels(plaats, voorhal, 0);
  const trapgaten = hal ? zoekTrapgaten(hal, trappen) : [];
  const vloer = hal && legHal(plaats, hal, trapgaten);
  const vraag: Vlakvraag = maakVlakvraag(plaats.vloeren);
  const wensen = vindLiften(kaart, voorzieningen).map((plek, i) => ({ id: `kaart${i}`, plek }));
  // Met een hal boven het spoor is de omtrek van die hal zelf al een schatting; daar leggen we niets meer naast.
  const omgeving = hal && !voorhal ? null : {
    totSpoor: maakSpoorruimte(kaart.treinsporen).tot, spoorY: kaart.basis, buiten: vindBuiten(plaats, genomen),
  };
  const { schachten, gemist } = yield* zetLiften(plaats, vraag, omgeving, wensen, (_, id) => verdiepingsnaam(kaart, id));
  const stof = hal && vloer && { hal, vloer, vraag, trapgaten, schachten: schachten.map((schacht) => vakOm(schacht)), trappen };
  if (voorhal) zetTunnelpoort(plaats, werk.deurwerk, vraag, voorhal);
  const winkels = stof ? yield* richtHalIn(werk, stof, voorzieningen) : [];
  return { hal, vraag, gemist: { liften: gemist, winkels } };
}

/** Kap, banken, borden en klokken op elk perron waar een spoor bij hoort. Geeft terug welke perrons dat zijn. */
function* richtPerronsIn(
  werk: Halwerk, voorzieningen: readonly Voorziening[], { trappen, los, hal }: Pick<Genomen, 'trappen' | 'los'> & { hal: Halplan | null },
) {
  const { plaats, kaart, schermen, identiteit } = werk;
  const klokken = maakKlokken(plaats);
  const [ruimte, daken] = [maakSpoorruimte(kaart.treinsporen), zoekHallendaken(kaart, hal, identiteit.dak)];
  for (const dak of daken) yield* bouwHallendak(plaats, dak, ruimte.tot, identiteit);
  const ingericht = new Set<string>();
  const kiosken = leesKioskwensen(voorzieningen, (plek) => kaart.stelsel.naarLokaal(kaart.naar(plek)));
  for (const perron of kaart.perrons) {
    const strook = perron.klein || los.includes(perron.id) ? null : maakStrook(plaats, kaart, perron, trappen, hal, daken);
    if (!strook) continue;
    bouwKap(plaats, strook, identiteit);
    yield;
    richtPerronIn(plaats, zetKiosken(plaats, strook, kiosken), schermen, klokken);
    ingericht.add(perron.id);
    yield;
  }
  klokken.bouw();
  return ingericht;
}

/** De hal van een kopstation: hellingen, gebouw, winkels, poortjes en borden. Geeft terug voor welke zaken geen plek was. */
function* bouwKopstation(werk: Halwerk, vraag: Vlakvraag, voorzieningen: readonly Voorziening[]) {
  const { plaats, kaart, schermen, identiteit } = werk;
  if (!kaart.kopplan) return [];
  tekenKophal(plaats, kaart.kopplan, kaart.perronY);
  let over: string[] = [];
  if (identiteit.kophal) {
    const vast = yield* bouwKopgebouw(plaats, kaart, vraag, identiteit.kophal, identiteit);
    over = yield* richtKophalIn(werk, identiteit.kophal, vraag, voorzieningen, vast);
    zetKopborden(plaats, kaart, schermen, identiteit.staal);
  }
  yield* legKopvloer(plaats, kaart.kopplan);
  return over;
}

/**
 * Bouwt een station uit de kaart en de lijst van NS alleen. Perrons, trappen, gangen en de plek van liften komen uit de bron;
 * hoogtes, breedtes en de omtrek van de hal zijn een schatting. Geeft null als er te weinig bekend is.
 */
export function* bouwAlgemeen(stof: Bouwstof) {
  const { plattegrond, materialen, identiteit, voorzieningen, eigenInrichting, meldReden, voorhal } = stof;
  const kaart = meetKaart(plattegrond, voorhal, identiteit.kophal);
  if (!kaart) {
    meldReden?.('De kaart kent hier geen perron, of geen weg ernaartoe.');
    return null;
  }
  yield;
  const plaats = new Bouwplaats(kaart.stelsel, materialen, catalogus, new Bordenvel());
  plaats.poortjesDicht = stof.poortjesDicht;
  materialen.licht.onderY.value = -0.15;
  const aantalSporen = new Set(kaart.stopplekken.map(({ nummer }) => nummer)).size;
  const [schermen, deurwerk, rolluiken] = [maakSchermen(plaats, aantalSporen), maakDeuren(plaats), maakRolluiken(plaats)];
  const genomen = yield* neemVloeren(plaats, kaart, vindLiften(kaart, voorzieningen));
  const { trappen, los } = genomen;
  const reden = looptDood(plaats, kaart, genomen);
  if (reden) {
    meldReden?.(reden);
    return null;
  }
  const werk: Halwerk = { plaats, kaart, schermen, deurwerk, rolluiken, eigenInrichting, identiteit, voorhal };
  const { hal, vraag, gemist } = yield* legVloeren(werk, genomen, voorzieningen);
  if (stof.hoogspoor) bouwRotterdamhal(plaats);
  yield* tekenGangen(plaats, plaats.vloeren.filter(({ id, soort }) => soort === 'gang' && !isKopvloer(id)), vraag, hal, kaart.perronY);
  gemist.winkels.push(...yield* bouwKopstation(werk, vraag, voorzieningen));
  yield* tekenPerrons(plaats, kaart, vraag);
  for (const trap of trappen) {
    tekenTrap(plaats, trap);
    bouwKoker(plaats, trap, kaart.perronY, voorhal ? hal?.y : null);
    yield;
  }
  const sporen = kaart.treinsporen.map((lijn) => lijn.map(kaart.stelsel.naarLokaal));
  const spoor = bouwLichtSpoor(materialen, sporen, kaart.basis);
  plaats.los(spoor.groep);
  plaats.bewegers.push({ laag: 'boven', ververs: (_, ik) => spoor.ververs(ik) });
  yield;
  const ingericht = yield* richtPerronsIn(werk, voorzieningen, { trappen, los, hal: voorhal ? null : hal });
  zetPlekken(plaats, vraag, kaart, genomen, ingericht);
  yield;
  zetPalen(plaats, vraag, kaart.perrons.filter(({ id, klein }) => !klein && !los.includes(id)));
  yield;
  const { poorten } = maakBediening(plaats);
  yield;
  schermen.bouw();
  deurwerk.bouw();
  rolluiken.bouw();
  return {
    plaats, schermen, deurwerk, poorten, y: kaart.perronY,
    gemist: { perrons: los, ...gemist },
    // Een hal op straathoogte ligt in een gebouw van de omgeving: dat blijft staan, alleen de grond gaat eronder open.
    gaten: [
      ...(kaart.kopplan ? [kopomtrek(kaart.kopplan.vakken)] : []),
      ...hellinggaten(plaats.vloeren).map((gat) => gat.map((punt) => kaart.stelsel.naarLokaal(punt))),
      ...(voorhal && hal ? [voorhalomtrek(voorhal)] : []),
      ...straatgaten(voorhal && hal ? trappen.filter((trap) => !ligtInHal(hal, trap)) : trappen),
    ],
    vervangt: hal && !voorhal ? [omtrek(hal)] : [],
    sporen,
    zicht: { v: 0, u: 0, straal: Infinity },
  };
}
