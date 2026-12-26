import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie, STRAAL_M } from '../../../spoor/wereld';
import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis, Plaats } from '../../../wereld/typen';
import type { Buitenspullen } from '../../spullen';
import { maakBuitengrond } from '../buitengrond';
import type { Kaartstuk } from '../kaart/leesKaart';
import { ZICHT_M } from '../rekenStraat';

/** Zo ver voor de eerste straat beginnen we met bouwen, en zo ver erna gaat alles weer weg om geheugen te sparen. */
const [BOUW_M, WEG_M] = [ZICHT_M + 90, ZICHT_M + 190];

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
  for (const { randen } of stukken) if (randen[0]?.[0]) gebied.expandByPoint(hier.set(...naar([...randen[0][0]])));
  return ([x, z]: Punt) => gebied.distanceToPoint(hier.set(x, z));
}

/** De straten voorbij de stationskaart. Ze komen er pas als je in de buurt bent. */
export function maakVerderop({ midden, stukken, spullen, grond, straal, vraagBeeld, bijHindernissen }: Opzet) {
  const groep = new THREE.Group();
  const afstand = maakAfstand(stukken, midden);
  // Hier ligt de grond van het station al.
  const station: Punt[] = [[-STRAAL_M, -STRAAL_M], [STRAAL_M, -STRAAL_M], [STRAAL_M, STRAAL_M], [-STRAAL_M, STRAAL_M]];
  let straat: ReturnType<typeof maakBuitengrond> | null = null;
  let lampen = 0;
  let gezet = false;

  function bouw(begin: Punt) {
    straat = maakBuitengrond({
      grond, midden, kaart: stukken, openingen: [], bodemOpen: [station], straal, begin, vraagBeeld, fotoKlaar: grond.fotoKlaar,
    });
    straat.spullen.zetLampen(lampen);
    groep.add(straat.groep);
    gezet = false;
  }
  function zetSpullen() {
    const plekken = spullen();
    if (!straat || gezet || !plekken) return;
    gezet = true;
    bijHindernissen(straat.spullen.zet(plekken));
  }
  function ruim() {
    straat?.opruimen();
    straat?.groep.removeFromParent();
    straat = null;
  }

  return {
    groep,
    /** Elk beeld, met de plek van de wandelaar en de camera. */
    volg(plek: Punt, camera: Plaats) {
      const ver = afstand(plek);
      if (!straat && ver < BOUW_M) bouw(plek);
      else if (straat && ver > WEG_M) ruim();
      zetSpullen();
      straat?.volg(plek);
      straat?.spullen.ververs(camera);
    },
    zitplekken: (ik: Plaats) => straat?.spullen.zitplekken(ik) ?? [],
    zetLampen(sterkte: number) {
      lampen = sterkte;
      straat?.spullen.zetLampen(sterkte);
    },
    opruimen: ruim,
  };
}
