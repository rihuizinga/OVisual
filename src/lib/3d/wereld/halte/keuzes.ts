import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import type { Treinen } from '@/lib/3d/trein/halte/maakTreinen';
import type { Stationsplek } from '@/lib/3d/station/typen';
import type { Bestemmingsgroep } from '../spel/bestemmingen';
import type { Vertrek } from '@/services/ov/types';
import type { Navigatie, Plaats, Stand } from '../typen';
import { meeNaar, teLaat, uitstappenIn } from './berichten';
import { isHaalbaar, maakUitstaptijd, volgendeTrein } from './haalbaar';
import { alleenKijken, betereStoel, naastStoelen, vanafPerron, vanuitTrein } from './inTrein';
import { maakInstapwens } from './instapwens';
import { maakUitstap } from './uitstap';

interface Opzet {
  navigatie: Navigatie;
  station: { plekken?: readonly Stationsplek[] };
  trappen?: readonly Plaats[];
  /** Laat de speler ergens heen lopen; wie zit, staat eerst op. */
  loop: (doel: Stand) => void;
  /** Zit de speler in een rolstoel? Dan gaat het via een deur met een rolstoelplek. */
  inRolstoel?: () => boolean;
  bijBericht: (tekst: string) => void;
  /** Waarom je nu niet met de trein mee kunt; dan kies je er ook geen. */
  dicht?: string | null;
}

/** Waar je heen kunt met de treinen op dit station: erin, naar een stoel en er weer uit. */
export function maakKeuzes(treinen: Pick<Treinen, 'mijn' | 'treinen' | 'zetVertrekken'>, opzet: Opzet) {
  const stoelen = () => treinen.mijn()?.trein.zitplekken ?? [];
  const inRolstoel = () => opzet.inRolstoel?.() ?? false;
  const instap = maakInstapwens(opzet.loop, ({ naam }) => opzet.bijBericht(teLaat(naam)), inRolstoel);
  const uitstap = maakUitstap(() => treinen.mijn()?.trein, opzet);
  const opTijdEruit = maakUitstaptijd(opzet.navigatie);
  let [hier, nu]: [Plaats, number] = [{ x: 0, y: 0, z: 0 }, 0];
  let vertrekken: readonly Vertrek[] = [];

  /** Waar je uitstapt, als je de deur nog haalt. Neemt de trein je niet mee, dan wacht hij op je. */
  function perron(ik: Plaats): Stand | null {
    const mijn = treinen.mijn();
    const deur = mijn?.fase === 'staat' ? dichtsteDeur(mijn.trein, ik, false, inRolstoel()) : null;
    if (!mijn || !deur || !opTijdEruit(ik, deur, mijn.mee?.kan === 'ja' ? mijn.nog : Infinity)) return null;
    return uitstap(deur.buiten);
  }

  const gemistNu = () => treinen.treinen().filter(({ fase }) => fase !== 'komt').map(({ rit }) => rit);

  /** De treinen die er staan en die je nog haalt; is dat er geen, dan de eerstvolgende. */
  function treinkeuze(ik: Plaats): Bestemmingsgroep[] {
    const wensen = { metKaart: true, ...(inRolstoel() && { rolstoel: true as const }) };
    const haalt = ({ nog }: { nog: number }, deur: Stand) => isHaalbaar(opzet.navigatie, ik, deur, nog, wensen);
    const later = volgendeTrein(vertrekken, opzet.station.plekken ?? [], nu, gemistNu());
    if (opzet.dicht) return [...alleenKijken(treinen.treinen(), opzet.dicht), ...later];
    const nuHier = vanafPerron(treinen.treinen(), ik, inRolstoel(), instap.wil, haalt);
    if (nuHier.some(({ bestemmingen }) => bestemmingen.some(({ wacht }) => !wacht))) return nuHier;
    return [...nuHier, ...later];
  }

  return {
    zetVertrekken(nieuw: readonly Vertrek[]) {
      vertrekken = nieuw;
      treinen.zetVertrekken(nieuw);
    },
    /** Waar je heen loopt als je bij deze deur uitstapt. */
    uitstap,
    /** Van je stoel in één keer het perron op; null als dat nu niet kan. */
    uitstappen(): (() => void) | null {
      const plek = perron(hier);
      return plek && (() => opzet.loop(plek));
    },
    /** Het gangpad naast de dichtstbijzijnde stoel; daar loop je na het instappen heen. */
    bijStoel: (ik: Plaats): Stand | null => naastStoelen(stoelen(), ik)[0] ?? null,
    /** Een vrije plek aan het raam vlakbij, als je een klapstoel koos; anders null. */
    betereStoel: (stoel: Plaats & { id: string }, ik: Plaats) => betereStoel(stoelen(), stoel, ik, opzet.navigatie),
    /** De treinen waar je nu in kunt, of een zitplaats als je er al in bent. `gaZitten` gebeurt als je bij de stoel bent. */
    bestemmingen(ik: Plaats, gaZitten: () => void): Bestemmingsgroep[] {
      const mijn = treinen.mijn();
      if (!mijn) return treinkeuze(ik);
      const heen = meeNaar(mijn);
      const plekken = inRolstoel() ? mijn.trein.rolstoelplekken : undefined;
      return vanuitTrein(stoelen(), ik, gaZitten, perron(ik), heen ? uitstappenIn(heen.naam) : undefined, plekken);
    },
    /** Elk beeld: `ik` is waar je nu bent, `tijd` in milliseconden. */
    ververs(ik: Plaats, tijd: number) {
      [hier, nu] = [ik, tijd];
      instap.ververs(ik);
    },
  };
}
