import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Bak } from '../../wereld/afval/afval';
import { ZITHOOGTE_M, type Bedienbaar, type Hindernis, type Plaats, type Vloer, type Zitplek } from '../../wereld/typen';
import type { Luisteraar, Stationsgebeurtenis, Geluidsbron, Lift, Stationsperron, Stationsplek, Stationswinkel } from '../typen';
import { bouwInrichting, type Inrichting, type Meubel, type Plaatsing } from './inrichting';
import type { Stationsmaterialen, Vlaksoort } from './materialen';
import { Oppervlak } from './oppervlak';
import type { Stelsel } from './stelsel';
import { maakGelaagd, type Gelaagd } from '../zicht/gelaagd';
import { voegSamen, type Vorm } from './vormen';
import type { Poortplan } from '../poortjes/rij';
import type { Bordenvel } from './bordenvel';

export type Laag = 'boven' | 'onder';

/** Iets dat zelf beweegt of zich ververst. `ik` staat in het stelsel van het station. */
export interface Beweger {
  laag: Laag;
  groep?: THREE.Object3D;
  /** Gaat ook door als deze laag niet te zien is, zoals een lift met reizigers erin. */
  altijd?: boolean;
  /** Klein ding diep in het gebouw: van buiten hoeven we het niet te tekenen als je hier verder vandaan bent. */
  vanBuiten?: number;
  /** Eenvoudige versie die er dan voor in de plaats komt, tot deze afstand. */
  ver?: { groep: THREE.Object3D; tot: number };
  ververs: (sec: number, ik: { x: number; y: number; z: number }) => void;
}

const INSPRING_M = 0.02;
/** Zo ver loopt de schaduw onder een groot meubel door; onder iets smals is hij kleiner. */
const SCHADUWRAND_M = 0.22;

/** Een vloer geeft geen schaduw die iemand ziet; alles wat erboven uitsteekt wel. */
const steektUit = (vorm: Vorm) => {
  vorm.computeBoundingBox();
  return vorm.boundingBox!.max.y > 0.3;
};

/** Verzamelt alles van een station in het eigen stelsel en maakt er zo min mogelijk losse vormen van. */
export class Bouwplaats {
  laag: Laag = 'boven';
  readonly vloeren: Vloer[] = [];
  readonly hindernissen: Hindernis[] = [];
  readonly zitplekken: Zitplek[] = [];
  readonly plekken: Stationsplek[] = [];
  readonly geluidsbronnen: Geluidsbron[] = [];
  readonly liften: Lift[] = [];
  readonly perrons: Stationsperron[] = [];
  readonly winkels: Stationswinkel[] = [];
  readonly bedienbaar: Bedienbaar[] = [];
  readonly bakken: Bak[] = [];
  readonly poorten: Poortplan[] = [];
  /** Moet je eerst inchecken voor een poortje opengaat? */
  poortjesDicht = false;
  readonly bewegers: Beweger[] = [];
  readonly gaten: Punt[][] = [];
  readonly plaatsingen: Record<Laag, Plaatsing[]> = { boven: [], onder: [] };
  readonly luisteraars = new Set<Luisteraar>();
  readonly stelsel: Stelsel;
  readonly materialen: Stationsmaterialen;
  readonly catalogus: Record<string, Meubel>;
  readonly borden: Bordenvel;
  private readonly losseDelen: { laag: Laag; deel: THREE.Object3D }[] = [];
  private readonly vlakken = new Map<string, Oppervlak>();
  private readonly lakwerk: Record<Laag, Vorm[]> = { boven: [], onder: [] };

  constructor(stelsel: Stelsel, materialen: Stationsmaterialen, catalogus: Record<string, Meubel>, borden: Bordenvel) {
    this.stelsel = stelsel;
    this.materialen = materialen;
    this.catalogus = catalogus;
    this.borden = borden;
  }

  /** Het verzamelvlak voor een materiaal in de huidige laag. */
  vlak(soort: Vlaksoort): Oppervlak {
    const sleutel = `${this.laag} ${soort}`;
    let vlak = this.vlakken.get(sleutel);
    if (!vlak) this.vlakken.set(sleutel, (vlak = new Oppervlak()));
    return vlak;
  }

  /** Voegt een kant-en-klaar deel toe, met een eigen materiaal. */
  los(deel: THREE.Object3D) {
    this.losseDelen.push({ laag: this.laag, deel });
  }

  lak(...vormen: Vorm[]) {
    this.lakwerk[this.laag].push(...vormen);
  }

  /** Wat `bouw` lakt, wordt een eigen deel dat je alleen ziet als `zicht` dat zegt, zoals vanaf dezelfde verdieping. */
  apart(zicht: (ik: { x: number; y: number; z: number }) => boolean, bouw: () => void, vangtSchaduw = false) {
    const { laag } = this;
    const rest = this.lakwerk[laag];
    const eigen: Vorm[] = (this.lakwerk[laag] = []);
    bouw();
    this.lakwerk[laag] = rest;
    const deel = new THREE.Mesh(voegSamen(eigen), this.materialen.lak);
    deel.receiveShadow = vangtSchaduw;
    const groep = new THREE.Group().add(deel);
    this.bewegers.push({ laag, groep, ververs: (_, ik) => void (groep.visible = zicht(ik)) });
  }

  /** Zet een meubel neer, met de obstakels en zitplaatsen die erbij horen. De hoek is in graden. */
  plaats(naam: string, v: number, y: number, u: number, graden = 0) {
    const meubel = this.catalogus[naam];
    if (!meubel) throw new Error(`Onbekend onderdeel: ${naam}`);
    const hoek = THREE.MathUtils.degToRad(graden);
    this.plaatsingen[this.laag].push({ naam, x: v, y, z: u, hoek });
    const [voor, opzij]: [Punt, Punt] = [
      [Math.sin(hoek), -Math.cos(hoek)],
      [-Math.cos(hoek), -Math.sin(hoek)],
    ];
    const punt = (x: number, z: number): Punt => [v + opzij[0] * x + voor[0] * z, u + opzij[1] * x + voor[1] * z];
    if (meubel.voet) {
      const [b, d] = [meubel.voet[0] / 2, meubel.voet[1] / 2];
      this.hindernis([punt(-b, -d), punt(b, -d), punt(b, d), punt(-b, d)], y, y + meubel.hoogte);
      const rand = Math.min(SCHADUWRAND_M, 0.08 + 0.25 * Math.min(b, d));
      const [bs, ds] = [b + rand, d + rand];
      this.contact([punt(-bs, -ds), punt(bs, -ds), punt(bs, ds), punt(-bs, ds)], y);
    }
    for (const zitje of meubel.zitjes ?? []) {
      const [x, z] = this.stelsel.naarWereld(...punt(zitje.x, zitje.z));
      const id = `zit-${this.zitplekken.length}`;
      this.zitplekken.push({ id, x, y: y + zitje.y - ZITHOOGTE_M, z, hoek: this.stelsel.hoek(hoek) });
    }
  }

  /** Zachte schaduw op de vloer onder iets dat er staat. */
  contact(hoeken: readonly [Punt, Punt, Punt, Punt], y: number) {
    // In de hal ligt de steen een paar centimeter boven de rekenhoogte.
    const hoog = y + (this.laag === 'boven' ? 0.034 : 0.009);
    const plek = ([v, u]: Punt) => [v, hoog, u] as const;
    const [a, b, c, d] = hoeken;
    this.vlak('schaduw').vierhoek(
      [plek(a), plek(b), plek(c), plek(d)],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    );
  }

  hindernis(vlak: readonly Punt[], van: number, tot: number, glas = false) {
    const inWereld = vlak.map(([v, u]) => this.stelsel.naarWereld(v, u));
    this.hindernissen.push({ vlak: inWereld, van: van + INSPRING_M, tot, ...(glas && { glas }) });
  }

  vloer({ vlak, gaten, hoogte, trede, stroom, poort, ...rest }: Vloer) {
    const naar = (punten: readonly Punt[]) => punten.map(([v, u]) => this.stelsel.naarWereld(v, u));
    const nul = this.stelsel.naarWereld(0, 0);
    const draai = (richting: Punt): Punt => {
      const [x, z] = this.stelsel.naarWereld(...richting);
      return [x - nul[0], z - nul[1]];
    };
    this.vloeren.push({
      ...rest,
      vlak: naar(vlak),
      ...(gaten && { gaten: gaten.map(naar) }),
      ...(stroom && { stroom: draai(stroom) }),
      ...(poort && { poort: { ...poort, richting: draai(poort.richting) } }),
      hoogte: (x, z) => hoogte(...this.stelsel.naarLokaal([x, z])),
      ...(trede && { trede: (x: number, z: number) => trede(...this.stelsel.naarLokaal([x, z])) }),
    });
  }

  plek(plek: Omit<Stationsplek, 'x' | 'z' | 'hoek' | 'sporen'> & { v: number; u: number; graden: number; sporen?: readonly string[] }) {
    const { v, u, graden, sporen = [], ...rest } = plek;
    const [x, z] = this.stelsel.naarWereld(v, u);
    this.plekken.push({ ...rest, x, z, hoek: this.stelsel.hoek(THREE.MathUtils.degToRad(graden)), sporen });
  }

  /** Meldt wat er gebruikt wordt, zodat het geluid op de goede plek klinkt. */
  meld(wat: Stationsgebeurtenis, plek: Plaats, sec?: number) {
    for (const luister of this.luisteraars) luister(wat, plek, sec);
  }

  geluid(soort: Geluidsbron['soort'], v: number, y: number, u: number, bereik: number, tempo?: () => number) {
    const [x, z] = this.stelsel.naarWereld(v, u);
    this.geluidsbronnen.push({ soort, x, y, z, bereik, ...(tempo && { tempo }) });
  }

  /** Maakt van alles wat verzameld is één groep per laag. Wat onder `diepGrens` staat, kan apart uit beeld. */
  * bouw(diepGrens = -Infinity) {
    const lagen = { boven: new THREE.Group(), onder: new THREE.Group() };
    const gelaagd: Gelaagd[] = [];
    for (const soort of new Set([...this.vlakken.keys()].map((sleutel) => sleutel.split(' ')[1] as Vlaksoort))) {
      const van = (laag: Laag) => [this.vlakken.get(`${laag} ${soort}`)].flatMap((vlak) => (vlak && !vlak.leeg ? [vlak.bouw()] : []));
      const vormen = { boven: van('boven'), onder: van('onder') };
      if (vormen.boven.length + vormen.onder.length === 0) continue;
      const deel = yield* maakGelaagd(vormen, this.materialen[soort], diepGrens);
      const glas = soort.endsWith('glas');
      deel.mesh.receiveShadow = true;
      deel.mesh.castShadow = !glas && vormen.boven.some(steektUit);
      if (glas) deel.mesh.renderOrder = 3;
      if (soort === 'schaduw') [deel.mesh.castShadow, deel.mesh.receiveShadow, deel.mesh.renderOrder] = [false, false, 1];
      gelaagd.push(deel);
      yield;
    }
    if (this.lakwerk.boven.length + this.lakwerk.onder.length > 0) {
      const lak = yield* maakGelaagd(this.lakwerk, this.materialen.lak, diepGrens);
      [lak.mesh.receiveShadow, lak.mesh.castShadow] = [true, this.lakwerk.boven.length > 0];
      gelaagd.push(lak);
    }
    gelaagd.push(...(yield* this.borden.bouw(diepGrens)));
    const ververs: Inrichting['ververs'][] = [];
    for (const laag of ['boven', 'onder'] as const) {
      yield;
      const { lak, glas } = this.materialen;
      const inrichting = yield* bouwInrichting(this.catalogus, this.plaatsingen[laag], lak, glas, diepGrens);
      // Onder de grond komt geen zon, dus ook geen schaduw.
      if (laag === 'onder') inrichting.groep.traverse((deel) => (deel.castShadow = false));
      lagen[laag].add(inrichting.groep);
      ververs.push(inrichting.ververs);
    }
    // Een beweger zonder eigen vorm, zoals een lift die elders getekend is, heeft niets om toe te voegen.
    for (const { laag, groep, ver } of this.bewegers) for (const deel of [groep, ver?.groep]) if (deel) lagen[laag].add(deel);
    for (const { laag, deel } of this.losseDelen) {
      deel.userData.vast = true;
      lagen[laag].add(deel);
    }
    // Alles staat nu in één vorm; de losse stukken waren samen nog eens zo groot.
    this.vlakken.clear();
    [this.lakwerk.boven, this.lakwerk.onder] = [[], []];
    return { lagen: { ...lagen, gelaagd }, ververs };
  }
}
