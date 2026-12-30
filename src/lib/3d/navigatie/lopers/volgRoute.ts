import type { Navigatie, Plaats } from '../../wereld/typen';
import { isTrap, MAX_STAP_M } from '../staan';
import type { Wensen } from '../zoekRoute';
import { snijAf } from './afsnijden';
import type { Drukte } from './drukte';
import { metLift } from './lift';
import type { Lift } from './liftrit';
import { isLiftstuk, type Loper, type Voortgang } from './loper';
import { loopNaar } from './lopen';
import type { Poorten } from './poorten';
import { inDelen, veiligTempo } from './vaart';

/** Zo precies kom je bij een punt, of je bent er vlak langs gelopen. */
const BIJ_PUNT_M = 0.12;
const LANGS_PUNT_M = 0.7;
/** Voor een trap moet je er echt voor staan: verder opzij sta je naast het hek. */
const VOOR_TRAP_M = 0.35;
const TRAP_HOOG_M = 1;
const NAAST_TREE_M = 0.15;
const HAPER_SEC = 0.8;
/** Staat er al iemand op je eindpunt, dan is ernaast ook goed. */
const NAAST_EIND_M = 1.3;
/** Zonder vooruitgang: na zoveel seconden is naast het eindpunt goed genoeg, schuif je langs wie in de weg staat, of geef je het op. */
const NAAST_EIND_SEC = 5;
const PARDON_SEC = 2.5;
const OPGEVEN_SEC = 20;
const VOORUIT_M = 0.2;
const MAX_OMWEGEN = 2;
const LIFT_MPS = 1.2;
const VAST_SEC = 4;

/** Zonder zichtbare cabine gaat in een lift alleen de hoogte omhoog of omlaag. */
function inLift(loper: Loper, doel: Plaats, sec: number): boolean {
  const { x, y, z } = loper.plek;
  if (loper.terug || !isLiftstuk(loper.route, loper.volgende)) return false;
  const omhoog = Math.max(-LIFT_MPS * sec, Math.min(LIFT_MPS * sec, doel.y - y));
  loper.plek = Math.abs(doel.y - y) < 0.01 ? { x: doel.x, y: doel.y, z: doel.z } : { x, y: y + omhoog, z };
  [loper.vx, loper.vz, loper.stil] = [0, 0, 0];
  if (loper.plek.y === doel.y) loper.volgende++;
  return true;
}

/** Naast de trap op het perron staan is iets anders dan op die tree staan, ook al is het vlakbij. */
const zelfdeKantVanTrap = (navigatie: Navigatie, a: Plaats, b: Plaats): boolean => {
  if (Math.abs(a.y - b.y) < NAAST_TREE_M) return true;
  const [hier, daar] = [navigatie.vloerBij(a), navigatie.vloerBij(b)];
  return !hier || !daar || isTrap({ vloer: hier }) === isTrap({ vloer: daar });
};

function isBereikt(navigatie: Navigatie, { plek, route }: Loper, welke: number): boolean {
  const [punt, vorige] = [route[welke]!, route[welke - 1]];
  const [dx, dz] = [punt.x - plek.x, punt.z - plek.z];
  const ver = Math.hypot(dx, dz);
  // Een lift moet echt stilstaan op de verdieping, en je staat er helemaal in voor hij vertrekt.
  if (Math.abs(punt.y - plek.y) > (isLiftstuk(route, welke) ? 0.01 : MAX_STAP_M)) return false;
  if (ver < BIJ_PUNT_M) return true;
  if (isLiftstuk(route, welke + 1)) return false;
  // Wie door anderen opzij is geduwd, hoeft niet terug naar het precieze punt.
  const voorbij = vorige !== undefined && dx * (punt.x - vorige.x) + dz * (punt.z - vorige.z) < 0;
  const volgt = route[welke + 1];
  const genoeg = volgt && Math.abs(volgt.y - punt.y) > TRAP_HOOG_M ? VOOR_TRAP_M : LANGS_PUNT_M;
  return ver < genoeg && welke < route.length - 1 && voorbij && zelfdeKantVanTrap(navigatie, plek, punt);
}

/** Wat je doet als het niet opschiet: terug naar het vorige punt, ernaast gaan staan, of een andere weg zoeken. */
function raakLos(navigatie: Navigatie, loper: Loper, ver: number): Voortgang {
  const { route, volgende, stil, plek } = loper;
  if (stil > HAPER_SEC && volgende === route.length - 1 && !loper.terug && ver < NAAST_EIND_M) {
    [loper.volgende, loper.vx, loper.vz] = [route.length, 0, 0];
    return 'klaar';
  }
  if (stil > HAPER_SEC && volgende > 1) loper.terug = true;
  if (stil < VAST_SEC) return 'onderweg';
  const wensen: Wensen = { ...loper.wensen, stapVoorStap: true };
  const anders = loper.omwegen < MAX_OMWEGEN ? navigatie.route(plek, route.at(-1)!, wensen) : null;
  if (!anders) return 'vast';
  Object.assign(loper, { route: anders, volgende: 1, stil: 0, terug: false, omwegen: loper.omwegen + 1 });
  loper.hapert.sec = 0;
  return 'onderweg';
}

function meetHaperen({ hapert, route, volgende, plek }: Loper, sec: number): number {
  const ver = Math.hypot(route[volgende]!.x - plek.x, route[volgende]!.z - plek.z);
  const verder = hapert.punt !== volgende || ver < hapert.dichtst - VOORUIT_M;
  if (verder) Object.assign(hapert, { punt: volgende, dichtst: ver, sec: 0 });
  else hapert.sec += sec;
  return hapert.sec;
}

function zetVerder(
  navigatie: Navigatie, loper: Loper, sec: number, drukte?: Drukte, liften?: readonly Lift[], poorten?: Poorten,
): Voortgang {
  while (loper.volgende < loper.route.length && isBereikt(navigatie, loper, loper.volgende)) loper.volgende++;
  if (loper.wensen?.overGrond && !loper.terug && !loper.poort && !loper.lift) snijAf(navigatie, loper);
  // Wie het eind heeft gehaald, hoeft ook niet meer terug.
  if (loper.terug && (loper.volgende >= loper.route.length || isBereikt(navigatie, loper, loper.volgende - 1))) loper.terug = false;
  // Wie bij een poortje staat, maakt dat eerst af; anders leggen de lift erachter en het poortje om beurten de route om.
  const metCabine = liften && !loper.poort ? metLift(navigatie, loper, sec, liften, drukte) : null;
  const bezig = metCabine ?? poorten?.loop(navigatie, loper, sec, drukte);
  if (bezig) return bezig;
  const { route, volgende, terug, plek } = loper;
  const doel = route[terug ? volgende - 1 : volgende];
  if (!doel) {
    [loper.vx, loper.vz] = [0, 0];
    return 'klaar';
  }
  if (!liften && inLift(loper, doel, sec)) return 'onderweg';
  const ver = Math.hypot(doel.x - plek.x, doel.z - plek.z);
  const laatste = volgende === route.length - 1;
  const hapert = meetHaperen(loper, sec);
  loopNaar(navigatie, loper, doel, sec, { drukte: hapert > PARDON_SEC ? undefined : drukte, stop: laatste });
  // Ook wie even terugstapt, is er pas vlak bij het eind zelf, niet bij het vorige punt.
  if (laatste && !terug && ver < NAAST_EIND_M && hapert > NAAST_EIND_SEC) {
    [loper.volgende, loper.vx, loper.vz] = [route.length, 0, 0];
    return 'klaar';
  }
  if (hapert > OPGEVEN_SEC) loper.stil = VAST_SEC;
  return loper.stil === 0 ? 'onderweg' : raakLos(navigatie, loper, ver);
}

/**
 * Zet iemand een stukje verder op zijn route, rustig om anderen heen. Loopt nooit van de vloer af.
 * Wie rent, remt af voor een bocht en gaat een trage beeldwissel in stukjes door.
 * `liften`: wie meerijdt roept, wacht en volgt de cabine; zonder deze lijst gaat iemand vanzelf omhoog.
 * `poorten`: wie een dicht poortje op zijn weg vindt, sluit aan en checkt in; zonder deze lijst blijft hij ervoor staan.
 */
export function volgRoute(
  navigatie: Navigatie, loper: Loper, sec: number, drukte?: Drukte, liften?: readonly Lift[], poorten?: Poorten,
): Voortgang {
  const { tempo } = loper;
  const delen = inDelen(loper, sec);
  let stand: Voortgang = 'onderweg';
  for (let i = 0; i < delen && stand === 'onderweg'; i++) {
    loper.tempo = veiligTempo(loper);
    stand = zetVerder(navigatie, loper, sec / delen, drukte, liften, poorten);
    loper.tempo = tempo;
  }
  return stand;
}
