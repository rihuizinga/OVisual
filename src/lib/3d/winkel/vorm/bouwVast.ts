import * as THREE from 'three';
import { isGezellig, isMuur, type Indeling, type Meubel } from '../indeling/typen';
import { bouwAchterwand, bouwKoffiehoek, bouwLuikwand, bouwToonbank, bouwVitrine } from './balie';
import { ZAKEN } from '../indeling/zaken';
import type { Werk as Stukwerk } from '../werk';
import { Bouwer } from './bouwer';
import { bouwHekjes, bouwZelfscan } from './kassa';
import { bouwKoeling, hangPrijzen, type Werk } from './koeling';
import { achterwand, maakGezellig, zijbord } from './gezellig';
import { bouwKoelwand } from './kiosk/koelwand';
import { bouwBank } from './grill/bank';
import { bouwKookkast } from './grill/kast';
import { bouwPui } from './pui/bouwPui';
import { bouwRuimte, hangAffiches, legVloer } from './ruimte';
import { bouwBak, bouwFruit, bouwMandjes, bouwRek, bouwSchap } from './schap';
import { stijlVan } from './stijl/stijl';
import { Vel } from './vel';
import { kiesVloer } from './grond/vloerverf';
import { maakVloerschaduw } from './grond/vloerschaduw';
import { bouwBar, bouwServies, bouwTafel, bouwTafelVer, stoelkeuze } from './zithoek';
import { maakGloed, maakVerf, type Winkellicht } from './verf';

function bouwMeubel(werk: Werk, meubel: Meubel, { kaart, soort }: Indeling, naam: string) {
  switch (meubel.soort) {
    case 'koeling': return bouwKoeling(werk, meubel);
    case 'koelwand': return bouwKoelwand(werk, meubel);
    case 'schap': return bouwSchap(werk, meubel);
    case 'rek': return bouwRek(werk, meubel);
    case 'fruit': return bouwFruit(werk, meubel);
    case 'bak': return bouwBak(werk, meubel);
    case 'mandjes': return bouwMandjes(werk, meubel);
    case 'zelfscan': return bouwZelfscan(werk, meubel);
    case 'koffie': return bouwKoffiehoek(werk, meubel);
    case 'toonbank': return bouwToonbank(werk, meubel, kaart, stijlVan(soort));
    case 'vitrine': return bouwVitrine(werk, meubel);
    case 'achterwand': return bouwAchterwand(werk, meubel, ZAKEN[soort].eten !== undefined);
    case 'bar': return bouwBar(werk, meubel);
    case 'bank': return bouwBank(werk, meubel);
    case 'grill': return bouwKookkast(werk, meubel, ZAKEN[soort].eten!.toestel);
    case 'servies': return bouwServies(werk, meubel);
    case 'luikwand': return bouwLuikwand(werk, meubel, naam);
    default: return undefined;
  }
}

/** Vanaf zo ver buiten de winkel laten we kleine dingen weg, en zijn de tafels en stoelen eenvoudiger. */
export const VER_M = 15;
const GROVE_TAFELS_M = 6;

interface Opzet {
  indeling: Indeling;
  naam: string;
  tint: string;
  licht: Winkellicht;
}

interface Vast {
  groep: THREE.Group;
  vloer: THREE.Mesh;
  vel: Vel;
  /** Wat je alleen van dichtbij ziet. */
  fijn: THREE.Group;
  /** Hoe ver buiten de winkel de speler is. */
  zetVer: (meter: number) => void;
}

/** Alles in de winkel dat stilstaat, samengevoegd tot vier vormen: vloer, schaduw, meubels en wat licht geeft. */
export function* bouwVast({ indeling, naam, tint, licht }: Opzet): Stukwerk<Vast> {
  const vel = new Vel(2048, 1536, false, stijlVan(indeling.soort).hout);
  const werk: Werk = { bouw: new Bouwer(vel), gloed: new Bouwer(vel), vel, tint };
  const tafels = indeling.meubels.filter(({ soort }) => soort === 'tafel');
  // Volgorde: tafels van dichtbij, al het andere, tafels van ver. Zo is dichtbij het begin en veraf het eind van één vorm.
  const stoelen = stoelkeuze(indeling);
  tafels.forEach((tafel, i) => bouwTafel(werk, tafel, stoelen(i)));
  const naTafels = werk.bouw.lengte;
  const grond = new Bouwer(vel);
  legVloer(grond, indeling);
  yield;
  bouwRuimte(werk, indeling);
  yield;
  yield* hangAffiches(werk, indeling);
  yield;
  if (isGezellig(indeling.soort)) maakGezellig(werk, indeling);
  else if (ZAKEN[indeling.soort].waren?.kaart) zijbord(werk, indeling);
  else if (indeling.kaart.length > 0) achterwand(werk, indeling);
  for (const meubel of indeling.meubels) {
    yield;
    bouwMeubel(werk, meubel, indeling, naam);
  }
  yield;
  if (indeling.sluis) bouwHekjes(werk, indeling.sluis, indeling.hoog);
  bouwPui(werk, indeling, naam);
  yield* hangPrijzen(werk, indeling.vakken);
  yield;
  const voorVer = werk.bouw.lengte;
  tafels.forEach((tafel, i) => bouwTafelVer(werk, tafel, stoelen(i)));

  const vloerverf = maakVerf(licht, { vloer: kiesVloer(indeling), glans: isGezellig(indeling.soort) ? 0.1 : 0.24 });
  const vloer = new THREE.Mesh(grond.maak(), vloerverf);
  const meubels = new THREE.Mesh(werk.bouw.maak(), maakVerf(licht, { kaart: vel.kaart }));
  const gloed = new THREE.Mesh(werk.gloed.maak(), maakGloed(vel.kaart));
  const groep = new THREE.Group().add(vloer, meubels, gloed);
  // Van veraf zie je dit niet: dan slaan we het over.
  const fijn = new THREE.Group();
  groep.add(fijn);
  if (!isMuur(indeling.soort)) fijn.add(maakVloerschaduw(indeling));
  const zetVer = (meter: number) => {
    fijn.visible = meter <= VER_M;
    const grof = meter > GROVE_TAFELS_M;
    meubels.geometry.setDrawRange(grof ? naTafels : 0, grof ? Infinity : voorVer);
  };
  zetVer(0);
  return { groep, vloer, vel, fijn, zetVer };
}
