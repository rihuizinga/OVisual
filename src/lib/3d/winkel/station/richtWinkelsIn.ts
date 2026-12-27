import * as THREE from 'three';
import { maakOpeten } from '@/lib/winkel/opeten';
import { maakEigenTas } from '@/lib/winkel/tasopslag';
import type { Tas } from '@/lib/winkel/tas';
import { maakPoorten, type Omstander, type Poorten } from '../../navigatie';
import type { Stationswereld, Stationswinkel } from '../../station/typen';
import type { Afval } from '../../wereld/afval/afval';
import type { Bedienbaar, Plaats } from '../../wereld/typen';
import { IK } from '../bouwWinkel';
import type { Winkelsoort } from '../indeling/typen';
import type { Wegennet } from '../mensen/wegzoeker';
import type { Winkelmens } from '../mensen/winkelmensen';
import { maakHandproducten, type Handproducten } from '../product/inHand';
import { maakKioskhuizen } from './kioskhuizen';
import { achterDeWanden, isBinnen } from './wanden';
import { maakAf, type Werk } from '../werk';
import { maakAanloop } from './aanloop';
import { maakBemensing } from './bemensing';
import { maakBouwploeg } from './bouwploeg';
import { maakHand, type Hand, type Handkeuze } from './hand';
import { alsKoopplek, klanthand, onthoudTas, spelerhand, type Koopplek } from './handen';
import { maakMensenbeeld, type Mensenbeeld } from './mensenbeeld';
import { maakZaak, type Winkelnieuws, type Zaak } from './zaak';

/** Kleiner past er niets werkends in; anders zou de inrichting door de wanden steken. */
const KLEINST = { breed: 3, diep: 3, hoog: 2.4 };
const KLEINER: Partial<Record<Winkelsoort, typeof KLEINST>> = {
  snacks: { breed: 1, diep: 0.8, hoog: 2.2 }, perronkiosk: { breed: 2.7, diep: 3, hoog: 2.5 },
};

/** Geef dit als `eigenInrichting` aan `bouwStationswereld`: deze panden blijven leeg voor `richtWinkelsIn`. */
export function isWerkendeWinkel({ soort, pand }: Pick<Stationswinkel, 'soort' | 'pand'>): boolean {
  if (soort === null) return false;
  const minst = KLEINER[soort] ?? KLEINST;
  return pand.breed >= minst.breed && pand.diep >= minst.diep && pand.hoog >= minst.hoog;
}

interface Opzet extends Winkelnieuws {
  station: Pick<Stationswereld, 'winkels' | 'plekken' | 'vloeren' | 'poorten' | 'hindernissen'>;
  /** Dezelfde poortregels als voor de andere reizigers, zodat iedereen in één rij staat. Zonder opgave hebben klanten hun eigen rij. */
  poorten?: Poorten;
  /** Moet het station en de straat al kennen; de winkels komen er hier vanzelf bij. */
  navigatie: Wegennet;
  toeval: () => number;
  /** Waar de speler begint. */
  ik: Plaats;
  /** Dezelfde boekhouding als voor de rest van de wereld. */
  afval: Afval;
  /** Hoe druk het in de winkels is: 1 is gewoon, 0 is alleen personeel. */
  drukte?: number;
  /** Zonder opgave de eigen tas, die op dit toestel bewaard blijft. */
  tas?: Tas;
}

/** Dieper zie je alleen de perrons, en verder weg is een winkel een paar beeldpunten. */
const [DIEPST_Y, VERST_M] = [-6, 90];
/** Zo dichtbij kun je iets in een winkel gebruiken. */
const BIJ_M = 2;
/** Zo lang bouwen we hoogstens per beeld. */
const BOUW_MS = 3;

type Regels = Opzet & { tas: Tas; drukte: number; opeten: ReturnType<typeof maakOpeten>; waar: () => Plaats };

const eigenPoorten = ({ vloeren, poorten }: Opzet['station']) =>
  poorten && maakPoorten(vloeren, (poort, wie) => poorten.gaDoor(poort, wie), (poort, wie) => poorten.isDoor(poort, wie));

/** Alles wat gebouwd moet worden: eerst wat je in je hand kunt hebben, dan de winkels, dan de mensen. */
function maakBouw({ station, navigatie, toeval, drukte: vol, opeten, waar, poorten = eigenPoorten(station), ...rest }: Regels) {
  const panden = station.winkels.filter(isWerkendeWinkel);
  const zaken = new Map<string, Zaak>();
  let bewaard: Koopplek[] = [];
  const groep = new THREE.Group();
  const weghalen: (() => void)[] = [];
  const aanloop = maakAanloop(navigatie, toeval);
  const beeld: { los: Handproducten | null; hand: Hand | null; mensen: Mensenbeeld | null } = { los: null, hand: null, mensen: null };
  const bemensing = maakBemensing(panden, zaken, vol);
  const huizen = maakKioskhuizen(panden);
  if (huizen) {
    groep.add(huizen.groep);
    weghalen.push(navigatie.voegToe({ vloeren: [], hindernissen: huizen.hindernissen }), huizen.opruimen);
  }
  const ver = ({ pand: { plek } }: Stationswinkel) => Math.hypot(plek.x - waar().x, plek.z - waar().z);
  const dichtst = () => Math.min(...panden.map(ver));

  const draagt = (i: number): Handkeuze => {
    const [mens, zaak] = [bemensing.wie(i), bemensing.zaakVan(i)];
    return mens && zaak && beeld.los ? klanthand(beeld.los, zaak, mens.id) : null;
  };

  function* bouwHand(): Werk<void> {
    const los = yield* maakHandproducten();
    beeld.los = los;
    beeld.hand = maakHand(() => spelerhand(los, opeten, rest.tas, () => [...bewaard, ...[...zaken.values()].map(alsKoopplek)]));
  }
  function* bouwZaak(winkel: Stationswinkel): Werk<void> {
    const { drukte } = bemensing;
    const zaak = yield* maakZaak(winkel, { ...rest, navigatie, toeval, drukte, opeten, poorten, aanloop: () => aanloop.kies(waar()) });
    weghalen.push(navigatie.voegToe({ vloeren: zaak.vloeren, hindernissen: zaak.binnen.hindernissen }));
    yield* zaak.begin();
    zaken.set(winkel.id, zaak);
    groep.add(zaak.binnen.groep);
  }
  function* bouwMensen(): Werk<void> {
    beeld.mensen = yield* maakMensenbeeld({ ...bemensing, toeval, draagt });
    groep.add(beeld.mensen.groep);
  }
  const deur = station.plekken.find(({ id }) => id === panden[0]?.id);
  const ploeg = maakBouwploeg([
    { rang: 0, ver: () => 0, werk: bouwHand() },
    ...panden.map((winkel) => ({ rang: 1, ver: () => ver(winkel), werk: bouwZaak(winkel) })),
    { rang: 2, ver: dichtst, werk: bouwMensen() },
    ...(deur ? [{ rang: 3, ver: dichtst, werk: aanloop.zoek(station, deur) }] : []),
  ]);

  /** Winkels en mensen weg; wat je in je hand en je tas hebt blijft. */
  function ontruim() {
    ploeg.stop();
    // Vertrek je terwijl er nog gebouwd wordt, dan is er misschien nog geen hand.
    if (!beeld.hand) maakAf(bouwHand());
    bewaard = [...bewaard, ...onthoudTas([...zaken.values()])].slice(0, 1);
    weghalen.splice(0).forEach((weg) => weg());
    for (const deel of [...zaken.values(), beeld.mensen]) deel?.opruimen();
    zaken.clear();
    beeld.mensen = null;
    groep.removeFromParent();
  }
  return { panden, zaken, bemensing, huizen, groep, beeld, ploeg, ontruim };
}

/**
 * Zet alle winkels in een station die van binnen echt werken, met personeel, klanten en de echte openingstijden.
 * Ze worden tijdens `ververs` stukje bij beetje gebouwd, de dichtstbijzijnde eerst. Met `maakAf` is alles er meteen.
 */
export function richtWinkelsIn({ ik: begin, tas = maakEigenTas(), drukte = 1, ...opzet }: Opzet) {
  let ik = begin;
  const waar = () => ik;
  const opeten = maakOpeten({ tas, afval: opzet.afval, wie: IK, plek: waar });
  const { panden, zaken, bemensing, huizen, groep, beeld, ploeg, ontruim } = maakBouw({ ...opzet, ik, tas, drukte, opeten, waar });
  const lijst = () => [...zaken.values()];
  const geladen = new Set<Zaak>();

  return {
    /** Hoe ver het rolluik van elke perronkiosk dicht is, van 0 tot 1. */
    kioskluiken: () => [...(huizen?.dicht ?? [])],
    /** Hoort op nul te staan, naast `station.groep` en niet erin: die groep is gedraaid. */
    groep, tas,
    /** Van de winkels die er al staan. Ze zitten vanzelf ook in de navigatie. */
    vloeren: () => lijst().flatMap((zaak) => zaak.vloeren),
    /** Voor de camera; de navigatie heeft ze al. Ben je binnen, dan hoort alles achter de wanden erbij. */
    hindernissen: () => [
      ...lijst().flatMap(({ binnen }) => binnen.hindernissen), ...(huizen?.hindernissen ?? []),
      ...panden.filter(({ id, pand }) => zaken.has(id) && isBinnen(pand, ik)).flatMap(({ id, pand }) =>
        achterDeWanden(pand, [...opzet.station.hindernissen, ...zaken.get(id)!.binnen.hindernissen])),
    ],
    zitplekken: () => lijst().flatMap(({ binnen }) => binnen.zitplekken),
    /** Vraag je `plekken` op terwijl `gebouwd` nog onwaar is, dan wordt alles eerst in één keer afgebouwd. */
    winkels: panden.map(({ id, naam, open }) => ({
      id, naam, open,
      gebouwd: () => zaken.has(id),
      get plekken() {
        if (!zaken.has(id)) ploeg.maakAf();
        return zaken.get(id)!.binnen.plekken;
      },
    })),
    /** Wat je nu in de winkel om je heen kunt gebruiken. */
    bedienbaar: (): readonly Bedienbaar[] => lijst().find((zaak) => zaak.ver(ik) < BIJ_M)?.binnen.bedienbaar ?? [],
    /** Personeel en klanten die er nu zijn; ze worden hier al getekend. */
    mensen: (): readonly Winkelmens[] =>
      lijst().filter((zaak) => zaak.leeft() && zaak.zichtbaar()).flatMap((zaak) => zaak.mensen.filter(({ aanwezig }) => aanwezig)),
    /** Wie er in dit beeld een voet neerzette, voor het geluid van hun stappen. */
    stappers: (): readonly Winkelmens[] => beeld.mensen?.stappers ?? [],
    /** Eten en drinken uit je tas; kan overal. */
    tashandelingen: opeten.handelingen,
    /** Roep dit aan nadat je iets in een andere prullenbak hebt gegooid: dan komt het volgende uit je tas. */
    neemAfval: opeten.neemAfval,
    /** Wat je in je hand hebt; geef het elk beeld aan `personages.houd`. */
    inHand: () => beeld.hand?.ding() ?? null,
    /** `oog` is de camera, voor hoeveel detail mensen krijgen. */
    ververs(sec: number, plek: Plaats, { oog = plek, anderen = [] }: { oog?: Plaats; anderen?: readonly Omstander[] } = {}) {
      ik = plek;
      ploeg.werk(BOUW_MS);
      bemensing.kijk(oog);
      const omstanders = [{ plek: ik, vx: 0, vz: 0 }, ...anderen];
      for (const zaak of zaken.values()) {
        zaak.ververs(sec, ik, omstanders);
        const dichtbij = zaak.zichtbaar() && ik.y > DIEPST_Y && zaak.ver(ik) < VERST_M;
        zaak.binnen.groep.visible = dichtbij && bemensing.isInZicht(zaak.id);
        // Achter een muur blijven de plaatjes klaarliggen: om de hoek moet de winkel er meteen weer staan.
        if (!dichtbij && geladen.delete(zaak)) zaak.binnen.laatLos();
        if (dichtbij) geladen.add(zaak);
      }
      huizen?.ververs(sec, (id) => zaken.get(id)?.omhoog() ?? false);
      beeld.mensen?.ververs(sec, oog, ik);
      beeld.hand?.ververs(sec);
    },
    /** Bouwt alles nu meteen, bijvoorbeeld achter een laadscherm. Duurt al gauw een seconde. */
    maakAf: ploeg.maakAf,
    beweegt: () => ploeg.bezig() || lijst().some((zaak) => zaak.leeft()),
    /**
     * Je bent met de trein vertrokken: winkels, mensen en wat nog gebouwd moest worden gaan weg. Wat je in je hand en je tas hebt
     * blijft, en eten en weggooien werken door. Roep `ververs` dan nog aan als je iets eet, zodat je ziet dat het kleiner wordt.
     */
    ontruim,
    opruimen() {
      ontruim();
      for (const deel of [beeld.hand, beeld.los]) deel?.opruimen();
    },
  };
}

export type Stationswinkels = ReturnType<typeof richtWinkelsIn>;
