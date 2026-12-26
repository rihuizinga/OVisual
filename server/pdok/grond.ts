import { vereenvoudig } from '../../src/lib/wegen/grenzen.ts';
import type { Grond, Grondlaag, Kaartwoorden } from '../../src/lib/wegen/grond.ts';
import { maakWegvlakken, type Kaartpunt, type Wegobject } from '../../src/lib/wegen/wegdelen.ts';
import type { Coordinaat } from '../../src/services/ov/types.ts';

export type Grondlagen = Partial<Record<Grondlaag, readonly Wegobject[]>>;

const METER_PER_GRAAD = 111_320;
/** Punten die minder uitsteken dan dit laten we weg. */
const FIJN_M = 0.12;
/** Zeven decimalen is ongeveer een centimeter. */
const DECIMALEN = 7;

const woorden = ({ functie, type, fysiek_voorkomen: grof, plus_fysiek_voorkomen: precies }: Wegobject['properties']): Kaartwoorden => ({
  functie: functie ?? type ?? null,
  oppervlak: [precies, grof].find((naam) => naam && naam !== 'waardeOnbekend') ?? null,
});

function vlakkenVan({ geometry }: Wegobject): Kaartpunt[][][] {
  if (geometry.type === 'LineString') return [];
  return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
}

/**
 * Alle grond op straat en hoger, in één keer vereenvoudigd zodat er tussen buren geen kier komt. Een weg staat maar in één lijst.
 * Met `houd` telt een stuk wel mee voor de randen, maar komt het niet in de uitkomst.
 */
export function maakGrond(
  { lat, lng }: Coordinaat, lagen: Grondlagen, houd: (wat: Wegobject['properties']) => boolean = () => true,
): Grond {
  const breedte = METER_PER_GRAAD * Math.cos((lat * Math.PI) / 180);
  const naarMeters = ([x, y]: Kaartpunt): Kaartpunt => [(x - lng) * breedte, (lat - y) * METER_PER_GRAAD];
  const naarGraden = ([x, z]: Kaartpunt): Kaartpunt =>
    [Number((lng + x / breedte).toFixed(DECIMALEN)), Number((lat - z / METER_PER_GRAAD).toFixed(DECIMALEN))];
  const stukken = Object.entries(lagen).flatMap(([laag, objecten]) =>
    objecten
      .filter(({ properties }) => properties.relatieve_hoogteligging >= 0)
      .flatMap((object) => vlakkenVan(object).map((vlak) => ({ laag: laag as Grondlaag, properties: object.properties, vlak }))),
  );
  const netjes = vereenvoudig(stukken.map(({ vlak }) => vlak.map((rand) => rand.map(naarMeters))), FIJN_M);
  const grond: Grond = { wegdelen: [], terrein: [] };
  stukken.forEach(({ laag, properties }, i) => {
    const coordinates = netjes[i]!.map((rand) => [...rand, rand[0]!].map(([x, z]) => naarGraden([x, z])));
    if (coordinates.length === 0 || !houd(properties)) return;
    const [wegvlak] = laag === 'weg' ? maakWegvlakken([{ geometry: { type: 'Polygon', coordinates }, properties }]) : [];
    if (wegvlak) return void grond.wegdelen.push({ ...wegvlak, ...woorden(properties) });
    const randen = coordinates.map((rand) => rand.map(([x, y]): Kaartpunt => [y, x]));
    grond.terrein.push({ laag, ...woorden(properties), hoogte: properties.relatieve_hoogteligging, randen });
  });
  return grond;
}
