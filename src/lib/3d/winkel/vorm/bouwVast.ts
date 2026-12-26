import * as THREE from 'three';
import { isGezellig, type Indeling, type Meubel } from '../indeling/typen';
import type { Productvel } from '../product/productvel';
import { bouwAchterwand, bouwKoffiehoek, bouwLuikwand, bouwToonbank, bouwVitrine } from './balie';
import { Bouwer } from './bouwer';
import { bouwHekjes, bouwZelfscan } from './kassa';
import { bouwKoeling, hangPrijzen, type Werk } from './koeling';
import { maakGezellig } from './gezellig';
import { bouwRuimte, hangAffiches, legVloer } from './ruimte';
import { maakRuiten } from './ruiten';
import { bouwBak, bouwFruit, bouwMandjes, bouwRek, bouwSchap } from './schap';
import { Vel } from './vel';
import { kiesVloer } from './grond/vloerverf';
import { maakVloerschaduw } from './grond/vloerschaduw';
import { bouwBar, bouwServies, bouwTafel, bouwTafelVer } from './zithoek';
import { maakGloed, maakVerf, type Winkellicht } from './verf';

function bouwMeubel(werk: Werk, meubel: Meubel, { soort }: Indeling, naam: string) {
  switch (meubel.soort) {
    case 'koeling': return bouwKoeling(werk, meubel);
    case 'schap': return bouwSchap(werk, meubel);
    case 'rek': return bouwRek(werk, meubel);
    case 'fruit': return bouwFruit(werk, meubel);
    case 'bak': return bouwBak(werk, meubel);
    case 'mandjes': return bouwMandjes(werk, meubel);
    case 'zelfscan': return bouwZelfscan(werk, meubel);
    case 'koffie': return bouwKoffiehoek(werk, meubel);
    case 'toonbank': return bouwToonbank(werk, meubel, soort === 'koffie' || soort === 'bakker');
    case 'vitrine': return bouwVitrine(werk, meubel);
    case 'achterwand': return bouwAchterwand(werk, meubel);
    case 'bar': return bouwBar(werk, meubel);
    case 'servies': return bouwServies(werk, meubel);
    case 'luikwand': return bouwLuikwand(werk, meubel, naam);
    default: return undefined;
  }
}

interface Opzet {
  indeling: Indeling;
  naam: string;
  tint: string;
  producten: Productvel;
  licht: Winkellicht;
}

/** Alles in de winkel dat stilstaat, samengevoegd tot vijf vormen: vloer, schaduw, meubels, wat licht geeft en glas. */
export function bouwVast({ indeling, naam, tint, producten, licht }: Opzet) {
  const vel = new Vel(2048, 1536);
  const werk: Werk = { bouw: new Bouwer(vel), gloed: new Bouwer(vel), vel, tint };
  const tafels = indeling.meubels.filter(({ soort }) => soort === 'tafel');
  // Volgorde: tafels van dichtbij, al het andere, tafels van ver. Zo is dichtbij het begin en veraf het eind van één vorm.
  for (const tafel of tafels) bouwTafel(werk, tafel);
  const naTafels = werk.bouw.lengte;
  const grond = new Bouwer(vel);
  legVloer(grond, indeling);
  bouwRuimte(werk, indeling);
  hangAffiches(werk, indeling, producten);
  if (isGezellig(indeling.soort)) maakGezellig(werk, indeling);
  for (const meubel of indeling.meubels) bouwMeubel(werk, meubel, indeling, naam);
  if (indeling.sluis) bouwHekjes(werk, indeling.sluis, indeling.hoog);
  hangPrijzen(werk, indeling.vakken);
  const voorVer = werk.bouw.lengte;
  for (const tafel of tafels) bouwTafelVer(werk, tafel);

  const vloerverf = maakVerf(licht, { vloer: kiesVloer(indeling), glans: isGezellig(indeling.soort) ? 0.1 : 0.24 });
  const vloer = new THREE.Mesh(grond.maak(), vloerverf);
  const meubels = new THREE.Mesh(werk.bouw.maak(), maakVerf(licht, { kaart: vel.kaart }));
  const gloed = new THREE.Mesh(werk.gloed.maak(), maakGloed(vel.kaart));
  const groep = new THREE.Group().add(vloer, meubels, gloed);
  // Van veraf zie je dit niet: dan slaan we het over.
  const fijn = new THREE.Group();
  groep.add(fijn);
  if (indeling.soort !== 'snacks') fijn.add(maakVloerschaduw(indeling));
  const ruiten = maakRuiten(indeling);
  if (ruiten) {
    const glas = new THREE.Mesh(ruiten, maakVerf(licht, { glas: true }));
    glas.renderOrder = 3;
    fijn.add(glas);
  }
  const zetVer = (ver: boolean) => {
    fijn.visible = !ver;
    meubels.geometry.setDrawRange(ver ? naTafels : 0, ver ? Infinity : voorVer);
  };
  zetVer(false);
  return { groep, vloer, vel, zetVer };
}
