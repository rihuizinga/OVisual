import * as THREE from 'three';
import { plaatsStalling, type GeplaatsteStalling, type Ondergrond, type Rijdbaar, type Stalling } from '../../fiets';
import type { Vloer } from '../../wereld/typen';
import type { Bouwplaats } from '../basis/bouwplaats';

interface Stallingplaats {
  /** Het nulpunt van de stalling, in het stelsel van het station. */
  v: number;
  y: number;
  u: number;
  /** Kant waar je naar binnen loopt; 0 is tegen `langs` in. */
  graden: number;
  /** Hoe ver je van de zaal bent, in het stelsel van het station; ver weg tekenen we hem niet. */
  ver: (v: number, u: number) => number;
  /** Vanaf zoveel meter boven of onder de vloer zie je er niets meer van; 3 als er niets staat. */
  hoogtezicht?: number;
  /** Waar je buiten de stalling met de fiets mag komen, zoals op de helling. In het stelsel van het station. */
  toegang?: (v: number, y: number, u: number) => Ondergrond | null;
}

/** Van zo ver zie je de rekken; verder weg tekenen we ze niet. */
const ZICHT_M = 45;
/** Net boven de vloer eromheen, zodat twee vlakken nooit om dezelfde plek vechten. */
const LIFT_M = 0.012;

/** Zet een stalling onder de grond in het station: vloeren, rekken en alles wat je er kunt doen. */
export function zetStalling(plaats: Bouwplaats, stalling: Stalling, opzet: Stallingplaats): GeplaatsteStalling {
  const { v, y, u, graden, toegang, ver, hoogtezicht = 3 } = opzet;
  const { stelsel } = plaats;
  const hoek = THREE.MathUtils.degToRad(graden);
  const [x, z] = stelsel.naarWereld(v, u);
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
      groep.visible = Math.abs(ik.y - y - 1) < hoogtezicht && ver(ik.x, ik.z) < ZICHT_M;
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
    return toegang(pv, plek.y, pu);
  };
  return { ...neergezet, vloeren, rijdbaar };
}
