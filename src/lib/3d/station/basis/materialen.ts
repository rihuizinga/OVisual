import * as THREE from 'three';
import type { Materialen } from '../../spoor/materialen';
import type { Identiteit } from '../identiteit';
import { maakLichtstand, metBinnenlicht, type Lichtstand } from './binnenlicht';
import { maakVloerstof } from './vloerstof';
import { beton, contactschaduw, latten, scherven, schoonloopmat, vloertegels, wandpanelen } from './patronen';

const standaard = (opties: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(opties);
/** Lichte of donkere natuursteen uit de gedeelde set, bijgekleurd tot de kleur uit de identiteit. */
function natuursteen(halvloer: string, licht: Lichtstand) {
  const tint = new THREE.Color(halvloer);
  const donker = tint.g < 0.12;
  tint.multiplyScalar(1 / (donker ? 0.06 : 0.2));
  return maakVloerstof(donker ? 'natuursteenDonker' : 'natuursteen', licht, { tint, slijtage: 0.4, ruw: 0.8 });
}

function maakVloeren({ perronvloer, halvloer }: Identiteit, licht: Lichtstand) {
  const perron = perronvloer === 'terrazzo' ? 'terrazzo' : 'perrontegel';
  return {
    // Iets donkerder dan de gedeelde set: onder al die lampen is van licht terrazzo anders niets te zien.
    perron: maakVloerstof(perron, licht, { spiegel: true, slijtage: 0.6, tint: new THREE.Color(0.62, 0.615, 0.6) }),
    /** Donkerder steen in de wachtzone. */
    accent: maakVloerstof(perron, licht, { spiegel: true, slijtage: 0.6, tint: new THREE.Color(0.2, 0.197, 0.19) }),
    hal: natuursteen(halvloer, licht),
    geleide: maakVloerstof('geleidelijn', licht, { slijtage: 0.7, bovenop: true }),
    noppen: maakVloerstof('noppentegel', licht, { slijtage: 0.7, bovenop: true }),
    mat: metBinnenlicht(standaard({ map: schoonloopmat(), roughness: 0.95, vertexColors: true, side: THREE.DoubleSide }), licht),
  };
}

function maakWanden({ wand, accentwand }: Identiteit, licht: Lichtstand) {
  const met = (map: THREE.Texture, roughness: number, metalness = 0) =>
    metBinnenlicht(standaard({ map, roughness, metalness, vertexColors: true, side: THREE.DoubleSide }), licht);
  return {
    wand: met(wandpanelen(wand, 'rgba(0,0,0,0.55)', [2.4, 4.2]), 0.42),
    accentwand: met(
      accentwand === 'delftsblauw'
        ? scherven(['#1d3f8f', '#2c57b0', '#4f7fcf', '#8fb0e2', '#dfe6ee', '#f1f1ec', '#f4f2ea', '#c4d3ea'], '#c9ccd2')
        : vloertegels(accentwand, 'rgba(80,78,72,0.5)', 0.3),
      0.22,
    ),
    beton: met(beton('#8f8c86'), 0.9),
    hout: met(latten(['#a8794a', '#9b6d40', '#b1834f']), 0.6),
  };
}

/** Alle materialen van een station. Eén set per station, zodat tekenen weinig opdrachten kost. */
export function maakStationsmaterialen(identiteit: Identiteit) {
  const licht = maakLichtstand();
  const glas = metBinnenlicht(
    standaard({ color: '#cfe0e4', roughness: 0.06, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
    licht,
  );
  const matglas = metBinnenlicht(
    standaard({ color: '#dfe9ea', roughness: 0.5, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }),
    licht,
  );
  const schaduw = new THREE.MeshBasicMaterial({
    map: contactschaduw(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  return {
    licht,
    /** Donkere rand onder alles wat op de vloer staat; zonder die rand lijkt het te zweven. */
    schaduw,
    /** Eén materiaal voor alles met een effen kleur; ruwheid, metaal en gloed zitten in de hoekpunten. */
    lak: metBinnenlicht(standaard({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 2.4, side: THREE.DoubleSide }), licht, {
      lak: true,
    }),
    glas,
    matglas,
    ...maakVloeren(identiteit, licht),
    ...maakWanden(identiteit, licht),
  };
}

/** Rails, bielzen en grind die onder lampen liggen in plaats van onder de hemel. */
export function spoorBinnen(spoorstof: Materialen, licht: Lichtstand): Materialen {
  const { grind, biels, rail } = spoorstof;
  const warm = grind.clone();
  warm.color.set('#ffe9cc');
  return {
    ...spoorstof,
    grind: metBinnenlicht(warm, licht),
    biels: metBinnenlicht(biels.clone(), licht),
    rail: metBinnenlicht(rail.clone(), licht),
  };
}

export type Stationsmaterialen = ReturnType<typeof maakStationsmaterialen>;
export type Vlaksoort = Exclude<keyof Stationsmaterialen, 'licht' | 'lak'>;
