import * as THREE from 'three';
import { bouwStalling, maakToeval, plaatsStalling, type GeplaatsteStalling, type Rijdbaar } from '../../fiets';
import type { Vloer } from '../../wereld/typen';
import type { Bouwplaats } from '../basis/bouwplaats';

interface Stallingplaats {
  /** Midden van de open voorkant, in het stelsel van het station. */
  v: number;
  y: number;
  u: number;
  /** Kant waar je naar binnen loopt; 0 is tegen `langs` in. */
  graden: number;
  breed: number;
  diep: number;
  hoog: number;
  /** Deel van de plekken met een fiets; een schatting. */
  bezetting: number;
  /** Alleen als de bron hier huurfietsen noemt. */
  huur: boolean;
  /** Waar je buiten de stalling met de fiets aan de hand mag komen, zoals op de helling. In het stelsel van het station. */
  toegang?: (v: number, y: number, u: number) => number | null;
}

/** Van zo ver zie je de rekken; verder weg tekenen we ze niet. */
const ZICHT_M = 45;
/** Net boven de vloer eromheen, zodat twee vlakken nooit om dezelfde plek vechten. */
const LIFT_M = 0.012;

/** Zet een echte stalling van de fietsen onder de grond in het station: vloeren, rekken en alles wat je er kunt doen. */
export function zetStalling(plaats: Bouwplaats, opzet: Stallingplaats): GeplaatsteStalling {
  const { v, y, u, graden, bezetting, huur, toegang, breed, diep, hoog } = opzet;
  const { stelsel } = plaats;
  const hoek = THREE.MathUtils.degToRad(graden);
  const [x, z] = stelsel.naarWereld(v, u);
  const stalling = bouwStalling({ breed, diep, hoog, bezetting, huur, toeval: maakToeval(Math.round(breed * 100 + diep * 10)) });
  const neergezet = plaatsStalling(stalling, { x, y: y + LIFT_M, z, hoek: stelsel.hoek(hoek) });
  // De vorm hangt in de groep van het station, die zelf al gedraaid staat.
  stalling.groep.position.set(v, y + LIFT_M, u);
  stalling.groep.rotation.y = -hoek;
  const groep = new THREE.Group().add(stalling.groep);
  groep.traverse((deel) => (deel.castShadow = false));
  plaats.bewegers.push({
    laag: 'onder',
    groep,
    ververs(sec, ik) {
      // Op het perron eronder en op straat erboven zie je er niets van.
      groep.visible = Math.abs(ik.y - y - 1) < 3 && Math.hypot(ik.x - v, ik.z - u) < ZICHT_M;
      if (!groep.visible) return;
      const [wx, wz] = stelsel.naarWereld(ik.x, ik.z);
      neergezet.ververs(sec, { x: wx, y: ik.y, z: wz });
    },
  });
  const vloeren = neergezet.vloeren.map((vloer): Vloer => ({ ...vloer, laag: 'steen' }));
  plaats.vloeren.push(...vloeren);
  plaats.hindernissen.push(...neergezet.hindernissen);
  plaats.bedienbaar.push(...neergezet.bedienbaar);
  const rijdbaar: Rijdbaar = (plek) => {
    const binnen = neergezet.rijdbaar(plek);
    if (binnen || !toegang) return binnen;
    const [pv, pu] = stelsel.naarLokaal([plek.x, plek.z]);
    const hoogte = toegang(pv, plek.y, pu);
    return hoogte === null ? null : { soort: 'voetgebied', hoogte };
  };
  return { ...neergezet, vloeren, rijdbaar };
}
