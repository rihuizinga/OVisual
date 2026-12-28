import type { Stand } from '../../wereld/typen';
import type { Stalling, Stallingplek } from './bouwStalling';
import type { GeplaatsteStalling } from './plaatsStalling';
import type { Rekplek } from './opstelling';

type Omrekenen = <T extends Stand>(stand: T) => T;

/** Geeft een plek een naam en maten in de andere stalling. */
function maakHernoemer(voor: string, om: Omrekenen) {
  const vloer = om({ x: 0, y: 0, z: 0, hoek: 0 }).y;
  return <T extends Rekplek>(plek: T): T => ({
    ...plek, id: voor + plek.id, gang: voor + plek.gang, vloer,
    stand: om(plek.stand), uitweg: om({ ...plek.stand, hoek: plek.uitweg }).hoek,
  });
}

/**
 * Twee stallingen bij één station als één geheel, zodat je eigen fiets in allebei kan staan. De plekken van de tweede krijgen
 * `voor` voor hun naam en worden omgerekend naar de maten van de eerste.
 */
export function verenig(eerste: GeplaatsteStalling, tweede: GeplaatsteStalling, voor: string): GeplaatsteStalling {
  const [a, b] = [eerste.stalling, tweede.stalling];
  const eigen = (id: string) => (id.startsWith(voor) ? id.slice(voor.length) : null);
  const kies = <T>(id: string, doe: (stalling: Stalling, id: string) => T): T => {
    const naam = eigen(id);
    return naam === null ? doe(a, id) : doe(b, naam);
  };
  const erbij = eerste.naarBinnen;
  /** Van de maten van de tweede naar die van de eerste. */
  const om = <T extends Stand>(stand: T): T => {
    const daar = tweede.naarWereld(stand);
    return { ...stand, ...erbij(daar), hoek: daar.hoek - eerste.naarWereld({ x: 0, y: 0, z: 0, hoek: 0 }).hoek };
  };
  const hernoem = maakHernoemer(voor, om);
  // Er zijn er duizenden en er wordt elk beeld naar gevraagd: alleen opnieuw maken als er iets veranderd is.
  let bewaard: { a: readonly Stallingplek[]; b: readonly Stallingplek[]; alle: Stallingplek[] } | null = null;
  const stalling: Stalling = {
    ...a,
    get plekken() {
      const [pa, pb] = [a.plekken, b.plekken];
      if (bewaard?.a !== pa || bewaard.b !== pb) bewaard = { a: pa, b: pb, alle: [...pa, ...pb.map(hernoem)] };
      return bewaard.alle;
    },
    isVrij: (id) => kies(id, (welke, naam) => welke.isVrij(naam)),
    reserveer: (id, aan) => kies(id, (welke, naam) => welke.reserveer(naam, aan)),
    leen: (id) => kies(id, (welke, naam) => welke.leen(naam)),
    brengTerug: (id) => kies(id, (welke, naam) => welke.brengTerug(naam)),
    trekGoot: (id, uit) => kies(id, (welke, naam) => welke.trekGoot(naam, uit)),
    gootUit: (id) => kies(id, (welke, naam) => welke.gootUit(naam)),
    vanAnderen: () => [
      ...a.vanAnderen(), ...b.vanAnderen().map((fiets) => ({ ...fiets, id: voor + fiets.id, houding: om(fiets.houding) })),
    ],
    houding(plek) {
      const naam = eigen(plek.id);
      const daar = naam === null ? undefined : b.plekken.find(({ id }) => id === naam);
      return daar ? om(b.houding(daar)) : a.houding(plek);
    },
    zetLampen(sterkte) {
      a.zetLampen(sterkte);
      b.zetLampen(sterkte);
    },
    beweegt: () => a.beweegt() || b.beweegt(),
    opruimen() {
      a.opruimen();
      b.opruimen();
    },
  };
  return {
    ...eerste, stalling,
    rijdbaar: (plek) => eerste.rijdbaar(plek) ?? tweede.rijdbaar(plek),
    vloeren: [...eerste.vloeren, ...tweede.vloeren],
    hindernissen: [...eerste.hindernissen, ...tweede.hindernissen],
    bedienbaar: [...eerste.bedienbaar, ...tweede.bedienbaar],
    vanAnderen: (ik) => [...eerste.vanAnderen(ik), ...tweede.vanAnderen(ik).map((fiets) => ({ ...fiets, id: voor + fiets.id }))],
    ververs(sec, ik) {
      eerste.ververs(sec, ik);
      tweede.ververs(sec, ik);
    },
  };
}
