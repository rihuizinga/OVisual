import * as THREE from 'three';
import { welkom, zoAankomst, type Omroep } from '../../geluid/omroep';
import type { Treinbron } from '../../geluid/typen';
import { maakLandschap } from '../../rit/landschap';
import { maakStations } from '../../rit/stations';
import { maakTussenrit } from '../../rit/tussenrit';
import type { Landschapsdoek } from '../../rit/verte';
import type { PadPlek } from '../../spoor/spoorpad';
import { SPOOR_Y } from '../../spoor/wereld';
import type { Bedienbaar, Navigatie, Plaats } from '../../wereld/typen';
import type { Aanwezige } from '../bediening/bediening';
import type { Loopdeel, TreinZitplek } from '../loopvlakken';
import { isBuiten, spullenBij, stoelenBij } from '../halte/binnen';
import { OVERNAME_M, remtijd, TOP_MS } from '../halte/haltedienst';
import { familieVan } from '../halte/haltetrein';
import { maakReisinformatie } from '../scherm/reisinformatie';
import { recht, richtingBij, schuifOnder } from './schuif';
import type { Overdracht } from '../halte/sporen';
import { spiegelstand } from './uitrit';
import { maakReistijd } from './reistijd';

/** Zo ver loopt een tunnel door aan weerskanten van een ondergronds station; een schatting. */
const TUNNEL_M = 1000;
/** Zoveel seconden voor aankomst roept de conducteur het station om. */
const OMROEP_S = 75;

interface Opzet {
  overdracht: Overdracht;
  toneel: Landschapsdoek;
  navigatie: Navigatie;
  /** Hoogte van de verdieping van het station waar de trein vandaan komt. */
  basis: number;
  /** Ligt het station waar je vandaan komt, of waar je heen gaat, onder de grond? */
  ondergronds?: { van?: boolean; naar?: boolean };
  /** Tekst voor de omroep in de trein. */
  bijOmroep?: (omroep: Omroep) => void;
}

/** Welkom na het vertrek, en het volgende station vlak voor aankomst; elk één keer. */
function maakOmroepbeurt({ plan: { etappe, stops } }: Overdracht, meld: (omroep: Omroep) => void) {
  const wacht = [{ voor: Infinity, maak: () => welkom(etappe) }, { voor: OMROEP_S, maak: () => zoAankomst(etappe, stops[1]!) }];
  return (sec: number) => {
    while (wacht[0] && sec < wacht[0].voor) meld(wacht.shift()!.maak());
  };
}

function maakBuiten({ overdracht: { plan: { baan, stops } }, toneel, ondergronds = {} }: Opzet, begin: number) {
  const buiten = new THREE.Group();
  const [van, naar] = [baan.stops[0]!, baan.stops[1]!];
  const tunnels = [
    ...(ondergronds.van ? [{ van: Math.max(0, van - 200), tot: van + TUNNEL_M, open: 'tot' as const }] : []),
    ...(ondergronds.naar ? [{ van: naar - TUNNEL_M, tot: Math.min(baan.lengte, naar + 200), open: 'van' as const }] : []),
  ];
  // Een station onder de grond bouwt de wereld zelf; hier zou het bovenop de tunnel staan.
  const zichtbaar = stops.slice(0, 2).map((stop, i) => ({ stop, langs: baan.stops[i]! }))
    .filter((_, i) => !(i ? ondergronds.naar : ondergronds.van));
  const landschap = maakLandschap({
    toneel: { camera: toneel.camera, renderer: toneel.renderer, vraagBeeld: toneel.vraagBeeld, scene: buiten },
    baan, stations: maakStations(baan, zichtbaar), begin, tunnels,
  });
  landschap.vervaag(false);
  return { buiten, landschap };
}

/**
 * De rit tussen twee stations. De speler en de trein blijven waar ze zijn, in de meters van het vertrekstation; spoor, grond, gebouwen en
 * stations schuiven eronderdoor. Je kunt gewoon door de trein lopen: de vloeren liggen recht en stil. Hij rijdt op de verwachte
 * aankomsttijd, niet op een gemeten plek.
 */
export function maakOnderweg(opzet: Opzet) {
  const { overdracht, toneel, navigatie, basis, bijOmroep = () => {} } = opzet;
  const { trein, plan: { baan, volgende } } = overdracht;
  const stelsel = recht({ ...overdracht.ik, y: basis + SPOOR_Y }, trein, trein.naarTrein(overdracht.ik).langs);
  const loopdeel: Loopdeel = trein.loopdeelIn(stelsel);
  const rit = maakTussenrit(baan.stops[0]! + overdracht.langs, baan.stops[1]! - OVERNAME_M, TOP_MS);
  const { buiten, landschap } = maakBuiten(opzet, rit.langs());
  const groep = new THREE.Group();
  groep.add(buiten, trein.groep);
  const haalVloerWeg = navigatie.voegToe({ vloeren: loopdeel.vloeren, hindernissen: loopdeel.hindernissen });
  const [roepOm, verstreken] = [maakOmroepbeurt(overdracht, bijOmroep), maakReistijd()];
  const info = maakReisinformatie(overdracht, trein.zetScherm);
  let [ik, nogSec]: [Plaats, number] = [overdracht.ik, Infinity];
  const lokaal = (plek: Plaats) => ({ ...stelsel.terug(plek.x, plek.z), hoogte: plek.y - stelsel.spoorhoogte });

  /** Legt de baan zo onder de trein dat hij bij de speler precies klopt; verderop buigt de trein met het spoor mee. */
  function leg() {
    const neus = rit.langs() + trein.lengte / 2;
    const { langs } = lokaal(ik);
    const opBaan = (plek: number): PadPlek => richtingBij(landschap.plekOp, plek);
    const { draai, x, z, om } = schuifOnder(opBaan(neus - langs), stelsel, langs);
    buiten.rotation.y = draai;
    buiten.position.set(x, basis, z);
    trein.zetOnderweg((achter) => om(opBaan(neus - achter)));
  }

  const bron: Treinbron = {
    familie: familieVan(overdracht.type), snelheid: rit.snelheid,
    kop: () => trein.naarWereld({ langs: 0, opzij: 0, hoogte: 1.5 }),
    staart: () => trein.naarWereld({ langs: trein.lengte, opzij: 0, hoogte: 1.5 }),
  };

  return {
    groep, bron, trein, volgende, naam: overdracht.naam, stoelen: () => loopdeel.zitplekken, rolstoelplekken: loopdeel.rolstoelplekken,
    /**
     * Elk beeld, met de tijd in milliseconden. `klaar` zegt of het volgende station er staat; anders wacht de trein ervoor. Geeft terug of
     * het volgende station de trein nu moet overnemen met `ontvang`.
     */
    ververs(sec: number, nu: number, speler: Plaats, klaar: boolean, mensen: readonly Aanwezige[] = []): boolean {
      ik = speler;
      info.ververs(nu, nu + (rit.minstens() + remtijd(OVERNAME_M)) * 1000);
      rit.stap(verstreken(sec, nu), nu, info.aankomst() - remtijd(OVERNAME_M) * 1000, klaar);
      landschap.zorgVoor(rit.langs());
      leg();
      landschap.ververs();
      trein.ruiten.stap(sec, toneel, spiegelstand(trein, ik, landschap.donker(rit.langs() + trein.lengte / 2 - lokaal(ik).langs)));
      roepOm((nogSec = (info.aankomst() - nu) / 1000));
      trein.ververs(sec, ik, mensen);
      return rit.isEr();
    },
    /** Een nieuwere verwachte aankomsttijd, in milliseconden. */
    zetAankomst: info.zetAankomst,
    /** Waar iemand te zien is die verderop in de trein staat: in een bocht ligt de vloer daar iets opzij. */
    toon: (plek: Plaats): Plaats => trein.naarWereld(lokaal(plek)),
    bedienbaar: (): Bedienbaar[] => spullenBij(trein, ik),
    zitplekken: (): TreinZitplek[] => stoelenBij(loopdeel.zitplekken, ik),
    ruimte: { dicht: (x: number, y: number, z: number): boolean => isBuiten(trein, { x, y, z }) },
    /** Voor de zon en het weer: waar je nu ongeveer bent. */
    midden: landschap.midden,
    /** Meters en seconden tot het volgende station. */
    nogMeters: () => baan.stops[1]! - rit.langs(), nogSec: () => nogSec,
    zetLampen: landschap.zetLampen,
    /** Ruimt op, laat mensen bij de deur wachten en geeft de trein door; of helemaal weg, met `trein.opruimen()`. */
    stop() {
      haalVloerWeg();
      trein.ruiten.uit();
      trein.uitstap?.vraag();
      groep.remove(trein.groep);
      landschap.opruimen();
      return { ...overdracht, plan: { ...overdracht.plan, stops: info.stops() }, ik, lokaal: lokaal(ik), hoek: stelsel.hoek(0, [0, -1]) };
    },
  };
}

export type Onderweg = ReturnType<typeof maakOnderweg>;
export type Aankomst = ReturnType<Onderweg['stop']>;
