/** Een stuk weg uit het Nationaal Wegenbestand, van kruising naar kruising. */
export interface Wegvak {
  van: number;
  naar: number;
  soort: string;
  /** Mag je alleen van `van` naar `naar` rijden? */
  eenRichting: boolean;
  /** Lengte- en breedtegraad. */
  lijn: [lng: number, lat: number][];
}

interface Antwoord {
  numberMatched: number;
  features: {
    properties: { jteIdBeg: number; jteIdEnd: number; bstCode: string; rijrichtng: string };
    geometry: { coordinates: [number, number][][] };
  }[];
}

const BRON = 'https://service.pdok.nl/rws/nationaal-wegenbestand-wegen/wfs/v1_0';
const PER_KEER = 1000;

/** Alle wegvakken binnen deze grenzen: west, zuid, oost, noord. */
export async function haalWegvakken(grenzen: readonly number[]): Promise<Wegvak[]> {
  const uit: Wegvak[] = [];
  for (let begin = 0; ; begin += PER_KEER) {
    const vraag = new URLSearchParams({
      service: 'WFS', version: '2.0.0', request: 'GetFeature', typeName: 'nwbwegen:wegvakken', outputFormat: 'application/json',
      srsName: 'EPSG:4326', count: `${PER_KEER}`, startIndex: `${begin}`, bbox: `${grenzen.join()},urn:ogc:def:crs:OGC:1.3:CRS84`,
    });
    const antwoord = await fetch(`${BRON}?${vraag}`);
    if (!antwoord.ok) throw new Error(`Het wegenbestand geeft geen antwoord (${antwoord.status}); probeer het later nog eens`);
    const { features, numberMatched } = (await antwoord.json()) as Antwoord;
    for (const { properties: { jteIdBeg, jteIdEnd, bstCode, rijrichtng }, geometry } of features) {
      const lijn = geometry.coordinates.flat();
      const om = rijrichtng === 'T';
      uit.push({
        van: om ? jteIdEnd : jteIdBeg, naar: om ? jteIdBeg : jteIdEnd, soort: bstCode, eenRichting: rijrichtng !== 'B',
        lijn: om ? lijn.reverse() : lijn,
      });
    }
    if (begin + PER_KEER >= numberMatched) return uit;
  }
}
