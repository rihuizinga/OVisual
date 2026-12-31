import type { Coordinaat } from '@/services/ov/types';
import { luchtbeeld } from '../waar/schoolbeeld';
import { maakBediening, STIL } from '@/lib/3d/wereld/bediening';
import type { Stationsgegevens } from '@/lib/3d/wereld/plaats/stationsplaats';
import type { Stand } from '@/lib/3d/wereld/typen';
import { hollandsSpoorHindernissen } from '@/lib/3d/omgeving/bijzonder/hollandsspoor/hindernissen';
import { marktHindernissen } from '@/lib/3d/omgeving/bijzonder/markt/hindernissen';
import { rotterdamHindernissen } from '@/lib/3d/omgeving/bijzonder/rotterdam/hindernissen';
import type { Buitenspullen } from '@/lib/3d/omgeving/spullen';
import { bordhindernissen, lichtplekken, type Straatbeeld } from '@/lib/3d/omgeving/straatbeeld';
import type { Grond } from '@/lib/wegen/grond';
import type { Weer } from '@/services/ov/types';
import { maakMeerijden } from '@/lib/3d/wereld/halte/meerijden';
import { zetKijk } from '@/lib/3d/personage/zicht/kijk';
import type { Doek } from '../bouw/doek';
import { maakPlekgeheugen } from '../bouw/herstel';
import type { Luisteraars } from '../bouw/luisteraars';
import { maakSpel, type Spel } from '../bouw/maakSpel';
import { maakReis } from '../bouw/reis';
import type { Invoer } from '../bouw/stap';
import { maakLaden, type Beginstand } from '../laden/maakLaden';
import { kaartplek, type Kaartplek } from '../waar/kaartplek';
import type { Wegdoel } from '../wegwijs/maakWegwijs';
import { bouwWereld } from './bouwWereld';
import type { Vervoer } from '../vervoer/vervoer';

/** Tijd die verstrijkt: per beeld, en de klok waar de treinen op rijden. */
function maakTijd() {
  let vorige = performance.now();
  /** Alleen bij een proef: zoveel milliseconden zijn vooruitgespoeld. */
  let extra = 0;
  return {
    nu: () => Date.now() + extra,
    spoel: (sec: number) => void (extra += sec * 1000),
    beeld() {
      const nu = performance.now();
      const sec = Math.min(0.1, (nu - vorige) / 1000);
      vorige = nu;
      return sec;
    },
  };
}

/** Voor speelproeven op een trage computer: de tijd vooruitzetten zonder elk beeld te tekenen. */
function zetProefknoppen(
  { bouw, acties, gebruik, rondleiding, wegwijs }: Spel, zetKaart: (kaart: Grond) => void, stap: (sec: number) => void, reis: object,
) {
  const speel = (sec: number) => {
    for (let t = 0; t < sec; t += 0.05) stap(0.05);
  };
  const deel = { ...bouw, ...acties, gebruik, rondleiding, wegwijs };
  Object.assign(window, { wereld: { ...deel, navigatie: bouw.station.navigatie, zetKaart, speel, reis } });
}

/** De knoppen op het scherm. Ze horen bij het station van nu; na een treinreis is dat een ander, dus vraag het spel elke keer op. */
function maakKnoppen(spel: () => Spel, { aarde, landing }: Doek, invoer: Invoer, metTijden: () => void) {
  return {
    /** Of je kunt kiezen tussen trap en lift; in een rolstoel ga je altijd met de lift. */
    get metLift() { return spel().bouw.station.wereld.liften.length > 0 && !spel().bouw.speler.rijdt(); },
    /** Waar je nu bent, voor het kaartje. */
    hier: (): Kaartplek => ({ ...kaartplek(spel().bouw), bestemming: spel().wegwijs.doel()?.id ?? '',
      route: spel().wegwijs.kaartlijn() ?? spel().rondleiding?.lijn() ?? null }),
    naarSchool() {
      const doel = spel().bouw.schoolpoorten.doel();
      if (doel) spel().acties.loopEnDoe(doel, 'Schoolingang', () => {});
    },
    bijSchool() {
      invoer.stuur = STIL;
      invoer.draaien = 0;
      const { acties, wegwijs } = spel();
      acties.vergeet();
      acties.wandeling.laatLos();
      if (wegwijs.doel()?.naam.startsWith('Stanislascollege')) wegwijs.zet(null);
    },
    vliegNaar: (plek: Coordinaat) => spel().acties.vlucht.begin(plek),
    luchtbeeld(punten: Parameters<typeof luchtbeeld>[3]) {
      const { station, anker, toneel } = spel().bouw;
      return luchtbeeld(station.midden, anker.position, toneel.camera, punten);
    },
    /** Op weg naar een plek die je op de kaart koos; null als dat niet zo is. */
    onderweg: () => spel().wegwijs.stand(),
    wegdoel: () => spel().wegwijs.doel(),
    /** Wijs de weg hierheen; null stopt ermee. */
    wijsWeg(doel: Wegdoel | null) {
      const { acties, wegwijs } = spel();
      if (doel?.land && acties.vlucht.begin(doel.plek)) return wegwijs.zet(null);
      wegwijs.zet(doel);
    },
    /** Waar je in de rondleiding bent; null als je er geen loopt. */
    rondleiding: () => spel().rondleiding?.stand() ?? null,
    /** Wat de gids op de rondvaartboot nu zegt; null als je niet vaart of als het stil is. */
    vaarzin: () => spel().bouw.boot?.zin() ?? null,
    stopRondleiding: () => spel().rondleiding?.stop(),
    get gebruik() { return spel().gebruik; },
    get piano() { return spel().nieuws.piano; },
    get praat() { return spel().nieuws.praat; },
    /** Vraag dit op als de lijst opengaat: treinen komen en gaan. */
    bestemmingen: () => spel().bestemmingen(),
    zoom: (factor: number) => spel().acties.zoom(factor),
    loopNaar: ((...doel) => spel().acties.loopNaar(...doel)) as Spel['acties']['loopNaar'],
    stop() {
      spel().acties.wandeling.laatLos();
      spel().bouw.fiets.tocht.stop();
    },
    naarStation: () => spel().acties.naarStation(),
    /** Loop je, of ben je met de fiets, de auto of de bezem? */
    vervoer: () => spel().vervoer.nu(),
    kiesVervoer: (soort: Vervoer) => void spel().vervoer.kies(soort),
    /** Voor wie knoppen gebruikt: vooruit en achteruit, en draaien. */
    stuur({ vooruit, draai }: { vooruit: number; draai: number }) {
      invoer.stuur = { opzij: 0, vooruit, rennen: false };
      invoer.draaien = draai * 1.4;
      if (vooruit !== 0) landing.haast();
    },
    /** Echte straten rond het station; tot die er zijn, loop je over smalle paden. */
    zetKaart(kaart: Grond) {
      const { station, opKaart, autos } = spel().bouw;
      if (!station.metStraten) return;
      station.straat.leg(kaart);
      const eigen = [marktHindernissen, hollandsSpoorHindernissen, rotterdamHindernissen];
      station.straat.zetSpullen(eigen.flatMap((van) => van(opKaart.midden)));
      aarde.zetKaart(kaart, opKaart);
      autos.zetKaart(kaart);
    },
    /** Bomen, lantaarns en bankjes op straat; je loopt er omheen. */
    zetSpullen(spullen: Buitenspullen) {
      const { station, opKaart, autos } = spel().bouw;
      aarde.zetSpullen(spullen, station.straat.zetSpullen, opKaart);
      autos.zetSpullen(spullen);
    },
    /** Verkeersborden en stoplichten op hun echte plek; ook daar loop je omheen. */
    zetStraatbeeld(straatbeeld: Straatbeeld) {
      const { station, opKaart, autos } = spel().bouw;
      autos.zetLichten(lichtplekken(straatbeeld.lichten ?? [], opKaart.midden));
      station.straat.zetSpullen(bordhindernissen(straatbeeld, opKaart.midden));
      aarde.zetStraatbeeld(straatbeeld, opKaart);
    },
    zetHaltevertrekken: ((vertrekken) => spel().nieuws.zetHaltevertrekken(vertrekken)) as Spel['nieuws']['zetHaltevertrekken'],
    kleedOm: () => spel().nieuws.kleedOm(),
    /** Harder rijden met de auto of de fiets, wel of niet. */
    zetHard(aan: boolean) {
      const { auto, fiets } = spel().bouw;
      (auto.rijdt() ? auto : fiets).zetHard(aan);
    },
    zetVertrekken: ((vertrekken) => (metTijden(), spel().nieuws.zetVertrekken(vertrekken))) as Spel['nieuws']['zetVertrekken'],
  };
}

/** Wat je met je vingers, muis of toetsen op het beeld doet. */
const luisterNaarVingers = (
  canvas: HTMLCanvasElement, spel: () => Spel, invoer: Invoer, bijDuim: Luisteraars['bijDuim'], haast: () => boolean,
) =>
  maakBediening(canvas, {
    bijStuur(nieuw) {
      invoer.stuur = nieuw;
      if (nieuw.vooruit !== 0 || nieuw.opzij !== 0) haast();
    },
    bijKijk: (hoek, helling) => { spel().acties.vlucht.stop(); spel().draai(hoek, helling); },
    bijZoom: (factor) => spel().acties.zoom(factor),
    bijDuim,
    bijTik: (x, y) => void (haast() || spel().gebruik.tikOp(x, y) || spel().acties.tik(x, y)),
  });

/** Eén doorlopende wereld met jouw personage erin. */
export function maakWereld(
  canvas: HTMLCanvasElement, gegevens: Stationsgegevens, luister: Luisteraars, begin: Beginstand = {},
) {
  const [tijd, invoer]: [ReturnType<typeof maakTijd>, Invoer] = [maakTijd(), { stuur: STIL, draaien: 0 }];
  let [gestopt, pauze, weer]: [boolean, boolean, Weer | null] = [false, false, null];
  const reis = maakReis(luister, () => spel, maakMeerijden);
  const beweegt = () => !gestopt && !pauze;
  const beeldopties = { bijBeeld: () => beeld(), beweegt, achterScherm: () => laden.achterScherm() };
  const opties = { ...luister, ...reis.opties, ...beeldopties, loop: (doel: Stand) => spel.stapInOfUit(doel) };
  const { doek, bouw, opruimen } = bouwWereld(canvas, begin.terug?.gegevens ?? gegevens, opties);
  const { toneel, aarde, speler, landing } = doek;
  let spel = maakSpel(bouw, invoer, luister);
  reis.begin(doek, opties);
  const geheugen = maakPlekgeheugen(bouw, begin.terug ?? null, luister.bijBericht);
  const laden = maakLaden(bouw, begin, luister);
  const knoppen = maakKnoppen(() => spel, doek, invoer, laden.binnen.vertrekken);
  const proef = () => import.meta.env.DEV && zetProefknoppen(spel, knoppen.zetKaart, (sec) => (tijd.spoel(sec), stap(sec)), reis);

  function stap(sec: number) {
    landing.ververs(sec);
    spel.stap(sec, tijd.nu());
    geheugen.ververs(sec);
    const nieuw = reis.ververs(sec, tijd.nu());
    if (!nieuw) return;
    spel = maakSpel(nieuw, invoer, luister);
    geheugen.zetBouw(nieuw);
    spel.nieuws.zetWeer(weer);
    luister.bijStation({ code: nieuw.code, naam: nieuw.station.naam });
    proef();
  }

  function beeld() {
    if (pauze) return;
    stap(tijd.beeld());
    const doel = spel.acties.vlucht.doel();
    aarde.ververs(doel && spel.bouw.ligging.thuis() ? doel : landing.doel() ?? speler.stand(), toneel.camera.position);
    laden.ververs();
    if (!gestopt) toneel.vraagBeeld();
  }

  const bediening = luisterNaarVingers(canvas, () => spel, invoer, luister.bijDuim, landing.haast);
  proef();
  return Object.assign(knoppen, laden.knoppen, {
    plek: () => (landing.maakAf(), geheugen.plek()),
    /** Of er geluid is; die keuze blijft bewaard. */
    geluid: doek.geluid.instellingen,
    /** Wat er wordt omgeroepen, voor wie het niet hoort; null als het voorbij is. */
    bijOmroep: doek.geluid.bijOmroep,
    zetWeer(nieuw: Weer | null) {
      laden.binnen.weer(nieuw);
      spel.nieuws.zetWeer((weer = nieuw));
    },
    /** Even stil, bijvoorbeeld als er iets anders over het hele scherm staat. */
    pauzeer(aan: boolean) {
      pauze = aan;
      if (!aan) toneel.vraagBeeld();
    },
    opruimen() {
      gestopt = true;
      zetKijk(null);
      bediening.opruimen();
      reis.opruimen();
      spel.bouw.opruimen();
      opruimen();
    },
  });
}

export type Wereld = ReturnType<typeof maakWereld>;
