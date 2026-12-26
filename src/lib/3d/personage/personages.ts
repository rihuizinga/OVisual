import * as THREE from 'three';
import type { Plaats } from '../wereld/typen';
import { draagtLinks } from './beweging/hand/dragen';
import { maakBeweger, VASTHOUDEN, type Beweger, type Personagehouding } from './beweging/beweger';
import type { Drager } from './beweging/hand/drager';
import { neemVast, zetInHand, type Draagwijze, type Greepding } from './beweging/hand/vasthouden';
import { maakDetailkeuze, type Detail } from './detail';
import { maakDrager, schrijfUiterlijk } from './kleurenblad';
import { kiesOnderdelen, maakMasker, SPULLEN } from './onderdelen';
import { BLAD, BOTBLAD, maakBlad, maakMerkbeeld } from './tekening/bladen';
import { maakContactmateriaal } from './tekening/contact';
import { maakMateriaal, maakSchaduwmateriaal } from './tekening/materiaal';
import type { Uiterlijk } from './uiterlijk';
import { LICHT, maakVellen, voeg, type Vel } from './vellen';
import { DEEL } from './vorm/stof';

interface Persoon {
  drager: Drager;
  beweger: Beweger;
  vellen: Vel[];
  licht: Vel[];
  /** Wat ook van verder weg nog opvalt, zoals een schoonmaakkar of een rolstoel. */
  groot: Vel | null;
  masker: number;
  inHand: Greepding | null;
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
  const vlek = maakContactmateriaal(gedeeld.uBotten);
  const contact = vellen.contact(vlek);
  return {
    groep,
    botten,
    blad,
    vellen,
    schim,
    contact,
    midden: vellen.vel('midden'),
    verweg: vellen.vel('verweg'),
    spullen: [vellen.vel('spullen'), vellen.vel(`spullen${LICHT}`)],
    tijd: gedeeld.uTijd,
    opruimen() {
      groep.removeFromParent();
      for (const { mesh } of vellen.lijst) mesh.geometry.dispose();
      for (const deel of [materiaal, schaduw, vlek, botten.beeld, blad.beeld, merk]) deel.dispose();
    },
  };
}
type Tekening = ReturnType<typeof maakTekening>;

/** Verdeelt iedereen over de vellen, naar hoe dichtbij ze zijn. */
function deelIn({ vellen, schim, contact, midden, verweg, spullen }: Tekening, personen: readonly Persoon[]) {
  vellen.leeg();
  personen.forEach(({ detail, drager, schaduw, vellen: eigen, licht, groot, masker }, i) => {
    if (detail <= 1) {
      for (const deel of detail === 0 ? eigen : licht) voeg(deel, i);
      if (masker & SPULLEN) voeg(spullen[detail]!, i);
    } else {
      voeg(detail === 2 ? midden : verweg, i);
      if (groot && (detail === 2 || drager.rolstoel)) voeg(groot, i);
    }
    if (detail <= 2) voeg(contact, i);
    if (schaduw) voeg(schim, i);
  });
  vellen.klaar();
}

function geefInHand(p: Persoon, groep: THREE.Group, ding: THREE.Object3D | null, wijze?: Draagwijze) {
  if ((p.inHand?.ding ?? null) === ding) return;
  if (p.inHand) {
    p.inHand.ding.visible = true;
    p.inHand.ding.removeFromParent();
  }
  p.inHand = ding && neemVast(ding, groep, wijze);
  p.beweger.draag(p.inHand?.wijze ?? null, p.inHand?.vingers, p.inHand?.slok, p.inHand?.wijze === 'hangt' ? null : p.inHand?.greep);
}

function volgInHand({ drager, detail }: Persoon, inHand: Greepding, { fiets, hoek }: Personagehouding, sec: number) {
  zetInHand(inHand, draagtLinks(drager), fiets?.greep.hoek ?? hoek, drager.schaal, sec);
  inHand.ding.visible = detail <= 2;
}

const nieuwePersoon = (i: number) => ({
  beweger: maakBeweger((i * 0.618034 + 0.137) % 1),
  inHand: null,
  detail: 4 as Detail,
  schaduw: false,
  x: 0,
  y: 0,
  z: 0,
});

/**
 * Tekent iedereen tegelijk. De groep moet zelf op nul blijven staan; plekken geef je mee met `zet`.
 * `detail` schaalt tot hoe ver mensen veel detail krijgen: met 0,4 is iedereen al vanaf 7 meter eenvoudiger.
 * Met `zuinig` krijgt niemand de volle vorm: voor bijfiguren, zoals in een winkel of trein, naast de mensen op het station.
 */
export function maakPersonages(uiterlijken: readonly Uiterlijk[], { detail = 1, zuinig = false } = {}) {
  const tekening = maakTekening(Math.max(1, uiterlijken.length));
  const { groep, botten, blad, vellen, tijd } = tekening;
  const kiesDetail = maakDetailkeuze(uiterlijken.length, detail, zuinig);
  let herindelen = true;

  const kleed = (uiterlijk: Uiterlijk) => {
    const { gereedschap, rolstoel } = uiterlijk.accessoires;
    const groot = rolstoel ? 'rolstoel' : gereedschap !== 'geen' && `gereedschap:${gereedschap}`;
    return {
      drager: maakDrager(uiterlijk),
      vellen: kiesOnderdelen(uiterlijk).map(vellen.vel),
      licht: kiesOnderdelen(uiterlijk).map((naam) => vellen.vel(naam + LICHT)),
      groot: groot ? vellen.vel(groot + LICHT) : null,
      masker: maakMasker(uiterlijk),
    };
  };
  const personen = uiterlijken.map((uiterlijk, i): Persoon => {
    schrijfUiterlijk(blad.getallen, i, uiterlijk);
    return { ...kleed(uiterlijk), ...nieuwePersoon(i) };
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
      if (p.inHand) volgInHand(p, p.inHand, houding, sec);
      const vast = watInHand(p.beweger);
      if ((p.masker & IN_HAND) !== vast) {
        p.masker = (p.masker & ~IN_HAND) | vast;
        blad.getallen[(i * BLAD.breedte + BLAD.overig) * 4] = p.masker;
        blad.beeld.needsUpdate = true;
        herindelen = true;
      }
      if (i === 0) tijd.value = (tijd.value + sec) % 1000;
    },
    /**
     * Geeft persoon `i` een ding op ware grootte in de hand, rechtop gemodelleerd; het glijdt erheen van waar het lag.
     * Iets hoogs hangt aan zijn bovenkant, zoals een tas. Met `null` laat iemand los en blijft het ding van de aanroeper.
     */
    houd: (i: number, ding: THREE.Object3D | null, wijze?: Draagwijze) => geefInHand(personen[i]!, groep, ding, wijze),
    /** Kwam bij de laatste `zet` een voet neer? Dan klinkt daar een stap, ook op een trap precies op tijd. */
    landt: (i: number): boolean => personen[i]!.beweger.landt(),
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
