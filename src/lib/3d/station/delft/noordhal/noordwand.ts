import * as THREE from 'three';
import { laatTekeningLos } from '@/lib/3d/licht/zuinig';
import { BORDLETTER } from '../../../borden/tekenSpoorbord';
import { donerletters } from '../../../merken/losseLetters';
import type { Punt } from '../../../spoor/spoorpad';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { plak } from '../../basis/bordenvel';
import { Oppervlak } from '../../basis/oppervlak';
import { rechthoek } from '../../basis/stelsel';
import { tekenvel } from '../../basis/tekenvel';
import { alleen, doos, verf, type Verf } from '../../basis/vormen';
import { DONKERSTAAL, licht, STAAL, ZWART } from '../../onderdelen/verven';
import { MOZAIEK_Y, PLEISTER, WIT_Y } from '../halwand';
import { HAL_Y } from '../plan';
import { zetAutomaat } from './automaten';
import { DONERGANG, EILAND, HOEK_M, NOORDHAL, NOORDPANDEN } from './plan';

/**
 * De noordwand van de hal, van links naar rechts: mozaïek met een schuine rand, Kiosk, de tweede deur van The Döner Company met de naam
 * erboven, een nis met kaartautomaten, en een mozaïekpijler die naar boven breder wordt. Daarnaast loop je door langs het glas. De
 * volgorde en de vormen komen van foto's van de eigenaar, de maten zijn geschat.
 */
export const NOORDWAND = { u: NOORDHAL.zuid, west: NOORDHAL.oost + HOEK_M, oost: EILAND.oost } as const;
/** Midden, breedte en diepte. */
export const KIOSK = { v: 3.2, breed: 5.8, diep: 5.1 } as const;
export const NIS = { van: 8.9, tot: 12.7, diep: 0.62, hoog: 2.3, automaten: [9.5, 10.45, 11.4], kast: 12.25 } as const;
/** Zover staat de schuine rand onderaan terug: links van de Kiosk, en rechts bij de pijler. */
const [SCHUIN_LINKS, SCHUIN_RECHTS] = [0.8, 0.35];
const ACHTER_U = NOORDPANDEN.doner[1];
/** Vrije hoogte van de deur naar The Döner Company. */
export const DONERDEUR_Y = 2.6;
/** Zo ver staat de stoepstaander voor de wand. */
const STOEPBORD_M = 0.75;
/** Beeldpunten van het bordje, en hoe ver het op pootjes voor de wand hangt. */
const DONER_PX = [416, 180] as const;
const DONER_LOS_M = 0.3;
/** Bord aan de pijler rechts; van een foto van de eigenaar, plek en maat zijn geschat. */
export const VERTREKSTAAT = { v: 13.42, y: 0.95, breed: 0.9, hoog: 1.25 } as const;
const NISWIT: Verf = { kleur: '#e8ebec', ruw: 0.6 };

/** Stuk mozaïek waarvan de rechterrand schuin naar buiten loopt: onderaan smaller, met wit ernaast. */
function schuinMozaiek(plaats: Bouwplaats, van: number, tot: number, schuin: number) {
  const { u } = NOORDWAND;
  const wit = new Oppervlak();
  const [onder, hoog] = [tot - schuin, MOZAIEK_Y];
  const uv = ([v, y]: Punt): Punt => [tot - v, y];
  const hoeken: Punt[] = [[onder, HAL_Y], [van, HAL_Y], [van, hoog], [tot, hoog]];
  const [a, b, c, d] = hoeken.map(([v, y]) => [v, y, u] as const);
  const [ua, ub, uc, ud] = hoeken.map(uv);
  plaats.vlak('accentwand').vierhoek([a!, b!, c!, d!], [ua!, ub!, uc!, ud!], [0.78, 0.78, 1, 1]);
  wit.vierhoek([[tot, HAL_Y, u], [onder, HAL_Y, u], [tot, hoog, u], [tot, hoog, u]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  wit.wand([[tot, u], [van, u]], hoog, WIT_Y);
  plaats.lak(verf(wit.bouw(), PLEISTER), doos([tot - van, 0.1, 0.04], [(van + tot) / 2, 0.025, u], STAAL));
}

/** Losse stoepstaander met dezelfde naam; wat er in het echt op staat weten we niet. */
function stoepbord(plaats: Bouwplaats, v: number, u: number) {
  const [breed, hoog, voet] = [0.6, 0.95, 0.24];
  const schuin = (Math.atan2(voet, hoog) * 180) / Math.PI;
  for (const kant of [-1, 1]) {
    plaats.lak(doos([breed, hoog, 0.025], [v, hoog / 2, u + kant * (voet / 2)], DONKERSTAAL, { draai: [-kant * schuin, 0, 0] }));
  }
  const naam = plaats.borden.beeld('doner stoepbord', 200, 104, (stift) => {
    stift.fillStyle = '#ffffff';
    stift.fillRect(0, 0, 200, 104);
    donerletters(stift, 200, 92);
  });
  plaats.borden.hang(plaats.laag, naam, [0.5, 0.26], { x: v, y: 0.62, z: u + voet / 2 + 0.03, graden: 180 });
  plaats.hindernis(rechthoek(v - breed / 2, u - voet - 0.02, v + breed / 2, u + voet + 0.02), 0, 1);
}

/** Wit vlak om de tweede deur van The Döner Company, met de kleine losse letters erboven. */
function donervlak(plaats: Bouwplaats, van: number, tot: number) {
  const { u } = NOORDWAND;
  const midden = (DONERGANG.van + DONERGANG.tot) / 2;
  const [breed, hoog, y] = [1.3, 0.56, 3.15];
  for (const [a, b] of [[van, DONERGANG.van], [DONERGANG.tot, tot]] as const) {
    plaats.lak(alleen(doos([b - a, DONERDEUR_Y, 0.12], [(a + b) / 2, HAL_Y, u - 0.06], PLEISTER), 'voor'));
  }
  plaats.lak(
    alleen(doos([tot - van, WIT_Y - DONERDEUR_Y, 0.12], [(van + tot) / 2, DONERDEUR_Y, u - 0.06], PLEISTER), 'voor'),
    doos([DONERGANG.tot - DONERGANG.van, 0.09, 0.14], [midden, DONERDEUR_Y - 0.09, u - 0.06], ZWART),
    ...[DONERGANG.van + 0.035, DONERGANG.tot - 0.035].map((v) => doos([0.07, DONERDEUR_Y, 0.14], [v, 0, u - 0.06], ZWART)),
  );
  const beeld = new THREE.CanvasTexture(tekenvel(...DONER_PX, (stift) => donerletters(stift, ...DONER_PX)));
  [beeld.colorSpace, beeld.anisotropy] = [THREE.SRGBColorSpace, 8];
  laatTekeningLos(beeld);
  const vlak = new Oppervlak();
  const [b, h] = DONER_PX;
  plak(vlak, { breed: b, hoog: h }, { x: 0, y: 0, b, h }, [breed, hoog], { x: midden, y, z: u + DONER_LOS_M, graden: 180 });
  // De pootjes zitten achter het zwarte figuurtje; de letters zijn open.
  const poot = DONER_LOS_M - 0.02;
  for (const op of [-0.12, 0.1]) plaats.lak(doos([0.02, 0.02, poot], [midden - 0.4, y + op, u + poot / 2], STAAL));
  const stof = new THREE.MeshStandardMaterial({
    color: '#000000', map: beeld, emissiveMap: beeld, emissive: '#ffffff', roughness: 0.5, transparent: true, depthWrite: false,
  });
  plaats.los(new THREE.Mesh(vlak.bouw(), stof));
  stoepbord(plaats, NIS.van - 0.05, u + STOEPBORD_M);
}

/** Nis met een witte achterwand, drie gele kaartautomaten en een lagere grijze kast ernaast. */
function automatennis(plaats: Bouwplaats) {
  const { u } = NOORDWAND;
  const { van, tot, diep, hoog, automaten, kast } = NIS;
  const [midden, breed, achter] = [(van + tot) / 2, tot - van, u - diep];
  const boven = new Oppervlak();
  boven.wand([[tot, u], [van, u]], hoog, WIT_Y);
  plaats.lak(
    verf(boven.bouw(), PLEISTER),
    doos([breed, hoog, 0.04], [midden, 0, achter], NISWIT),
    doos([breed, 0.04, diep], [midden, hoog, u - diep / 2], NISWIT),
    doos([breed - 0.3, 0.02, 0.08], [midden, hoog - 0.022, u - 0.2], licht('#fff1d8', 1)),
    ...[van, tot].map((v) => doos([0.04, hoog, diep], [v, 0, u - diep / 2], NISWIT)),
    doos([0.5, 1.4, 0.36], [kast, 0, u - 0.24], { kleur: '#8b9094', ruw: 0.4, metaal: 0.4 }),
    doos([0.34, 0.24, 0.012], [kast, 1.02, u - 0.055], ZWART),
  );
  automaten.forEach((v, i) => zetAutomaat(plaats, { id: `automaat-nis-${i + 1}`, v, u: u - 0.26, graden: 180, sta: 1.28 }));
}

/** Geel met blauw bord met de vertrektijden, naast de ramen. De tijden zelf staan op de schermen: hier verzinnen we ze niet. */
function vertrekstaat(plaats: Bouwplaats) {
  const { v, y, breed, hoog } = VERTREKSTAAT;
  const { u } = NOORDWAND;
  plaats.lak(doos([breed + 0.08, hoog + 0.08, 0.05], [v, y - 0.04, u + 0.04], STAAL));
  const beeld = plaats.borden.beeld('vertrekstaat', 360, 500, (stift) => {
    stift.fillStyle = '#ffc917';
    stift.fillRect(0, 0, 360, 500);
    stift.fillStyle = '#003082';
    stift.fillRect(0, 0, 360, 96);
    stift.font = `700 40px ${BORDLETTER}`;
    stift.fillText('Delft', 22, 180);
    stift.font = `400 25px ${BORDLETTER}`;
    const uitleg = ['Actuele tijden staan', 'op de blauwe schermen', 'in de hal en op het', 'perron'];
    uitleg.forEach((regel, i) => stift.fillText(regel, 22, 232 + i * 36));
    stift.fillRect(22, 392, 316, 3);
    stift.fillText('For live times see', 22, 434);
    stift.fillText('the blue screens', 22, 468);
    stift.fillStyle = '#ffffff';
    stift.font = `700 38px ${BORDLETTER}`;
    stift.fillText('Vertrek', 22, 62);
    stift.font = `400 26px ${BORDLETTER}`;
    stift.fillText('Departures', 190, 62);
  });
  plaats.borden.hang(plaats.laag, beeld, [breed, hoog], { x: v, y: y + hoog / 2, z: u + 0.075, graden: 180 });
}

/** Alles aan de noordwand behalve de Kiosk zelf. */
export function bouwNoordwand(plaats: Bouwplaats) {
  const { u, west, oost } = NOORDWAND;
  const [begin, eind] = [KIOSK.v - KIOSK.breed / 2, KIOSK.v + KIOSK.breed / 2];
  schuinMozaiek(plaats, west, begin, SCHUIN_LINKS);
  donervlak(plaats, eind, NIS.van);
  automatennis(plaats);
  vertrekstaat(plaats);
  schuinMozaiek(plaats, NIS.tot, oost, SCHUIN_RECHTS);
  for (const [van, tot] of [[NOORDHAL.oost, begin], [eind, DONERGANG.van], [DONERGANG.tot, oost]] as const) {
    plaats.hindernis(rechthoek(van, ACHTER_U, tot, u + 0.03), 0, 9);
  }
}
