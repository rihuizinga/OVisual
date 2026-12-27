import { POSE, POSE_MAAT, VOET, zetArm, type Pose } from '../beweging/pose';
import { onderdeelInStapjes } from '../onderdelen';
import { rondAf } from '../vorm/bouwsel';
import { ENKEL_Y } from '../vorm/skelet';
import { staf, weegschaal, zwaard } from './attributen';
import { bakBeeld, vuist, type Beeld, type Stuk } from './bakken';
import { gelaat } from './gelaat';
import { boek, gewaad, silhouet } from './gewaad';
import { vrouwe, wachter } from './stadhuis';

export type { Beeld };

/** Rustig staan, met het gewicht op het rechterbeen. */
function sta(): Pose {
  const p = new Float32Array(POSE_MAAT);
  Object.assign(p, { [POSE.bekkenX]: 0.02, [POSE.bekkenY]: -0.012, [POSE.bekkenRol]: 0.035, [POSE.rugRol]: -0.045, [POSE.rugBuig]: 0.03 });
  Object.assign(p, { [POSE.hoofdDraai]: 0.22, [POSE.hoofdKnik]: -0.05, [POSE.rugDraai]: 0.05 });
  for (const [voet, kant] of [[POSE.voetL, -1], [POSE.voetR, 1]] as const) {
    p[voet + VOET.x] = kant * 0.02;
    p[voet + VOET.y] = ENKEL_Y;
    p[voet + VOET.z] = kant < 0 ? -0.07 : 0.02;
    p[voet + VOET.draai] = 0.2;
  }
  return p;
}

/** Van heel dichtbij, voor gewoon gebruik, en voor verderop. */
export type Beeldmaat = 'dichtbij' | 'midden' | 'ver';

/** Hugo de Groot: een boek in de linkerhand voor zijn borst, en de rechterhand open alsof hij iets uitlegt. */
function* hugo(maat: Beeldmaat): Generator<void, Beeld> {
  const p = sta();
  zetArm(p, POSE.armL, 1, 0.42, -0.04, 0.62, 1.42, 0.5, 0.1, 0.55);
  zetArm(p, POSE.armR, 1, 0.18, 0.02, 0.05, 0.62, 0.9, 0, 0.35);
  const los = { vorm: yield* boek().inStapjes() };
  if (maat === 'ver') return yield* bakBeeld(p, [{ vorm: yield* silhouet().inStapjes() }, los]);
  const namen = ['huid', 'haar:golvend', ...(maat === 'dichtbij' ? ['schoen:sneakers'] : [])];
  const stukken: Stuk[] = [];
  for (const naam of namen) stukken.push({ vorm: yield* onderdeelInStapjes(naam), grof: true });
  stukken.push({ vorm: yield* gelaat(maat === 'dichtbij').inStapjes() });
  yield;
  stukken.push({ vorm: yield* gewaad(maat).inStapjes() }, los);
  return yield* bakBeeld(p, stukken);
}

/** Wachter met een lange staf in zijn buitenste hand; `kant` is waar hij staat voor wie ernaar kijkt. */
function* wacht(kant: 'links' | 'rechts'): Generator<void, Beeld> {
  const p = sta();
  const [met, zonder] = kant === 'links' ? [POSE.armR, POSE.armL] : [POSE.armL, POSE.armR];
  p[POSE.hoofdDraai] = kant === 'links' ? 0.2 : -0.2;
  zetArm(p, met, 1, 0.35, 0.3, 0, 1.25, 0, 0, 1);
  zetArm(p, zonder, 1, 0.05, 0.12, 0, 0.3, 0, 0, 0.6);
  const wapen = { vorm: yield* staf(vuist(p, kant === 'links' ? 'rechts' : 'links')).inStapjes(), los: true, sier: true };
  return yield* bakBeeld(p, [{ vorm: yield* wachter().inStapjes() }, wapen]);
}

/** Vrouwe Justitia: het zwaard omhoog in haar rechterhand en een weegschaal in haar linker. */
function* justitia(): Generator<void, Beeld> {
  const p = sta();
  p[POSE.hoofdDraai] = 0;
  zetArm(p, POSE.armR, 1, 0.75, 0.45, 0, 1.3, 0, 0, 1);
  zetArm(p, POSE.armL, 1, 0.9, 0.5, 0, 0.5, 0, 0, 1);
  const stukken: Stuk[] = [{ vorm: yield* vrouwe().inStapjes() }];
  stukken.push({ vorm: yield* zwaard(vuist(p, 'rechts')).inStapjes(), los: true, sier: true });
  stukken.push({ vorm: yield* weegschaal(vuist(p, 'links')).inStapjes(), los: true, sier: true });
  return yield* bakBeeld(p, stukken);
}

/** De beelden van het stadhuis staan hoog en hebben één maat. */
const MAKERS = {
  hugo,
  justitia,
  wachterlinks: () => wacht('links'),
  wachterrechts: () => wacht('rechts'),
} satisfies Record<string, (maat: Beeldmaat) => Generator<void, Beeld>>;
export type Beeldsoort = keyof typeof MAKERS;

/** Maakt een standbeeld. Doe dit één keer per maat en deel het. */
export const maakBeeld = (soort: Beeldsoort, maat: Beeldmaat = 'midden'): Beeld => rondAf(MAKERS[soort](maat));

/**
 * Hetzelfde in kleine stapjes: roep `next()` aan tot je tijd voor dit beeld op is, en ga het volgende beeld verder.
 * Bij `done` staat het beeld in `value`.
 */
export const maakBeeldInStapjes = (soort: Beeldsoort, maat: Beeldmaat = 'midden'): Generator<void, Beeld> => MAKERS[soort](maat);
