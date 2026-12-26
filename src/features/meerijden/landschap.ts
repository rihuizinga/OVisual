import type * as THREE from 'three';
import { zetGloed } from '@/lib/3d/licht/lampen';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import { maakMaterialen } from '@/lib/3d/spoor/materialen';
import { maakProjectie } from '@/lib/3d/spoor/wereld';
import type { Baan } from '@/lib/3d/rit/baan';
import { BLOK_M, bouwBlok, type Blok } from '@/lib/3d/rit/bouwBlok';
import type { Stationslader } from './stations';
import { maakVerte } from './verte';
import { maakVervager } from './vervagen';

const ACHTER_M = 700;
const VOORUIT_M = 1500;

interface Opzet {
  toneel: Toneel;
  baan: Baan;
  stations: Stationslader;
  /** Plek op de baan waar de rit begint. */
  begin: number;
  bijVerschuiving: (verschil: THREE.Vector3) => void;
}

/** Spoor, stations en omgeving rond een rijdende trein; wat ver weg is wordt opgeruimd. */
export function maakLandschap({ toneel, baan, stations, begin, bijVerschuiving }: Opzet) {
  const materialen = maakMaterialen();
  const vervaag = maakVervager([materialen.paal, materialen.lamp]);
  const blokken = new Map<number, Blok>();
  const alles = () => [...blokken.values(), ...stations.zichtbaar()];
  let gloed = 0;
  const verte = maakVerte(toneel, baan, begin, (verschil) => {
    alles().forEach(zetNeer);
    bijVerschuiving(verschil);
  });

  function zetNeer({ groep, midden }: Blok) {
    const [x, z] = maakProjectie(verte.midden())([midden.lat, midden.lng]);
    groep.position.set(x, 0, z);
  }

  function voegToe(blok: Blok) {
    zetNeer(blok);
    zetGloed(blok.groep, gloed);
    toneel.scene.add(blok.groep);
    toneel.vraagBeeld();
  }

  function zorgVoorBlokken(langs: number) {
    const eerste = Math.floor(Math.max(0, langs - ACHTER_M) / BLOK_M);
    const laatste = Math.floor(Math.min(baan.lengte - 1, langs + VOORUIT_M) / BLOK_M);
    for (const [nummer, blok] of blokken) {
      if (nummer >= eerste && nummer <= laatste) continue;
      blok.opruimen();
      blokken.delete(nummer);
    }
    // Hoogstens één blok per beeld, dan blijft de beweging vloeiend.
    for (let nummer = eerste; nummer <= laatste; nummer++) {
      if (blokken.has(nummer)) continue;
      const blok = bouwBlok(baan, nummer, materialen, toneel.vraagBeeld);
      blokken.set(nummer, blok);
      return voegToe(blok);
    }
  }

  return {
    /** Palen en lampen vlak voor de camera; van buiten zitten ze voor de trein. */
    vervaag,
    ververs: verte.gebouwen.ververs,
    midden: verte.midden,
    plekOp: (langs: number) => verte.stuk().plekOp(langs),
    zorgVoor(langs: number) {
      verte.schuifMee(langs);
      zorgVoorBlokken(langs);
      stations.zorgVoor(langs, materialen, voegToe);
    },
    zetLampen(sterkte: number) {
      gloed = sterkte;
      verte.gebouwen.zetLampen(sterkte);
      zetGloed(toneel.scene, sterkte);
    },
    opruimen() {
      for (const blok of alles()) blok.opruimen();
      stations.stop();
      verte.opruimen();
    },
  };
}
