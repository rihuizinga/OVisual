import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import type { Treinen } from '@/lib/3d/trein/halte/maakTreinen';
import type { Bestemmingsgroep } from '../spel/bestemmingen';
import type { Navigatie, Plaats, Stand } from '../typen';
import { teLaat, uitstappenIn, vertrektNaar } from './berichten';
import { naastStoelen, vanuitTrein } from './inTrein';
import { maakInstapwens } from './instapwens';
import { maakUitstap } from './uitstap';

interface Opzet {
  navigatie: Navigatie;
  trappen?: readonly Plaats[];
  /** Laat de speler ergens heen lopen; wie zit, staat eerst op. */
  loop: (doel: Stand) => void;
  bijBericht: (tekst: string) => void;
}

/** Waar je heen kunt met de treinen op dit station: erin, naar een stoel en er weer uit. */
export function maakKeuzes(treinen: Pick<Treinen, 'mijn' | 'treinen'>, opzet: Opzet) {
  const stoelen = () => treinen.mijn()?.trein.zitplekken ?? [];
  const instap = maakInstapwens(opzet.loop, ({ naam }) => opzet.bijBericht(teLaat(naam)));
  const uitstap = maakUitstap(() => treinen.mijn()?.trein, opzet);
  let hier: Plaats = { x: 0, y: 0, z: 0 };

  /** Waar je uitstapt, als je dat nu kunt. */
  function perron(ik: Plaats): Stand | null {
    const mijn = treinen.mijn();
    const deur = mijn?.fase === 'staat' ? dichtsteDeur(mijn.trein, ik) : null;
    return deur && uitstap(deur.buiten);
  }

  return {
    /** Waar je heen loopt als je bij deze deur uitstapt. */
    uitstap,
    /** Van je stoel in één keer het perron op; null als dat nu niet kan. */
    uitstappen(): (() => void) | null {
      const plek = perron(hier);
      return plek && (() => opzet.loop(plek));
    },
    /** Het gangpad naast de dichtstbijzijnde stoel; daar loop je na het instappen heen. */
    bijStoel: (ik: Plaats): Stand | null => naastStoelen(stoelen(), ik)[0] ?? null,
    /** De treinen waar je nu in kunt, of een zitplaats als je er al in bent. `gaZitten` gebeurt als je bij de stoel bent. */
    bestemmingen(ik: Plaats, gaZitten: () => void): Bestemmingsgroep[] {
      const mijn = treinen.mijn();
      if (mijn) {
        const heen = vertrektNaar(mijn);
        return vanuitTrein(stoelen(), ik, gaZitten, perron(ik), heen ? uitstappenIn(heen) : undefined);
      }
      const open = treinen.treinen().flatMap((stand) => {
        const { rit, naam, trein, instappen } = stand;
        // Net binnen, met de deuren nog dicht: je kunt alvast naar je deur lopen.
        const deur = instappen ? dichtsteDeur(trein, ik, true) : null;
        return deur ? [{ id: `trein-${rit}`, naam, plekken: [deur.buiten], na: () => instap.wil(stand) }] : [];
      });
      return open.length > 0 ? [{ kop: 'Treinen die er nu staan', bestemmingen: open }] : [];
    },
    /** Elk beeld: `ik` is waar je nu bent. */
    ververs(ik: Plaats) {
      hier = ik;
      instap.ververs(ik);
    },
  };
}
