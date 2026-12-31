import { zetGloed } from '@/lib/3d/licht/lampen';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import { isOndergronds } from '@/lib/3d/station/lagen';
import { ligtIn } from '@/lib/3d/spoor/wereld';
import type { Aarde } from '@/lib/3d/wereld/aarde/aarde';
import { lichtstap, sfeerOp } from '@/lib/3d/wereld/aarde/dagdeel';
import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Plaats } from '@/lib/3d/wereld/typen';
import type { Coordinaat, Plattegrond, Weer } from '@/services/ov/types';

/** Dieper dan dit zie je alleen nog het station. */
const DIEP_M = -7;
const ONDER_DE_VLOER_M = -1;
/** Op straat zitten gebouwen elkaar in de weg en mag ver weg grover; uit de lucht zie je alles. */
const [GROF_STRAAT, GROF_LUCHT] = [80, 30];
const ELKE_MS = 60_000;
const ONDERWEG = -2;

interface Opzet {
  toneel: Toneel;
  aarde: Aarde;
  station: Stationsplaats;
  plattegrond: Plattegrond;
  /** Lampen die niet van het station zelf zijn: die in de treinen, en `buiten` wat alleen in het donker brandt: bus en fietslicht. */
  zetLampen: (trein: number, buiten: number) => void;
}

/** Het echte licht en weer van nu, passend bij waar je bent: buiten, onder een dak, onder de grond of hoog in de lucht. */
export function maakHemel({ toneel, aarde, station, plattegrond, zetLampen }: Opzet) {
  /** Een nagemaakt station onder de grond heeft geen eigen lampen; dan zorgt het beeld voor licht. */
  const zonderLampen = station.wereld.vervangt.length === 0 && isOndergronds(plattegrond);
  const [dak] = station.wereld.vervangt;
  if (dak) toneel.zetDak(dak);
  let weer: Weer | null = null;
  let [vorige, stap, onder, binnen] = [-Infinity, -1, false, false];
  return {
    buitenweer: () => weer,
    zetWeer(nieuw: Weer | null) {
      weer = nieuw;
      vorige = -Infinity;
    },
    /** In een rijdende trein: het licht van waar je nu bent, en het station en zijn omgeving zie je niet meer. */
    verversOnderweg(midden: Coordinaat) {
      aarde.toonGebouwen(false);
      const nu = Date.now();
      if (stap === ONDERWEG && nu - vorige < ELKE_MS) return;
      [vorige, stap] = [nu, ONDERWEG];
      toneel.zetOnderKap((binnen = false));
      const sfeer = sfeerOp(nu, midden, weer, 0);
      toneel.zetHemel(sfeer);
      toneel.zetLicht(sfeer, false);
      zetLampen(1, sfeer.lampen);
      zetGloed(toneel.scene, sfeer.lampen);
    },
    ververs(ik: Plaats) {
      const nu = Date.now();
      aarde.toonGebouwen(ik.y > DIEP_M);
      // In een gebouw waarvan we de omtrek kennen is het vanzelf droog, en zie je het achter de ramen wel regenen.
      const inGebouw = dak && ik.y > ONDER_DE_VLOER_M && ligtIn([ik.x, ik.z], dak);
      const nuBinnen = station.binnen(ik) && !inGebouw;
      if (nuBinnen !== binnen) toneel.zetOnderKap((binnen = nuBinnen));
      const [nuStap, nuOnder] = [lichtstap(ik.y), zonderLampen && ik.y < -2];
      if (nuStap === stap && nuOnder === onder && nu - vorige < ELKE_MS) return;
      [vorige, stap, onder] = [nu, nuStap, nuOnder];
      aarde.zetGrofheid(stap === 0 ? GROF_STRAAT : GROF_LUCHT);
      const sfeer = sfeerOp(nu, aarde.midden(), weer, stap);
      toneel.zetHemel(sfeer);
      toneel.zetLicht(sfeer, onder);
      aarde.zetLampen(sfeer.lampen);
      station.wereld.zetLampen(sfeer.lampen);
      // Onder de grond brandt het licht in de trein altijd.
      zetLampen(isOndergronds(plattegrond) ? 1 : sfeer.lampen, sfeer.lampen);
      zetGloed(toneel.scene, onder ? 1 : sfeer.lampen);
    },
  };
}
