import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { Coordinaat } from '../../src/services/ov/types.ts';
import type { Kaartpand } from '../../src/services/omgeving/types.ts';

const STRAAL = { lat: 0.0081, lng: 0.0132 };

let rijen: Kaartpand[] | null = null;

/** Kleuren van gebouwen rond stations uit OpenStreetMap (ODbL), via Overture Maps; zie docs/omgeving.md. */
function alleRijen(): Kaartpand[] {
  rijen ??= JSON.parse(gunzipSync(readFileSync(new URL('./pandkleuren.json.gz', import.meta.url))).toString()) as Kaartpand[];
  return rijen;
}

/** Gebouwen tot ongeveer 900 meter; verder weg zie je het verschil niet. */
export function pandkleurenBij({ lat, lng }: Coordinaat): Kaartpand[] {
  return alleRijen().filter(([a, b]) => Math.abs(a - lat) < STRAAL.lat && Math.abs(b - lng) < STRAAL.lng);
}
