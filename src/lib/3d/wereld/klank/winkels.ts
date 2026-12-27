import type { Geluid } from '@/lib/3d/geluid/maakGeluid';
import type { Doorlopendsoort } from '@/lib/3d/geluid/soorten/alle';
import type { Stationswinkel } from '@/lib/3d/station/typen';
import type { Plaats } from '@/lib/3d/wereld/typen';

/** Wat er in een open winkel vanzelf klinkt. Een koelkast blijft ook 's nachts aan, maar zit dan achter het rolluik. */
const SFEER: Record<NonNullable<Stationswinkel['soort']>, readonly Doorlopendsoort[]> = {
  supermarkt: ['koelkast'], kiosk: ['koelkast'], koffie: ['barista'], bakker: ['oven', 'barista'], snacks: ['koelkast'], winkel: [],
  grill: ['oven'], perronkiosk: ['barista'], drogist: [], burger: ['oven'],
  sushi: ['koelkast'], pasta: ['oven'], warenhuis: ['koelkast'],
};
const DICHT = 0.35;
/** Koelingen en apparaten staan eerder achterin dan bij de ingang. */
const DIEP_IN = 0.6;
const HOOGTE_M = 1.2;

type Klankwinkel = Pick<Stationswinkel, 'soort' | 'open' | 'pand'>;

const midden = ({ plek: { x, y, z, hoek }, diep }: Stationswinkel['pand']): Plaats =>
  ({ x: x + Math.sin(hoek) * diep * DIEP_IN, y: y + HOOGTE_M, z: z - Math.cos(hoek) * diep * DIEP_IN });

/** Laat elke winkel zachtjes leven, en het rolluik ratelen als hij open- of dichtgaat. */
export function maakWinkelsfeer(geluid: Pick<Geluid, 'speel' | 'voegToe'>, winkels: readonly Klankwinkel[]) {
  const weg: (() => void)[] = [];
  const standen = winkels.flatMap(({ soort, open, pand }) => {
    if (!soort) return [];
    const stand = { was: open(), open, plek: pand.plek };
    for (const klank of SFEER[soort]) {
      const inRust = klank === 'koelkast' ? DICHT : 0;
      weg.push(geluid.voegToe({ soort: klank, plek: midden(pand), sterkte: () => (stand.was ? 1 : inRust) }));
    }
    return [stand];
  });
  return {
    /** Af en toe is genoeg: openingstijden veranderen niet per beeld. */
    ververs() {
      for (const stand of standen) {
        const nu = stand.open();
        if (nu !== stand.was) geluid.speel('rolluik', stand.plek);
        stand.was = nu;
      }
    },
    opruimen: () => weg.forEach((haalWeg) => haalWeg()),
  };
}
