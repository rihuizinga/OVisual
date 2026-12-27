import { isTekenbaar } from '../beeld/borden';

/** Bord zoals de verkeersbordenlijst van NDW het geeft. */
export interface Bronbord {
  geometry: { coordinates: readonly number[] };
  properties: {
    rvvCode: string;
    status: string;
    /** `B` hangt boven de weg, `L` staat ernaast. */
    placement: string;
    /** Rijrichting van wie het bord leest, in graden; meestal afgerond op een windstreek. */
    bearing: number;
    lastSeenOn: string;
    blackCode?: string;
    zoneCode?: string;
    roadSectionId?: number;
    textSigns: readonly { type: string; text: string }[];
  };
}

/** Wat sinds dit jaar niet meer gezien is, kan weg zijn. */
const GEZIEN_SINDS = '2021';
/** ZB begint een zone en ZH herhaalt hem. ZO legt de bron niet uit; wij nemen aan dat het ook een zonebord is. */
const ZONE: Record<string, string> = { ZB: 'zone', ZH: 'zone', ZO: 'zone', ZE: 'einde' };

/** `A1` met waarde 30 in een zone wordt `A1/30/zone`. `null` als we niet zeker weten hoe het bord eruitziet. */
export function leesBeeld({ rvvCode, blackCode, zoneCode }: Bronbord['properties']): string | null {
  const waarde = blackCode?.replace(/\.0$/, '');
  const beeld = [rvvCode, waarde, ZONE[zoneCode ?? '']].filter(Boolean).join('/');
  return isTekenbaar(beeld) ? beeld : null;
}

/** Staat dit bord er nog, naast de weg, en weten we hoe het eruitziet? */
export const isBruikbaar = ({ properties: p }: Bronbord): boolean =>
  p.status === 'PLACED' && p.placement === 'L' && p.lastSeenOn >= GEZIEN_SINDS && leesBeeld(p) !== null;
