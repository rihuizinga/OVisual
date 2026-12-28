import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { plekOmOpTeStaan } from '../../wereld/bouw/raamblik';
import { maakMeeschuif } from '../../wereld/meeschuif';
import { OPSTAAN } from '../../wereld/gebruik/zitten';
import type { Speler } from '../../wereld/speler';
import type { Bestemmingsgroep } from '../../wereld/spel/bestemmingen';
import type { Bedienbaar, Plaats, Stand } from '../../wereld/typen';
import { GIDSPLEK } from '../model/binnen';
import { maakBrugmensen, type Bootzinnen } from './brugmensen';
import { maakOpvarenden, MIJN_PLEK } from './opvarenden';
import { maakReis, type Rondvaartteksten } from './reis';
import { maakRoute } from './route';
import { instapplek, vanBoot } from './steiger';
import type { Vaarzin } from './verteller';
import { maakVloot } from './vloot';
import { heeftRondvaart } from './waar';

const STOEL = 'boot-stoel';
/** Van zo dichtbij zie je wie er aan boord zitten. */
const MENSEN_M = 45;
const BEREIK_M = 2.6;

interface Opzet {
  code: string;
  midden: Coordinaat;
  speler: Pick<Speler, 'stoel' | 'gaZitten' | 'staOp'>;
  /** Of je hierheen kunt lopen; null als de plek niet op de kaart staat. */
  weg: (plek: Plaats) => 'klaar' | 'bezig' | null;
  kijkhoek: () => number;
  /** Je gaat in één keer van de kade naar je stoel, of terug. */
  bijOverstap?: () => void;
  teksten: { laadRondvaart: () => Promise<Rondvaartteksten>; laadBootzinnen: () => Promise<Bootzinnen> };
  nu?: number;
}
type Reis = ReturnType<typeof maakReis>;

/** De stoel voorin, met het gangpad ernaast. Ga je zitten, dan kijk je naar het gezicht van de gids. */
const stoelBij = (boot: Stand) => ({
  ...vanBoot(boot, MIJN_PLEK.x, MIJN_PLEK.y, MIJN_PLEK.z), id: STOEL, gang: vanBoot(boot, 0, MIJN_PLEK.y, MIJN_PLEK.z),
  raam: vanBoot(boot, GIDSPLEK.x, GIDSPLEK.y + 1.2, GIDSPLEK.z),
});

/** Instappen, uitstappen en nog een rondje. */
function maakKnoppen(reis: Reis, sta: Stand, { speler, kijkhoek, teksten, bijOverstap }: Opzet, bijZinnen: (zinnen: Bootzinnen) => void) {
  let geladen = false;
  async function stapIn() {
    speler.gaZitten(stoelBij(reis.ligplaats));
    bijOverstap?.();
    reis.begin();
    if (geladen) return;
    const [verhaal, zinnen] = await Promise.all([teksten.laadRondvaart(), teksten.laadBootzinnen()]);
    geladen = true;
    reis.zetVerhaal(verhaal);
    bijZinnen(zinnen);
  }
  function stapUit() {
    speler.staOp(sta);
    bijOverstap?.();
    reis.stop();
  }
  const instap: Bedienbaar[] = [{
    id: 'rondvaart', naam: 'Rondvaartboot', bereik: BEREIK_M, sta: () => sta, plek: () => ({ ...vanBoot(sta, 0, 0, -0.9), y: 1 }),
    handelingen: () => [{ id: 'boot-in', naam: 'Vaar mee', doe: () => void stapIn() }],
  }];
  const stoel = () => stoelBij(reis.plek());
  const aanBoord: Bedienbaar[] = [{
    id: OPSTAAN, naam: 'Rondvaart', altijd: true, bereik: 1,
    plek: () => plekOmOpTeStaan(stoel(), stoel().gang, kijkhoek()),
    handelingen: () => [
      { id: 'boot-uit', naam: reis.isTerug() ? 'Stap uit' : 'Terug aan wal', doe: stapUit },
      ...(reis.isTerug() ? [{ id: 'boot-nogeens', naam: 'Nog een rondje', doe: reis.begin }] : []),
    ],
  }];
  return { instap, aanBoord };
}

/** De rondvaart met de Hugo de Groot in Delft: instappen aan de Koornmarkt, en dan vaart de boot vanzelf. Het hele jaar, elk uur. */
export function maakRondvaart(opzet: Opzet) {
  const { code, midden, speler, weg, nu = Date.now() } = opzet;
  if (!heeftRondvaart(code)) return null;
  const route = maakRoute(midden);
  const reis = maakReis(route);
  const [sta, vloot, maand] = [instapplek(reis.ligplaats), maakVloot(reis.ligplaats, route), new Date(nu).getUTCMonth()];
  const [opvarenden, brug] = [maakOpvarenden(nu), maakBrugmensen(route, maand < 3 || maand > 9, reis)];
  const groep = new THREE.Group().add(vloot.groep, opvarenden.groep, brug.groep);
  let zinnen: Bootzinnen | null = null;
  const knoppen = maakKnoppen(reis, sta, opzet, (nieuw) => void (zinnen = nieuw));
  const binnen = () => speler.stoel()?.id === STOEL;

  function toon(sec: number, oog: Plaats) {
    const [plek, boot] = [reis.plek(), vloot.boot()];
    const ver = Math.hypot(plek.x - oog.x, plek.z - oog.z);
    boot?.zetOp(plek);
    boot?.zetAfstand(ver);
    opvarenden.groep.visible = boot !== null && ver < MENSEN_M;
    if (opvarenden.groep.visible) opvarenden.ververs(sec, plek, oog, reis.praat());
    if (binnen()) brug.ververs(sec, plek.langs, oog, zinnen);
    else brug.groep.visible = false;
  }
  return {
    groep, binnen, sta,
    dingen: () => (binnen() ? knoppen.aanBoord : vloot.boot() ? knoppen.instap : []),
    waar: () => (!binnen() ? null : reis.vaart() ? 'Je vaart mee met de rondvaartboot.' : 'Je zit in de rondvaartboot, bij de steiger.'),
    /** Wat de gids of iemand op een brug nu zegt, voor op het scherm. */
    zin: (): Vaarzin | null => (binnen() ? reis.zin() : null),
    /** Voor het geluid van de motor; null als de boot stilligt. */
    motor: () => (reis.vaart() ? { plek: reis.plek(), snelheid: reis.plek().snelheid } : null),
    bestemmingen(): Bestemmingsgroep[] {
      const stand = weg(sta);
      const bestemming = { id: 'rondvaart', naam: 'Rondvaart', plekken: [sta], ...(stand === 'bezig' && { wacht: true }) };
      return stand ? [{ kop: 'Op het water', bestemmingen: [bestemming] }] : [];
    },
    /** Alles één stapje verder; geeft waar jij dan bent als je meevaart. */
    ververs(sec: number, ik: Plaats, oog: Plaats): { plaats: Plaats; draai: number } | null {
      vloot.bouw(ik);
      const [was, mee] = [reis.plek(), binnen()];
      if (mee) reis.ververs(sec);
      else if (!reis.ligtStil()) reis.stop();
      toon(sec, oog);
      if (!mee) return null;
      const draai = reis.plek().hoek - was.hoek;
      return { plaats: maakMeeschuif(was, reis.plek(), draai)<Plaats>({ x: ik.x, y: ik.y, z: ik.z }), draai };
    },
    opruimen: () => [vloot, opvarenden, brug].forEach((deel) => deel.opruimen()),
  };
}
export type Rondvaart = NonNullable<ReturnType<typeof maakRondvaart>>;
