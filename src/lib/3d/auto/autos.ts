import * as THREE from 'three';
import type { Lichtplek } from '../omgeving/straatbeeld';
import type { Houding, Plaats } from '../wereld/typen';
import { werkAutobeeld, type Autobeeld } from './beeld/maakAutobeeld';
import { maakWolkjes } from './beeld/wolkjes';
import { maakKaarten, type Kaartopzet } from './plek/kaartwerk';
import { maakParkeerplaats } from './plek/parkeerplaats';
import { maakAutogrond, type Grondopzet } from './rijden/ondergrond';
import { verkeerBij, type Straatopzet, type Straatverkeer } from './verkeer/straatverkeer';
import type { Kijk } from './verkeer/verkeer';
import { maakZelfRijden, type Rijopzet } from './rijden/zelfRijden';
import type { Geparkeerd } from './typen';

/** De auto's in de straten rond een station, en de auto waar jij in rijdt. Ze staan er zodra de straten er liggen. */
export function maakAutos(opzet: Kaartopzet) {
  const { station, dicht, routes } = opzet;
  const plaats = maakParkeerplaats(station, routes);
  const wolkjes = maakWolkjes();
  const groep = new THREE.Group().add(wolkjes.beeld);
  let beeld: Autobeeld | null = null;
  let zelf: ReturnType<typeof maakZelfRijden> | null = null;
  let verkeer: Straatverkeer | null = null;
  let lichten: readonly Lichtplek[] = [];
  const kaarten = maakKaarten(opzet, {
    *bereid(alle) {
      if (!beeld && alle.length > 0) groep.add((beeld = yield* werkAutobeeld()).groep);
    },
    vul: (alle) => plaats.vul(alle, zelf?.mijn() ?? null),
    bijKaart: () => verkeer?.opnieuw(),
  });
  const autogrond = (navigatie: Grondopzet['station']['navigatie']) =>
    maakAutogrond({ station: { ...station, navigatie }, dicht, kaart: kaarten.zoekers, water: kaarten.water });

  return {
    groep,
    autos: (): readonly Geparkeerd[] => plaats.autos(),
    /** Vanaf nu kun je instappen en zelf rijden. `navigatie` kent ook de bussen en trams die rijden. */
    laatRijden(rest: Omit<Rijopzet, 'grond' | 'wolkjes'> & { navigatie: Grondopzet['station']['navigatie'] }) {
      return (zelf = maakZelfRijden({ ...rest, grond: station.grond, wolkjes }, { ...plaats, autogrond: autogrond(rest.navigatie) }));
    },
    /** Vanaf nu rijdt er verkeer, als we de wegen hier kennen. */
    laatVerkeerRijden({ voertuigen, ...rest }: Pick<Straatopzet, 'mensen' | 'voertuigen' | 'toeter' | 'opStraat'>) {
      verkeer = verkeerBij(station, {
        ...rest, grond: () => autogrond(station.navigatie), lichten: () => lichten,
        voertuigen: () => [...voertuigen(), ...(zelf?.voertuig() ?? []), ...plaats.voertuigen()],
      });
    },
    /** Auto's die nu rijden, om niet tegenaan te lopen. */
    rijdende: () => verkeer?.voertuigen() ?? [],
    /** De auto's in het verkeer, de dichtstbijzijnde eerst. */
    dichtstbij: () => verkeer?.dichtstbij() ?? [],
    /** De rand van de auto waar jij in rijdt en van wat je ergens neerzette: daar remmen bus, tram en fietser voor. */
    rondom: (): readonly { houding: Houding }[] => [...(zelf?.rondom() ?? []), ...plaats.rondom(), ...(verkeer?.rondom() ?? [])],
    zetLampen: (sterkte: number) => beeld?.zetLampen(sterkte),
    zetKaart: kaarten.zetKaart,
    zetSpullen: kaarten.zetSpullen,
    zetWijken: kaarten.zetWijken,
    /** Stoplichten waar het verkeer op let. */
    zetLichten: (plekken: readonly Lichtplek[]) => void (lichten = plekken),
    /** Elk beeld een klein stukje. */
    ververs(sec: number, ik: Plaats, oog: Kijk, inBus: boolean) {
      if (!station.straat.ligt()) return;
      if (kaarten.doe()) {
        plaats.ververs(ik, inBus);
        if (kaarten.zoekers().length > 0) verkeer?.ververs(sec, ik, oog);
      }
      // Onder de grond zie je de straat niet.
      groep.visible = oog.y > station.grond(oog.x, oog.z) - 1;
      wolkjes.ververs(sec);
      const mijn = zelf?.mijn();
      const rijdt = [...(mijn ? [mijn] : []), ...(verkeer?.autos() ?? [])];
      beeld?.ververs([...rijdt, ...plaats.autos()], oog, plaats.isNieuw() || rijdt.length > 0);
    },
    opruimen() {
      kaarten.stop();
      plaats.opruimen();
      verkeer?.opruimen();
      beeld?.opruimen();
      wolkjes.opruimen();
      groep.clear();
    },
  };
}
export type Autos = ReturnType<typeof maakAutos>;
