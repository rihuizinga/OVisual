import * as THREE from 'three';
import { conducteurUiterlijk } from '@/lib/3d/personage/conducteur';
import { maakPersonages, type Personages } from '@/lib/3d/personage/personages';
import type { Aanwezige } from '@/lib/3d/trein/bediening/bediening';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import { inTrein } from '@/lib/3d/trein/halte/binnen';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { maakTreinen } from '@/lib/3d/trein/halte/maakTreinen';
import { maakToeval } from '@/lib/rekenen/toeval';
import type { Bestemmingsgroep } from '../spel/bestemmingen';
import type { Houding, Plaats, Stand } from '../typen';
import { maakInstapmelder } from './berichten';
import { naastStoelen, vanuitTrein } from './inTrein';
import { maakUitstap } from './uitstap';

type Opzet = Parameters<typeof maakTreinen>[0];

const MAX_CONDUCTEURS = 4;
/** Waar een conducteur staat die even niet nodig is. */
const WEG: Houding = { x: 0, y: -50, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
/** Zo ver voor en achter de trein letten we op of de camera erin zit. */
const NAAST_M = 8;

function tekenConducteurs(groep: THREE.Group) {
  let mensen: Personages | null = null;
  return {
    toon(wie: readonly Houding[], sec: number, oog: Plaats) {
      if (!mensen && wie.length === 0) return;
      if (!mensen) {
        mensen = maakPersonages(Array.from({ length: MAX_CONDUCTEURS }, (_, i) => conducteurUiterlijk(maakToeval(i + 1))));
        groep.add(mensen.groep);
      }
      for (let i = 0; i < MAX_CONDUCTEURS; i++) mensen.zet(i, wie[i] ?? WEG, sec);
      mensen.klaar(oog);
      mensen.groep.visible = wie.length > 0;
    },
    opruimen: () => mensen?.opruimen(),
  };
}

/** Wie met de trein het station uit rijdt, is niet uitgestapt. */
const metMelder = ({ bijMeerijden, ...opzet }: Opzet, vertrokken: () => void): Opzet => ({
  ...opzet,
  ...(bijMeerijden && {
    bijMeerijden(overdracht) {
      vertrokken();
      bijMeerijden(overdracht);
    },
  }),
});

/**
 * De echte treinen langs de perrons, met hun conducteurs, en wat ze voor jou en de camera betekenen. Met `rit`, `magMee` en
 * `bijMeerijden` kun je meerijden; geef `toneel` mee voor het spiegelbeeld in de ruiten.
 */
export function maakHalte(opzet: Opzet & { bijBericht: (tekst: string) => void; trappen?: readonly Plaats[] }) {
  const melder = maakInstapmelder(opzet.bijBericht);
  const treinen = maakTreinen(metMelder(opzet, melder.vertrokken));
  const groep = new THREE.Group().add(treinen.groep);
  const beeld = tekenConducteurs(groep);
  let conducteurs: Houding[] = [];
  /** Treinen waar je naast staat; daar kijkt de camera niet doorheen. */
  let naast: Haltetrein[] = [];
  const stoelen = () => treinen.mijn()?.trein.zitplekken ?? [];
  const uitstap = maakUitstap(() => treinen.mijn()?.trein, opzet);

  return {
    groep,
    zetVertrekken: treinen.zetVertrekken, zetLampen: treinen.zetLampen,
    treinen: treinen.treinen,
    /** Kan op dit spoor een trein aankomen? Vraag het voor `magMee`. */
    kent: treinen.kent,
    /** Neemt een trein over die al rijdt, met jou erin. Geeft waar je nu bent; null als het spoor niet op de kaart staat. */
    ontvang: treinen.ontvang,
    bijGebeurtenis: treinen.bijGebeurtenis,
    bedienbaar: treinen.bedienbaar,
    zitplekken: treinen.zitplekken,
    /** Waar je heen loopt als je bij deze deur uitstapt. */
    uitstap,
    /** Het gangpad naast de dichtstbijzijnde stoel; daar loop je na het instappen heen. */
    bijStoel: (ik: Plaats): Stand | null => naastStoelen(stoelen(), ik)[0] ?? null,
    /** De treinen waar je nu in kunt, of een zitplaats als je er al in bent. `gaZitten` gebeurt als je bij de stoel bent. */
    bestemmingen(ik: Plaats, gaZitten: () => void): Bestemmingsgroep[] {
      const mijn = treinen.mijn();
      if (mijn) {
        const deur = dichtsteDeur(mijn.trein, ik);
        return vanuitTrein(stoelen(), ik, gaZitten, deur && uitstap(deur.buiten));
      }
      const open = treinen.treinen().flatMap(({ rit, naam, trein, instappen }) => {
        // Net binnen, met de deuren nog dicht: je kunt alvast naar je deur lopen.
        const deur = instappen ? dichtsteDeur(trein, ik, true) : null;
        return deur ? [{ id: `trein-${rit}`, naam, plekken: [deur.buiten] }] : [];
      });
      return open.length > 0 ? [{ kop: 'Treinen die er nu staan', bestemmingen: open }] : [];
    },
    /** De conducteurs op het perron, om niet doorheen te lopen. */
    mensen: () => conducteurs.map((houding) => ({ houding })),
    binnen: () => treinen.mijn() !== null,
    /** De trein waar je in bent; null op het perron. */
    mijn: treinen.mijn,
    dicht: (x: number, y: number, z: number): boolean =>
      treinen.ruimte.dicht(x, y, z) || naast.some(({ trein }) => inTrein(trein, { x, y, z }) !== null),
    /**
     * Elk beeld. Geeft waar je nu bent als de trein je meeneemt, en hoeveel je gedraaid bent; anders null.
     * `reizigers` zijn de mensen in en bij de treinen: een deur gaat niet dicht als er iemand in staat.
     */
    ververs(
      sec: number, nu: number, speler: Plaats, oog: Plaats, reizigers: readonly Aanwezige[] = [],
    ): { plaats: Plaats; draai: number } | null {
      const mensen = [...conducteurs.map((houding, i) => ({ ...houding, wie: `conducteur-${i}` })), ...reizigers];
      const mee = treinen.ververs(sec, nu, speler, { oog, mensen }).find(({ wie }) => wie === null) ?? null;
      const ik = mee?.plaats ?? speler;
      const alle = treinen.treinen();
      conducteurs = alle.flatMap(({ conducteur }) => (conducteur ? [conducteur] : []));
      naast = alle.filter(({ trein, ikBinnen }) => {
        const { langs } = trein.naarTrein(ik);
        return !ikBinnen && langs > -NAAST_M && langs < trein.lengte + NAAST_M;
      });
      melder.meld(treinen.mijn(), ik);
      beeld.toon(groep.visible && treinen.groep.visible ? conducteurs : [], sec, oog);
      return mee && { plaats: mee.plaats, draai: mee.draai };
    },
    opruimen() {
      treinen.opruimen();
      beeld.opruimen();
      groep.removeFromParent();
    },
  };
}

export type Halte = ReturnType<typeof maakHalte>;
