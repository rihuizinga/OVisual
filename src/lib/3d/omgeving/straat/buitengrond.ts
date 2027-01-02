import { isZuinig } from '../../licht/zuinig';
import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Verte } from '../../materiaal';
import type { Punt } from '../../spoor/spoorpad';
import { STRAAL_M } from '../../spoor/wereld';
import { maakStationsplein } from '../bijzonder/stationsplein';
import type { maakGrond } from '../grond';
import { fotoIsEr } from '../luchtfoto';
import { maakSpullen } from '../spullen';
import { maakBuurt } from '../spullen/stationsbuurt';
import { isBegaanbaar } from '../spullen/plaats';
import { maakBruggen } from './bruggen';
import { voltooi } from '../../navigatie/werk';
import { werkGevelranden } from './kaart/gevelranden';
import { ruimeBruggen } from './kaart/brugranden';
import { werkBrugdelen } from './kaart/leuningen';
import type { Kaartstuk } from './kaart/leesKaart';
import { werkVoorwerk } from './kaart/voorwerk';
import { werkOndergrond, type Kader } from './ondergrond';
import { maakGolf } from './hoogte/golf';
import { maakStraatrekenaar } from './rekenaar';
import { ZICHT_M } from './rekenStraat';
import { maakStraatvorm } from './straatvorm';
import { hoogteVan, type Gronddeel } from './typen';

/** Pas na zoveel meter lopen schuift de straat mee. Dat is ruim binnen het deel dat je scherp ziet. */
// Blijf binnen de 45 m voor de landingscontrole en de 60 m voor de fijne details.
const SCHUIF_M = 25;

interface Opzet {
  /** Uitkomst van `maakGrond`: de luchtfoto, die voor de straten plaatsmaakt. */
  grond: Pick<ReturnType<typeof maakGrond>, 'foto' | 'cirkel' | 'zetCirkel'>;
  midden: Coordinaat;
  /** Alles uit `/api/wegdelen` en `/api/terrein` samen, of stukken grond die al in meters zijn. */
  kaart: readonly Kaartstuk[] | { delen: readonly Gronddeel[] };
  /** Trapgaten en de rand van de eigen vloer van het station, in meters. Daar komt geen straat. */
  openingen: readonly (readonly Punt[])[];
  /** Waar alleen de foto onder de straten open blijft, omdat er al andere grond ligt. */
  bodemOpen?: readonly (readonly Punt[])[];
  /** Halve breedte van de luchtfoto in `grond`; zo ver kunnen er straten liggen. */
  straal?: number;
  /** Ligt de foto er nog niet, dan komen er eerst straten in hun gewone kleur, en na dit moment met de tint van de foto. */
  fotoKlaar?: Promise<void>;
  /** Geef de straten hun gewone kleur, ook als er een foto is. */
  zonderTint?: true;
  /** De grond onder de straten hoeft maar tot hier: west, noord, oost, zuid. Standaard de hele foto. */
  gebied?: Kader;
  begin?: Punt;
  /** Voor het blad aan de bomen: 0 is januari, standaard nu. */
  maand?: number;
  /** Na elke verandering, zodat er een nieuw beeld komt. */
  vraagBeeld: () => void;
}

/** Laat weg wat ergens anders wordt gebouwd. Van een brug blijven de uiteinden, want die liggen in de straat. */
const zonder = (delen: readonly Gronddeel[], weg: ReadonlySet<Gronddeel> = new Set()) => delen.flatMap((deel): Gronddeel[] => {
  if (!weg.has(deel)) return [deel];
  return deel.brug ? [{ ...deel, elders: Infinity }] : [];
});

/** Onder diep water ligt geen foto: op die diepte loopt hij dwars door ruimtes onder de straat, zoals een fietsenstalling. */
export function ondergrondvlakken(delen: readonly Gronddeel[], openingen: readonly (readonly Punt[])[]) {
  const water = delen.filter(({ peil }) => peil === 'water');
  const ringen = (diep: boolean) => water.filter(({ diepte }) => !!diepte === diep).map(({ ringen: [ring] }) => ring!);
  return { openingen: [...openingen, ...ringen(true)], water: ringen(false) };
}

/**
 * Roept `doe` als de foto er is, tenzij je het eerst afzegt. Staat apart: komt de foto nooit, zoals zonder bereik, dan zou een gewone
 * `then` in de bouwer hieronder elke oude straat voorgoed in het geheugen houden, zo'n 30 MB per keer.
 */
function alsFotoErIs(klaar: Promise<void> | undefined, doe: () => void): () => void {
  let wacht: (() => void) | null = doe;
  void klaar?.then(() => wacht?.());
  return () => void (wacht = null);
}

/** Echte straten, stoepen, groen en water rond een wandelaar. Tot ze klaar zijn, blijft de luchtfoto liggen. */
export const maakBuitengrond = (opzet: Opzet) => voltooi(werkBuitengrond(opzet));

/** Hetzelfde in kleine hapjes: een hele wijk in één keer liet het beeld een tiende seconde stilstaan. */
export function* werkBuitengrond(opzet: Opzet) {
  const { grond, midden, kaart, openingen, bodemOpen = [], straal = STRAAL_M, begin = [0, 0], fotoKlaar, maand, vraagBeeld } = opzet;
  const { delen, zoek, brugranden } = yield* ('delen' in kaart ? werkVoorwerk(kaart.delen) : werkVoorwerk(kaart, midden));
  const golf = maakGolf({ midden });
  const verte: Verte = { foto: { value: grond.foto }, maat: { value: straal * 2 }, cirkel: grond.cirkel };
  const vorm = maakStraatvorm(verte);
  const brug = yield* werkBrugdelen(brugranden, zoek);
  const onder = yield* werkOndergrond(grond.foto, ondergrondvlakken(delen, [...openingen, ...bodemOpen]), straal, golf, opzet.gebied);
  onder.visible = false;
  // De straten verderop hebben een andere straal; het plein hoort alleen bij die van het station.
  const plein = straal === STRAAL_M ? maakStationsplein({ delen, midden, cirkel: grond.cirkel, maand }) : null;
  const buurt = plein && maakBuurt({ delen, midden, cirkel: grond.cirkel, maand });
  const bruggen = maakBruggen(brug, verte, golf);
  yield;
  const groep = new THREE.Group().add(onder, vorm.groep, bruggen.groep, ...[plein, buurt].flatMap((deel) => deel?.groep ?? []));
  let gemeld = () => {};
  const klaar = new Promise<void>((af) => (gemeld = af));
  const beeld = () => (!opzet.zonderTint && fotoIsEr(grond.foto) ? (grond.foto.image as HTMLImageElement) : null);
  const rekenaar = maakStraatrekenaar({ delen: zonder(delen, plein?.weg), openingen, straal, ligging: { midden } }, beeld(), (uit) => {
    vorm.zet(uit);
    onder.visible = true;
    grond.zetCirkel(uit.midden[0], uit.midden[1], ZICHT_M);
    gemeld();
    vraagBeeld();
  });
  const gevels = () => werkGevelranden(delen.filter(({ elders }) => !elders), zoek);
  const spullen = maakSpullen(
    { midden, zoek, openingen, brugranden: ruimeBruggen(brugranden), gevels, bijInleg: rekenaar.zetInleg, maand, plein, buurt, golf });
  groep.add(spullen.groep);
  const geenFoto = alsFotoErIs(beeld() || opzet.zonderTint ? undefined : fotoKlaar, () => void rekenaar.zetFoto(beeld()));
  let laatste = begin;
  rekenaar.legRond(begin);

  return {
    groep,
    /** Klaar zodra de eerste straat ligt. */
    klaar,
    /** Elk beeld aanroepen met de plek van de wandelaar; kost niets zolang die in de buurt blijft. */
    volg([x, z]: Punt) {
      if (Math.hypot(x - laatste[0], z - laatste[1]) < (isZuinig() ? 38 : SCHUIF_M)) return;
      laatste = [x, z];
      rekenaar.legRond(laatste);
    },
    /** Bomen, lantaarns en bankjes. */
    spullen,
    /** Hoogte van de straat in meters; de stoep is 0. In water en buiten de kaart telt de stoep, want daar loopt niemand. */
    hoogteOp(x: number, z: number): number {
      const deel = zoek([x, z]);
      if (!isBegaanbaar(deel)) return 0;
      return golf.hoogte([x, z], hoogteVan(deel)) + (plein?.bolling(x, z) ?? 0);
    },
    /** Hierna schuift de straat niet meer mee. Dat geeft het geheugen van de rekenaar vast terug, als er een andere straat komt. */
    zetVast: rekenaar.stop,
    opruimen() {
      geenFoto();
      rekenaar.stop();
      spullen.opruimen();
      vorm.opruimen();
      bruggen.opruimen();
      plein?.opruimen();
      buurt?.opruimen();
      for (const deel of [onder.geometry, onder.material]) deel.dispose();
      groep.clear();
      grond.zetCirkel(0, 0, 0);
    },
  };
}

export type Buitengrond = ReturnType<typeof maakBuitengrond>;
