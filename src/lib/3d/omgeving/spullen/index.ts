import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Punt } from '../../spoor/spoorpad';
import { ligtIn } from '../../spoor/wereld';
import type { Hindernis, Plaats, Zitplek } from '../../wereld/typen';
import type { Buurt } from './stationsbuurt/plekken';
import { maakGolf, type Golf } from '../straat/hoogte/golf';
import type { Inleg } from '../straat/typen';
import type { Brugrand } from '../straat/kaart/brugranden';
import type { Gevelrand } from '../straat/kaart/gevelranden';
import { maakStraatrij, type Straatrij } from '../../fiets/parkeren/straatrij';
import { naarStraatfietsen, zetBrugfietsen } from './straatfietsen';
import { maakGevellicht } from './licht/gevellicht';
import { maakHindernissen } from './hindernissen';
import type { Zoeker } from '../straat/kaart/zoekGrond';
import { isBegaanbaar, naarInleg, zetNeer } from './plaats';
import { kiesKerstbomen } from './boomverlichting';
import { maakStraatspullen } from './straatspullen';
import type { Buitenspullen, Spulsoort } from './typen';
import { maakZitplekken, zitplekkenBij } from './zitplekken';

export type { Buitenspullen } from './typen';

interface Opzet {
  midden: Coordinaat;
  zoek: Zoeker;
  /** Hier staat het station zelf, of een trap naar beneden. */
  openingen: readonly (readonly Punt[])[];
  /** Leuningen waar fietsen tegenaan staan. */
  brugranden?: readonly Brugrand[];
  /** Gevels aan straat, waar 's avonds licht uit de ramen valt. Pas gevraagd als het donker is. */
  gevels?: () => readonly Gevelrand[];
  /** Voor wat plat in de straat ligt. */
  bijInleg: (inleg: Inleg[]) => void;
  /** Voor het blad aan de bomen: 0 is januari. */
  maand?: number;
  /** Plein met eigen plantvakken en ligstoelen: daar staan jonge bomen en loop je om de vakken heen. */
  plein?: {
    opPlein: (plek: Punt) => boolean;
    bezet: (plek: Punt, soort: Spulsoort) => boolean;
    hindernissen: Hindernis[];
    zitplekken: readonly Zitplek[];
    /** Hoeveel hoger de grond ergens ligt. */
    bolling: (x: number, z: number) => number;
  } | null;
  /** Wat we bij station Delft van de luchtfoto's kennen en de kaart niet. */
  buurt?: Buurt | null;
  /** Hoogte van de straat; zonder is alles vlak. */
  golf?: Golf;
}

/** Wat er op straat staat. De plekken mogen later komen dan de straat; zonder plekken blijft de straat leeg. */
export function maakSpullen(opzet: Opzet) {
  const { midden, zoek, openingen, brugranden = [], gevels = () => [], bijInleg, maand, plein, buurt, golf = maakGolf(undefined) } = opzet;
  let lantaarns: Punt[] = [];
  const gevellicht = maakGevellicht(gevels, golf, () => lantaarns);
  const groep = new THREE.Group().add(gevellicht.groep);
  let beeld: ReturnType<typeof maakStraatspullen> | null = null;
  let banken: Zitplek[] = [];
  let rij: Straatrij | null = null;
  let weg: ReadonlySet<string> = new Set();
  let lampen = 0;
  let gestopt = false;
  return {
    groep,
    /** Zet bomen, lantaarns en bankjes neer en geeft terug waar je omheen moet lopen. Werkt één keer. */
    zet(plekken: Buitenspullen): Hindernis[] {
      if (beeld || gestopt) return [];
      const open = (plek: Punt) => !openingen.some((ring) => ligtIn(plek, ring));
      const vrij = (plek: Punt, soort: Spulsoort) => open(plek) && !plein?.bezet(plek, soort) && !buurt?.vervangt(plek, soort);
      const fietsen = zetBrugfietsen(brugranden).filter(({ x, z }) => vrij([x, z], 'fietsenrek'));
      const isJong = (plek: Punt) => !!plein?.opPlein(plek) || !!buurt?.opPlein(plek);
      const vanKaart = zetNeer(plekken, midden, zoek, vrij, isJong).map((ding) => buurt?.kies(ding) ?? ding);
      const erbij = (buurt?.dingen ?? []).filter(({ x, z }) => open([x, z]) && isBegaanbaar(zoek([x, z])));
      // Wat in de weg staat meten we vanaf de straat: de wereld telt de hoogte van de straat er zelf bij op.
      const vanafStraat = [...vanKaart, ...erbij, ...fietsen]
        .map((ding) => ({ ...ding, y: ding.y + (plein?.bolling(ding.x, ding.z) ?? 0) }));
      const dingen = vanafStraat.map((ding) => ({ ...ding, y: golf.hoogte([ding.x, ding.z], ding.y) }));
      banken = [...maakZitplekken(dingen), ...(plein?.zitplekken ?? [])];
      beeld = maakStraatspullen(dingen, zoek, golf, maand, kiesKerstbomen(dingen, midden));
      lantaarns = dingen.flatMap(({ soort, x, z }): Punt[] => (soort.endsWith('lantaarn') || soort === 'lichtmast' ? [[x, z]] : []));
      beeld.zetLampen(lampen);
      gevellicht.zetLampen(lampen);
      rij = maakStraatrij(naarStraatfietsen(dingen));
      rij.verberg(weg);
      groep.add(beeld.groep, rij.groep);
      bijInleg(naarInleg(plekken, midden));
      return [...maakHindernissen(vanafStraat, zoek), ...(plein?.hindernissen ?? [])];
    },
    /** Elk beeld, met de plek van de camera: kiest per boom en bank hoe fijn hij getekend wordt. */
    ververs(camera: Plaats) {
      beeld?.ververs(camera);
      rij?.ververs(camera);
    },
    /** Geparkeerde fietsen vlak bij jou. */
    fietsen: (ik: Plaats) => rij?.bij(ik) ?? [],
    /** Deze zijn meegenomen. Mag voordat de spullen er staan. */
    verbergFietsen(ids: ReadonlySet<string>) {
      weg = ids;
      rij?.verberg(ids);
    },
    /** Plaatsen op de banken vlak bij jou. */
    zitplekken: (ik: Plaats) => zitplekkenBij(banken, ik),
    /** Straatlantaarns: 0 is dag, 1 is nacht. */
    zetLampen(sterkte: number) {
      lampen = sterkte;
      // Pas als de lantaarns er staan: daarnaast valt er geen licht uit de ramen.
      if (!beeld) return;
      beeld.zetLampen(sterkte);
      gevellicht.zetLampen(sterkte);
    },
    opruimen() {
      gestopt = true;
      beeld?.opruimen();
      rij?.opruimen();
      gevellicht.opruimen();
      groep.clear();
    },
  };
}
