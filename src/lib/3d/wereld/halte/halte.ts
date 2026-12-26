import * as THREE from 'three';
import { conducteurUiterlijk } from '@/lib/3d/personage/conducteur';
import { maakPersonages, type Personages } from '@/lib/3d/personage/personages';
import type { Aanwezige } from '@/lib/3d/trein/bediening/bediening';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import { inTrein } from '@/lib/3d/trein/halte/binnen';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { maakTreinen } from '@/lib/3d/trein/halte/maakTreinen';
import { maakToeval } from '@/lib/rekenen/toeval';
import type { Vertrek } from '@/services/ov/types';
import { opAfstand, type Bestemmingsgroep } from '../spel/bestemmingen';
import type { Houding, Plaats, Stand } from '../typen';

type Opzet = Parameters<typeof maakTreinen>[0];

const MAX_CONDUCTEURS = 4;
/** Waar een conducteur staat die even niet nodig is. */
const WEG: Houding = { x: 0, y: -50, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
/** Zo ver voor en achter de trein letten we op of de camera erin zit. */
const NAAST_M = 8;

/** Zoveel stoelen proberen we, van dichtbij naar ver. */
const STOELEN = 6;

/** Wat je hoort en leest als je in een trein stapt. Meerijden komt nog; dat zeggen we eerlijk. */
export const ingestapt = (naam: string) => `Je bent in de ${naam}. Meerijden kan nog niet: de trein wacht tot je uitstapt.`;

export const uitgestapt = (spoor: string) => `Je staat weer op spoor ${spoor}.`;

/** Zegt het één keer als je een trein in of uit bent gestapt. */
function maakInstapmelder(bijBericht: (tekst: string) => void) {
  let vorige: { rit: string; spoor: string; y: number } | null = null;
  return (mijn: Haltetrein | null, { y }: Plaats) => {
    if (mijn && mijn.rit !== vorige?.rit) bijBericht(ingestapt(mijn.naam));
    // Wie wegvliegt, staat niet op het perron.
    if (!mijn && vorige && Math.abs(y - vorige.y) < 1) bijBericht(uitgestapt(vorige.spoor));
    vorige = mijn && { rit: mijn.rit, spoor: mijn.spoor, y };
  };
}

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

/** De echte treinen langs de perrons, met hun conducteurs, en wat ze voor jou en de camera betekenen. */
export function maakHalte(opzet: Opzet & { bijBericht: (tekst: string) => void }) {
  const treinen = maakTreinen(opzet);
  const groep = new THREE.Group().add(treinen.groep);
  const beeld = tekenConducteurs(groep);
  let conducteurs: Houding[] = [];
  /** Treinen waar je naast staat; daar kijkt de camera niet doorheen. */
  let naast: Haltetrein[] = [];
  const meldInstappen = maakInstapmelder(opzet.bijBericht);

  const stoelen = (ik: Plaats): Stand[] =>
    opAfstand(treinen.mijn()?.trein.zitplekken ?? [], ik).slice(0, STOELEN).map(({ gang, hoek }) => ({ ...gang, hoek }));

  return {
    groep,
    zetVertrekken: (nieuw: readonly Vertrek[]) => treinen.zetVertrekken(nieuw),
    zetLampen: treinen.zetLampen,
    treinen: treinen.treinen,
    bijGebeurtenis: treinen.bijGebeurtenis,
    bedienbaar: treinen.bedienbaar,
    zitplekken: treinen.zitplekken,
    /** Het gangpad naast de dichtstbijzijnde stoel; daar loop je na het instappen heen. */
    bijStoel: (ik: Plaats): Stand | null => stoelen(ik)[0] ?? null,
    /** De treinen waar je nu in kunt, of een zitplaats als je er al in bent. `gaZitten` gebeurt als je bij de stoel bent. */
    bestemmingen(ik: Plaats, gaZitten: () => void): Bestemmingsgroep[] {
      const mijn = treinen.mijn();
      if (mijn) {
        const deur = dichtsteDeur(mijn.trein, ik);
        const eruit = deur ? [{ id: 'perron', naam: 'Perron', plekken: [deur.buiten], na: () => {} }] : [];
        const zitplaats = { id: 'zitplaats', naam: 'Zitplaats', plekken: stoelen(ik), na: gaZitten };
        return [{ kop: 'Vanuit de trein', bestemmingen: [zitplaats, ...eruit] }];
      }
      const open = treinen.treinen().flatMap(({ rit, naam, trein, instappen }) => {
        const deur = instappen ? dichtsteDeur(trein, ik) : null;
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
    /** `reizigers` zijn de mensen in en bij de treinen: een deur gaat niet dicht als er iemand in staat. */
    ververs(sec: number, nu: number, ik: Plaats, oog: Plaats, reizigers: readonly Aanwezige[] = []) {
      const mensen = [...conducteurs.map((houding, i) => ({ ...houding, wie: `conducteur-${i}` })), ...reizigers];
      treinen.ververs(sec, nu, ik, { oog, mensen });
      const alle = treinen.treinen();
      conducteurs = alle.flatMap(({ conducteur }) => (conducteur ? [conducteur] : []));
      naast = alle.filter(({ trein, ikBinnen }) => {
        const { langs } = trein.naarTrein(ik);
        return !ikBinnen && langs > -NAAST_M && langs < trein.lengte + NAAST_M;
      });
      meldInstappen(treinen.mijn(), ik);
      beeld.toon(groep.visible && treinen.groep.visible ? conducteurs : [], sec, oog);
    },
    opruimen() {
      treinen.opruimen();
      beeld.opruimen();
      groep.removeFromParent();
    },
  };
}

export type Halte = ReturnType<typeof maakHalte>;
