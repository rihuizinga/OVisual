import { maakSnelvlucht } from './snelvlucht';
import { rolstoelzekerheid, TRAMOVERSTEEK } from '@/lib/3d/navigatie';
import { DOORLOOP } from '@/lib/3d/trein/deurdienst';
import { wandenOm } from '@/lib/3d/trein/halte/binnen';
import { zoekLoopplekken } from '@/lib/3d/wereld/plaats/tikplek';
import type { Plaats, Stand } from '@/lib/3d/wereld/typen';
import { GEEN_WEG_ROLSTOEL } from '@/lib/3d/wereld/rolstoel/rijden';
import { waaromGeenWeg } from '@/lib/3d/wereld/rolstoel/waarom';
import { BEGIN_M, OPSTIJG_M } from '@/lib/3d/wereld/zoom';
import { maakWandeling } from './wandeling';
import { opAfstand, type Bestemming, type Doel } from './bestemmingen';
import type { Wereldbouw } from './bouwWereld';
import type { Luisteraars } from '../bouw/luisteraars';

/** Hoe hoog je boven het dak uitkomt als je binnen uitzoomt. */
const BOVEN_DAK_M = 34;
const GEEN_WEG = 'Daar weet ik geen veilige weg naartoe.';
const GEEN_WEG_ZONDER_TRAP = 'Daar weet ik geen weg zonder trappen naartoe.';
const ZOEKT = 'Even kijken hoe je daar komt.';
const DEUREN = 'De deuren gaan open. Dan loop je verder.';
const OP_TRAMBAAN = 'Hier rijden trams. Tik op de stoep ernaast.';
/** Duurt het zoeken langer, dan zeg je dat. */
const TRAAG_MS = 400;
/** En zo vaak zeg je het opnieuw, zodat het er staat tot er een antwoord is. */
const NOG_STEEDS_MS = 2000;
const IN_AUTO = 'Zet de auto stil en stap uit. Dan loop ik erheen.';
const IN_BOOT = 'Je zit in de boot. Kies "Terug aan wal" om uit te stappen.';
const MET_FIETS = 'Zet eerst je fiets neer. Dan loop ik erheen.';
const ZELF_M = 0.7;
/** Tot hier draait je blik na het landen naar de ingang. */
const INGANG_M = 80;

const afstand = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function kijkNaarIngang({ station, speler }: Pick<Wereldbouw, 'station' | 'speler'>, ik: Plaats) {
  const [ingang] = opAfstand(station.wereld.plekken.filter(({ soort }) => soort === 'ingang'), ik);
  if (!ingang || Math.hypot(ingang.x - ik.x, ingang.z - ik.z) > INGANG_M) return;
  speler.kijkNaar(Math.atan2(ingang.x - ik.x, ik.z - ingang.z));
}

/** In een voertuig is de weg kort; meteen zoeken, want over een tel kan het rijden. */
const inVoertuig = ({ halte, bussen }: Pick<Wereldbouw, 'halte' | 'bussen'>) => halte.binnen() || (bussen?.binnen() ?? false);
/** Gaan de deuren van je trein nu open? Dan is er zo meteen een weg naar buiten. */
const deurenGaanOpen = (halte: Wereldbouw['halte']) =>
  halte.mijn()?.trein.deurstaten().some(({ beweging, stand }) => beweging === 'opent' && stand < DOORLOOP) ?? false;
const KIJK_WEER_MS = 200;

/** Zoekt de weg. Gaan de deuren van je voertuig net open, dan wacht je daar even op, zolang `nog` zegt dat je nog wilt. */
async function zoekWeg(bouw: Wereldbouw, van: Plaats, plek: Plaats, zonderTrappen: boolean, nog: () => boolean, bijWachten: () => void) {
  const { station: { navigatie, straat }, halte, speler } = bouw;
  const wensen = { zonderTrappen, metKaart: true, ...(speler.rijdt() && { rolstoel: true as const }) };
  if (!inVoertuig(bouw)) return straat.zoekTocht(van, plek, wensen);
  let route = navigatie.route(van, plek, wensen);
  if (!route && deurenGaanOpen(halte)) bijWachten();
  while (!route && nog() && deurenGaanOpen(halte)) {
    await new Promise((klaar) => setTimeout(klaar, KIJK_WEER_MS));
    route = navigatie.route(van, plek, wensen);
  }
  // Een korte weg, die je meteen helemaal kent.
  return route && { route, verder: null };
}

/** Wat je hoort als er geen weg is. */
async function geenWeg(bouw: Wereldbouw, van: Plaats, plek: Plaats | undefined, zonderTrappen: boolean): Promise<string> {
  const { speler, station: { navigatie, straat } } = bouw;
  const buiten = plek && !inVoertuig(bouw) && navigatie.vloerBij(plek)?.soort === 'straat';
  if (!speler.rijdt()) return (buiten && straat.waarom(van, plek)) || (zonderTrappen ? GEEN_WEG_ZONDER_TRAP : GEEN_WEG);
  return plek && !inVoertuig(bouw) ? waaromGeenWeg(navigatie, straat.zoekTocht, van, plek) : GEEN_WEG_ROLSTOEL;
}

/** Zegt dat je zoekt zolang dat duurt; geeft terug hoe je daarmee ophoudt. */
function meldZoeken(zeg: () => void): () => void {
  let klok = setTimeout(function opnieuw() {
    zeg();
    klok = setTimeout(opnieuw, NOG_STEEDS_MS);
  }, TRAAG_MS);
  return () => clearTimeout(klok);
}

/** Je ziet meteen dat je tik telt, ook als de weg nog gezocht wordt. Lopen doet hij pas als hij zeker weet dat het veilig is. */
function draaiErheen(speler: Wereldbouw['speler'], naar: Stand | undefined) {
  const van = speler.stand();
  if (!naar || speler.onderweg() || Math.hypot(naar.x - van.x, naar.z - van.z) < ZELF_M) return;
  speler.kijkNaar(Math.atan2(naar.x - van.x, van.z - naar.z));
}

/** Wat je doet met een knop, een kneep of een tik. */
export function maakActies(bouw: Wereldbouw, { bijBericht, bijSprong }: Pick<Luisteraars, 'bijBericht' | 'bijSprong'>) {
  const { station, kijker, speler, toneel, ligging, zitten, halte, bussen, boot, fiets, auto } = bouw;
  const { navigatie, ruimte, begin } = station;
  const vlucht = maakSnelvlucht(bouw, bijBericht);
  const wandeling = maakWandeling(speler, bijBericht, ({ kijkafstand }, { hoek }) => {
    speler.kijkNaar(hoek);
    if (kijkafstand) kijker.zetZoom(Math.max(kijker.zoom(), kijkafstand));
  }, (route) => rolstoelzekerheid(navigatie, route).zeker);
  let vraag = 0;
  /** Zoekt de eerste plek waar een veilige weg naartoe is, in stukjes zodat het beeld blijft lopen. */
  async function loop(plekken: readonly Stand[], doel: Doel | null, zonderTrappen = false) {
    if (auto.rijdt() || boot?.binnen()) return bijBericht(auto.rijdt() ? IN_AUTO : IN_BOOT);
    // Wie zit, staat eerst op.
    if (speler.bezig() === 'zitten') zitten.staOp();
    if (speler.bezig() !== 'lopen') return;
    if (fiets.heeft()) return doel?.na ? bijBericht(MET_FIETS) : fiets.tocht.begin(plekken, doel?.naam ?? null, bijBericht);
    const nummer = ++vraag;
    // Loop je door, dan klopt de nieuwe weg straks niet meer met waar je staat.
    wandeling.laatLos();
    const van = speler.stand();
    draaiErheen(speler, plekken[0]);
    const nog = () => nummer === vraag && speler.bezig() === 'lopen' && afstand(van, speler.stand()) <= ZELF_M;
    const gevonden = meldZoeken(() => nog() && !inVoertuig(bouw) && bijBericht(ZOEKT));
    for (const plek of plekken) {
      const tocht = await zoekWeg(bouw, van, plek, zonderTrappen, nog, () => bijBericht(DEUREN));
      // Koos je iets anders, of ben je zelf gaan lopen? Dan hoeft deze weg niet meer.
      if (tocht || !nog()) gevonden();
      if (!nog()) return;
      if (tocht) return wandeling.begin(tocht, { plek, doel, zonderTrappen });
    }
    await geenWeg(bouw, van, plekken[0], zonderTrappen).then((waarom) => nog() && bijBericht(waarom));
    gevonden();
  }

  return {
    wandeling, vlucht,
    /** Je bent ergens anders: een weg die nog gezocht wordt, telt niet meer. */
    vergeet: () => void vraag++,
    /** Loopt naar iets dat je wilt gebruiken, en doet het daar. */
    loopEnDoe: (plek: Stand, naam: string, na: () => void) => void loop([plek], { naam, na }),
    loopNaar: (bestemming: Bestemming, zonderTrappen: boolean) =>
      void loop(opAfstand(bestemming.plekken, speler.stand()), bestemming, zonderTrappen),
    /** Vanuit de lucht in één keer terug, om voor de ingang te landen. */
    async naarStation() {
      vlucht.stop();
      bijSprong();
      await ligging.naarStation();
      speler.verplaats({ ...begin, y: begin.y + BOVEN_DAK_M });
      kijker.zetZoom(BEGIN_M);
      kijker.las();
    },
    zoom(factor: number) {
      vlucht.stop();
      const [nieuw, stand] = [kijker.zoomMet(factor), speler.stand()];
      const vliegt = speler.bezig() === 'vliegen';
      // Uit een trein, bus of boot kun je niet opstijgen.
      if ((halte.rit() || bussen?.binnen() || boot?.binnen() || auto.rijdt()) && nieuw > OPSTIJG_M) return kijker.zetZoom(OPSTIJG_M);
      // Bij het landen blijf je jezelf zien; pas daarna kun je door je eigen ogen kijken.
      if (vliegt && nieuw < BEGIN_M) return kijker.zetZoom(BEGIN_M);
      if (vliegt || nieuw <= OPSTIJG_M || !station.binnen(stand)) return;
      // Onder een dak kun je niet opstijgen; dan sta je ineens erboven.
      bijSprong();
      speler.verplaats({ ...stand, y: BOVEN_DAK_M });
      kijker.zetZoom(OPSTIJG_M + BOVEN_DAK_M);
      kijker.las();
    },
    tik(x: number, y: number) {
      if (speler.bezig() === 'vliegen' || auto.rijdt()) return;
      const plekken = zoekLoopplekken(toneel.camera.position, kijker.richting(x, y), navigatie, ruimte, wandenOm(halte));
      if (plekken[0] && navigatie.vloerBij(plekken[0])?.id.startsWith(TRAMOVERSTEEK)) return bijBericht(OP_TRAMBAAN);
      if (plekken.length > 0) void loop(plekken.map((plek) => ({ ...plek, hoek: 0 })), null);
    },
  };
}

export type Acties = ReturnType<typeof maakActies>;
