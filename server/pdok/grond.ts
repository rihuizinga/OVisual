import type { Kaartwoorden, Terreindeel, Wegdeel } from '../../src/lib/wegen/grond.ts';
import { maakRanden, maakWegvlakken, type Wegobject } from '../../src/lib/wegen/wegdelen.ts';
import type { Coordinaat } from '../../src/services/ov/types.ts';

const woorden = ({ functie, fysiek_voorkomen: grof, plus_fysiek_voorkomen: precies }: Wegobject['properties']): Kaartwoorden => ({
  functie: functie ?? null,
  oppervlak: [precies, grof].find((naam) => naam && naam !== 'waardeOnbekend') ?? null,
});

export const maakWegdelen = (station: Coordinaat, wegen: readonly Wegobject[]): Wegdeel[] =>
  wegen.flatMap((weg) => maakWegvlakken(station, [weg]).map((vlak) => ({ ...vlak, ...woorden(weg.properties) })));

/** Wat onder straatniveau ligt blijft weg; een weg staat óf hier, óf bij de wegdelen. */
export function maakTerreindelen(station: Coordinaat, lagen: Record<Terreindeel['laag'], readonly Wegobject[]>): Terreindeel[] {
  return (['begroeid', 'onbegroeid', 'weg'] as const).flatMap((laag) =>
    lagen[laag]
      .filter((object) => object.properties.relatieve_hoogteligging >= 0)
      .filter((object) => laag !== 'weg' || maakWegvlakken(station, [object]).length === 0)
      .flatMap((object) =>
        maakRanden(station, object).map((randen) => ({
          laag, ...woorden(object.properties), hoogte: object.properties.relatieve_hoogteligging, randen,
        })),
      ),
  );
}
