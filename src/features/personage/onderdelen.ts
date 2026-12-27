import { BROEKKLEUREN, HAARKLEUREN, HUIDEN, OOGKLEUREN, SCHOENKLEUREN, STOFKLEUREN } from '@/lib/3d/personage/kleuren';
import type { Uiterlijk } from '@/lib/3d/personage/uiterlijk';
import { jaNee, kleur, kleurOfGeen, maat, vorm, type Keuzegroep } from './keuzes';

export interface Onderdeel {
  naam: string;
  /** Kijk je van dichtbij naar het gezicht? */
  dichtbij: boolean;
  groepen: Keuzegroep[];
}

type Telt = Keuzegroep['telt'];

/** Gewone lengte in meters per leeftijd; "kort" en "lang" tellen daarvandaan. */
const LENGTE: Record<Uiterlijk['lijf']['leeftijd'], number> = { kind: 1.28, tiener: 1.66, volwassen: 1.75, oud: 1.69 };

const bloot: Telt = (u) => u.haar.soort !== 'hoofddoek';
const metHaar: Telt = (u) => bloot(u) && (u.haar.soort !== 'kaal' || u.haar.baard !== 'geen');
const zonderJurk: Telt = (u) => u.kleding.boven.soort !== 'jurk';
const metJas: Telt = (u) => u.kleding.jas.soort !== 'geen';
const metHoed: Telt = (u) => bloot(u) && u.accessoires.hoed.soort !== 'geen';
const metTas: Telt = (u) => u.accessoires.tas.soort !== 'geen';
const teVoet: Telt = (u) => !u.accessoires.rolstoel;
const zonderKoffer: Telt = (u) => teVoet(u) && u.accessoires.koffer === null;

const GEZICHTEN = { ovaal: 'Ovaal', rond: 'Rond', hoekig: 'Hoekig', smal: 'Smal', hart: 'Hartvormig' };
const BRILLEN = { geen: 'Geen', rond: 'Rond', recht: 'Recht' };

const GEZICHT = [
  vorm('Vorm van je gezicht', GEZICHTEN, (u) => u.gezicht.vorm, (u, w) => (u.gezicht.vorm = w)),
  kleur('Huid', HUIDEN, (u) => u.gezicht.huid, (u, w) => (u.gezicht.huid = w)),
  kleur('Ogen', OOGKLEUREN, (u) => u.gezicht.ogen, (u, w) => (u.gezicht.ogen = w)),
  vorm('Bril', BRILLEN, (u) => u.accessoires.bril, (u, w) => (u.accessoires.bril = w)),
];

const KAPSELS = {
  kort: 'Kort',
  scheiding: 'Scheiding',
  opgeschoren: 'Opgeschoren',
  krullen: 'Krullen',
  afro: 'Afro',
  bob: 'Bob',
  golvend: 'Golvend',
  lang: 'Lang',
  staart: 'Staart',
  knot: 'Knot',
  dubbeleknot: 'Twee knotjes',
  vlechten: 'Vlechten',
  dreads: 'Dreadlocks',
  kaal: 'Kaal',
  hoofddoek: 'Hoofddoek',
};
const BAARDEN = { geen: 'Geen', stoppels: 'Stoppels', snor: 'Snor', kort: 'Korte baard', vol: 'Volle baard' };

const HAAR = [
  vorm('Kapsel', KAPSELS, (u) => u.haar.soort, (u, w) => (u.haar.soort = w)),
  kleur('Haarkleur', HAARKLEUREN, (u) => u.haar.kleur, (u, w) => (u.haar.kleur = w), metHaar),
  kleur(
    'Kleur hoofddoek',
    STOFKLEUREN,
    (u) => u.accessoires.hoed.kleur,
    (u, w) => (u.accessoires.hoed.kleur = w),
    (u) => !bloot(u),
  ),
  vorm('Baard of snor', BAARDEN, (u) => u.haar.baard, (u, w) => (u.haar.baard = w)),
];

const LEEFTIJDEN = { kind: 'Kind', tiener: 'Tiener', volwassen: 'Volwassen', oud: 'Ouder' };

const LIJF = [
  vorm('Leeftijd', LEEFTIJDEN, (u) => u.lijf.leeftijd, (u, w) => {
    u.lijf.lengte += LENGTE[w] - LENGTE[u.lijf.leeftijd];
    u.lijf.leeftijd = w;
  }),
  maat(
    'Lengte',
    { Kort: -0.1, Gemiddeld: 0, Lang: 0.1 },
    (u) => u.lijf.lengte - LENGTE[u.lijf.leeftijd],
    (u, w) => (u.lijf.lengte = LENGTE[u.lijf.leeftijd] + w),
  ),
  maat('Bouw', { Slank: 0.1, Gemiddeld: 0.4, Stevig: 0.8 }, (u) => u.lijf.bouw, (u, w) => (u.lijf.bouw = w)),
  maat('Figuur', { 'Brede schouders': 0.12, Recht: 0.5, 'Brede heupen': 0.9 }, (u) => u.lijf.vorm, (u, w) => (u.lijf.vorm = w)),
];

const BOVEN = { shirt: 'T-shirt', overhemd: 'Overhemd', trui: 'Trui', coltrui: 'Coltrui', hoodie: 'Hoodie', jurk: 'Jurk' };
const PATRONEN = { effen: 'Effen', strepen: 'Strepen', ruit: 'Ruit', brei: 'Gebreid', rib: 'Ribstof', denim: 'Spijkerstof' };
const JASSEN = {
  geen: 'Geen',
  jack: 'Jack',
  winterjas: 'Winterjas',
  regenjas: 'Regenjas',
  bodywarmer: 'Bodywarmer',
  mantel: 'Lange jas',
  blazer: 'Colbert',
};
const ONDER = {
  jeans: 'Spijkerbroek',
  recht: 'Rechte broek',
  wijd: 'Wijde broek',
  kort: 'Korte broek',
  rok: 'Rok',
  langerok: 'Lange rok',
};
const SCHOENEN = { sneakers: 'Sneakers', nette: 'Nette schoenen', enkellaarsjes: 'Enkellaarsjes', laarzen: 'Laarzen' };

const KLEDING = [
  vorm('Bovenkleding', BOVEN, (u) => u.kleding.boven.soort, (u, w) => (u.kleding.boven.soort = w)),
  kleur('Kleur bovenkleding', STOFKLEUREN, (u) => u.kleding.boven.kleur, (u, w) => (u.kleding.boven.kleur = w)),
  vorm('Patroon', PATRONEN, (u) => u.kleding.boven.patroon, (u, w) => (u.kleding.boven.patroon = w)),
  vorm<Uiterlijk['kleding']['jas']['soort']>('Jas', JASSEN, (u) => u.kleding.jas.soort, (u, w) => (u.kleding.jas.soort = w)),
  kleur('Kleur jas', STOFKLEUREN, (u) => u.kleding.jas.kleur, (u, w) => (u.kleding.jas.kleur = w), metJas),
  vorm('Broek of rok', ONDER, (u) => u.kleding.onder.soort, (u, w) => (u.kleding.onder.soort = w), zonderJurk),
  kleur('Kleur broek of rok', BROEKKLEUREN, (u) => u.kleding.onder.kleur, (u, w) => (u.kleding.onder.kleur = w), zonderJurk),
  vorm('Schoenen', SCHOENEN, (u) => u.kleding.schoenen.soort, (u, w) => (u.kleding.schoenen.soort = w)),
  kleur('Kleur schoenen', SCHOENKLEUREN, (u) => u.kleding.schoenen.kleur, (u, w) => (u.kleding.schoenen.kleur = w)),
];

type Accessoires = Uiterlijk['accessoires'];
const HOEDEN = { geen: 'Niets', muts: 'Muts', pet: 'Pet', hoed: 'Hoed', kerstmuts: 'Kerstmuts' };
const TASSEN = { geen: 'Geen', rugzak: 'Rugzak', schoudertas: 'Schoudertas', draagtas: 'Draagtas', heuptas: 'Heuptas' };

function zetRolstoel({ accessoires }: Uiterlijk, kleur: string | null) {
  if (kleur) accessoires.rolstoel = kleur;
  else delete accessoires.rolstoel;
}

const EXTRA = [
  vorm<Accessoires['hoed']['soort']>(
    'Op je hoofd',
    HOEDEN,
    (u) => u.accessoires.hoed.soort,
    (u, w) => (u.accessoires.hoed.soort = w),
    bloot,
  ),
  kleur('Kleur op je hoofd', STOFKLEUREN, (u) => u.accessoires.hoed.kleur, (u, w) => (u.accessoires.hoed.kleur = w), metHoed),
  vorm('Tas', TASSEN, (u) => u.accessoires.tas.soort, (u, w) => (u.accessoires.tas.soort = w)),
  kleur('Kleur tas', STOFKLEUREN, (u) => u.accessoires.tas.kleur, (u, w) => (u.accessoires.tas.kleur = w), metTas),
  kleurOfGeen('Sjaal', STOFKLEUREN, (u) => u.accessoires.sjaal, (u, w) => (u.accessoires.sjaal = w), bloot),
  kleurOfGeen('Rolstoel', STOFKLEUREN, (u) => u.accessoires.rolstoel ?? null, zetRolstoel),
  kleurOfGeen('Rolkoffer', STOFKLEUREN, (u) => u.accessoires.koffer, (u, w) => (u.accessoires.koffer = w), teVoet),
  jaNee('Koptelefoon', (u) => u.accessoires.koptelefoon, (u, w) => (u.accessoires.koptelefoon = w)),
  jaNee('Wandelstok', (u) => u.accessoires.stok, (u, w) => (u.accessoires.stok = w), zonderKoffer),
];

export const ONDERDELEN: Onderdeel[] = [
  { naam: 'Gezicht', dichtbij: true, groepen: GEZICHT },
  { naam: 'Haar', dichtbij: true, groepen: HAAR },
  { naam: 'Lijf', dichtbij: false, groepen: LIJF },
  { naam: 'Kleding', dichtbij: false, groepen: KLEDING },
  { naam: 'Extra', dichtbij: false, groepen: EXTRA },
];
