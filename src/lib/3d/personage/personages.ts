import * as THREE from 'three';
import type { Plaats } from '../wereld/typen';
import { maakBeweger, VASTHOUDEN, type Beweger, type Drager, type Personagehouding } from './beweging/beweger';
import { maakDetailkeuze, type Detail } from './detail';
import { maakDrager, schrijfUiterlijk } from './kleurenblad';
import { kiesOnderdelen, maakMasker, SPULLEN } from './onderdelen';
import { BLAD, BOTBLAD, maakBlad, maakMerkbeeld } from './tekening/bladen';
import { maakMateriaal, maakSchaduwmateriaal } from './tekening/materiaal';
import type { Uiterlijk } from './uiterlijk';
import { LICHT, maakVellen, voeg, type Vel } from './vellen';
import { DEEL } from './vorm/stof';

interface Persoon {
  drager: Drager;
  beweger: Beweger;
  vellen: Vel[];
  licht: Vel[];
  /** Wat ook van verder weg nog opvalt, zoals een schoonmaakkar. */
  groot: Vel | null;
  masker: number;
  detail: Detail;
  schaduw: boolean;
  x: number;
  y: number;
  z: number;
}

const TELEFOON = 1 << DEEL.telefoon;
const BEKER = 1 << DEEL.beker;
const IN_HAND = TELEFOON | BEKER;

/** Telefoon en beker verschijnen pas als de arm onderweg is. */
const watInHand = ({ houdt }: Beweger) =>
  (houdt(VASTHOUDEN.telefoon) > 0.4 ? TELEFOON : 0) | (houdt(VASTHOUDEN.koffie) > 0.4 ? BEKER : 0);

/** Bladen, materialen en vellen: alles wat op de grafische kaart staat. */
function maakTekening(mensen: number) {
  const groep = new THREE.Group();
  const [botten, blad] = [maakBlad(BOTBLAD.breedte, mensen), maakBlad(BLAD.breedte, mensen)];
  const merk = maakMerkbeeld();
  const gedeeld = { uBotten: { value: botten.beeld }, uBlad: { value: blad.beeld }, uTijd: { value: 0 }, uMerk: { value: merk } };
  const [materiaal, schaduw] = [maakMateriaal(gedeeld), maakSchaduwmateriaal(gedeeld)];
  const vellen = maakVellen(groep, mensen, materiaal);
  const schim = vellen.schim(schaduw);
  return {
    groep,
    botten,
    blad,
    vellen,
    schim,
    midden: vellen.vel('midden'),
    verweg: vellen.vel('verweg'),
    spullen: [vellen.vel('spullen'), vellen.vel(`spullen${LICHT}`)],
    tijd: gedeeld.uTijd,
    opruimen() {
      groep.removeFromParent();
      for (const { mesh } of vellen.lijst) mesh.geometry.dispose();
      for (const deel of [materiaal, schaduw, botten.beeld, blad.beeld, merk]) deel.dispose();
    },
  };
}
type Tekening = ReturnType<typeof maakTekening>;

/** Verdeelt iedereen over de vellen, naar hoe dichtbij ze zijn. */
function deelIn({ vellen, schim, midden, verweg, spullen }: Tekening, personen: readonly Persoon[]) {
  vellen.leeg();
  personen.forEach(({ detail, schaduw, vellen: eigen, licht, groot, masker }, i) => {
    if (detail <= 1) {
      for (const deel of detail === 0 ? eigen : licht) voeg(deel, i);
      if (masker & SPULLEN) voeg(spullen[detail]!, i);
    } else {
      voeg(detail === 2 ? midden : verweg, i);
      if (groot && detail === 2) voeg(groot, i);
    }
    if (schaduw) voeg(schim, i);
  });
  vellen.klaar();
}

/** Tekent iedereen tegelijk. De groep moet zelf op nul blijven staan; plekken geef je mee met `zet`. */
export function maakPersonages(uiterlijken: readonly Uiterlijk[]) {
  const tekening = maakTekening(Math.max(1, uiterlijken.length));
  const { groep, botten, blad, vellen, tijd } = tekening;
  const kiesDetail = maakDetailkeuze(uiterlijken.length);
  let herindelen = true;

  const kleed = (uiterlijk: Uiterlijk) => {
    const { gereedschap } = uiterlijk.accessoires;
    return {
      drager: maakDrager(uiterlijk),
      vellen: kiesOnderdelen(uiterlijk).map(vellen.vel),
      licht: kiesOnderdelen(uiterlijk).map((naam) => vellen.vel(naam + LICHT)),
      groot: gereedschap === 'geen' ? null : vellen.vel(`gereedschap:${gereedschap}${LICHT}`),
      masker: maakMasker(uiterlijk),
    };
  };
  const personen = uiterlijken.map((uiterlijk, i): Persoon => {
    schrijfUiterlijk(blad.getallen, i, uiterlijk);
    return { ...kleed(uiterlijk), beweger: maakBeweger((i * 0.618034 + 0.137) % 1), detail: 4, schaduw: false, x: 0, y: 0, z: 0 };
  });

  return {
    groep,
    /** Zet persoon `i` in een houding; `sec` is de tijd sinds de vorige keer. */
    zet(i: number, houding: Personagehouding, sec: number) {
      const p = personen[i]!;
      p.x = houding.x;
      p.y = houding.y;
      p.z = houding.z;
      p.beweger.beweeg(houding, sec, p.drager, botten.getallen, i * BOTBLAD.breedte * 4);
      const vast = watInHand(p.beweger);
      if ((p.masker & IN_HAND) !== vast) {
        p.masker = (p.masker & ~IN_HAND) | vast;
        blad.getallen[(i * BLAD.breedte + BLAD.overig) * 4] = p.masker;
        blad.beeld.needsUpdate = true;
        herindelen = true;
      }
      if (i === 0) tijd.value = (tijd.value + sec) % 1000;
    },
    zetUiterlijk(i: number, uiterlijk: Uiterlijk) {
      const p = personen[i]!;
      const vast = p.masker & IN_HAND;
      Object.assign(p, kleed(uiterlijk));
      p.masker |= vast;
      schrijfUiterlijk(blad.getallen, i, uiterlijk, vast);
      blad.beeld.needsUpdate = true;
      herindelen = true;
    },
    /** Na alle `zet`-ten van een beeld. `ik` is waar de speler staat. */
    klaar(ik: Plaats) {
      if (kiesDetail(personen, ik)) herindelen = true;
      if (herindelen) deelIn(tekening, personen);
      herindelen = false;
      botten.beeld.needsUpdate = true;
    },
    opruimen: tekening.opruimen,
  };
}

export type Personages = ReturnType<typeof maakPersonages>;
