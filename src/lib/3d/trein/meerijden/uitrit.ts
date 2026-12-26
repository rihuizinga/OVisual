import * as THREE from 'three';
import { donkerBij } from '../../rit/tunnel/licht';
import { maakTunneldeel, type Tunneldeel } from '../../rit/tunnel/bouwTunnel';
import { ruimHelemaalOp } from '../../omgeving/ruimOp';
import type { Landschapsdoek } from '../../rit/verte';
import { bouwSporen } from '../../spoor/bouwSporen';
import { maakMaterialen } from '../../spoor/materialen';
import type { Punt } from '../../spoor/spoorpad';
import type { Plaats } from '../../wereld/typen';
import type { Baanplek } from '../halte/haltetrein';
import type { Spiegelstand } from '../ruitspiegel';
import type { Treinwereld } from '../treinwereld';

/** Verder dan het punt waar het landschap van onderweg het overneemt, met wat je dan nog voor je ziet. */
const VOORBIJ_M = 1100;
const TUSSEN_PUNTEN_M = 5;
/** Iets voor de speler uit, zodat hij zichzelf in de ruit ziet. */
const NAAST_M = 0.9;

/** Wat de ruit nodig heeft om de coupé rond de speler te laten zien. */
export function spiegelstand(trein: Treinwereld, ik: Plaats, donker: number): Spiegelstand {
  const { langs, hoogte } = trein.naarTrein(ik);
  const hoek = trein.hoekInWereld(langs, Math.PI / 2);
  const lokaal = { langs: langs + NAAST_M, opzij: 0, hoogte };
  return { donker, lokaal, naarWereld: trein.naarWereld, as: [Math.sin(hoek), -Math.cos(hoek)] };
}

/** Voorbij een ondergronds station loopt de tunnel door; het station zelf tekent alleen zijn eigen stuk. */
export function maakUitrit(baan: Baanplek, basis: number): Tunneldeel {
  const stuk = { van: baan.eind, tot: baan.stop + VOORBIJ_M };
  const deel = maakTunneldeel(baan.plekOp, stuk, stuk.van);
  const punten = Array.from({ length: Math.ceil((stuk.tot - stuk.van) / TUSSEN_PUNTEN_M) }, (_, i): Punt => {
    const { x, z } = baan.plekOp(stuk.van + i * TUSSEN_PUNTEN_M);
    return [x, z];
  });
  const spoor = new THREE.Group();
  deel.groep.add(spoor);
  deel.groep.position.y = basis;
  return {
    ...deel,
    /** Eerst het spoor, dan elke keer een moot. */
    verder() {
      if (spoor.children.length > 0) return deel.verder();
      spoor.add(...bouwSporen([punten], maakMaterialen()));
      return true;
    },
    opruimen() {
      deel.opruimen();
      ruimHelemaalOp(spoor);
    },
  };
}

/** De tunnel en het spiegelbeeld tot de overdracht, alleen als de speler in de trein zit. We bouwen al terwijl de trein nog staat. */
export function maakVertrekbeeld(basis: number, groep: THREE.Group, doek: Landschapsdoek | undefined) {
  let tunnel: { baan: Baanplek; deel: Tunneldeel } | null = null;
  function weg() {
    tunnel?.deel.opruimen();
    tunnel = null;
  }
  return {
    /** Je rijdt niet meer mee. */
    weg,
    stap(sec: number, { trein, langs }: { trein: Treinwereld; langs: number }, baan: Baanplek, ik: Plaats) {
      if (basis >= 0) return;
      if (tunnel?.baan !== baan) {
        weg();
        tunnel = { baan, deel: maakUitrit(baan, basis) };
        groep.add(tunnel.deel.groep);
      }
      tunnel.deel.verder();
      const hier = baan.stop + langs - trein.naarTrein(ik).langs;
      const donker = donkerBij(hier, [{ van: baan.eind - 60, tot: Infinity }]);
      if (doek) trein.ruiten.stap(sec, doek, spiegelstand(trein, ik, donker));
    },
  };
}
