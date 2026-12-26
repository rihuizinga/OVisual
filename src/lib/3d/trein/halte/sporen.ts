import * as THREE from 'three';
import { zelfdeSpoor } from '@/lib/spoor';
import type { Plattegrond, TreinOpPerron, Vertrek } from '@/services/ov/types';
import { zetGloed } from '../../licht/lampen';
import type { maakAfval } from '../../wereld/afval/afval';
import type { Navigatie, Stand } from '../../wereld/typen';
import { laadTreinwereld } from '../voorwerk';
import { maakBanen, type Haltestation } from './banen';
import { maakHaltedienst } from './haltedienst';
import { maakHaltewacht } from './haltegeluid';
import { maakHaltetrein, type Haltetrein } from './haltetrein';
import type { Komend } from './kiesTreinen';

/** Lukt een trein niet, dan proberen we diezelfde rit zo lang niet opnieuw. */
const OPNIEUW_MS = 60_000;

export interface Treinopzet {
  station: Haltestation;
  plattegrond: Plattegrond;
  navigatie: Navigatie;
  /** Vraagt NS welke trein dit is; null als dat niet bekend is. Eén keer per trein, kort voor hij in beeld komt. */
  haalTrein: (vertrek: Vertrek) => Promise<TreinOpPerron | null>;
  /** Laat de speler ergens heen lopen, voor "Instappen" en "Uitstappen". */
  loop: (doel: Stand) => void;
  /** Het afval van de wereld, en hoe de speler daarin heet. */
  afval?: { wereld: ReturnType<typeof maakAfval>; ik: string };
  /** Mag een trein vertrekken met de speler erin? Zonder dit wacht hij tot de speler is uitgestapt. */
  magMee?: boolean;
  /** Nieuwe trein in de wereld of juist weg, bijvoorbeeld voor het geluid (`voegTreinToe`). */
  bijTrein?: (trein: Haltetrein, komt: boolean) => void;
}

export interface Bezet {
  spoor: string;
  rit: string;
  halte: ReturnType<typeof maakHaltetrein> | null;
  wacht: ReturnType<typeof maakHaltewacht> | null;
  haalVloerWeg: (() => void) | null;
  /** Laatst gemelde vertrektijd; na het vertrek noemt NS de trein niet meer. */
  verwacht: number;
}

/** Houdt bij welke trein op welk spoor hoort, laadt hem op tijd en ruimt hem weer op. `klok` is de tijd van de wereld. */
export function maakSporen({ station, plattegrond, haalTrein, afval, magMee = false, bijTrein }: Treinopzet, klok: () => number) {
  const groep = new THREE.Group();
  const zoekBaan = maakBanen(station, plattegrond);
  const bezet: Bezet[] = [];
  const mislukt = new Map<string, number>();
  let [gestopt, lampen] = [false, 1];

  function haalWeg(plek: Bezet) {
    bezet.splice(bezet.indexOf(plek), 1);
    plek.haalVloerWeg?.();
    if (!plek.halte) return;
    const { stand } = plek.halte;
    bijTrein?.(stand, false);
    groep.remove(stand.trein.groep);
    stand.trein.opruimen();
  }

  async function bouw(komend: Komend, plek: Bezet, staatAl: boolean) {
    const magNog = () => !gestopt && bezet.includes(plek);
    const gemeld = await haalTrein(komend.vertrek);
    const trein = gemeld && await laadTreinwereld(gemeld, { basis: station.basis, naam: `trein-${plek.rit}` }, magNog);
    if (!trein) throw new Error('Van deze trein is geen tekening');
    const baan = zoekBaan(komend.spoor, komend.richting, trein);
    if (!baan) {
      trein.opruimen();
      throw new Error('Dit spoor staat niet op de kaart');
    }
    const dienst = maakHaltedienst(plek.verwacht, klok(), staatAl);
    plek.halte = maakHaltetrein({ komend, type: gemeld.delen[0]?.type ?? '', trein, baan, dienst, magMee });
    plek.wacht = maakHaltewacht(trein);
    if (afval) trein.koppelAfval(afval.wereld, afval.ik);
    zetGloed(trein.groep, lampen);
    groep.add(trein.groep);
    bijTrein?.(plek.halte.stand, true);
  }

  return {
    groep, bezet, haalWeg,
    /** `staatAl`: je komt net binnen, dus een trein die er al hoort te staan, staat er meteen. */
    laad(komend: Komend, staatAl: boolean) {
      const { rit, verwacht } = komend.vertrek;
      const plek: Bezet = { spoor: komend.spoor, rit, halte: null, wacht: null, haalVloerWeg: null, verwacht: Date.parse(verwacht) };
      bezet.push(plek);
      bouw(komend, plek, staatAl).catch(() => {
        mislukt.set(rit, klok());
        if (bezet.includes(plek)) haalWeg(plek);
      });
    },
    kan: (rit: string) => klok() - (mislukt.get(rit) ?? -Infinity) > OPNIEUW_MS && !bezet.some((plek) => plek.rit === rit),
    isBezet: (nummer: string) => bezet.some(({ spoor }) => zelfdeSpoor(spoor, nummer)),
    zetLampen(sterkte: number) {
      lampen = sterkte;
      zetGloed(groep, sterkte);
    },
    opruimen() {
      gestopt = true;
      for (const plek of [...bezet]) haalWeg(plek);
    },
  };
}
