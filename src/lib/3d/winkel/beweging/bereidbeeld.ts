import * as THREE from 'three';
import type { Bereiding, Bereidstap, Bestelling } from '@/lib/winkel/bereiding';
import { product } from '@/lib/winkel/producten';
import { ophaalRechts } from '../indeling/plekken';
import { inWinkel } from '../indeling/stelsel';
import type { Indeling, Meubel } from '../indeling/typen';
import { machinePlek } from '../vorm/balie';
import { maakStoom } from './stoom';

const STRAAL: Partial<Record<Bereidstap, string>> = { zetten: '#4b2a14', water: '#dfeef2', melk: '#fff8ec' };
/** Tuitje boven de beker, gemeten vanaf het werkblad. */
const [TUIT_Y, ROOSTER_Y] = [0.27, 0.082];
const TUSSEN_M = 0.12;

const dampt = ({ product: id }: Bestelling) => ['heet', 'grill', 'burger', 'japans', 'pasta', 'worst'].includes(product(id).schap);
/** Komt uit het koffieapparaat; al het andere maakt het personeel uit het zicht. */
const isHeet = ({ product: id }: Bestelling) => product(id).schap === 'heet';

function plekken({ meubels }: Indeling) {
  const balie = meubels.find(({ soort }) => soort === 'toonbank');
  const meubel = meubels.find(({ soort }) => soort === 'koffie') ?? balie;
  if (!meubel) return null;
  const { rechts, y, voor } = machinePlek(meubel);
  const op = (m: Meubel, r: number, v: number, hoog: number) => {
    const [x, z] = inWinkel(m, r, v);
    return new THREE.Vector3(x, hoog, z);
  };
  const zelf = meubel.soort === 'koffie';
  return {
    beker: op(meubel, rechts - 0.18, voor + 0.02, y + ROOSTER_Y),
    /** Klaar: in de automaat blijft hij staan, aan de balie komt hij op het dienblad. */
    klaar(i: number) {
      if (zelf) return op(meubel, rechts - 0.18 + (i % 2) * 0.36, voor + 0.02, y + ROOSTER_Y);
      const [naast, erachter] = [(i % 3) - 1, Math.floor(i / 3)];
      return op(meubel, ophaalRechts(meubel) + naast * TUSSEN_M, meubel.diep / 2 + 0.02 + erachter * TUSSEN_M, meubel.hoog + 0.02);
    },
  };
}

/** Wat je ziet als er iets gemaakt wordt: de beker onder het apparaat, een straaltje, damp, en wat klaarstaat. */
export function maakBereidbeeld(indeling: Indeling, bereiding: Bereiding, los: (id: string) => THREE.Mesh) {
  const plek = plekken(indeling);
  if (!plek) return null;
  const groep = new THREE.Group();
  const straaltje = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0045, 1, 6).translate(0, 0.5, 0), new THREE.MeshBasicMaterial());
  const stoom = maakStoom();
  const dingen = new THREE.Group();
  groep.add(straaltje, stoom.punten, dingen);
  const beelden = new Map<number, THREE.Mesh>();

  function toon(bestelling: Bestelling, op: THREE.Vector3) {
    let beeld = beelden.get(bestelling.id);
    if (!beeld) {
      beeld = los(bestelling.product);
      beelden.set(bestelling.id, beeld);
      dingen.add(beeld);
    }
    beeld.position.copy(op);
  }

  function ruimOp(nog: ReadonlySet<number>) {
    for (const [id, beeld] of beelden) {
      if (nog.has(id)) continue;
      beeld.removeFromParent();
      beeld.geometry.dispose();
      (beeld.material as THREE.Material).dispose();
      beelden.delete(id);
    }
  }

  return {
    groep,
    /** Geeft terug of er iets bewoog. */
    ververs(sec: number): boolean {
      const [nu, klaar] = [bereiding.nu(), bereiding.klaar()];
      const warm = klaar.filter(dampt);
      groep.visible = nu !== null || klaar.length > 0 || beelden.size > 0;
      if (!groep.visible) return false;
      const maakt = nu && isHeet(nu.bestelling) ? nu : null;
      ruimOp(new Set([...klaar.map(({ id }) => id), ...(maakt ? [maakt.bestelling.id] : [])]));
      klaar.forEach((bestelling, i) => toon(bestelling, plek.klaar(i)));
      if (maakt) toon(maakt.bestelling, plek.beker);
      const kleur = maakt && STRAAL[maakt.stap];
      straaltje.visible = Boolean(kleur);
      if (kleur) {
        straaltje.material.color.set(kleur);
        straaltje.position.copy(plek.beker).setY(plek.beker.y + 0.03);
        straaltje.scale.y = TUIT_Y - ROOSTER_Y - 0.03;
      }
      const rand = (op: THREE.Vector3, { product: id }: Bestelling) => op.clone().setY(op.y + product(id).maat[1]);
      const bronnen = warm.map((een) => rand(beelden.get(een.id)!.position, een));
      if (maakt && kleur) bronnen.push(rand(plek.beker, maakt.bestelling));
      stoom.ververs(sec, bronnen, 1);
      return true;
    },
  };
}
