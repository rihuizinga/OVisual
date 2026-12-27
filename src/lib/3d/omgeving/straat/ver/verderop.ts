import * as THREE from 'three';
import { samen } from '@/services/omgeving/centrum';
import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie, STRAAL_M } from '../../../spoor/wereld';
import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis, Plaats } from '../../../wereld/typen';
import type { Buitenspullen } from '../../spullen';
import { maakBuitengrond } from '../buitengrond';
import { leesKaart, type Kaartstuk } from '../kaart/leesKaart';
import { ZICHT_M } from '../rekenStraat';
import type { Gronddeel } from '../typen';

/** Zo ver voor de eerste straat beginnen we met bouwen, en zo ver erna gaat alles weer weg om geheugen te sparen. */
const [BOUW_M, WEG_M] = [ZICHT_M + 90, ZICHT_M + 190];

/** Een stuk stad dat er later bij komt, en wie hoort waar je daar omheen moet lopen. */
export interface Aanbouw {
  stukken: readonly Kaartstuk[];
  spullen: Buitenspullen;
  bijHindernissen: (hindernissen: Hindernis[]) => void;
}

interface Opzet {
  midden: Coordinaat;
  /** Straten die niet op de stationskaart staan, zoals het oude centrum van Delft. */
  stukken: readonly Kaartstuk[];
  /** Bomen en bankjes daar; `null` zolang ze er niet zijn. */
  spullen: () => Buitenspullen | null;
  /** De wijde luchtfoto, die voor de straten plaatsmaakt, en de halve breedte ervan. */
  grond: Parameters<typeof maakBuitengrond>[0]['grond'] & { fotoKlaar?: Promise<void> };
  straal: number;
  vraagBeeld: () => void;
  /** Waar je omheen moet lopen. */
  bijHindernissen: (hindernissen: Hindernis[]) => void;
}

/** Hoe ver een plek buiten het gebied van deze stukken ligt; 0 erbinnen. */
export function maakAfstand(stukken: readonly Kaartstuk[], midden: Coordinaat) {
  const naar = maakProjectie(midden);
  const gebied = new THREE.Box2();
  const hier = new THREE.Vector2();
  // Eén reuzenstuk, zoals een vaart, mag het gebied niet oprekken: van elk stuk telt alleen het eerste punt.
  for (const { randen, elders } of stukken) if (randen[0]?.[0] && !elders) gebied.expandByPoint(hier.set(...naar([...randen[0][0]])));
  return ([x, z]: Punt) => gebied.distanceToPoint(hier.set(x, z));
}

type Straat = ReturnType<typeof maakBuitengrond>;
type Gelezen = { delen: Gronddeel[] };

/** Een straat die pas in beeld komt als hij klaar is: tot die tijd laat hij de foto eronder met rust. */
function maakLaag(grond: Opzet['grond'], bouw: (grond: Opzet['grond']) => Straat) {
  let [cirkel, actief]: [Parameters<typeof grond.zetCirkel>, boolean] = [[0, 0, 0], false];
  const straat = bouw({
    foto: grond.foto, cirkel: grond.cirkel, fotoKlaar: grond.fotoKlaar,
    zetCirkel(...nieuw) {
      cirkel = nieuw;
      if (actief) grond.zetCirkel(...cirkel);
    },
  });
  return {
    straat,
    /** De spullen erop staan er al. */
    gezet: false,
    /** Hoe fel de lampen erop nu branden. */
    lampen: 0,
    toon(groep: THREE.Group) {
      actief = true;
      grond.zetCirkel(...cirkel);
      groep.add(straat.groep);
    },
    /** `leeg` is waar als er niets voor in de plaats komt. */
    opruimen(leeg: boolean) {
      actief &&= leeg;
      straat.opruimen();
      straat.groep.removeFromParent();
    },
  };
}
type Laag = ReturnType<typeof maakLaag>;

const plekVan = ({ vlak }: Hindernis) => vlak[0]!.map((maat) => maat.toFixed(1)).join();

/** Zet de bomen neer, en meldt alleen waar je nu voor het eerst omheen moet. Geeft waar als er iets te doen was. */
function maakSpulzetter(spullen: Opzet['spullen'], bijHindernissen: Opzet['bijHindernissen']) {
  let gemeld: readonly Hindernis[] = [];
  return (op: Laag, erbij: Aanbouw | null) => {
    const plekken = spullen();
    if (op.gezet || !plekken) return false;
    op.gezet = true;
    const hindernissen = op.straat.spullen.zet(erbij ? samen(plekken, erbij.spullen) : plekken);
    const bekend = new Set(gemeld.map(plekVan));
    const nieuw = hindernissen.filter((een) => !bekend.has(plekVan(een)));
    if (!erbij) gemeld = [...gemeld, ...nieuw];
    if (nieuw.length > 0) (erbij?.bijHindernissen ?? bijHindernissen)(nieuw);
    return true;
  };
}

/** De straten voorbij de stationskaart. Ze komen er pas als je in de buurt bent. */
export function maakVerderop({ midden, stukken, spullen, grond, straal, vraagBeeld, bijHindernissen }: Opzet) {
  const groep = new THREE.Group();
  // Hier ligt de grond van het station al.
  const station: Punt[] = [[-STRAAL_M, -STRAAL_M], [STRAAL_M, -STRAAL_M], [STRAAL_M, STRAAL_M], [-STRAAL_M, STRAAL_M]];
  const thuis = { kaart: stukken, afstand: maakAfstand(stukken, midden), erbij: null as Aanbouw | null };
  let nu = thuis;
  let [laag, straks]: [Laag | null, Laag | null] = [null, null];
  const zetSpullen = maakSpulzetter(spullen, bijHindernissen);
  let lampen = 0;
  /** Wat `breidUit` nog moet doen: eerst lezen, een beeld later bouwen. */
  let straksKaart: readonly Kaartstuk[] | Gelezen | null = null;

  const bouw = (begin: Punt, kaart: readonly Kaartstuk[] | Gelezen) => maakLaag(grond, (onder) => maakBuitengrond({
    grond: onder, midden, kaart, openingen: [], bodemOpen: [station], straal, begin, vraagBeeld, fotoKlaar: onder.fotoKlaar,
  }));
  function ruim() {
    straks?.opruimen(false);
    laag?.opruimen(true);
    [laag, straks, straksKaart] = [null, null, null];
  }
  /** De oude straat blijft liggen tot de nieuwe er is; zo zie je de wissel niet. Geeft waar als dit beeld daar tijd aan kwijt was. */
  function vervang(plek: Punt) {
    if (!laag || !straksKaart) return false;
    if (!('delen' in straksKaart)) return !!(straksKaart = { delen: leesKaart(straksKaart, midden) });
    const nieuw = straks = bouw(plek, straksKaart);
    straksKaart = null;
    void nieuw.straat.klaar.then(() => {
      if (straks !== nieuw) return;
      laag?.opruimen(false);
      [laag, straks] = [nieuw, null];
      nieuw.toon(groep);
    });
    return true;
  }

  return {
    groep,
    /** Legt er een stuk stad bij, of haalt het met null weer weg. */
    breidUit(erbij: Aanbouw | null) {
      const kaart = erbij ? [...stukken, ...erbij.stukken] : stukken;
      nu = erbij ? { kaart, afstand: maakAfstand(kaart, midden), erbij } : thuis;
      straks?.opruimen(false);
      straks = null;
      straksKaart = laag && kaart;
    },
    /** Elk beeld, met de plek van de wandelaar en de camera. */
    volg(plek: Punt, camera: Plaats) {
      const ver = nu.afstand(plek);
      if (!laag && ver < BOUW_M) (laag = bouw(plek, nu.kaart)).toon(groep);
      if (laag && ver > WEG_M) ruim();
      const druk = vervang(plek);
      for (const een of [laag, straks]) {
        if (!een) continue;
        // Bouwen, spullen en lampen kosten elk even tijd, dus nooit samen in één beeld.
        const bezig = druk || een === (straks ?? laag) && zetSpullen(een, nu.erbij);
        if (!bezig && een.lampen !== lampen) een.straat.spullen.zetLampen(een.lampen = lampen);
        een.straat.volg(plek);
        een.straat.spullen.ververs(camera);
      }
    },
    zitplekken: (ik: Plaats) => laag?.straat.spullen.zitplekken(ik) ?? [],
    fietsen: (ik: Plaats) => laag?.straat.spullen.fietsen(ik) ?? [],
    verbergFietsen: (ids: ReadonlySet<string>) => [laag, straks].forEach((een) => een?.straat.spullen.verbergFietsen(ids)),
    /** Gaat in bij het volgende beeld. */
    zetLampen: (sterkte: number) => void (lampen = sterkte),
    opruimen: ruim,
  };
}
