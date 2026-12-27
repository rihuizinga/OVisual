import * as THREE from 'three';
import { alleenGepland } from '@/lib/haltetijden';
import type { Coordinaat, Haltevertrek } from '@/services/ov/types';
import { metDoorkijk } from '../../materiaal/doorkijk';
import { voltooi } from '../../navigatie/werk';
import { maakLichtstand, metBinnenlicht } from '../../station/basis/binnenlicht';
import { bouwInrichting, type Plaatsing } from '../../station/basis/inrichting';
import type { Hindernis, Plaats, Vloer, Zitplek } from '../../wereld/typen';
import { maakBusstelsel, type Busstelsel } from '../stelsel';
import type { Halteplaats } from '../tram/halte';
import type { Busstationskaart } from './delft';
import { bushaltes, bushindernissen, busvloeren, buszitplekken, matenVan, type Bushalte, type Oversteekvraag } from './indeling';
import { maakBorden } from './maakBorden';
import type { Nogvraag } from './tekenBorden';
import { HALTEMEUBELS } from './meubels';

/** Verder weg zie je van een paaltje of abri niets meer. */
const ZICHT_M = 260;
/** Komt er zo lang niets nieuws binnen, dan geloven we de minuten niet meer. */
const OUD_MS = 3 * 60_000;
/** Ook overdag brandt er iets van licht in een scherm; in de abri gaat de lamp met de straatlantaarns mee. */
const LAMP_AAN = 2.4;

export interface Busstation {
  groep: THREE.Group;
  stelsel: Busstelsel;
  haltes: readonly Bushalte[];
  vloeren: Vloer[];
  hindernissen: Hindernis[];
  zitplekken: Zitplek[];
  zetVertrekken: (nieuw: readonly Haltevertrek[] | null) => void;
  /** 0 is dag, 1 is nacht. */
  zetLampen: (sterkte: number) => void;
  /** `nogNietWeg` zegt van een rit of hij er in de wereld nog staat of nog komt. */
  ververs: (ik: Plaats, nu: number, nogNietWeg: Nogvraag) => void;
  opruimen: () => void;
}

function plaatsingen({ perrons, tram }: Busstationskaart, { naar, hoek }: Busstelsel): Plaatsing[] {
  return perrons.flatMap((perron) => {
    const [{ langs, rand }, { abri, paal, scherm }] = [perron, matenVan({ tram }, perron)];
    const zet = (naam: string, plek: { langs: number; opzij: number }): Plaatsing => {
      const [x, z] = naar(langs + plek.langs, rand + plek.opzij);
      return { naam, x, y: 0, z, hoek: hoek - Math.PI / 2 };
    };
    return [...(abri ? [zet('abri', abri)] : []), zet('haltepaal', paal), zet('schermpaal', scherm)];
  });
}

/** Het busstation met de tramhalte: abri's, haltepalen en schermen op de echte perrons. Bakken en lantaarns staan al bij de straat. */
export function bouwBusstation(
  kaart: Busstationskaart, station: Coordinaat, vrij?: Oversteekvraag, trams: readonly Halteplaats[] = [],
): Busstation {
  const stelsel = maakBusstelsel(kaart.midden, kaart.vooruit, station);
  const delen: readonly Halteplaats[] = [{ kaart, stelsel }, ...trams];
  const overal = <T>(maak: (kaart: Busstationskaart, stelsel: Busstelsel) => readonly T[]) =>
    delen.flatMap((deel) => maak(deel.kaart, deel.stelsel));
  const stand = maakLichtstand();
  const lak = metDoorkijk(metBinnenlicht(
    new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide }),
    stand, { lak: true },
  ));
  const glas = new THREE.MeshStandardMaterial({
    color: '#cfe0e4', roughness: 0.06, transparent: true, opacity: 0.2, forceSinglePass: true, side: THREE.DoubleSide, depthWrite: false,
  });
  const meubels = voltooi(bouwInrichting(HALTEMEUBELS, overal(plaatsingen), lak, glas));
  const borden = maakBorden(delen);
  const groep = new THREE.Group().add(meubels.groep, borden.beeld);
  const [mx, mz] = stelsel.naar(0, kaart.perrons[0]!.rand);
  let vertrekken: readonly Haltevertrek[] | null = null;
  let sinds: number | null = null;
  return {
    groep, stelsel,
    haltes: overal(bushaltes),
    vloeren: overal((een, plek) => busvloeren(een, plek, vrij)),
    hindernissen: overal(bushindernissen),
    zitplekken: overal(buszitplekken),
    zetVertrekken: (nieuw) => void ([vertrekken, sinds] = [nieuw, null]),
    zetLampen: (sterkte) => void (lak.emissiveIntensity = sterkte * LAMP_AAN),
    ververs(ik, nu, nogNietWeg) {
      groep.visible = Math.hypot(ik.x - mx, ik.z - mz) < ZICHT_M && ik.y > -4;
      if (!groep.visible) return;
      meubels.ververs(ik);
      if (nu - (sinds ??= nu) > OUD_MS) vertrekken &&= alleenGepland(vertrekken, nu);
      borden.toon(vertrekken, nu, nogNietWeg);
    },
    opruimen() {
      meubels.groep.traverse((deel) => deel instanceof THREE.BatchedMesh && deel.dispose());
      borden.opruimen();
      lak.dispose();
      glas.dispose();
      groep.removeFromParent();
    },
  };
}
