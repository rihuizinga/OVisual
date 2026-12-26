import type { RustigeNavigatie } from '../../navigatie';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import type { Plaats } from '../../wereld/typen';
import { groepVan } from '../gang/gezelschap';
import { begin, volg, type Loopwereld } from '../gang/lopen';
import { ver } from '../plek/meten';
import type { Reiziger, Stap } from '../typen';
import { nieuweRit } from './aankomst';
import { rondDeur, type Deur } from './deuren';
import { ELKAAR_M, maakKeuze } from './keuze';

const POGINGEN = 4;

type Opzet = Parameters<typeof maakKeuze>[0] & { wereld: Loopwereld };

const isOpPerron = (r: Reiziger, navigatie: RustigeNavigatie) =>
  !r.loper.lift && navigatie.vloerBij(r.loper.plek)?.soort === 'perron';

/** Laat wie op deze trein wacht naar een deur lopen, en zoekt een plek in de trein. */
export function maakInstappen({ wereld, toeval, ik, ritten }: Opzet) {
  const { navigatie, plekken, wegwijzer } = wereld;
  const { kiesDeur, kiesStoel } = maakKeuze({ toeval, ik, ritten });
  const vrij = (plek: Plaats) =>
    ver(ik(), plek) > ELKAAR_M && ritten().every(({ rit, stap }) => rit!.wil !== 'erin' || !stap || ver(stap.doel, plek) > ELKAAR_M);

  /** Zoekt een stoel met een weg ernaartoe; lukt dat niet, dan stapt iemand niet in. */
  function zoekPlek(r: Reiziger, binnen: Plaats, poging = 0) {
    const { rit } = r;
    const stoel = rit && poging < POGINGEN ? kiesStoel(rit.halte, binnen) : undefined;
    if (!rit || !stoel) return;
    rit.stoel = stoel.id;
    wegwijzer.vraag(binnen, stoel.gang, r.metLift, (route) => {
      if (r.rit !== rit || rit.mee) return;
      if (!route) return zoekPlek(r, binnen, poging + 1);
      rit.weg = route;
    });
  }

  /** Loopt naar de plek naast de deur. Geeft waar als dat voor iedereen die erbij hoort lukt. */
  function gaNaarDeur(r: Reiziger, halte: Haltetrein): boolean {
    const leden = groepVan(r);
    const deur = kiesDeur(halte, r, leden.length);
    if (!deur) return false;
    const plaatsen = rondDeur(halte, deur);
    for (const lid of leden) {
      const plek = plaatsen.ernaast(navigatie, vrij);
      if (!plek) {
        for (const ander of leden) ander.rit = null;
        return false;
      }
      plekken.laatLos(lid.nr);
      plekken.neem(lid.nr, plek);
      lid.rit = nieuweRit(halte, deur.id, 'erin');
      lid.haaltIn = false;
      const stap: Stap = { naam: 'wacht bij de deur', gebied: '', doel: plek, duur: Infinity, gebaren: ['staan', 'kijken'] };
      begin(lid, stap, wereld);
    }
    return true;
  }

  return {
    gaNaarDeur,
    zoekPlek,
    /** Kan iemand nu naar de trein: op het perron, en niet meer op een bank? */
    kan: (r: Reiziger) => groepVan(r).every((lid) => lid.zit === 0 && isOpPerron(lid, navigatie)),
    /** Door de deur, naar de stoel. */
    stapIn(r: Reiziger, deur: Deur) {
      const { halte, weg, stoel } = r.rit!;
      const { buiten, binnen } = rondDeur(halte, deur);
      const zitje = halte.trein.zitplekken.find(({ id }) => id === stoel)!;
      plekken.laatLos(r.nr);
      const doel = { ...zitje.gang, hoek: zitje.hoek };
      r.stap = { naam: 'stapt in', gebied: '', doel, zitje, duur: Infinity, gebaren: ['zitten', 'telefoon', 'zitten'] };
      Object.assign(r, { nog: Infinity, mislukt: 0, gebaarNog: 0 });
      volg(r, [r.loper.plek, buiten, binnen, ...weg!.slice(1)]);
      r.rit!.fase = 'loopt';
    },
  };
}
