import * as THREE from 'three';
import { samen } from '@/services/omgeving/centrum';
import type { Coordinaat } from '@/services/ov/types';
import { isZuinig } from '../../../licht/zuinig';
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

/** Zo ver kan de opening in de foto buiten de straten vallen. */
const ROND_M = WEG_M + ZICHT_M;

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
  /** Een grotere, grove foto voor straten die buiten de wijde liggen. */
  buiten?: Pick<Opzet, 'grond' | 'straal'>;
  vraagBeeld: () => void;
  /** Waar je omheen moet lopen. */
  bijHindernissen: (hindernissen: Hindernis[]) => void;
}

/** Het gebied van deze stukken, in meters rond het station. */
function gebiedVan(stukken: readonly Kaartstuk[], midden: Coordinaat) {
  const naar = maakProjectie(midden);
  const gebied = new THREE.Box2();
  const hier = new THREE.Vector2();
  // Eén reuzenstuk, zoals een vaart, mag het gebied niet oprekken: van elk stuk telt alleen het eerste punt.
  for (const { randen, elders } of stukken) if (randen[0]?.[0] && !elders) gebied.expandByPoint(hier.set(...naar([...randen[0][0]])));
  return gebied;
}

/** Hoe ver een plek buiten het gebied van deze stukken ligt; 0 erbinnen. */
export function maakAfstand(stukken: readonly Kaartstuk[], midden: Coordinaat) {
  const [gebied, hier] = [gebiedVan(stukken, midden), new THREE.Vector2()];
  return ([x, z]: Punt) => gebied.distanceToPoint(hier.set(x, z));
}

/** De foto die onder al deze straten past, en hoe ver de grond eronder moet doorlopen. */
function kiesFoto({ midden, grond, straal, buiten }: Opzet, kaart: readonly Kaartstuk[]) {
  const { min, max } = gebiedVan(kaart, midden);
  const ver = Math.max(-min.x, -min.y, max.x, max.y);
  if (!buiten || ver <= straal) return { grond, straal };
  // Op de grove foto is een straat één vlek met de daken ernaast; dan is de gewone kleur van de steen beter.
  const gebied = [min.x - ROND_M, min.y - ROND_M, max.x + ROND_M, max.y + ROND_M] as const;
  return { ...buiten, gebied, zonderTint: true as const };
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

/** Wat er nu ligt: het centrum zelf, een aanbouw, of allebei. */
interface Kaart {
  stukken: readonly Kaartstuk[];
  erbij: Aanbouw | null;
  metCentrum: boolean;
}

/** Kiest wat er moet liggen. Ver van het centrum bouwen we dat niet mee: dat scheelt de helft van het werk. */
function maakKeuze(stukken: readonly Kaartstuk[], midden: Coordinaat) {
  const totCentrum = maakAfstand(stukken, midden);
  const thuis: Kaart = { stukken, erbij: null, metCentrum: true };
  let [nu, totNu] = [thuis, totCentrum];
  let hier: Punt = [0, 0];
  const kies = (erbij: Aanbouw | null, metCentrum: boolean) =>
    void (nu = erbij ? { stukken: metCentrum ? [...stukken, ...erbij.stukken] : erbij.stukken, erbij, metCentrum } : thuis);
  return {
    nu: () => nu,
    ver: (plek: Punt) => totNu(plek),
    breidUit(erbij: Aanbouw | null) {
      totNu = erbij ? maakAfstand([...stukken, ...erbij.stukken], midden) : totCentrum;
      kies(erbij, totCentrum(hier) < WEG_M);
    },
    /** Kom je bij het centrum, of ga je er weg, dan hoort er iets anders te liggen. Geeft waar als dat zo is. */
    verschuif(plek: Punt): boolean {
      hier = plek;
      if (!nu.erbij || (nu.metCentrum ? totCentrum(plek) <= WEG_M : totCentrum(plek) >= BOUW_M)) return false;
      kies(nu.erbij, !nu.metCentrum);
      return true;
    },
  };
}

/** Zet de bomen neer, en meldt alleen waar je nu voor het eerst omheen moet. Geeft waar als er iets te doen was. */
function maakSpulzetter(spullen: Opzet['spullen'], bijHindernissen: Opzet['bijHindernissen']) {
  const gemeld = new Set<string>();
  /** Een aanbouw vergeet alles als hij weggaat, dus elke aanbouw houdt zijn eigen lijst bij. */
  const bijAanbouw = new WeakMap<Aanbouw, Set<string>>();
  return (op: Laag, { erbij, metCentrum }: Kaart) => {
    const centrum = spullen();
    if (op.gezet || !centrum) return false;
    op.gezet = true;
    const hindernissen = op.straat.spullen.zet(samen(metCentrum ? centrum : {}, erbij?.spullen ?? {}));
    const bekend = (erbij && bijAanbouw.get(erbij)) ?? new Set();
    if (erbij) bijAanbouw.set(erbij, bekend);
    const nieuw = hindernissen.filter((een) => !gemeld.has(plekVan(een)) && !bekend.has(plekVan(een)));
    for (const een of nieuw) (erbij ? bekend : gemeld).add(plekVan(een));
    if (nieuw.length > 0) (erbij?.bijHindernissen ?? bijHindernissen)(nieuw);
    return true;
  };
}

/** Hier ligt de grond van het station al. */
const STATION: Punt[] = [[-STRAAL_M, -STRAAL_M], [STRAAL_M, -STRAAL_M], [STRAAL_M, STRAAL_M], [-STRAAL_M, STRAAL_M]];

/** Legt de straten neer op de foto die eronder past. */
function bouwLaag(opzet: Opzet, alles: readonly Kaartstuk[], begin: Punt, kaart: readonly Kaartstuk[] | Gelezen) {
  const { grond, ...foto } = kiesFoto(opzet, alles);
  return maakLaag(grond, (onder) => maakBuitengrond({
    grond: onder, midden: opzet.midden, kaart, openingen: [], bodemOpen: [STATION], begin, vraagBeeld: opzet.vraagBeeld,
    fotoKlaar: onder.fotoKlaar, ...foto,
  }));
}

/** De straten voorbij de stationskaart. Ze komen er pas als je in de buurt bent. */
export function maakVerderop(opzet: Opzet) {
  const { midden, stukken, spullen, bijHindernissen } = opzet;
  const groep = new THREE.Group();
  const keuze = maakKeuze(stukken, midden);
  let [laag, straks]: [Laag | null, Laag | null] = [null, null];
  const zetSpullen = maakSpulzetter(spullen, bijHindernissen);
  let lampen = 0;
  /** Wat `breidUit` nog moet doen: eerst lezen, een beeld later bouwen. */
  let straksKaart: readonly Kaartstuk[] | Gelezen | null = null;

  const bouw = (begin: Punt, kaart: readonly Kaartstuk[] | Gelezen) => bouwLaag(opzet, keuze.nu().stukken, begin, kaart);
  function ruim() {
    straks?.opruimen(false);
    laag?.opruimen(true);
    [laag, straks, straksKaart] = [null, null, null];
  }
  /** Er hoort iets anders te liggen dan nu. */
  function bouwOpnieuw() {
    straks?.opruimen(false);
    straks = null;
    straksKaart = laag && keuze.nu().stukken;
  }
  /** De oude straat blijft liggen tot de nieuwe er is; zo zie je de wissel niet. Geeft waar als dit beeld daar tijd aan kwijt was. */
  function vervang(plek: Punt) {
    if (!laag || !straksKaart) return false;
    if (!('delen' in straksKaart)) return !!(straksKaart = { delen: leesKaart(straksKaart, midden) });
    // Twee rekenaars met elk een hele stad past niet op een telefoon.
    if (isZuinig()) laag.straat.zetVast();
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
      keuze.breidUit(erbij);
      bouwOpnieuw();
    },
    /** Elk beeld, met de plek van de wandelaar en de camera. */
    volg(plek: Punt, camera: Plaats) {
      const ver = keuze.ver(plek);
      if (keuze.verschuif(plek)) bouwOpnieuw();
      if (!laag && ver < BOUW_M) (laag = bouw(plek, keuze.nu().stukken)).toon(groep);
      if (laag && ver > WEG_M) ruim();
      const druk = vervang(plek);
      for (const een of [laag, straks]) {
        if (!een) continue;
        // Bouwen, spullen en lampen kosten elk even tijd, dus nooit samen in één beeld.
        const bezig = druk || een === (straks ?? laag) && zetSpullen(een, keuze.nu());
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
