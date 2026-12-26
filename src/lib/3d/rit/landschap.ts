import type * as THREE from 'three';
import { zetGloed } from '../licht/lampen';
import { maakMaterialen } from '../spoor/materialen';
import { maakProjectie } from '../spoor/wereld';
import type { Baan } from './baan';
import { BLOK_M, bouwBlok, type Blok } from './bouwBlok';
import { bouwTunnel } from './tunnel';
import type { Stationslader } from './stations';
import { maakVerte, type Landschapsdoek } from './verte';
import { maakVervager } from './vervagen';

const ACHTER_M = 700;
const VOORUIT_M = 1500;

interface Opzet {
  toneel: Landschapsdoek;
  baan: Baan;
  stations: Stationslader;
  /** Plek op de baan waar de rit begint. */
  begin: number;
  bijVerschuiving?: (verschil: THREE.Vector3) => void;
  /** Stukken van de baan die onder de grond liggen. */
  tunnels?: readonly { van: number; tot: number }[];
}

/** Spoor, stations en omgeving rond een rijdende trein; wat ver weg is wordt opgeruimd. */
export function maakLandschap({ toneel, baan, stations, begin, bijVerschuiving, tunnels = [] }: Opzet) {
  const materialen = maakMaterialen();
  const vervaag = maakVervager([materialen.paal, materialen.lamp]);
  const blokken = new Map<number, Blok>();
  const buizen = tunnels.map(({ van, tot }) => bouwTunnel(baan, van, tot));
  const inTunnel = (langs: number) => tunnels.some(({ van, tot }) => langs > van && langs < tot);
  const alles = () => [...blokken.values(), ...buizen, ...stations.zichtbaar()];
  let gloed = 0;
  const verte = maakVerte(toneel, baan, begin, (verschil) => {
    alles().forEach(zetNeer);
    bijVerschuiving?.(verschil);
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
      const blok = bouwBlok(baan, nummer, materialen, toneel.vraagBeeld, inTunnel);
      blokken.set(nummer, blok);
      return voegToe(blok);
    }
  }

  buizen.forEach(voegToe);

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
