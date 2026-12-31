import { maakSchoolpoorten } from '../waar/schoolpoort';
import { maakBezoekers } from '../../omgeving/bijzonder/campus/bieb/bezoekers';
import * as THREE from 'three';
import * as teksten from '@/gesprekken';
import { metAutos, type Autos, type ZelfRijden } from '@/lib/3d/auto';
import { maakBussen, type Bussen, type Busopties } from '@/lib/3d/bus/bussen';
import { laatVastLos } from '@/lib/3d/omgeving/loslaten';
import { kramenBij } from '@/lib/3d/omgeving/bijzonder/markt/kramen/verkoopplekken';
import type { RijdendeBus } from '@/lib/3d/bus/vloot/bus';
import { IK } from '@/lib/3d/winkel/bouwWinkel';
import { maakAfval, type Afval } from '@/lib/3d/wereld/afval/afval';
import type { Poorten } from '@/lib/3d/navigatie';
import { maakPoortgang, type Poortgang } from '@/lib/3d/wereld/gebruik/poortgang';
import { maakBordlezer } from '@/lib/3d/wereld/gebruik/bordlezer';
import { maakZitten } from '@/lib/3d/wereld/gebruik/zitten';
import { TREINREIS_DICHT, zonderTrein } from '@/lib/3d/wereld/halte/dichteTrein';
import { maakHalte } from '@/lib/3d/wereld/halte/halte';
import { metTreinvloer } from '@/lib/3d/trein/halte/treinvloer';
import { maakControle, maakReizigers, type Controle, type Reizigers, type Wereldopzet } from '@/lib/3d/reizigers';
import type { Voetgangers } from '@/lib/3d/voetgangers';
import { maakLiftzoeker } from '@/lib/3d/wereld/liftcamera';
import { OPEN_LUCHT, type Ruimte } from '@/lib/3d/wereld/plaats/ruimte';
import type { Stationsgegevens, Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakPiano, type Piano } from '@/lib/3d/piano/maakPiano';
import { richtWinkelsIn } from '@/lib/3d/winkel/station/richtWinkelsIn';
import { maakMarktkopen } from '@/lib/3d/omgeving/bijzonder/markt/kramen/kopen';
import { magBewegen } from '@/lib/beweging';
import type { Speler, Spelerwereld } from '@/lib/3d/wereld/speler';
import type { Treinopzet } from '@/lib/3d/trein/halte/sporen';
import type { Stand } from '@/lib/3d/wereld/typen';
import { maakFietswacht } from '../fiets/fietswacht';
import { maakMeefietsen, type Meefietsen, type Meefietsopzet } from '../fiets/meefietsen';
import { metFiets } from '../fiets/metFiets';
import { metScooter } from '../scooter/metScooter';
import { stationsdingen } from '../gebruik/dingen';
import { maakDeurhouder } from '../spel/deurhouder';
import { maakHemel } from '../spel/hemel';
import { maakKlank, type Klank } from '../spel/klank';
import { maakLigging, type Ligging } from '../waar/ligging';
import { maakKasten, maakOmstanders } from '../spel/omstanders';
import { maakAanbouwer } from './aanbouw';
import { zetAutos, zetRijden } from './autos';
import { dienstomgeving } from './dienst';
import { plekOpKaart, type Doek, type Hier } from './doek';
import type { Wereldbron } from './luisteraars';
import type { Opruimlijst } from './opruimlijst';
import { metDaken, onderDak, type Dakhoogte } from '../camera/daken';
import { maakVervoer, metWanden, type Vervoer } from './vervoer';
import { zetRondvaart, type Rondvaart } from './rondvaart';
import { maakStadsleven, opStraat, zetVoetgangers } from './voetgangers';
const ZWEEF_M = 45;

export interface Deelopties extends Pick<Treinopzet, 'magMee' | 'bijMeerijden'> {
  bijBericht: (tekst: string) => void;
  bijSprong?: () => void;
  bron: Wereldbron;
  /** Laat je de trein in of uit lopen. */
  loop: (doel: Stand) => void;
}
/** Treinen op hun echte tijden, met het geluid dat erbij hoort. */
function zetHalte(
  { wereld: station, navigatie }: Stationsplaats, { code, plattegrond }: Stationsgegevens,
  klank: Klank, afval: Afval, toneel: Doek['toneel'],
  { bijBericht, bron, loop, magMee, bijMeerijden, inRolstoel }: Deelopties & Pick<Treinopzet, 'inRolstoel'>,
): Vervoer {
  const stil = new Map<string, () => void>();
  const halte = maakHalte({
    station, plattegrond, navigatie, loop, inRolstoel, bijBericht, magMee, bijMeerijden, toneel, afval: { wereld: afval, ik: IK },
    trappen: station.plekken.filter(({ soort }) => soort === 'trap'), dicht: TREINREIS_DICHT,
    haalTrein: (vertrek) => bron.haalTrein(code, vertrek),
    rit: { etappe: (vertrek) => bron.etappe(code, vertrek), lijn: bron.lijn },
    bijTrein(trein, komt) {
      stil.get(trein.rit)?.();
      stil.delete(trein.rit);
      if (komt) stil.set(trein.rit, klank.trein(trein));
    },
  });
  halte.bijGebeurtenis(klank.halte);
  return maakVervoer(halte);
}
/** Bussen op hun echte vertrektijden, met het geluid dat erbij hoort. */
function zetBussen(
  station: Stationsplaats, { code }: Stationsgegevens, klank: Klank,
  { mensen, fietsers, bijBericht }: Pick<Busopties, 'mensen' | 'fietsers' | 'bijBericht'>,
): Bussen | null {
  const stil = new Map<RijdendeBus, () => void>();
  const bussen: Bussen | null = maakBussen(station, {
    code, mensen, fietsers, bijBericht,
    speel: (wat, plek, soort) => klank.bussen.speel(wat, plek, soort, bussen?.binnen() ?? false),
    bijBus(bus, komt) {
      stil.get(bus)?.();
      stil.delete(bus);
      if (komt) stil.set(bus, klank.bussen.volg(bus, () => bussen?.mijn() === bus));
    },
  });
  return bussen;
}
interface Bewoners {
  bewaar: Opruimlijst['bewaar'];
  anker: THREE.Group;
  aarde: Doek['aarde'];
  kijker: Doek['kijker'];
  speler: Speler;
  klank: Klank;
  afval: Afval;
  halte: Vervoer;
  bussen: Bussen | null;
  piano: Piano | null;
  reizigers: Reizigers;
  voetgangers: Voetgangers | null;
  controle: Controle | null;
  fiets: Meefietsen;
  auto: ZelfRijden;
  boot: Rondvaart | null;
  poorten: Poorten;
  poortgang: Poortgang;
  bijBericht: (tekst: string) => void;
}
/** Winkels die echt werken, en alles in het station dat je kunt gebruiken. */
function zetInrichting(
  { wereld, navigatie, begin, midden }: Stationsplaats,
  {
    aarde, kijker, speler, klank, afval, halte, bussen, piano, reizigers, voetgangers, controle, fiets, auto, boot, poortgang,
    poorten, bijBericht, bewaar, anker,
  }: Bewoners,
) {
  const winkels = richtWinkelsIn({
    station: wereld, navigatie, poorten, afval, ik: begin, toeval: Math.random, bijMelding: bijBericht, bijKlank: klank.winkel,
  });
  const vast = stationsdingen({
    station: { bedienbaar: poortgang.bedienbaar, bakken: wereld.bakken }, navigatie, afval, ik: speler.stand, neemAfval: winkels.neemAfval,
  });
  const verkoop = { tas: winkels.tas, neemAfval: winkels.neemAfval, bijMelding: bijBericht, bijKlank: klank.winkel };
  const markt = maakMarktkopen(verkoop);
  const bezoekers = maakBezoekers(midden, !magBewegen(), verkoop);
  const studenten = bezoekers && bewaar(bezoekers);
  if (studenten) anker.add(studenten.groep);
  const mensen = () =>
    [...winkels.mensen(), ...halte.mensen(), ...reizigers.mensen(), ...reizigers.personeel(), ...opStraat(voetgangers)];
  const buitenDeTrein = () =>
    [...(studenten?.stoelen() ?? []), ...wereld.zitplekken,
      ...winkels.zitplekken(), ...aarde.zitplekken(speler.stand()), ...(bussen?.zitplekken() ?? [])];
  // Rijd je, dan ligt het station achter je.
  const stoelen = () => [...halte.zitplekken(), ...(halte.rit() ? [] : buitenDeTrein())];
  const gevraagd = () => Boolean(controle?.dingen());
  const zitten = maakZitten({
    stoelen, mensen, speler, navigatie, kijkhoek: () => kijker.kijk.hoek, gevraagd,
    uitstappen: halte.uitstappen, beter: halte.betereStoel,
  });
  // Vraagt de conducteur om je pas, dan gaat dat voor.
  const vraagt = () => controle?.dingen() ?? (halte.rit() ? null : reizigers.hulp.dingen() ?? reizigers.politie.dingen());
  const praters = (tik: boolean) => vraagt() ?? reizigers.praat?.dingen(speler.stand(), speler.stoel() !== null, tik) ?? [];
  const bordlezer = maakBordlezer(speler);
  const inBus = () => bussen?.bedienbaar(speler.stand()) ?? [];
  const opDeMarkt = () => (halte.rit() ? [] : [
    ...(studenten?.toonbank ?? []), ...markt.bedienbaar(), ...aarde.infoborden(speler.stand(), bordlezer.lees),
  ]);
  // Achter de pianokruk past een rolstoel niet.
  const spelen = () => (speler.rijdt() ? [] : piano?.dingen ?? []);
  // Met een rolstoel kun je hier nog niet instappen.
  const inAuto = () => (speler.rijdt() || halte.rit() || bussen?.binnen() ? [] : auto.dingen(speler.stand()));
  const teVoet = (tik: boolean) => [
    vast, spelen(), winkels.bedienbaar(), halte.bedienbaar(), inBus(), opDeMarkt(), zitten.dingen(), praters(tik), inAuto(),
    boot?.dingen() ?? []].flat();
  // In de trein, de bus of een rolstoel kun je niets met fietsen. Met een fiets bij je kun je de bus niet in; de deur zegt waarom.
  const zonderFiets = () => halte.rit() !== null || (bussen?.binnen() ?? false) || (speler.rijdt() && !fiets.heeft());
  const metOfZonderFiets = (tik: boolean) => (zonderFiets() ? teVoet(tik) : vraagt() ?? fiets.dingen(() => teVoet(tik), () => metFiets(inBus(), bijBericht)));
  const teDoen = (tik: boolean) => (auto.rijdt() ? auto.dingen(speler.stand()) : bordlezer.dingen() ?? metOfZonderFiets(tik));
  const dingen = (tik = false) => (boot?.binnen() ? boot.dingen() : teDoen(tik));
  return { winkels, markt, halte, mensen, zitten, dingen, bordlezer, studenten };
}
/** Hoe jij en de camera je door dit station bewegen. */
function maakBeweging({ aarde, speler }: Doek, station: Stationsplaats, anker: THREE.Group) {
  const ligging: Ligging = maakLigging({
    aarde, station: plekOpKaart(station), speler, anker, code: station.code, straatOnder: station.straat.straatOnder,
  });
  const zoekLift = maakLiftzoeker(station.navigatie);
  const hier = (ruimte: Ruimte): Hier => ({
    ruimte: () => (ligging.thuis() ? ruimte : OPEN_LUCHT),
    inLift: (ik) => (ligging.thuis() && speler.bezig() === 'lopen' ? zoekLift(ik) : null),
    schuif: ligging.schuif,
  });
  return { ligging, hier };
}
/** Jouw fiets, de huurscooters en de andere fietsers. In een rijdende trein hoor je die van het station niet. */
function zetFiets(
  { speler, kijker, aarde }: Doek, opties: Omit<Meefietsopzet, 'speler' | 'kijker' | 'hoorbaar'>, { politie: { bijDiefstal } }: Reizigers,
  halte: () => Vervoer,
): Meefietsen {
  const opzet = { ...opties, bijDiefstal, speler, kijker, straatfietsen: aarde.straatfietsen, hoorbaar: () => halte().rit() === null };
  return metScooter(maakMeefietsen(opzet), opzet);
}
/** Voor jou hoort de vloer van een rijdende bus of trein er ook bij; de anderen lopen alleen door het station. */
function metVervoer(
  plaats: Stationsplaats, bussen: Pick<Stationsplaats, 'navigatie'> | null, halte: () => Vervoer, autos: Autos,
): Stationsplaats {
  // Rijdt je trein weg, dan ligt zijn vloer niet meer aan het perron; je loopt en zit er wel gewoon door.
  const trein = () => (halte().rit() ? null : halte().treinen().find(({ ikBinnen }) => ikBinnen) ?? null);
  const vloer = metTreinvloer(bussen?.navigatie ?? plaats.navigatie, trein);
  return { ...plaats, navigatie: metAutos(TREINREIS_DICHT ? zonderTrein(vloer, () => halte().treinen()) : vloer, autos.rijdende) };
}
/** Waar jij doorheen loopt en vliegt. */
function maakOmgeving(
  { wereld, navigatie, straat, ruimte }: Stationsplaats, ligging: Ligging, dak: Dakhoogte,
  rest: Pick<Spelerwereld, 'poorten' | 'magStap' | 'drukte'>,
): Spelerwereld {
  return {
    ...rest, navigatie,
    landing: (plek) => (ligging.thuis() ? straat.landing(plek) : null),
    dicht: (x, y, z) => onderDak(dak)(x, y, z) || (ligging.thuis() && ruimte.dicht(x, y, z)),
    zweefhoogte: ZWEEF_M, liften: wereld.liften,
  };
}
/** De conducteur die onderweg langskomt voor de kaartjes. */
function zetControle(
  { speler, geluid }: Doek, bewaar: Opruimlijst['bewaar'], klank: Klank, { praat, hulp }: Reizigers,
  { halte, poortgang: { ingecheckt }, bijBericht }: Pick<Bewoners, 'halte' | 'poortgang'> & Pick<Deelopties, 'bijBericht'>,
): Controle | null {
  let omroept = false;
  bewaar({ opruimen: geluid.bijOmroep((regel) => (omroept = regel !== null)) });
  return praat ? maakControle({
    rit() {
      const rit = halte.rit();
      return rit && { trein: rit.trein, nogSec: rit.nogSec() };
    },
    speler: { stand: speler.stand, zit: () => speler.stoel() !== null },
    ingecheckt, verdacht: hulp.verdacht, bijGevraagd: hulp.vergeet, bijBericht,
    piep: klank.kaartcontrole, praat: praat.dienst, toeval: Math.random, omroept: () => omroept,
  }) : null;
}
/** Mensen in de hal blijven staan bij de piano. */
const bijMuziek = (piano: Piano | null, { klap }: Klank) => ({ muziek: piano ? { piano, klap } : undefined });
/** Een station met alles wat erin leeft: treinen, reizigers, winkels en poortjes. Het staat pas in beeld als `anker` in de scène hangt. */
export function maakStationsdeel(
  doek: Doek, plaats: Stationsplaats, gegevens: Stationsgegevens, opties: Deelopties, { bewaar, eerder }: Opruimlijst,
) {
  const [{ bijBericht }, { code, naam }, { toneel, aarde, speler, kijker, geluid }] = [opties, gegevens, doek];
  const [inBus, buiten] = [() => bussen?.binnen() ?? false, maakStadsleven(plaats.midden, () => opStraat(voetgangers))];
  const klank: Klank = bewaar(maakKlank(plaats, geluid, {
    mijn: () => halte.mijn(), treinen: () => (halte.rit() ? [] : halte.treinen()), inBus, onderweg: () => halte.rit() !== null,
  }));
  const bus = zetBussen(plaats, gegevens, klank, {
    mensen: () => [...reizigers.mensen(), ...buiten.mensen(), ...autos.rondom()], fietsers: () => fiets.anderen.mensen(), bijBericht,
  });
  const bussen = bus && bewaar(bus);
  const autos = bewaar(zetAutos(plaats));
  const station = metVervoer(plaats, bussen, () => halte, autos);
  const [omstanders, afval] = [maakOmstanders(() => mensen()), maakAfval()];
  const [{ wereld, ruimte, begin }, anker] = [station, new THREE.Group().add(laatVastLos(station.wereld.groep))];
  const { ligging, hier } = maakBeweging(doek, station, anker);
  const mensen = () => [...inrichting.mensen(), ...fiets.anderen.mensen()];
  const poortgang = bewaar(maakPoortgang({
    station: wereld, speler, bijBericht, rustig: !magBewegen(), drukte: () => omstanders.drukte,
    bijAlarm: (plek, hoe) => [klank.poortalarm({ plek }), reizigers.kijkOm(plek), reizigers.hulp.bijAlarm(hoe)],
  }));
  const poorten = bussen?.poorten(poortgang.poorten) ?? poortgang.poorten;
  const omgeving = maakOmgeving(station, ligging, aarde.dakhoogte, { poorten, magStap: poortgang.magStap, drukte: omstanders.drukte });
  const halte: Vervoer = bewaar(zetHalte(plaats, gegevens, klank, afval, toneel, { ...opties, inRolstoel: speler.rijdt }));
  const zetLampen = (trein: number, buiten: number) =>
    void [doek.ik.zetLampen(trein), halte.zetLampen(trein), fiets.zetLicht(buiten), ...[bussen, autos].map((op) => op?.zetLampen(buiten))];
  const hemel = maakHemel({ toneel, aarde, station, plattegrond: gegevens.plattegrond, zetLampen });
  const piano = wereld.piano ? bewaar(maakPiano({ piano: wereld.piano, speler, geluid: klank.piano, klap: klank.klap, bijBericht })) : null;
  const wanden = metDaken(metWanden(ruimte, halte, bussen), aarde.dakhoogte, () => speler.bezig() === 'vliegen');
  const reizigers = bewaar(maakReizigers({
    station: wereld, navigatie: plaats.navigatie, poorten, treinen: halte.treinen, ik: begin, camera: toneel.camera,
    rustig: !magBewegen(), plaats: { code, naam }, teksten, bijAlarm: klank.poortalarm, dicht: wanden.dicht, opStraat: buiten,
    ...bijMuziek(piano, klank), kramen: kramenBij(plaats.midden),
    passagiers: () => halte.mijn()?.trein.passagiers() ?? [], bijDienst: () => dienstomgeving(halte, poortgang, controle?.bezig()),
    poort: { ...poortgang, kijkt: () => kijker.kijk.hoek, piep: klank.kaartcontrole, bijBericht },
    fiets: maakFietswacht(() => fiets, kijker, bijBericht),
  } satisfies Wereldopzet));
  const controle = zetControle(doek, bewaar, klank, reizigers, { halte, poortgang, bijBericht });
  const fiets: Meefietsen = bewaar(zetFiets(doek, { code, station, klank, drukte: omstanders.drukte }, reizigers, () => halte));
  const [voetgangers, boot] = [zetVoetgangers(doek, plaats, wanden, bewaar), zetRondvaart(doek, plaats, klank, bewaar, opties)];
  const auto = zetRijden(doek, autos, { station, klank, bewaar, bijBericht, mensen, bussen });
  klank.volgReizigers(reizigers.mensen, reizigers.praat);
  const leven = { bussen, piano, reizigers, voetgangers, controle, fiets, auto, boot, poortgang };
  const inrichting = zetInrichting(station, { ...leven, aarde, kijker, speler, klank, afval, halte, poorten, bijBericht, bewaar, anker });
  const [{ winkels, studenten }, markt] = [inrichting, bewaar(inrichting.markt)];
  for (const deel of [halte, bewaar(winkels), fiets, reizigers, autos, bussen, voetgangers, boot]) if (deel) anker.add(deel.groep);
  return {
    schoolpoorten: bewaar(maakSchoolpoorten(plaats, anker)),
    ...inrichting, ...leven, station, anker, omgeving, omstanders, ligging, hemel, klank, autos, bewaar,
    volgKasten: maakKasten(kijker, () => [wereld.hindernissen, winkels.hindernissen(), markt.hindernissen()].flat()),
    houdDeur: maakDeurhouder(wereld.openDeur, station.binnen),
    bouwAan: maakAanbouwer({ code, station: plaats, aarde, thuis: ligging.thuis, bijStukken: autos.zetWijken }),
    /**
     * Je bent met de trein weg: wat je niet meer ziet, kan het geheugen uit. De navigatie, het geluid, het poortje en wat je in je
     * hand hebt blijven, want die gebruikt de rit nog. `opruimen` doet straks de rest. Mag elk beeld.
     */
    ontruim() {
      for (const deel of [wereld, reizigers, autos, bussen, voetgangers, boot, studenten]) if (deel) eerder(deel);
      winkels.ontruim();
      halte.ontruim();
    },
    hier: hier(wanden),
  };
}
export type Stationsdeel = ReturnType<typeof maakStationsdeel>;
