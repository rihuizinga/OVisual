import * as THREE from 'three';
import type { Indeling, Meubel } from '../indeling/typen';
import type { Productvel } from '../product/productvel';
import { bouwAchterwand, bouwKoffiehoek, bouwLuikwand, bouwTafel, bouwToonbank, bouwVitrine } from './balie';
import { Bouwer } from './bouwer';
import { bouwHekjes, bouwZelfscan } from './kassa';
import { bouwKoeling, hangPrijzen, type Werk } from './koeling';
import { bouwRuimte, hangAffiches, legMat, legVloer } from './ruimte';
import { maakRuiten } from './ruiten';
import { bouwBak, bouwFruit, bouwMandjes, bouwRek, bouwSchap } from './schap';
import { Vel } from './vel';
import { maakVloerschaduw } from './vloerschaduw';
import { maakGloed, maakVerf, type Winkellicht } from './verf';

function bouwMeubel(werk: Werk, meubel: Meubel, { soort, kaart }: Indeling, naam: string) {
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
    case 'achterwand': return bouwAchterwand(werk, meubel, naam, kaart);
    case 'tafel': return bouwTafel(werk, meubel);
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
  const grond = new Bouwer(vel);
  legVloer(grond, werk, indeling);
  legMat(werk, indeling);
  bouwRuimte(werk, indeling);
  hangAffiches(werk, indeling, producten);
  for (const meubel of indeling.meubels) bouwMeubel(werk, meubel, indeling, naam);
  if (indeling.sluis) bouwHekjes(werk, indeling.sluis, indeling.hoog);
  hangPrijzen(werk, indeling.vakken);

  const vloer = new THREE.Mesh(grond.maak(), maakVerf(licht, { kaart: vel.kaart, glans: 0.3 }));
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
  return { groep, vloer, fijn, vel };
}
