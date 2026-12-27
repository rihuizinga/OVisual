import * as THREE from 'three';
import { conducteurUiterlijk } from '@/lib/3d/personage/conducteur';
import { maakPersonages, type Personages } from '@/lib/3d/personage/personages';
import type { Aanwezige } from '@/lib/3d/trein/bediening/bediening';
import { maakTreinen } from '@/lib/3d/trein/halte/maakTreinen';
import { maakToeval } from '@/lib/rekenen/toeval';
import type { Houding, Plaats } from '../typen';
import { maakInstapmelder } from './berichten';
import { maakKeuzes } from './keuzes';
import { maakTreinzicht } from './treinzicht';

type Opzet = Parameters<typeof maakTreinen>[0];

const MAX_CONDUCTEURS = 4;
/** Waar een conducteur staat die even niet nodig is. */
const WEG: Houding = { x: 0, y: -50, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };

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
  const zicht = maakTreinzicht(treinen);
  const { ververs: volgKeuzes, ...keuzes } = maakKeuzes(treinen, opzet);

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
    ...keuzes,
    /** De conducteurs op het perron, om niet doorheen te lopen. */
    mensen: () => conducteurs.map((houding) => ({ houding })),
    binnen: () => treinen.mijn() !== null,
    /** De trein waar je in bent; null op het perron. */
    mijn: treinen.mijn,
    /** Stap je net uit? Dan kijkt de camera je na door de open deur. */
    inDeur: zicht.inDeur,
    dicht: zicht.dicht,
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
      zicht.volg(alle, ik);
      volgKeuzes(ik);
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
