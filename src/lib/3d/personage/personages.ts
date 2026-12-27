import * as THREE from 'three';
import type { Plaats } from '../wereld/typen';
import { draagtLinks } from './beweging/hand/dragen';
import { maakBeweger, VASTHOUDEN, type Beweger, type Personagehouding } from './beweging/beweger';
import type { Drager } from './beweging/hand/drager';
import { neemVast, zetInHand, type Draagwijze, type Greepding } from './beweging/hand/vasthouden';
import { maakDetailkeuze, type Detail } from './detail';
import { ervoor } from './ervoor';
import { maakDrager, schrijfUiterlijk } from './kleurenblad';
import { kiesOnderdelen, kiesVanVer, maakMasker, SPULLEN } from './onderdelen';
import { BLAD, BOTBLAD, maakBlad, maakMerkbeeld, zetMasker } from './tekening/bladen';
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
  midden: Vel[];
  verweg: Vel[];
  /** Wat ook van verder weg nog opvalt, zoals een schoonmaakkar of een rolstoel. */
  groot: Vel | null;
  masker: number;
  inHand: Greepding | null;
  detail: Detail;
  schaduw: boolean;
  /** 0 is weg, 1 is gewoon. */
  zicht: number;
  x: number;
  y: number;
  z: number;
}

const TELEFOON = 1 << DEEL.telefoon;
const BEKER = 1 << DEEL.beker;
const [PAS, SCANNER, BOEK] = [1 << DEEL.pas, 1 << DEEL.scanner, 1 << DEEL.boek];
const IN_HAND = TELEFOON | BEKER | PAS | SCANNER | BOEK;

/** Telefoon, beker en boek verschijnen pas als de arm onderweg is. */
function watInHand({ houdt, controleert, leest }: Beweger) {
  const ding = controleert();
  if (ding) return ding === 'pas' ? PAS : ding === 'scanner' ? SCANNER : ding === 'telefoon' ? TELEFOON : 0;
  if (leest()) return BOEK;
  return (houdt(VASTHOUDEN.telefoon) > 0.4 ? TELEFOON : 0) | (houdt(VASTHOUDEN.koffie) > 0.4 ? BEKER : 0);
}

/** Bladen, materialen en vellen: alles wat op de grafische kaart staat. */
function maakTekening(mensen: number) {
  const groep = new THREE.Group();
  const [botten, blad] = [maakBlad(BOTBLAD.breedte, mensen), maakBlad(BLAD.breedte, mensen)];
  const merk = maakMerkbeeld();
  const gedeeld = { uBotten: { value: botten.beeld }, uBlad: { value: blad.beeld }, uTijd: { value: 0 }, uMerk: { value: merk } };
  const [materiaal, vaag, schaduw] = [maakMateriaal(gedeeld), maakMateriaal(gedeeld, true), maakSchaduwmateriaal(gedeeld)];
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
    stip: vellen.vel('stip'),
    telefoon: vellen.vel('midden:telefoon'),
    spullen: [vellen.vel('spullen'), vellen.vel(`spullen${LICHT}`)],
    tijd: gedeeld.uTijd,
    /** Vervaagt er iemand, dan krijgt iedereen zolang het materiaal dat dat kan. */
    /** Hoe sterk de lampen boven iedereen schijnen. `gloed` laat `zetGloed` dat verder regelen, samen met de wanden. */
    zetLamplicht(kracht: number, gloed = false) {
      for (const deel of [materiaal, vaag]) {
        deel.emissiveIntensity = kracht;
        if (gloed) deel.userData.gloed = kracht;
      }
    },
    verf: (vervaagt: boolean) => vellen.verf(vervaagt ? vaag : materiaal),
    opruimen() {
      groep.removeFromParent();
      for (const { mesh } of vellen.lijst) mesh.geometry.dispose();
      for (const deel of [materiaal, vaag, schaduw, vlek, botten.beeld, blad.beeld, merk]) deel.dispose();
    },
  };
}
type Tekening = ReturnType<typeof maakTekening>;

/** Verdeelt iedereen over de vellen, naar hoe dichtbij ze zijn. */
function deelIn({ vellen, schim, contact, stip, telefoon, spullen }: Tekening, personen: readonly Persoon[]) {
  vellen.leeg();
  personen.forEach((p, i) => {
    const { detail, drager, schaduw, zicht, groot, masker } = p;
    if (zicht === 0) return;
    if (detail === 4) voeg(stip, i);
    else if (detail < 4) for (const deel of [p.vellen, p.licht, p.midden, p.verweg][detail]!) voeg(deel, i);
    if (detail <= 1 && masker & SPULLEN) voeg(spullen[detail]!, i);
    if (detail === 2 && masker & TELEFOON) voeg(telefoon, i);
    if (groot && detail >= 2 && detail <= (drager.rolstoel ? 4 : 2)) voeg(groot, i);
    if (zicht < 0.5) return;
    if (detail <= 3) voeg(contact, i);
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

function volgInHand({ drager, detail, zicht }: Persoon, inHand: Greepding, { fiets, hoek }: Personagehouding, sec: number) {
  zetInHand(inHand, draagtLinks(drager), fiets?.greep.hoek ?? hoek, drager.schaal, sec);
  inHand.ding.visible = detail <= 2 && zicht >= 0.5;
}

/** Onthoudt hoe zichtbaar iemand is. Geeft terug of iemand daardoor anders getekend moet worden. */
function volgZicht(p: Persoon, zichtbaar = 1): boolean {
  const [was, nu] = [p.zicht, Math.min(1, Math.max(0, zichtbaar))];
  p.zicht = nu;
  const trap = (zicht: number) => (zicht === 0 ? 0 : zicht < 0.5 ? 1 : zicht < 1 ? 2 : 3);
  return trap(was) !== trap(nu);
}

const isVaag = ({ zicht }: Persoon) => zicht > 0 && zicht < 1;

const nieuwePersoon = (i: number) => ({
  beweger: maakBeweger((i * 0.618034 + 0.137) % 1),
  inHand: null,
  detail: 5 as Detail,
  schaduw: false,
  zicht: 1,
  x: 0,
  y: 0,
  z: 0,
});

/** Wat iemand draagt, en op welke vellen dat staat. */
function kiesVellen(uiterlijk: Uiterlijk, vellen: Tekening['vellen']) {
  const { gereedschap, rolstoel } = uiterlijk.accessoires;
  const vanVer = kiesVanVer(uiterlijk);
  const groot = rolstoel ? 'rolstoel' : gereedschap !== 'geen' && `gereedschap:${gereedschap}`;
  return {
    drager: maakDrager(uiterlijk),
    vellen: kiesOnderdelen(uiterlijk).map(vellen.vel),
    licht: kiesOnderdelen(uiterlijk).map((naam) => vellen.vel(naam + LICHT)),
    midden: vanVer.midden.map(vellen.vel),
    verweg: vanVer.verweg.map(vellen.vel),
    groot: groot ? vellen.vel(groot + LICHT) : null,
    masker: maakMasker(uiterlijk),
  };
}

/**
 * Tekent iedereen tegelijk. De groep moet zelf op nul blijven staan; plekken geef je mee met `zet`.
 * `detail` schaalt tot hoe ver mensen veel detail krijgen: met 0,4 is iedereen al vanaf 7 meter eenvoudiger.
 * `lamplicht` is voor wie altijd onder lampen zit, zoals in een trein: even sterk als de gloed van de wanden daar.
 * Met `zuinig` krijgt niemand de volle vorm: voor bijfiguren, zoals in een winkel of trein, naast de mensen op het station.
 */
export function maakPersonages(uiterlijken: readonly Uiterlijk[], { detail = 1, zuinig = false, lamplicht = 0 } = {}) {
  const tekening = maakTekening(Math.max(1, uiterlijken.length));
  const { groep, botten, blad, vellen, tijd } = tekening;
  const kiesDetail = maakDetailkeuze(uiterlijken.length, detail, zuinig);
  if (lamplicht > 0) tekening.zetLamplicht(lamplicht, true);
  let herindelen = true;

  const kleed = (uiterlijk: Uiterlijk) => kiesVellen(uiterlijk, vellen);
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
      // De groep staat op nul, of rijdt mee met een trein.
      const nul = groep.matrixWorld.elements;
      if (volgZicht(p, (houding.zichtbaar ?? 1) * ervoor(p.x + nul[12]!, p.y + nul[13]!, p.z + nul[14]!))) herindelen = true;
      botten.getallen[(i * BOTBLAD.breedte + BOTBLAD.zicht) * 4] = p.zicht;
      if (p.inHand) volgInHand(p, p.inHand, houding, sec);
      const vast = watInHand(p.beweger);
      if ((p.masker & IN_HAND) !== vast) {
        p.masker = (p.masker & ~IN_HAND) | vast;
        zetMasker(blad.getallen, i, p.masker);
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
      if (kiesDetail(personen, ik, groep.matrixWorld)) herindelen = true;
      if (herindelen) {
        deelIn(tekening, personen);
        tekening.verf(personen.some(isVaag));
      }
      herindelen = false;
      botten.beeld.needsUpdate = true;
    },
    /** Het licht van lampen boven je, van 0 tot de gloed van de wanden om je heen. */
    zetLamplicht: (kracht: number) => tekening.zetLamplicht(kracht),
    opruimen: tekening.opruimen,
  };
}

export type Personages = ReturnType<typeof maakPersonages>;
