import * as THREE from 'three';
import { maakVertrekbord } from '@/lib/3d/borden/vertrekbord';
import { bouwWerkers } from '@/lib/3d/mensen/werkers';
import { ruimHelemaalOp } from '@/lib/3d/omgeving/ruimOp';
import { luisterNaarTik } from '@/lib/3d/omgeving/tikken';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import type { Punt } from '@/lib/3d/spoor/spoorpad';
import { PERRON_Y } from '@/lib/3d/spoor/wereld';
import { laadTrein } from '@/lib/3d/trein/bouwTrein';
import { zetOpPad, type TreinOpPad } from '@/lib/3d/trein/zetOpPad';
import { zelfdeSpoor } from '@/lib/spoor';
import { ovService } from '@/services/ov/ovService';
import type { Plattegrond, Vertrek } from '@/services/ov/types';
import type { bouwScene } from './bouwScene';
import { maakPlekBijTrein } from './camerastanden';
import { zoekSpoor } from './treinplek';

const BORD_OPZIJ_M = 4.1;
/** Elke trein is een eigen model; meer dan dit kost een telefoon te veel. */
const MAX_TREINEN = 6;

interface Opzet {
  toneel: Toneel;
  beeld: ReturnType<typeof bouwScene>;
  plattegrond: Plattegrond;
  station: string;
  eigenSpoor: string | null;
  /** `binnenkijken` als de trein er echt staat en je kunt instappen. */
  bijKies: (vertrek: Vertrek, binnenkijken: boolean) => void;
}

/** Eerstvolgende vertrek per spoor; je eigen spoor heeft al een bord en een trein. */
export function perSpoor(vertrekken: readonly Vertrek[], eigenSpoor: string | null): Vertrek[] {
  const gezien = new Set<string>();
  return vertrekken.filter(({ spoor }) => {
    if (!spoor || gezien.has(spoor) || (eigenSpoor && zelfdeSpoor(eigenSpoor, spoor))) return false;
    gezien.add(spoor);
    return true;
  });
}

/** Wat reizigers op het perron moeten weten: de trein rijdt niet, of niet helemaal. */
const bordmelding = ({ vervalt, meldingen }: Vertrek) =>
  meldingen.find((melding) => melding.startsWith('Rijdt niet')) ?? (vervalt ? 'Rijdt niet' : undefined);

const sleutel = (vertrek: Vertrek) =>
  [vertrek.rit, vertrek.spoor, vertrek.verwacht, vertrek.opStation, vertrek.reden, bordmelding(vertrek)].join('|');

/** Het vertrekbord van een spoor, met monteurs erbij als NS werk of een storing meldt. */
function plaats(vertrek: Vertrek, { plattegrond, beeld }: Opzet): THREE.Group {
  const deel = new THREE.Group();
  deel.userData.vertrek = vertrek;
  const { begin, gevonden } = zoekSpoor(plattegrond, vertrek.spoor, beeld.station.treinsporen, beeld.naar);
  if (!gevonden) return deel;
  const plek = maakPlekBijTrein(begin, beeld.station.perrons);
  const { bestemming, via, naam, gepland, verwacht, spoor } = vertrek;
  const info = { spoor: spoor!, gepland, verwacht, bestemming, via, treinsoort: naam, melding: bordmelding(vertrek) };
  const bord = maakVertrekbord(info, 0.5);
  bord.zetTijd(Date.now());
  bord.groep.position.copy(plek(14, BORD_OPZIJ_M, 0));
  bord.groep.lookAt(plek(13, BORD_OPZIJ_M, 0));
  const lezer = plek(3, 3, 0);
  bord.groep.userData.lezer = [lezer.x, lezer.z];
  deel.add(bord.groep);
  if (vertrek.reden) deel.add(bouwWerkers(plek(6, 3.2, PERRON_Y), Math.atan2(begin.dx, -begin.dz)));
  return deel;
}

/** Vertrekborden op alle sporen, met de treinen die er volgens NS nu staan. Tik erop voor meer. */
export function maakVerkeer(opzet: Opzet) {
  const { toneel, beeld, plattegrond, station, eigenSpoor, bijKies } = opzet;
  const groep = new THREE.Group();
  beeld.station.groep.add(groep);
  const geplaatst = new Map<string, THREE.Group>();
  let gestopt = false;

  async function zetTrein(vertrek: Vertrek, deel: THREE.Group) {
    const { pad } = zoekSpoor(plattegrond, vertrek.spoor, beeld.station.treinsporen, beeld.naar);
    const samenstelling = pad && (await ovService.treinOpPerron(vertrek.rit, station, vertrek.gepland).catch(() => null));
    const trein = samenstelling && (await laadTrein(samenstelling).catch(() => null));
    if (!trein || gestopt || !deel.parent) return;
    const doel = vertrek.richting && beeld.naar([vertrek.richting.lat, vertrek.richting.lng]);
    const opPad = zetOpPad(trein, pad, doel);
    deel.userData.trein = opPad;
    deel.add(opPad.groep);
    toneel.vraagBeeld();
  }

  const stopLuisteren = luisterNaarTik(toneel, groep, (geraakt) => {
    let deel: THREE.Object3D | null = geraakt;
    while (deel && !deel.userData.vertrek) deel = deel.parent;
    if (deel) bijKies(deel.userData.vertrek as Vertrek, Boolean(deel.userData.trein));
  });

  return {
    groep,
    treinVan({ rit }: Vertrek): TreinOpPad | null {
      const deel = groep.children.find(({ userData }) => (userData.vertrek as Vertrek).rit === rit);
      return (deel?.userData.trein as TreinOpPad | undefined) ?? null;
    },
    /** Naast de eerstvolgende trein, met het vertrekbord voor je. */
    begin(): { plek: Punt; bord: Punt } | null {
      const bord = groep.children.find(({ children }) => children.length > 0)?.children[0];
      return bord ? { plek: bord.userData.lezer as Punt, bord: [bord.position.x, bord.position.z] } : null;
    },
    zet(vertrekken: readonly Vertrek[]) {
      const nieuw = new Map(perSpoor(vertrekken, eigenSpoor).map((vertrek) => [sleutel(vertrek), vertrek]));
      for (const [naam, deel] of geplaatst) {
        if (nieuw.has(naam)) continue;
        ruimHelemaalOp(deel);
        geplaatst.delete(naam);
      }
      let treinen = [...geplaatst.values()].filter(({ userData }) => (userData.vertrek as Vertrek).opStation).length;
      for (const [naam, vertrek] of nieuw) {
        if (geplaatst.has(naam)) continue;
        const deel = plaats(vertrek, opzet);
        groep.add(deel);
        geplaatst.set(naam, deel);
        if (vertrek.opStation && treinen++ < MAX_TREINEN) void zetTrein(vertrek, deel);
      }
      toneel.vraagBeeld();
    },
    opruimen() {
      gestopt = true;
      geplaatst.forEach(ruimHelemaalOp);
      stopLuisteren();
    },
  };
}
