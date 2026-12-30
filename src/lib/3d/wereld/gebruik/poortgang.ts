import { isSmalPoortje, maakPoorten, type Poorten } from '../../navigatie';
import { ligtIn } from '../../spoor/wereld';
import { poortmaat, voorbij as langs } from '../../navigatie/vloeren/poort';
import type { Stationswereld } from '../../station/typen';
import type { Speler } from '../speler';
import type { Bedienbaar, Houding, Plaats, Stand, Vloer } from '../typen';
import { maakZonderKaart, metRolstoel, metSprong, type Zonderkaart } from './zonderKaart';

export const CHECK_EERST_IN = 'Check eerst in. Tik op de knop Inchecken.';
export const CHECK_EERST_UIT = 'Check eerst uit. Tik op de knop Uitchecken.';
export const ANDERE_KANT = 'Dit poortje is voor de andere kant.';
export const WAS_NIET_IN = 'Je was niet ingecheckt. Het poortje gaat toch open.';

/** Tussen twee mensen gaat een poortje kort dicht; blijft het langer dicht, dan is jouw beurt voorbij. */
const VOORBIJ_S = 1.5;
/** Zo lang duw je tegen een dicht poortje voordat we iets zeggen. */
const DUW_S = 0.35;
/** Schuif je even opzij voor het poortje, dan is dat nog dezelfde keer; pas na zo lang begint een nieuwe. */
const WEG_S = 0.6;
const TRAAG_MS = 0.4;
const VOORUIT_M = [0.4, 0.7, 1] as const;
const VERDIEPING_M = 1.5;
const NAAST_M = 8;
/** Zo dicht bij een ingang ben je het station uit. */
const UITGANG_M = 3;

interface Opzet extends Zonderkaart {
  station: Pick<Stationswereld, 'vloeren' | 'poorten' | 'bedienbaar' | 'plekken'>;
  speler: Pick<Speler, 'stand' | 'isLoper' | 'bezig' | 'verplaats'> & Partial<Pick<Speler, 'rijdt'>>;
}

const opVloer = ({ vlak, hoogte }: Vloer, { x, y, z }: Plaats) => ligtIn([x, z], vlak) && Math.abs(hoogte(x, z) - y) < VERDIEPING_M;
/** Staat het licht aan jouw kant op rood? Dat verandert nooit. */
const isAndereKant = (vloer: Vloer, ik: Plaats) => !vloer.poort!.beide && langs(poortmaat(vloer), ik) > 0;

/** Voor welk poortje jij hebt ingecheckt, zolang het voor jou open is of nog opengaat. */
function maakBeurt(poortjes: readonly Vloer[]) {
  let mijn: { vloer: Vloer; wasOpen: boolean; dicht: number; lezer: Plaats | undefined } | null = null;
  return {
    begin(id: string, lezer: Plaats | undefined) {
      const vloer = poortjes.find((een) => een.id === id);
      if (vloer) mijn = { vloer, wasOpen: false, dicht: 0, lezer };
    },
    is: (vloer: Vloer) => mijn?.vloer === vloer,
    lezer: () => mijn?.lezer,
    ververs(sec: number) {
      if (!mijn) return;
      const open = mijn.vloer.open?.() ?? true;
      mijn.wasOpen ||= open;
      mijn.dicht = open ? 0 : mijn.dicht + sec;
      if (mijn.wasOpen && mijn.dicht > VOORBIJ_S) mijn = null;
    },
  };
}

/** Zegt wat je moet doen als je tegen een dicht poortje duwt, één keer per keer dat je ertegenaan loopt. */
function maakDuwmelder(poortjes: readonly Vloer[], ingecheckt: () => boolean, bijBericht: Opzet['bijBericht']) {
  let [duwt, weg, gezegd] = [0, 0, false];
  const voorNeus = ({ x, y, z, hoek }: Stand) => poortjes.find((vloer) =>
    VOORUIT_M.some((ver) => opVloer(vloer, { x: x + Math.sin(hoek) * ver, y, z: z - Math.cos(hoek) * ver })));
  return (sec: number, ik: Stand, snelheid: number, stuurt: boolean) => {
    const vloer = stuurt && snelheid < TRAAG_MS ? voorNeus(ik) : undefined;
    weg = !stuurt ? Infinity : snelheid < TRAAG_MS ? 0 : weg + sec;
    if (weg > WEG_S) gezegd = false;
    if (!vloer) return void (duwt = 0);
    duwt += sec;
    if (duwt < DUW_S || gezegd) return;
    gezegd = true;
    bijBericht(isAndereKant(vloer, ik) ? ANDERE_KANT : ingecheckt() ? CHECK_EERST_UIT : CHECK_EERST_IN);
  };
}

/** Zonder werkende poortjes checkt de laatste paal je uit als je het station uit loopt; je kunt het onderweg ook zelf doen. */
function maakUitgang({ plekken }: Opzet['station'], speler: Opzet['speler']) {
  const ingangen = plekken.filter(({ soort }) => soort === 'ingang');
  return () => {
    const ik = speler.stand();
    return speler.bezig() === 'lopen'
      && ingangen.some(({ x, y, z }) => Math.hypot(x - ik.x, z - ik.z) < UITGANG_M && Math.abs(y - ik.y) < VERDIEPING_M);
  };
}

/** Kiest bij een poortje met een rood kruis het dichtstbijzijnde waar je wel door mag. */
function maakBedoeling(bedienbaar: readonly Bedienbaar[], poortVan: (ding: Bedienbaar) => Vloer | undefined, rijdt: () => boolean) {
  const kantVan = ({ id }: Bedienbaar) => id.slice(id.lastIndexOf('-'));
  const kan = (ding: Bedienbaar) => {
    const [vloer, sta] = [poortVan(ding), ding.sta?.()];
    return vloer !== undefined && sta !== undefined && !isAndereKant(vloer, sta) && !(rijdt() && isSmalPoortje(vloer));
  };
  return (ding: Bedienbaar): Bedienbaar => {
    if (!poortVan(ding) || kan(ding)) return ding;
    const hier = ding.plek();
    const ver = (ander: Bedienbaar) => Math.hypot(ander.plek().x - hier.x, ander.plek().z - hier.z);
    const naast = bedienbaar.filter((ander) =>
      kan(ander) && kantVan(ander) === kantVan(ding) && ver(ander) < NAAST_M && Math.abs(ander.plek().y - hier.y) < VERDIEPING_M);
    return naast.sort((a, b) => ver(a) - ver(b))[0] ?? ding;
  };
}

/** Of een plek achter de poortjes ligt, aan de kant van de treinen: daar waar je bij het dichtstbijzijnde poortje uitcheckt. */
function maakBinnenkijker(bedienbaar: readonly Bedienbaar[], poortVan: (ding: Bedienbaar) => Vloer | undefined) {
  const kanten = bedienbaar.flatMap((ding) => {
    const [vloer, sta] = [poortVan(ding), ding.sta?.()];
    if (!vloer || !sta) return [];
    const maat = poortmaat(vloer);
    return [{ maat, binnen: langs(maat, sta) > 0 === ding.id.endsWith('-uit') }];
  });
  return (ik: Plaats): boolean => {
    const ver = ({ maat: { x, z } }: (typeof kanten)[number]) => Math.hypot(x - ik.x, z - ik.z);
    const dichtst = kanten.length > 0 ? kanten.reduce((beste, een) => (ver(een) < ver(beste) ? een : beste)) : null;
    return dichtst !== null && langs(dichtst.maat, ik) > 0 === dichtst.binnen;
  };
}

/** Alles rond de poortjes voor jou: wie er doorheen mag, wat het scherm zegt en welk poortje je bedoelt. */
export function maakPoortgang(opzet: Opzet) {
  const { station, station: { vloeren, poorten }, speler, bijBericht } = opzet;
  const poortjes = poorten ? vloeren.filter(({ poort }) => poort) : [];
  const beurt = maakBeurt(poortjes);
  const ingecheckt = () => poorten?.ingecheckt() ?? false;
  const rijdt = () => speler.rijdt?.() ?? false;
  const { sprong, glippen, vraagBeurt } = maakZonderKaart(opzet);
  const duw = maakDuwmelder(poortjes, ingecheckt, bijBericht);
  const bijUitgang = maakUitgang(station, speler);
  let [was, netUit] = [ingecheckt(), false];

  /** Bij een ding op een poortje: het poortje zelf. */
  const poortVan = ({ id }: Bedienbaar) => poortjes.find((vloer) => id === `${vloer.id}-in` || id === `${vloer.id}-uit`);
  const bedienbaar = (station.bedienbaar ?? []).map((ding) => {
    const vloer = poortVan(ding);
    return vloer ? metRolstoel(metSprong(ding, vloer, sprong, () => ingecheckt() || rijdt(), speler.stand), vloer, rijdt) : ding;
  });

  const stil = poorten?.luister((wat, poort, ik) => {
    if (!ik) return;
    if (wat === 'geweigerd') return bijBericht(ANDERE_KANT);
    beurt.begin(poort, bedienbaar.find(({ id }) => id === `${poort}-${wat}`)?.plek());
    // Je mag er altijd uit, ook als je nooit hebt ingecheckt. Wie net uitcheckte, hoort dat niet nog een keer.
    if (wat === 'uit' && !was && !netUit) bijBericht(WAS_NIET_IN);
    [was, netUit] = [ingecheckt(), wat === 'uit' && (was || netUit)];
  });

  function neemOver(ja: boolean) {
    poorten?.neemReisOver(ja);
    was = ingecheckt();
  }

  return {
    ingecheckt, isBinnen: maakBinnenkijker(bedienbaar, poortVan),
    /** Iemand van de NS checkt je alsnog in. */
    checkIn: () => neemOver(true),
    /** Je komt aan met de trein; je kaart weet nog of je was ingecheckt. */
    neemOver,
    /** Alles in het station, met bij de poortjes ook de sprong. */
    bedienbaar,
    /** De kaartlezer waar je je telefoon voor houdt, tot je door het poortje bent. */
    lezer: beurt.lezer,
    /** Voor iedereen die een route loopt; ze delen dezelfde rij. */
    poorten: maakPoorten(
      poortjes,
      (poort, loper) => (speler.isLoper(loper) ? poorten?.gaDoor(poort, loper, true) : vraagBeurt(poort, loper)),
      (poort, loper) => poorten?.isDoor(poort, loper, speler.isLoper(loper)),
    ) satisfies Poorten,
    /**
     * Een poortje dat openstaat voor een ander is voor jou dicht, tenzij je er vlak achteraan loopt.
     * Sta je er al in, dan kun je altijd verder.
     */
    magStap(van: Plaats, naar: Plaats): boolean {
      const poort = poortjes.find((vloer) => opVloer(vloer, naar));
      return !poort || beurt.is(poort) || opVloer(poort, van) || (!ingecheckt() && glippen.mag(poort, van));
    },
    /** Tik je op een poortje met een rood kruis, dan bedoel je het dichtstbijzijnde waar je wel door mag. */
    bedoelt: maakBedoeling(bedienbaar, poortVan, rijdt),
    /** Elk beeld na je stap: spring je, dan bepaalt de sprong waar je bent en hoe je erbij staat. */
    spring: (sec: number, houding: Houding, stuurt: boolean) => sprong.ververs(sec, houding, stuurt),
    ververs(sec: number, snelheid: number, stuurt: boolean) {
      // Wie wegvliegt, is stil uitgecheckt; zo kun je overal weer landen en opnieuw beginnen.
      if (speler.bezig() === 'vliegen') {
        if (ingecheckt()) poorten?.vergeetReis();
        netUit = false;
      }
      if (poortjes.length === 0 && ingecheckt() && bijUitgang()) poorten?.vergeetReis();
      was = ingecheckt();
      beurt.ververs(sec);
      glippen.ververs(speler.stand(), (vloer) => opVloer(vloer, speler.stand()));
      duw(sec, speler.stand(), snelheid, stuurt);
    },
    opruimen: () => stil?.(),
  };
}

export type Poortgang = ReturnType<typeof maakPoortgang>;
