import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GeladenTrein } from '../bouwTrein';
import { PERRON_HOOGTE, type Treinindeling } from '../loopvlakken';
import { leesZijkant, vindRuiten } from '../plan/lees';
import { maakPlan, omtrekVan } from '../plan/maakPlan';
import { soortVan } from '../plan/soorten';
import type { Scherm, Stoelplek } from '../plan/typen';
import { Romp } from '../treinGeometrie';
import { bakgrenzen, frontVan, PIXELS_PER_METER } from '../treinvorm';
import { bouwCabine, bouwCabinewanden, bouwSpiegel, maakCabine, type Cabine } from '../bediening/cabine';
import { LEEG, vindCoupeplekken, voegSamen } from '../bediening/coupe';
import { gladdeNeus } from '../kop/neus';
import { bouwVoorruiten } from '../kop/voorruit';
import { bouwStickers } from '../lak/stickers';
import { bouwAankleding } from './aankleding';
import { bouwBinnen, bouwLampen } from './binnen';
import { Bouwer } from './bouwer';
import { bouwDagkanten, bouwGlas } from './glas';
import { bouwBekleding, bouwHuid, bouwOnderstel, verdiep, vlakDak } from './huid';
import { bouwDeurlampen, bouwFrontlampen, bouwPerronlicht, bouwTreden } from './lichten';
import { binnenmateriaal, maakDeel, type Buiging } from './materialen';
import { bouwPosters } from './posters';
import { bouwSchermen, maakSchermbeeld } from './schermen';
import { maakHuidtexturen, type Textuurvak } from './texturen';

type Geladen = GeladenTrein['rompen'][number];

/** Leest de tekening en maakt daar vorm en indeling van. */
function lees({ beeld, pixels, vorm: omlijnd, rijtuigen }: Geladen) {
  const soort = soortVan(beeld);
  const lengte = omlijnd.breedte / PIXELS_PER_METER;
  const vorm = soort.dubbeldek ? omlijnd : vlakDak(omlijnd, soort.cabine, lengte - soort.cabine);
  const grenzen = bakgrenzen(beeld, rijtuigen);
  const zijkant = leesZijkant(vindRuiten(pixels), vorm.breedte, vorm.hoogte, soort);
  const plan = maakPlan({ romp: new Romp(vorm, grenzen), beeld, soort, zijkant });
  const diep = gladdeNeus(verdiep(vorm, plan));
  const romp = new Romp(diep, grenzen);
  return { plan, vorm: diep, romp, omtrek: omtrekVan(romp), front: frontVan(beeld), pixels };
}

type Gelezen = ReturnType<typeof lees>;

/** Waar een treindeel in de hele trein begint, in meters en in deuren. */
interface Deelplek {
  begin: number;
  eersteDeur: number;
}

type Huiddeel = Gelezen & { plekken: Deelplek[] };

/** Buitenkant, stickers, bekleding en wielen van de hele trein: vier tekenopdrachten, hoeveel soorten er ook gekoppeld zijn. */
function bouwHuiddelen(delen: readonly Huiddeel[], buiging: Buiging): THREE.Mesh[] {
  const { lak, masker, onderstel, vakken, stickers, tekens } = maakHuidtexturen(delen);
  const samen = (bouw: (deel: Huiddeel) => THREE.BufferGeometry) =>
    mergeGeometries(delen.map((deel, i) => herhaal(inVak(bouw(deel), vakken[i]!), deel.plekken)));
  const verf = new THREE.MeshStandardMaterial({
    map: lak.verte, roughnessMap: masker, metalness: 0, envMapIntensity: 0.7, side: THREE.DoubleSide,
  });
  const wielen = new THREE.MeshStandardMaterial({ map: onderstel.verte, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide });
  const huid = samen(({ romp, vorm, plan }) => bouwHuid(romp, vorm, plan));
  const wand = samen(({ vorm, romp, omtrek, plan }) => bouwBekleding(vorm, romp, omtrek, plan));
  const geplakt = new Bouwer();
  delen.forEach(({ romp, vorm, plan, plekken }, i) => plekken.forEach((plek) => {
    Object.assign(geplakt, plek);
    bouwStickers(geplakt, romp, plan, tekens[i]!, vorm.hoogte);
  }));
  geplakt.begin = 0;
  const folie = new THREE.MeshStandardMaterial({
    map: stickers, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.55, envMapIntensity: 0.7, side: THREE.DoubleSide,
  });
  const plakwerk = maakDeel(geplakt.maak(), folie, buiging, { deuren: true });
  plakwerk.renderOrder = 1;
  return [
    plakwerk,
    maakDeel(huid, verf, buiging, { masker, deuren: true, schaduw: true, lak: lak.randen }),
    maakDeel(wand, binnenmateriaal(0.7), buiging, { masker, eigenKleur: true, wand: true }),
    maakDeel(samen(({ vorm, romp, plan }) => bouwOnderstel(vorm, romp, plan)), wielen, buiging, { schaduw: true, los: onderstel.randen }),
  ];
}

/** Verschuift de tekening op een vorm naar zijn eigen vak in de gedeelde textuur. */
function inVak(vorm: THREE.BufferGeometry, { breed, hoog, onder }: Textuurvak): THREE.BufferGeometry {
  const uv = vorm.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * breed, onder + uv.getY(i) * hoog);
  return vorm;
}

/** Zet dezelfde vorm op meer plekken in de trein; elke deur krijgt daar zijn eigen nummer. */
function herhaal(vorm: THREE.BufferGeometry, plekken: Deelplek[]): THREE.BufferGeometry {
  const uit = new THREE.BufferGeometry();
  const aantal = vorm.getAttribute('position').count;
  for (const [naam, bron] of Object.entries(vorm.attributes)) {
    const waarden = new Float32Array(bron.array.length * plekken.length);
    plekken.forEach(({ begin, eersteDeur }, i) => {
      waarden.set(bron.array as Float32Array, i * bron.array.length);
      if (naam === 'position') for (let p = 0; p < aantal; p++) waarden[i * bron.array.length + p * 3]! += begin;
      if (naam === 'beweeg') {
        for (let p = i * bron.array.length + 2; p < (i + 1) * bron.array.length; p += 3) waarden[p]! += Math.sign(waarden[p]!) * eersteDeur;
      }
    });
    uit.setAttribute(naam, new THREE.BufferAttribute(waarden, bron.itemSize));
  }
  const index = vorm.getIndex()!.array;
  uit.setIndex(plekken.flatMap((_, i) => Array.from(index, (punt) => punt + i * aantal)));
  vorm.dispose();
  return uit;
}

type Bouwers = Record<'vast' | 'klein' | 'lampen' | 'deurlampen' | 'treden' | 'perronlicht' | 'glas' | 'beeldschermen', Bouwer>;

/** Zet alles wat verzameld is om in zo min mogelijk tekenopdrachten. */
function maakLosseDelen(bouwers: Bouwers, buiging: Buiging, huiddelen: Huiddeel[]) {
  const { vast, klein, lampen, deurlampen, treden, perronlicht, glas, beeldschermen } = bouwers;
  const beeld = maakSchermbeeld();
  const gloed = (kracht: number) => new THREE.MeshStandardMaterial({
    vertexColors: true, emissive: '#ffffff', emissiveIntensity: kracht, side: THREE.DoubleSide, userData: { gloed: kracht },
  });
  const ruit = new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, depthWrite: false, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.3, side: THREE.DoubleSide,
  });
  const schijnsel = new THREE.MeshStandardMaterial({
    vertexColors: true, color: '#000000', emissive: '#ffdca8', emissiveIntensity: 0.2, transparent: true, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, userData: { gloed: 1 },
  });
  const maak = (bouwer: Bouwer, materiaal: THREE.Material, opties: Parameters<typeof maakDeel>[3]) =>
    maakDeel(bouwer.maak(), materiaal, buiging, opties);
  const delen = {
    huid: bouwHuiddelen(huiddelen, buiging),
    vast: maak(vast, binnenmateriaal(), { eigenKleur: true, wand: true, aard: true }),
    klein: maak(klein, binnenmateriaal(0.45), { eigenKleur: true, aard: true, hout: true }),
    treden: maak(treden, binnenmateriaal(0.5), { eigenKleur: true, deuren: true }),
    lampen: maak(lampen, gloed(1.1), { eigenKleur: true, kop: true }),
    deurlampen: maak(deurlampen, new THREE.MeshBasicMaterial({ vertexColors: true }), { deuren: true }),
    perronlicht: maak(perronlicht, schijnsel, { deuren: true, vlek: true }),
    glas: maak(glas, ruit, { glas: true, deuren: true }),
    schermen: maak(beeldschermen, new THREE.MeshBasicMaterial({ map: beeld.textuur, side: THREE.DoubleSide }), {}),
  };
  delen.glas.renderOrder = 2;
  return { delen, zetScherm: beeld.teken };
}

/** Alle onderdelen van de trein, nog recht; het materiaal buigt ze langs het spoor. */
export function bouwDelen(trein: GeladenTrein, buiging: Buiging) {
  const gelezen = new Map<string, Huiddeel>();
  const [vast, klein, lampen, deurlampen, treden, perronlicht, glas, beeldschermen] =
    [new Bouwer(), new Bouwer(), new Bouwer(), new Bouwer(), new Bouwer(), new Bouwer(), new Bouwer(true), new Bouwer()] as const;
  const indeling: Treinindeling = { vloeren: [], deuren: [], stoelen: [], bakken: [] };
  const stoelen: Stoelplek[] = [];
  const schermen: Scherm[] = [];
  const cabines: Cabine[] = [];
  let coupe = LEEG;
  trein.rompen.forEach((romp, i) => {
    const deel = gelezen.get(romp.beeld) ?? { ...lees(romp), plekken: [] };
    gelezen.set(romp.beeld, deel);
    const { begin } = romp;
    const eersteDeur = indeling.deuren.length;
    deel.plekken.push({ begin, eersteDeur });
    for (const bouwer of [vast, klein, lampen, deurlampen, treden, perronlicht, glas, beeldschermen]) {
      Object.assign(bouwer, { begin, eersteDeur });
    }
    const { plan, omtrek, front } = deel;
    bouwBinnen(vast, deel.romp, omtrek, plan);
    bouwDagkanten(vast, deel.romp, omtrek, plan);
    bouwAankleding(klein, omtrek, plan);
    bouwPosters(beeldschermen, omtrek, plan);
    bouwLampen(lampen, plan);
    bouwFrontlampen(lampen, deel.romp, front, i === 0, i === trein.rompen.length - 1);
    bouwDeurlampen(deurlampen, deel.romp, plan);
    bouwTreden(treden, plan, PERRON_HOOGTE);
    bouwPerronlicht(perronlicht, plan, PERRON_HOOGTE);
    bouwGlas(glas, deel.romp, omtrek, plan);
    bouwVoorruiten(glas, vast, klein, deel.romp, front);
    const schuif = <T extends { langs: number }>(lijst: T[]) => lijst.map((ding) => ({ ...ding, langs: ding.langs + begin }));
    const stuk = <T extends { van: number; tot: number }>(lijst: T[]) =>
      lijst.map((ding) => ({ ...ding, van: ding.van + begin, tot: ding.tot + begin }));
    const eerder = cabines.length;
    indeling.vloeren.push(...stuk(plan.vloeren).map((vlak) =>
      (vlak.toilet === undefined ? vlak : { ...vlak, toilet: vlak.toilet + eerder })));
    indeling.deuren.push(...stuk(plan.deuren));
    indeling.bakken.push(...schuif(plan.prullenbakken));
    stoelen.push(...schuif(plan.stoelen));
    schermen.push(...schuif(plan.schermen));
    cabines.push(...plan.toiletten.map((wc) => maakCabine(wc, omtrek, begin)));
    const buitenkant = (langs: number, hoogte: number) => deel.romp.breedteOp(langs, hoogte);
    coupe = voegSamen(coupe, vindCoupeplekken(romp.beeld, plan, omtrek, buitenkant), begin, eersteDeur);
  });
  indeling.stoelen = stoelen;
  for (const bouwer of [vast, klein, glas, beeldschermen]) bouwer.begin = 0;
  for (const cabine of cabines) {
    bouwCabinewanden(vast, cabine);
    bouwCabine(klein, cabine);
    bouwSpiegel(glas, cabine);
  }
  bouwSchermen(beeldschermen, schermen);

  const bouwers = { vast, klein, lampen, deurlampen, treden, perronlicht, glas, beeldschermen };
  return { ...maakLosseDelen(bouwers, buiging, [...gelezen.values()]), indeling, cabines, coupe };
}
