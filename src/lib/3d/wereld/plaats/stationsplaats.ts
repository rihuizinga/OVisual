import { voegBibliotheekToe } from '../../omgeving/bijzonder/campus/hindernissen';
import * as THREE from 'three';
import type { Coordinaat, Plattegrond, Voorziening } from '@/services/ov/types';
import { busbanenBij } from '../../bus/busbanen';
import { maakNavigatie, metDraad, metOphoging, vloerenVanPlattegrond, type RustigeNavigatie } from '../../navigatie';
import { maakStraathoogte, type Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn, maakProjectie } from '../../spoor/wereld';
import { voltooi, type Werk } from '../../navigatie/werk';
import { werkStationswereld } from '../../station/bouwStationswereld';
import { meetSporen } from '../../station/delft/plan';
import { isOndergronds } from '../../station/lagen';
import { isWerkendeWinkel } from '../../winkel/station/richtWinkelsIn';
import type { Stationswereld } from '../../station/typen';
import { stadsdoelen } from '../waar/stadsdoelen';
import type { Navigatie, Plaats, Stand, Vloer } from '../typen';
import { bouwGewoonStation } from './gewoonStation';
import { opSpoorvrij, zoekSpoorvrij, type Spoorvrij } from '../aarde/spoorvrij';
import { maakBijDeur } from './bijDeur';
import { krijgtStraten } from './metStraten';
import { zoekLandingsplekken } from './landing';
import type { Vrij } from './muren';
import { werkRuimte, type Ruimte } from './ruimte';
import { maakStraat, type Straat } from './straat';

/** Een station waar je echt kunt rondlopen: het beeld, de vloeren en waar de camera niet doorheen mag. */
export interface Stationsplaats {
  code: string;
  naam: string;
  midden: Coordinaat;
  wereld: Stationswereld;
  navigatie: RustigeNavigatie;
  ruimte: Ruimte;
  straat: Straat;
  /** Hoe hoog de stoep ergens ligt: "onder de grond" begint dus niet overal bij nul. */
  grond: Straathoogte;
  spoorvrij: Spoorvrij;
  /** Komen er echte straten rond dit station? Zo niet, dan blijft het bij smalle paden. */
  metStraten: boolean;
  /** Hier begin je: buiten, met je gezicht naar de ingang. */
  begin: Stand;
  /** Is er een dak boven deze plek? */
  binnen: (plek: Plaats) => boolean;
}

export interface Stationsgegevens {
  code: string;
  naam: string;
  plattegrond: Plattegrond;
  voorzieningen: readonly Voorziening[];
}

/** Plein voor de ingangen van Delft, in het stelsel van het station. */
const PLEIN_DELFT: Punt[] = [[-17, 21.4], [29.4, 21.4], [29.6, -14.6], [23.35, -13.4], [23.25, 13.75], [-16.6, 13.85]];

function pleinVan(kaart: Plattegrond, gaten: Punt[][], hoogte: Straathoogte): Vloer[] {
  const stelsel = meetSporen(kaart)?.stelsel;
  if (!stelsel) return [];
  return [{ id: 'plein', soort: 'straat', hoogte, gaten, vlak: PLEIN_DELFT.map(([v, u]) => stelsel.naarWereld(v, u)) }];
}

/** Smalle paden rond een station met een eigen gebouw; binnen de muren en op hellingen gelden alleen de vloeren van het gebouw zelf. */
function padenVan(kaart: Plattegrond, openingen: Punt[][], grond: Straathoogte): Vloer[] {
  const { vloeren } = vloerenVanPlattegrond(kaart, maakProjectie(kaart.station));
  return vloeren.filter(({ soort }) => soort === 'straat').map(metOphoging(grond))
    .map((vloer) => ({ ...vloer, gaten: [...(vloer.gaten ?? []), ...openingen] }));
}

/** Hier is een gebouw op de kaart niet massief: het station heeft er zelf een hal, een trap of een doorgang. */
const hol = ({ vervangt, gaten, vloeren }: Stationswereld): Punt[][] =>
  [...vervangt, ...gaten, ...vloeren.filter(({ soort }) => soort === 'gang').map(({ vlak }) => [...vlak])];

const DAK_M = 14;

function maakBinnen({ vervangt, openlucht = [] }: Stationswereld, ruimte: Ruimte, grond: Straathoogte) {
  return ({ x, y, z }: Plaats): boolean => {
    if (openlucht.some((vlak) => ligtIn([x, z], vlak))) return false;
    if (y < grond(x, z) - 1 || vervangt.some((vlak) => ligtIn([x, z], vlak))) return true;
    for (let hoog = 2.2; hoog < DAK_M; hoog += 0.4) if (ruimte.dicht(x, y + hoog, z)) return true;
    return false;
  };
}

const TERUG_M = 7;

/** Een stukje van de ingang af, zodat je het gebouw voor je ziet. */
function kiesBegin({ plekken, perrons }: Stationswereld, navigatie: Navigatie): Stand {
  const plek = plekken.find(({ soort }) => soort === 'ingang') ?? plekken.find(({ soort }) => soort === 'wachtplek');
  if (plek) {
    const { x, y, z, hoek } = plek;
    const na = navigatie.stap({ x, y, z }, -Math.sin(hoek) * TERUG_M, Math.cos(hoek) * TERUG_M);
    return { ...na, hoek };
  }
  const [x, z] = perrons[0]?.vlak[0] ?? [0, 0];
  return { x, y: perrons[0]?.y ?? 0, z, hoek: 0 };
}

/** Het stuk wereld waar de camera op muren moet letten. */
function kaderVan(vloeren: readonly Vloer[], eigen: boolean): THREE.Box3 {
  const kader = new THREE.Box3();
  for (const { vlak, hoogte } of vloeren) {
    if (eigen && vlak.some(([x, z]) => Math.hypot(x, z) > 280)) continue;
    for (const [x, z] of vlak) kader.expandByPoint(new THREE.Vector3(x, hoogte(x, z), z));
  }
  kader.max.y += 12;
  return kader;
}

export const bouwStationsplaats = (gegevens: Stationsgegevens, grond?: Straathoogte): Stationsplaats =>
  voltooi(werkStationsplaats(gegevens, grond));

/** Hetzelfde in kleine hapjes, zodat je kunt doorlopen terwijl het volgende station wordt gebouwd. */
export function* werkStationsplaats(
  { code, naam, plattegrond, voorzieningen }: Stationsgegevens, grond: Straathoogte = maakStraathoogte(plattegrond.station),
): Werk<Stationsplaats> {
  // Zonder eigen gebouw komt alles rechtstreeks van de kaart.
  const gebouw = yield* werkStationswereld(plattegrond, code, {
    voorzieningen, eigenInrichting: isWerkendeWinkel, poortjesDicht: true, algemeen: true,
  });
  yield;
  const eigen = gebouw !== null;
  const wereld = gebouw ?? bouwGewoonStation(plattegrond);
  const openingen = [...wereld.vervangt, ...wereld.gaten, ...busbanenBij(code, plattegrond.station)];
  if (eigen) wereld.vloeren.push(...pleinVan(plattegrond, wereld.gaten, grond));
  const paden = eigen ? padenVan(plattegrond, openingen, grond) : [];
  const navigatie = metDraad(maakNavigatie(wereld), wereld);
  const bieb = voegBibliotheekToe(plattegrond.station, navigatie);
  const ruimOp = wereld.opruimen;
  wereld.opruimen = () => {
    bieb?.weghalen();
    navigatie.stopDraad();
    ruimOp();
  };
  yield;
  const eigenRuimte = yield* werkRuimte(wereld.groep, kaderVan([...wereld.vloeren, ...paden], eigen));
  const overdekt = maakBinnen(wereld, eigenRuimte, grond);
  const binnen = (plek: Plaats) => bieb?.binnen(plek) || overdekt(plek);
  const vervangt = hol(wereld);
  if (bieb) vervangt.push(bieb.omtrek);
  const haalPadenWeg = navigatie.voegToe({ vloeren: paden });
  const buiten = [...wereld.vloeren, ...paden]
    .filter(({ soort }) => soort === 'straat' || (soort === 'perron' && !isOndergronds(plattegrond)));
  yield;
  const landingsplekken = zoekLandingsplekken(buiten, navigatie, (_, plek) => !binnen(plek));
  const begin = kiesBegin(wereld, navigatie);
  const inDeStad = stadsdoelen(plattegrond.station, code, () => 'klaar').flatMap(({ bestemmingen }) => bestemmingen);
  const doelen = inDeStad.flatMap(({ plekken }) => plekken);
  yield;
  const straat = maakStraat({
    plattegrond, navigatie, paden, haalPadenWeg, grond, begin, doelen, landingsplekken, binnen, openingen, vervangt,
  });
  const spoorvrij = zoekSpoorvrij(wereld);
  const opStraat = (x: number, y: number, z: number) => straat.dicht(x, y, z) && !opSpoorvrij(spoorvrij, x, z);
  /** Boven het spoor staat geen huis, ook als de kaart dat zegt. */
  const vrijOpStraat: Vrij = (van, richting, ver) => {
    const raak = straat.vrij(van, richting, ver);
    return raak < ver && opSpoorvrij(spoorvrij, van.x + richting.x * raak, van.z + richting.z * raak) ? ver : raak;
  };
  return {
    code, naam, spoorvrij, metStraten: krijgtStraten(code, wereld), wereld, navigatie, binnen, straat, grond, begin,
    midden: plattegrond.station,
    ruimte: {
      bijDeur: maakBijDeur(wereld.vloeren),
      dicht: (x, y, z) => eigenRuimte.dicht(x, y, z) || opStraat(x, y, z) || !!bieb?.dicht(x, y, z),
      vrij: (van, richting, ver) => vrijOpStraat(van, richting, eigenRuimte.vrij!(van, richting, bieb?.vrij(van, richting, ver) ?? ver)),
    },
  };
}
