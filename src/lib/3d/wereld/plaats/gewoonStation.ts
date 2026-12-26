import * as THREE from 'three';
import type { Plattegrond } from '@/services/ov/types';
import { zelfdeSpoor } from '../../../spoor';
import { vloerenVanPlattegrond } from '../../navigatie';
import { ruimOp } from '../../omgeving/ruimOp';
import { maakMaterialen } from '../../spoor/materialen';
import { dichtstOpLijn, type Punt } from '../../spoor/spoorpad';
import { ligtIn, maakProjectie } from '../../spoor/wereld';
import { bouwOnderstation } from '../../station/bouwOnderstation';
import { bouwStation } from '../../station/bouwStation';
import { isOndergronds } from '../../station/lagen';
import { lengteas } from '../../station/vorm';
import type { Stationsperron, Stationsplek, Stationswereld } from '../../station/typen';
import type { Vloer } from '../typen';
import { tekenVloeren } from './vloerbeeld';

const BIJ_SPOOR_M = 6;

/** Welke sporen langs welk perron liggen, uit de stopplekken op de kaart. */
function sporenBij(vlak: readonly Punt[], stopplekken: { nummer: string; plek: Punt }[]): string[] {
  const rand = [...vlak, vlak[0]!];
  const bij = stopplekken.filter(({ plek }) => ligtIn(plek, vlak) || dichtstOpLijn(rand, plek).afstand < BIJ_SPOOR_M);
  return bij.map(({ nummer }) => nummer).filter((nummer, i, alle) => alle.findIndex((ander) => zelfdeSpoor(ander, nummer)) === i);
}

function maakPlekken(perrons: readonly Stationsperron[], vloeren: readonly Vloer[]): Stationsplek[] {
  const wachtplekken = perrons.map(({ id, sporen, vlak, y }): Stationsplek => {
    const { midden: [x, z], richting } = lengteas(vlak);
    return { id: `wacht-${id}`, soort: 'wachtplek', sporen, vloer: id, x, y, z, hoek: Math.atan2(richting[1], -richting[0]) };
  });
  const straat = vloeren.find(({ soort }) => soort === 'straat');
  if (!straat) return wachtplekken;
  const { midden: [x, z] } = lengteas(straat.vlak);
  return [...wachtplekken, { id: 'ingang', soort: 'ingang', sporen: [], vloer: straat.id, x, y: straat.hoogte(x, z), z, hoek: 0 }];
}

/**
 * Een station waarvan nog geen uitgewerkte versie is: perrons, sporen, trappen en gangen van de kaart, zonder hal.
 * Je ziet precies de vloeren waar je op kunt lopen.
 */
export function bouwGewoonStation(plattegrond: Plattegrond): Stationswereld {
  const naar = maakProjectie(plattegrond.station);
  const materialen = maakMaterialen();
  const { vloeren, basis, trappen } = vloerenVanPlattegrond(plattegrond, naar);
  const onder = isOndergronds(plattegrond);
  const straat = bouwStation(plattegrond, naar, [], materialen);
  const laag = onder ? bouwOnderstation(plattegrond, naar, [], materialen) : straat;
  laag.groep.position.y = basis;
  const lopend = vloeren.filter(({ soort }) => soort !== 'perron');
  const groep = new THREE.Group().add(laag.groep, tekenVloeren(lopend, materialen.perron[0]!));
  if (onder) groep.add(straat.groep);
  // Trappen komen nu uit de vloeren zelf; de oude tekening past daar niet altijd bij.
  if (trappen.length > 0) laag.trappen.visible = false;

  const stopplekken = plattegrond.nummers.filter(({ soort }) => soort === 'trein')
    .map(({ nummer, plek }) => ({ nummer, plek: naar([plek.lat, plek.lng]) }));
  const perronvloeren = vloeren.filter(({ soort }) => soort === 'perron');
  const perrons = perronvloeren.map(({ id, vlak, hoogte }): Stationsperron => {
    return { id, vlak, y: hoogte(...vlak[0]!), sporen: sporenBij(vlak, stopplekken) };
  });
  return {
    groep, vloeren, basis, perrons,
    hindernissen: [],
    zitplekken: [],
    plekken: maakPlekken(perrons, vloeren),
    geluidsbronnen: [],
    liften: [],
    winkels: [],
    bedienbaar: [],
    bakken: [],
    gaten: basis < 0 ? [] : straat.gaten,
    vervangt: [],
    sporen: laag.treinsporen,
    openDeur: () => {},
    zetVertrekken: () => {},
    zetLampen: () => {},
    ververs: () => {},
    beweegt: () => false,
    opruimen: () => ruimOp(groep),
  };
}
