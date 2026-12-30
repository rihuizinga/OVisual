import type { Coordinaat } from '@/services/ov/types';
import type { Toneel } from '../../omgeving/toneel';
import type { Punt } from '../../spoor/spoorpad';
import { maakProjectie, maakTerugprojectie } from '../../spoor/wereld';
import type { Buitenspullen } from '../../omgeving/spullen';
import type { Leesbord } from '../../omgeving/bijzonder/markt/infoborden/lezen';
import type { Straatbeeld } from '../../omgeving/straatbeeld';
import type { Aanbouw } from '../../omgeving/straat';
import type { Hindernis, Plaats } from '../typen';
import type { Grond } from '../../../wegen/grond';
import { maakBordenlegger } from './bordenlegger';
import { maakStratenlegger } from './straten';
import { grondLigt, laadGrondlaag, type Grondlaag } from './grondlaag';
import { laadLaag, ruimLaagOp, type Laag, type Stationsplek, type Weergave } from './laag';
import { maakStilte, maakVooruitkijker, wachtOpHuizen } from './vooruit';

export type { Stationsplek } from './laag';

const VERSCHUIF_NA_M = 700;
/** Zo ver om je heen staan de huizen er voordat je begint. */
const HUIZEN_M = 130;

/** Hoe gebouwen en straten eruitzien, ook voor de gebouwen die later nog komen. */
function maakGebouwknoppen(hoe: Weergave, laag: () => Laag, straten: ReturnType<typeof maakStratenlegger>) {
  return {
    /** Plaatsen op de straatbanken vlak bij jou. */
    zitplekken: (ik: Plaats) => straten.zitplekken(laag().grond, ik),
    /** Geparkeerde fietsen langs de straat; je kunt er een uit de rij halen. */
    straatfietsen: straten.fietsen(() => laag().grond),
    /** Borden vlak bij jou die je kunt lezen. */
    infoborden: (ik: Plaats, lees: (bord: Leesbord) => void) => straten.infoborden(laag().grond, ik, lees),
    /** Hoe hoog het gebouw op deze plek is; min oneindig als er niets staat. */
    dakhoogte: (x: number, z: number) => laag().gebouwen.dakhoogte(x, z),
    /** Diep onder de grond zie je geen gebouwen en bomen; dan hoeven ze ook niet getekend te worden. */
    toonGebouwen(aan: boolean) {
      laag().gebouwen.tegels.group.visible = laag().grond.groep.visible = aan;
    },
    /** Je bent hier weg: geef het geheugen van de gebouwen terug. Zet ze pas weer aan als er een ander station ligt. */
    laatLos: () => laag().gebouwen.laatLos(),
    zetGrofheid(punten: number) {
      laag().gebouwen.tegels.errorTarget = hoe.grof = punten;
    },
    zetLampen(sterkte: number) {
      laag().gebouwen.zetLampen((hoe.lampen = sterkte));
      straten.zetLampen(laag().grond, sterkte);
    },
  };
}

const verschuiving = (oud: Coordinaat, nieuw: Coordinaat): Punt => maakProjectie(nieuw)([oud.lat, oud.lng]);

/** Een laag die buiten beeld vast laadt. Roep elk beeld `ververs` aan; `neem` zet hem in één keer neer. */
function bereidLaag(laag: Laag, zetNeer: (laag: Laag) => void) {
  const vooruit = maakVooruitkijker(laag);
  let gebruikt = false;
  return {
    klaar: laag.grond.klaar,
    ververs: vooruit.kijk,
    neem() {
      gebruikt = true;
      vooruit.stop();
      zetNeer(laag);
    },
    opruimen: () => void (gebruikt || ruimLaagOp(laag)),
  };
}

/** Wat er nu ligt, en hoe het plaatsmaakt voor iets anders. `bijVerschuiving` hoort hoeveel het midden opschuift. */
function maakLagen(
  toneel: Toneel, begin: Coordinaat | Stationsplek, laad: (plek: Coordinaat | Stationsplek) => Laag,
  bijVerschuiving: (dx: number, dz: number) => void,
) {
  const { scene, vraagBeeld } = toneel;
  let gestopt = false;
  let nu = laad(begin);
  let onderweg: Grondlaag | null = null;
  scene.add(nu.grond.groep, nu.gebouwen.tegels.group);

  function laatOnderweg() {
    onderweg?.opruimen();
    onderweg = null;
  }

  function wisselGrond(grond: Grondlaag) {
    const oud = nu.grond;
    nu.grond = grond;
    onderweg = null;
    scene.add(grond.groep);
    nu.gebouwen.verplaats(grond.midden, grond.foto);
    oud.opruimen();
    bijVerschuiving(...verschuiving(oud.midden, grond.midden));
  }

  /** Zet andere grond en gebouwen neer in plaats van wat er lag. */
  function wissel(nieuw: Laag): Grondlaag {
    const oud = nu;
    nu = nieuw;
    scene.add(nieuw.grond.groep, nieuw.gebouwen.tegels.group);
    ruimLaagOp(oud);
    vraagBeeld();
    return oud.grond;
  }

  return {
    nu: () => nu,
    /** Je bent ver weg; het midden komt zo naar je toe. */
    schuift: () => onderweg !== null,
    /** Schuift het midden mee als je ver weg vliegt; eerst de foto, dan pas de sprong, zodat je er niets van ziet. */
    volg(x: number, z: number) {
      if (onderweg || Math.hypot(x, z) < VERSCHUIF_NA_M) return;
      const grond = laadGrondlaag(maakTerugprojectie(nu.grond.midden)([x, z]), null, vraagBeeld);
      onderweg = grond;
      void grond.klaar.then(() => {
        if (onderweg === grond && !gestopt) wisselGrond(grond);
      });
    },
    /** Legt het midden op een station, of ergens anders in het land. */
    async ga(plek: Coordinaat | Stationsplek, meteen = false) {
      laatOnderweg();
      const nieuw = laad(plek);
      if (!meteen) await nieuw.grond.klaar;
      if (gestopt) return ruimLaagOp(nieuw);
      bijVerschuiving(...verschuiving(wissel(nieuw).midden, nieuw.grond.midden));
    },
    /** Laadt een ander station alvast, zonder dat je het ziet. */
    bereid: (plek: Stationsplek) => bereidLaag(laad(plek), (laag) => {
      laatOnderweg();
      wissel(laag);
    }),
    opruimen() {
      gestopt = true;
      onderweg?.opruimen();
      ruimLaagOp(nu);
    },
  };
}

/**
 * Grond en gebouwen, overal in Nederland. Alles staat in meters rond een midden dat meeschuift, want ver van nul
 * worden getallen onnauwkeurig en gaat het beeld trillen. Is er een station, dan ligt het midden precies daar.
 */
export function maakAarde(toneel: Toneel, begin: Coordinaat | Stationsplek, bijVerschuiving: (dx: number, dz: number) => void) {
  const hoe: Weergave = { lampen: 0, grof: 24 };
  const straten = maakStratenlegger(toneel.vraagBeeld);
  const borden = maakBordenlegger();
  const { nu, schuift, volg, ga, bereid, opruimen } = maakLagen(
    toneel, begin, (plek) => straten.metStraten(laadLaag(toneel, plek, hoe), plek), bijVerschuiving,
  );
  return {
    volg, ga, bereid, opruimen, schuift,
    midden: () => nu().grond.midden,
    /** Eerste foto binnen? Dan is er iets te zien. */
    klaar: () => nu().grond.klaar,
    ververs(waar: Plaats, camera: Plaats) {
      straten.volg(nu().grond, [waar.x, waar.z], camera);
      if (nu().grond.dichtbij) nu().grond.volg(waar.x, waar.z);
      borden.volg(nu().grond, camera);
      if (nu().gebouwen.tegels.group.visible) nu().gebouwen.ververs();
    },
    /** Ligt de straat onder je voeten er al? Zonder echte straten telt de luchtfoto. */
    grondLigt: (ik: Plaats, metStraten: boolean) => !schuift() && grondLigt(nu().grond, ik, metStraten),
    /** Eerst de huizen vlak om je heen, aan alle kanten; de rest komt na `stop`. */
    wachtOpHuizen: (plek: Plaats) => wachtOpHuizen(nu(), plek, HUIZEN_M),
    /** De huizen die er nu staan, om te kijken of er iets in de weg staat. */
    gebouwen: () => nu().gebouwen.tegels.group,
    /** Vraag het antwoord elk beeld: staat alles er wat de camera nu ziet? */
    wachtOpBeeld: () => maakStilte(nu().gebouwen),
    /** Echte straten rond dit station, nu en elke keer dat je er terugkomt. */
    zetKaart(kaart: Grond, station: Stationsplek) {
      straten.zetKaart(kaart, station.midden);
      if (nu().grond.midden === station.midden) straten.leg(nu().grond, station);
    },
    /** Een stuk stad erbij, zolang dit station er ligt; null haalt het weer weg. */
    breidUit: (erbij: Aanbouw | null) => straten.breidUit(nu().grond, erbij),
    ...maakGebouwknoppen(hoe, nu, straten),
    /** Bomen en straatmeubilair; `bijHindernissen` hoort één keer waar je omheen moet. */
    zetSpullen: (plekken: Buitenspullen, bijHindernissen: (hindernissen: Hindernis[]) => void, station: Stationsplek) =>
      straten.zetSpullen(nu().grond, plekken, bijHindernissen, station.midden),
    zetStraatbeeld: (beeld: Straatbeeld, station: Stationsplek) => borden.zet(beeld, station.midden),
  };
}

export type Aarde = ReturnType<typeof maakAarde>;
