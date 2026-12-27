import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import type { Treinen } from '@/lib/3d/trein/halte/maakTreinen';
import type { Stationsplek } from '@/lib/3d/station/typen';
import type { Bestemmingsgroep } from '../spel/bestemmingen';
import type { Vertrek } from '@/services/ov/types';
import type { Navigatie, Plaats, Stand } from '../typen';
import { teLaat, uitstappenIn, vertrektNaar } from './berichten';
import { isHaalbaar, volgendeTrein } from './haalbaar';
import { betereStoel, naastStoelen, vanuitTrein } from './inTrein';
import { maakInstapwens } from './instapwens';
import { maakUitstap } from './uitstap';

interface Opzet {
  navigatie: Navigatie;
  station: { plekken?: readonly Stationsplek[] };
  trappen?: readonly Plaats[];
  /** Laat de speler ergens heen lopen; wie zit, staat eerst op. */
  loop: (doel: Stand) => void;
  bijBericht: (tekst: string) => void;
}

/** Waar je heen kunt met de treinen op dit station: erin, naar een stoel en er weer uit. */
export function maakKeuzes(treinen: Pick<Treinen, 'mijn' | 'treinen' | 'zetVertrekken'>, opzet: Opzet) {
  const stoelen = () => treinen.mijn()?.trein.zitplekken ?? [];
  const instap = maakInstapwens(opzet.loop, ({ naam }) => opzet.bijBericht(teLaat(naam)));
  const uitstap = maakUitstap(() => treinen.mijn()?.trein, opzet);
  let [hier, nu]: [Plaats, number] = [{ x: 0, y: 0, z: 0 }, 0];
  let vertrekken: readonly Vertrek[] = [];

  /** Waar je uitstapt, als je dat nu kunt. */
  function perron(ik: Plaats): Stand | null {
    const mijn = treinen.mijn();
    const deur = mijn?.fase === 'staat' ? dichtsteDeur(mijn.trein, ik) : null;
    return deur && uitstap(deur.buiten);
  }

  /** De treinen die er staan en die je nog haalt; is dat er geen, dan de eerstvolgende. */
  function treinkeuze(ik: Plaats, rolstoel: boolean): Bestemmingsgroep[] {
    const gemist: string[] = [];
    const wensen = { metKaart: true, ...(rolstoel && { rolstoel: true as const }) };
    const open = treinen.treinen().flatMap((stand) => {
      const { rit, naam, trein, instappen, nog } = stand;
      // Net binnen, met de deuren nog dicht: je kunt alvast naar je deur lopen.
      const deur = instappen ? dichtsteDeur(trein, ik, true) : null;
      if (deur && isHaalbaar(opzet.navigatie, ik, deur.buiten, nog, wensen)) {
        return [{ id: `trein-${rit}`, naam, plekken: [deur.buiten], na: () => instap.wil(stand) }];
      }
      gemist.push(rit);
      return [];
    });
    if (open.length > 0) return [{ kop: 'Treinen die er nu staan', bestemmingen: open }];
    return volgendeTrein(vertrekken, opzet.station.plekken ?? [], nu, gemist);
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
    bestemmingen(ik: Plaats, gaZitten: () => void, rolstoel = false): Bestemmingsgroep[] {
      const mijn = treinen.mijn();
      if (!mijn) return treinkeuze(ik, rolstoel);
      const heen = vertrektNaar(mijn);
      return vanuitTrein(stoelen(), ik, gaZitten, perron(ik), heen ? uitstappenIn(heen) : undefined);
    },
    /** Elk beeld: `ik` is waar je nu bent, `tijd` in milliseconden. */
    ververs(ik: Plaats, tijd: number) {
      [hier, nu] = [ik, tijd];
      instap.ververs(ik);
    },
  };
}
