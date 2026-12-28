import * as THREE from 'three';
import { metDeurkijk } from '../../materiaal/doorkijk';
import type { Identiteit } from '../identiteit';
import { maakLichtstand, metBinnenlicht, type Lichtstand } from './binnenlicht';
import { maakScherfstof } from './scherven';
import { maakVloerstof } from './vloerstof';
import { beton, contactschaduw, glastegels, latten, metselwerk, schoonloopmat, vloertegels, wandpanelen } from './patronen';

/** Terrazzo is lichtgrijs en gepolijst: de lampen glanzen erin. */
const GEPOLIJST = { slijtage: 0.45, ruw: 0.5, tint: new THREE.Color(0.68, 0.68, 0.67) };
const MAT = { slijtage: 0.6, tint: new THREE.Color(0.62, 0.615, 0.6) };

const standaard = (opties: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(opties);
/** Onze ruiten zijn platte vlakken: één keer tekenen is genoeg, de achterkant hoeft niet apart. */
const RUIT = { transparent: true, forceSinglePass: true, side: THREE.DoubleSide, depthWrite: false } as const;
/** Lichte of donkere natuursteen uit de gedeelde set, bijgekleurd tot de kleur uit de identiteit. */
function natuursteen({ halvloer, halplaten }: Identiteit, licht: Lichtstand) {
  const tint = new THREE.Color(halvloer);
  const donker = tint.g < 0.12;
  tint.multiplyScalar(1 / (donker ? 0.06 : 0.2));
  return maakVloerstof(donker ? 'natuursteenDonker' : 'natuursteen', licht, { tint, slijtage: 0.4, ruw: 0.8, gevels: true, ...halplaten });
}

function maakVloeren(identiteit: Identiteit, licht: Lichtstand) {
  const perron = identiteit.perronvloer === 'terrazzo' ? 'terrazzo' : 'perrontegel';
  const lijn = { slijtage: 0.7, bovenop: true, ...(identiteit.geleide && { tint: new THREE.Color(...identiteit.geleide) }) };
  return {
    // Iets donkerder dan de gedeelde set: onder al die lampen is van licht terrazzo anders niets te zien.
    perron: maakVloerstof(perron, licht, { spiegel: true, ...(perron === 'terrazzo' ? GEPOLIJST : MAT) }),
    /** Warm beige terrazzo, zoals op de tussenverdieping van Delft. */
    beige: maakVloerstof('terrazzo', licht, { slijtage: 0.35, ruw: 0.5, tint: new THREE.Color(0.74, 0.55, 0.37) }),
    /** Donkerder steen in de wachtzone. */
    accent: maakVloerstof(perron, licht, { spiegel: true, slijtage: 0.6, tint: new THREE.Color(0.2, 0.197, 0.19) }),
    hal: natuursteen(identiteit, licht),
    geleide: maakVloerstof('geleidelijn', licht, lijn),
    noppen: maakVloerstof('noppentegel', licht, lijn),
    /** Rood asfalt. */
    fietspad: maakVloerstof('fietspad', licht, { slijtage: 0.5 }),
    /** Grijze baan met kleine glazen tegeltjes. */
    glastegel: metBinnenlicht(standaard({ map: glastegels(), roughness: 0.35, vertexColors: true, side: THREE.DoubleSide }), licht),
    mat: metBinnenlicht(standaard({ map: schoonloopmat(), roughness: 0.95, vertexColors: true, side: THREE.DoubleSide }), licht),
  };
}

function maakWanden({ wand, accentwand }: Identiteit, licht: Lichtstand) {
  const met = (map: THREE.Texture, roughness: number, metalness = 0) =>
    metDeurkijk(metBinnenlicht(standaard({ map, roughness, metalness, vertexColors: true, side: THREE.DoubleSide }), licht));
  return {
    wand: met(wandpanelen(wand, 'rgba(0,0,0,0.55)', [2.4, 4.2]), 0.42),
    accentwand: accentwand === 'mozaiek' ? maakScherfstof(licht) : met(vloertegels(accentwand, 'rgba(80,78,72,0.5)', 0.3), 0.22),
    beton: met(beton('#8f8c86'), 0.9),
    metselwerk: met(metselwerk(), 0.9),
    hout: met(latten(['#a8794a', '#9b6d40', '#b1834f']), 0.6),
  };
}

/** Alle materialen van een station. Eén set per station, zodat tekenen weinig opdrachten kost. */
export function maakStationsmaterialen(identiteit: Identiteit) {
  const licht = maakLichtstand();
  const glas = metDeurkijk(metBinnenlicht(standaard({ color: '#cfe0e4', roughness: 0.06, opacity: 0.2, ...RUIT }), licht));
  const matglas = metDeurkijk(metBinnenlicht(standaard({ color: '#dfe9ea', roughness: 0.5, opacity: 0.62, ...RUIT }), licht));
  const groenglas = metDeurkijk(metBinnenlicht(standaard({ color: '#0d4a26', roughness: 0.08, opacity: 0.62, ...RUIT }), licht));
  const schaduw = new THREE.MeshBasicMaterial({
    map: contactschaduw(),
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const kleur = standaard({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 2.4, side: THREE.DoubleSide });
  return {
    licht,
    /** Donkere rand onder alles wat op de vloer staat; zonder die rand lijkt het te zweven. */
    schaduw,
    /** Eén materiaal voor alles met een effen kleur; ruwheid, metaal en gloed zitten in de hoekpunten. */
    lak: metDeurkijk(metBinnenlicht(kleur, licht, { lak: true })),
    glas,
    matglas,
    groenglas,
    ...maakVloeren(identiteit, licht),
    ...maakWanden(identiteit, licht),
  };
}

export type Stationsmaterialen = ReturnType<typeof maakStationsmaterialen>;
export type Vlaksoort = Exclude<keyof Stationsmaterialen, 'licht' | 'lak'>;
