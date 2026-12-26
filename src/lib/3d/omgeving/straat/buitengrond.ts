import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Verte } from '../../materiaal';
import type { Punt } from '../../spoor/spoorpad';
import { STRAAL_M } from '../../spoor/wereld';
import type { maakGrond } from '../grond';
import { metSneeuw } from '../sneeuw';
import { leesKaart, type Kaartstuk } from './leesKaart';
import { maakStraatrekenaar } from './rekenaar';
import { ZICHT_M } from './rekenStraat';
import { maakStraatvorm } from './straatvorm';
import { BRUG_HOGER, PEILHOOGTE, type Gronddeel, type Inleg } from './typen';
import { maakZoeker } from './zoekGrond';

/** Pas na zoveel meter lopen schuift de straat mee. Dat is ruim binnen het deel dat je scherp ziet. */
const SCHUIF_M = 25;

interface Opzet {
  /** Uitkomst van `maakGrond`: de luchtfoto, die voor de straten plaatsmaakt. */
  grond: Pick<ReturnType<typeof maakGrond>, 'foto' | 'cirkel' | 'zetCirkel'>;
  midden: Coordinaat;
  /** Alles uit `/api/wegdelen` en `/api/terrein` samen, of stukken grond die al in meters zijn. */
  kaart: readonly Kaartstuk[] | { delen: readonly Gronddeel[] };
  inleg?: readonly Inleg[];
  /** Trapgaten en de rand van de eigen vloer van het station, in meters. Daar komt geen straat. */
  openingen: readonly (readonly Punt[])[];
  begin?: Punt;
  /** Na elke verandering, zodat er een nieuw beeld komt. */
  vraagBeeld: () => void;
}

/** De foto ligt ook onder de straten: mist de kaart een stuk, dan zie je die en geen gat. Is er water, dan ligt hij daar nog onder. */
function maakOndergrond(foto: THREE.Texture, metWater: boolean) {
  const vlak = new THREE.Mesh(
    new THREE.PlaneGeometry(STRAAL_M * 2, STRAAL_M * 2).rotateX(-Math.PI / 2),
    metSneeuw(new THREE.MeshStandardMaterial({ map: foto, roughness: 0.9 })),
  );
  vlak.position.y = (metWater ? PEILHOOGTE.water : PEILHOOGTE.laag) - 0.05;
  vlak.receiveShadow = true;
  return vlak;
}

/** Echte straten, stoepen, groen en water rond een wandelaar. Tot ze klaar zijn, blijft de luchtfoto liggen. */
export function maakBuitengrond({ grond, midden, kaart, inleg, openingen, begin = [0, 0], vraagBeeld }: Opzet) {
  const delen = 'delen' in kaart ? kaart.delen : leesKaart(kaart, midden);
  const verte: Verte = { foto: { value: grond.foto }, maat: { value: STRAAL_M * 2 }, cirkel: grond.cirkel };
  const vorm = maakStraatvorm(verte);
  const onder = maakOndergrond(grond.foto, delen.some(({ peil }) => peil === 'water'));
  onder.visible = false;
  const groep = new THREE.Group().add(onder, vorm.groep);
  const zoek = maakZoeker(delen.filter(({ ringen }) => ringen[0]));
  let gemeld = () => {};
  const klaar = new Promise<void>((af) => (gemeld = af));
  const rekenaar = maakStraatrekenaar({ delen, inleg, openingen, straal: STRAAL_M }, grond.foto.image as HTMLImageElement | null, (uit) => {
    vorm.zet(uit);
    onder.visible = true;
    grond.zetCirkel(uit.midden[0], uit.midden[1], ZICHT_M);
    gemeld();
    vraagBeeld();
  });
  let laatste = begin;
  rekenaar.legRond(begin);

  return {
    groep,
    /** Klaar zodra de eerste straat ligt. */
    klaar,
    /** Elk beeld aanroepen met de plek van de wandelaar; kost niets zolang die in de buurt blijft. */
    volg([x, z]: Punt) {
      if (Math.hypot(x - laatste[0], z - laatste[1]) < SCHUIF_M) return;
      laatste = [x, z];
      rekenaar.legRond(laatste);
    },
    /** Hoogte van de straat in meters; de stoep is 0. In water en buiten de kaart telt de stoep, want daar loopt niemand. */
    hoogteOp(x: number, z: number): number {
      const deel = zoek([x, z]);
      if (!deel || deel.peil === 'water' || deel.peil === 'voet') return 0;
      return PEILHOOGTE[deel.peil] + (deel.brug ? BRUG_HOGER : 0);
    },
    opruimen() {
      rekenaar.stop();
      vorm.opruimen();
      onder.geometry.dispose();
      onder.material.dispose();
      groep.clear();
      grond.zetCirkel(0, 0, 0);
    },
  };
}
