import * as THREE from 'three';
import {
  BORD_PX, tekenBordklok, tekenRoltrapscherm, tekenSporendeel, tekenZijbord,
} from '../../../borden/tekenRoltrapbord';
import type { Schermregel } from '../../../borden/tekenVertrekscherm';
import { schermmateriaal, type Uitsnede } from '../../basis/bordenvel';
import type { Bouwplaats } from '../../basis/bouwplaats';
import { Oppervlak } from '../../basis/oppervlak';
import { rechthoek } from '../../basis/stelsel';
import type { Stift } from '../../basis/tekenvel';
import { doos, type Drie, type Verf } from '../../basis/vormen';
import { DONKERSTAAL, ZWART } from '../../onderdelen/verven';
import { PERRONKANTEN } from '../plan';
import { BORDPALEN, BREED, DIGITAAL_M, MAAT, SPLEET_M, VOET_Y, type Bordpaal } from './plan';

const { hoog: H, klok: K, treinen: T, sporen: S } = BORD_PX;
/** Boven de klok en de treinen per perron, onder de spoornummers met de strook links en rechts. */
const VEL = { breed: K + 2 * T, hoog: 2 * H };
const KLOK: Uitsnede = { x: 0, y: 0, b: K, h: H };
const treinvak = (perron: number): Uitsnede => ({ x: K + perron * T, y: 0, b: T, h: H });
const spoorvak = (perron: number, buiten: 'links' | 'rechts'): Uitsnede => (
  { x: (perron * 2 + (buiten === 'links' ? 0 : 1)) * S, y: H, b: S, h: H });

const MIDDEN_Y = VOET_Y + MAAT.midden;
/** Van het midden tot de voorkant van het schuine scherm. */
const DIEP_M = 0.26;
const SCHUIN = THREE.MathUtils.degToRad(MAAT.schuin);
/** Het blauwe bord heeft achterop geen tekst; van een foto van de eigenaar. */
const ACHTERKANT: Verf = { kleur: '#16205e', ruw: 0.5 };

/** Wijst langs de balk van de paal naar de roltrap; het voorvlak kijkt `voor` op. */
const richting = ({ kant, graden }: Bordpaal) => ({ uit: kant, voor: graden === 0 ? -1 : 1 });

/** Het scherm hangt aan beide kanten van de paal; van achteren gelezen ligt de roltrap aan de andere hand. */
const vanAchter = (paal: Bordpaal): Bordpaal => (
  { ...paal, graden: paal.graden === 0 ? 180 : 0, roltrap: paal.roltrap === 'links' ? 'rechts' : 'links' });

/** Een stuk van het schuine scherm; `van` telt vanaf de paal naar de roltrap toe. */
function plakSchuin(vlak: Oppervlak, paal: Bordpaal, vak: Uitsnede, van: number, breed: number) {
  const { uit, voor } = richting(paal);
  const [links, rechts] = paal.roltrap === 'links' ? [van + breed, van] : [van, van + breed];
  const punt = (langs: number, op: 1 | -1): Drie => {
    const [half, diep] = [(op * MAAT.bord) / 2, MAAT.dik / 2 + 0.006];
    const uitMidden = MAAT.uitelkaar + diep * Math.cos(SCHUIN) + half * Math.sin(SCHUIN);
    return [
      paal.v + uit * langs,
      MIDDEN_Y + half * Math.cos(SCHUIN) - diep * Math.sin(SCHUIN),
      paal.u + voor * uitMidden,
    ];
  };
  const [u0, u1] = [(vak.x + 1) / VEL.breed, (vak.x + vak.b - 1) / VEL.breed];
  const [v0, v1] = [1 - (vak.y + vak.h - 1) / VEL.hoog, 1 - (vak.y + 1) / VEL.hoog];
  vlak.vierhoek([punt(links, -1), punt(rechts, -1), punt(rechts, 1), punt(links, 1)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
}

/** Paal, dwarsbalk en de kasten van de borden. */
function zetPaal(plaats: Bouwplaats, paal: Bordpaal) {
  const { v, u } = paal;
  const { uit, voor } = richting(paal);
  const { paal: dik, top, bord, uitelkaar } = MAAT;
  const [heel, zij] = [SPLEET_M + DIGITAAL_M, SPLEET_M + bord];
  const [midden, zijmidden] = [v + uit * (SPLEET_M + DIGITAAL_M / 2), v - uit * (SPLEET_M + bord / 2)];
  plaats.lak(
    doos([dik, top - 0.12, dik], [v, VOET_Y, u], DONKERSTAAL),
    doos([heel + zij, 0.12, 0.24], [v + (uit * (heel - zij)) / 2, VOET_Y + top - 0.12, u], DONKERSTAAL),
    ...[1, -1].map((op) =>
      doos([DIGITAAL_M + 0.03, bord + 0.03, MAAT.dik], [midden, MIDDEN_Y, u + op * uitelkaar], ZWART, { draai: [op * MAAT.schuin, 0, 0] })),
    doos([bord + 0.03, bord + 0.03, MAAT.dik], [zijmidden, MIDDEN_Y - bord / 2 - 0.015, u], ZWART),
    doos([bord, bord, 0.01], [zijmidden, MIDDEN_Y - bord / 2, u - voor * (MAAT.dik / 2 + 0.004)], ACHTERKANT),
    ...[midden, zijmidden].map((x) => doos([0.1, 0.24, 0.08], [x, VOET_Y + top - 0.3, u], DONKERSTAAL)),
  );
  plaats.hindernis(rechthoek(v - dik / 2, u - dik / 2, v + dik / 2, u + dik / 2), VOET_Y, VOET_Y + top);
  // Je loopt eronderdoor, maar de camera kan er niet doorheen.
  const [a, b] = [v + uit * heel, v - uit * zij];
  plaats.hindernis(rechthoek(Math.min(a, b), u - DIEP_M, Math.max(a, b), u + DIEP_M), MIDDEN_Y - bord / 2, VOET_Y + top);
}

/** Het blauwe bord aan de andere kant van de paal. */
function hangZijbord(plaats: Bouwplaats, paal: Bordpaal) {
  const { v, u, graden, zijbord } = paal;
  const { uit, voor } = richting(paal);
  const zijkant = plaats.borden.beeld(`roltrapzij ${JSON.stringify(zijbord)}`, BORD_PX.zij, H, (stift) => tekenZijbord(stift, zijbord));
  const diep = MAAT.dik / 2 + 0.006;
  const zijmidden = v - uit * (SPLEET_M + MAAT.bord / 2);
  plaats.borden.hang('onder', zijkant, [MAAT.bord, MAAT.bord], { x: zijmidden, y: MIDDEN_Y, z: u + voor * diep, graden });
}

function tekenVel(stift: Stift, regels: readonly Schermregel[] | null, nu: number) {
  const op = ({ x, y }: Uitsnede, teken: () => void) => {
    stift.save();
    stift.translate(x, y);
    teken();
    stift.restore();
  };
  op(KLOK, () => tekenBordklok(stift, nu));
  PERRONKANTEN.forEach(({ sporen }, i) => {
    op(treinvak(i), () => tekenRoltrapscherm(stift, sporen, regels, nu));
    for (const buiten of ['links', 'rechts'] as const) op(spoorvak(i, buiten), () => tekenSporendeel(stift, sporen, buiten));
  });
}

/** Digitale borden bovenaan de vier roltrappen naar de perrons. Tekent alleen opnieuw als de minuut of de gegevens veranderen. */
export function zetRoltrapborden(plaats: Bouwplaats) {
  const vorige = plaats.laag;
  plaats.laag = 'onder';
  const vlak = new Oppervlak();
  for (const paal of BORDPALEN) {
    zetPaal(plaats, paal);
    hangZijbord(plaats, paal);
    const perron = PERRONKANTEN.findIndex(({ kant }) => kant === paal.kant);
    for (const kant of [paal, vanAchter(paal)]) {
      plakSchuin(vlak, kant, KLOK, SPLEET_M, BREED.klok);
      plakSchuin(vlak, kant, treinvak(perron), SPLEET_M + BREED.klok, BREED.treinen);
      plakSchuin(vlak, kant, spoorvak(perron, kant.roltrap), SPLEET_M + BREED.klok + BREED.treinen, BREED.sporen);
    }
  }
  plaats.laag = vorige;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [VEL.breed, VEL.hoog];
  const beeld = new THREE.CanvasTexture(canvas);
  [beeld.colorSpace, beeld.anisotropy] = [THREE.SRGBColorSpace, 8];
  let regels: readonly Schermregel[] | null = null;
  let minuut = -1;
  const teken = (nu: number) => {
    const stift: Stift | null = canvas.getContext('2d');
    if (!stift) return;
    tekenVel(stift, regels, nu);
    beeld.needsUpdate = true;
  };
  const ververs = () => {
    const nu = Date.now();
    if (Math.floor(nu / 60_000) !== minuut) teken(nu);
    minuut = Math.floor(nu / 60_000);
  };
  ververs();
  plaats.bewegers.push({ laag: 'onder', groep: new THREE.Mesh(vlak.bouw(), schermmateriaal(beeld, 0.8)), vanBuiten: 24, ververs });
  return {
    zetTreinen(nieuw: readonly Schermregel[]) {
      regels = nieuw;
      teken(Date.now());
    },
  };
}
