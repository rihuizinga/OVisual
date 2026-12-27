import * as THREE from 'three';
import type { Bouwplaats } from '../station/basis/bouwplaats';
import { voegSamen, type Drie } from '../station/basis/vormen';
import type { Punt } from '../spoor/spoorpad';
import type { Plaats, Stand, Zitplek } from '../wereld/typen';
import { maakKast } from './kast';
import { maakKlavier, type Klavier } from './klavier';
import { MAAT, vingerplek } from './maten';
import { maakOpdrukstof, opdrukvormen } from './opdruk';

/** Een piano die ergens in een station staat, met alle plekken in de wereld. Weet niets van geluid of van wie er speelt. */
export interface Stationspiano {
  plek: Plaats;
  kruk: Zitplek;
  /** Hier sta je als je erheen loopt of opstaat. */
  sta: Stand;
  vinger: (toets: number) => Plaats;
  /** Schuin achter wie speelt, met de toetsen en de handen in beeld. */
  camera: { plek: Plaats; naar: Plaats };
  /** Van boven de piano over je schouder: zo zie je wie er voor je klapt. */
  zaalcamera: { plek: Plaats; naar: Plaats };
  zetToetsen: Klavier['zet'];
  /** Hoe ver een toets nu omlaag is, van 0 tot 1. */
  toetsstand: Klavier['stand'];
}

interface Plek {
  v: number;
  y: number;
  u: number;
  /** Waar je heen kijkt als je speelt: 0 is tegen `u` in, rechtsom. */
  graden: number;
}

const CAMERA = { plek: [1.5, 2.0, 1.65], naar: [-0.17, 0.5, 0.36] } as const;
const ZAALCAMERA = { plek: [1.25, 1.95, -0.12], naar: [-2.0, 0.55, 1.95] } as const;
/** De kruk staat los; daarachter is ruimte om op te staan. */
const [KRUK_BREED, KRUK_DIEP, STA_Z] = [0.64, 0.36, MAAT.kruk + 0.75];

const vlak = (x0: number, z0: number, x1: number, z1: number): [Punt, Punt, Punt, Punt] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Zet een piano met kruk neer. De kast gaat mee met het lakwerk van het station; alleen de toetsen en de opdruk kosten tekenopdrachten. */
export function zetPiano(plaats: Bouwplaats, { v, y, u, graden }: Plek): Stationspiano {
  const hoek = THREE.MathUtils.degToRad(graden);
  const [cos, sin] = [Math.cos(hoek), Math.sin(hoek)];
  const punt = ([x, z]: Punt): Punt => [v + cos * x - sin * z, u + sin * x + cos * z];
  const inWereld = ([x, hoog, z]: Drie): Plaats => {
    const [a, b] = plaats.stelsel.naarWereld(...punt([x, z]));
    return { x: a, y: y + hoog, z: b };
  };
  const blok = (hoeken: [Punt, Punt, Punt, Punt], hoogte: number) => plaats.hindernis(hoeken.map(punt), y, y + hoogte);
  const schaduw = (hoeken: [Punt, Punt, Punt, Punt]) => plaats.contact(hoeken.map(punt) as [Punt, Punt, Punt, Punt], y);

  plaats.lak(maakKast().rotateY(-hoek).translate(v, y, u));
  const opdruk = new THREE.Mesh(voegSamen(opdrukvormen()).rotateY(-hoek).translate(v, y, u), maakOpdrukstof(plaats));
  opdruk.receiveShadow = true;
  plaats.los(opdruk);
  const klavier = maakKlavier(plaats.materialen.lak);
  klavier.groep.position.set(v, y, u);
  klavier.groep.rotation.y = -hoek;
  plaats.bewegers.push({
    laag: plaats.laag, groep: klavier.groep,
    ververs: (sec, ik) => klavier.ververs(sec, Math.hypot(ik.x - v, ik.y - y, ik.z - u)),
  });

  const half = MAAT.breed / 2 + 0.02;
  blok(vlak(-half, MAAT.achter, half, MAAT.voor), MAAT.hoog);
  schaduw(vlak(-half - 0.12, MAAT.achter - 0.05, half + 0.12, MAAT.voor + 0.12));
  const [kx, kz] = [KRUK_BREED / 2, KRUK_DIEP / 2];
  blok(vlak(-kx, MAAT.kruk - kz, kx, MAAT.kruk + kz), MAAT.zit);
  schaduw(vlak(-kx - 0.08, MAAT.kruk - kz - 0.08, kx + 0.08, MAAT.kruk + kz + 0.08));

  const kijk = plaats.stelsel.hoek(hoek);
  return {
    plek: inWereld([0, MAAT.toets, 0.1]),
    kruk: { id: 'pianokruk', ...inWereld([0, 0, MAAT.kruk]), hoek: kijk },
    sta: { ...inWereld([0, 0, STA_Z]), hoek: kijk },
    vinger: (toets) => inWereld(vingerplek(toets)),
    camera: { plek: inWereld(CAMERA.plek), naar: inWereld(CAMERA.naar) },
    zaalcamera: { plek: inWereld(ZAALCAMERA.plek), naar: inWereld(ZAALCAMERA.naar) },
    zetToetsen: klavier.zet,
    toetsstand: klavier.stand,
  };
}
