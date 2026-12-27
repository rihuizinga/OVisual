import { STAPTEKST, zegBezig } from '@/lib/winkel/bereiding';
import { euro } from '@/lib/winkel/geld';
import type { Kassa } from '@/lib/winkel/kassa';
import { metHoofdletter, product } from '@/lib/winkel/producten';
import { drukOp, nogTeScannen, rekenAfBijPersoneel, schermbeeld } from '@/lib/winkel/scherm';
import { BALIE, type Winkelstaat } from '@/lib/winkel/winkelstaat';
import type { Bedienbaar, Handeling, Plaats, Stand } from '../../wereld/typen';
import { kassaRechts, ophaalRechts } from '../indeling/plekken';
import { inWinkel, staVoor } from '../indeling/stelsel';
import type { Indeling, Meubel } from '../indeling/typen';
import type { Beurt } from './beurt';
import { maakMeer } from './meer';
import { SCANNER } from '../indeling/scanners';
import { BALIESCHERM, GLEUF, LEZER, SCHERM } from '../vorm/kassa';

const BEREIK = 1.3;
const WARM = ['koffie', 'espresso', 'cappuccino', 'latte', 'thee', 'warmechoco'] as const;

const opMeubel = (meubel: Meubel, rechts: number, voor: number, y: number) => {
  const [x, z] = inWinkel(meubel, rechts, voor);
  return { x, y, z };
};

/** Wat je los in je hand hebt, houd je voor het glas; uit een mandje pak je het. */
function knoppen(staat: Winkelstaat, kassa: Kassa, wie: string, glas?: () => Plaats): Handeling[] {
  const scan = glas && !staat.heeftMandje(wie) ? { gebaar: 'staan', scan: glas } as const : { gebaar: 'pakken' } as const;
  return schermbeeld(staat, kassa, wie).knoppen.map(({ id, naam }) =>
    ({ id, naam, ...(id === 'scan' ? scan : { gebaar: 'drukken' }), doe: () => void drukOp(staat, kassa, wie, id) }));
}

/** Waar het papier uit de gleuf hangt. */
const bonplek = (meubel: Meubel) => opMeubel(meubel, 0, GLEUF.z + 0.06, GLEUF.y - 0.01);

/** Alleen wie het bonnetje hoort kan het pakken, en het blijft hangen tot dat gebeurt. */
const pakBon = (staat: Winkelstaat, kassa: Kassa, wie: string): Handeling[] =>
  (staat.bonnen.gleuf(wie) === kassa.id
    ? [{ id: 'bon', naam: 'Pak je bonnetje', gebaar: 'pakken', doe: () => void staat.pakBon(wie) }] : []);

/** Het papier is een eigen ding: zo vind je het ook terug als je al bij het poortje staat. Aan de kassa zelf kan het ook. */
const bonDing = (nr: number, meubel: Meubel, staat: Winkelstaat, wie: string): Bedienbaar => ({
  id: `bon-${nr}`, naam: 'Bonnetje', bereik: BEREIK, plek: () => bonplek(meubel), sta: () => staVoor(meubel, 0, meubel.diep + 0.42),
  handelingen: () => pakBon(staat, staat.kassas[nr]!, wie),
  eerst: () => staat.bonnen.gleuf(wie) === staat.kassas[nr]!.id,
  reden: () => (staat.bonnen.inHand(wie) ? 'Houd het bij het poortje voor de scanner' : null),
});

const VOOR_JE_M = 0.6;
const RIJKNOP = { aansluiten: 'In de rij staan', doorschuiven: 'Doorschuiven' };

/** Achter in de rij is de kassa te ver weg. Zo blijf je toch zien hoeveel mensen er nog voor je zijn. */
const voorJeNeus = ({ x, z, hoek }: Stand) => ({ x: x + Math.sin(hoek) * VOOR_JE_M, y: BALIESCHERM.y, z: z - Math.cos(hoek) * VOOR_JE_M });

function rijknop(staat: Winkelstaat, wie: string, beurt: Beurt): Handeling[] {
  const nu = beurt.inRij();
  return nu ? [{ id: nu, naam: RIJKNOP[nu], doe: () => void staat.rij.sluitAan(wie) }] : [];
}

const nogVoorJe = (beurt: Beurt) => `Nog ${beurt.voorJe()} ${beurt.voorJe() === 1 ? 'klant' : 'klanten'} voor je`;

/** Met iets onbetaalds in je handen is een vrije kassa het eerste wat je zoekt. */
const moetBetalen = (staat: Winkelstaat, kassa: Kassa, wie: string) => kassa.vrij(wie) && staat.dingen(wie).length > 0;

/** Waar je op je beurt wacht, en waar je er met je bonnetje uit gaat. */
type Uitgang = Pick<Indeling['plekken'], 'rij' | 'poort'>;

/**
 * Zelfscankassa: de handelingen zijn precies de knoppen op het scherm. Is alles bezet, dan sluit je aan in de rij. Vooraan in die rij
 * staat elke kassa voor de kassa die vrijkomt, en daarna voor die waar jij bezig bent. Zo blijft de knop in beeld de goede.
 */
function zelfscanDing(
  nr: number, meubels: readonly Meubel[], staat: Winkelstaat, wie: string, beurt: Beurt, { rij, poort }: Uitgang,
): Bedienbaar {
  const eigen = staat.kassas[nr]!;
  const wachtplek = () => (staat.dingen(wie).length > 0 && !staat.kassas.some((een) => een.vrij(wie)) ? beurt.wachtplek() : null);
  function kassa(): Kassa {
    const bezig = staat.kassas.find((een) => een.stand().wie === wie);
    // Met je bonnetje nog op het scherm mag je iets nieuws ook ergens anders afrekenen.
    if (bezig && (bezig.stand().fase !== 'bon' || staat.dingen(wie).length === 0)) return bezig;
    return (staat.rij.plek(wie) === 0 && !eigen.vrij(wie) ? staat.kassas.find((een) => een.vrij(wie)) : null) ?? eigen;
  }
  /** Betaald en het bonnetje in je hand: dan is er hier niets meer te doen. */
  const naarPoort = () => (staat.bonnen.inHand(wie) && staat.dingen(wie).length === 0 ? poort : null);
  const meubel = () => meubels[staat.kassas.indexOf(kassa())]!;
  /** Waar je hand nu heen moet: het glas van de scanner, het pinapparaat of het scherm. */
  function waar() {
    const [{ diep }, { fase, wie: van }] = [meubel(), kassa().stand()];
    if (staat.bonnen.gleuf(wie) === kassa().id) return bonplek(meubel());
    if (van === wie && fase === 'scannen' && nogTeScannen(staat, kassa(), wie).length > 0) {
      return opMeubel(meubel(), SCANNER.x, diep - SCANNER.voor, SCANNER.y);
    }
    const pint = van === wie && (fase === 'betalen' || (fase === 'betaalkeuze' && staat.past(wie, kassa().stand().regels.length)));
    return pint ? opMeubel(meubel(), LEZER.x, diep - LEZER.voor, LEZER.y) : opMeubel(meubel(), 0, SCHERM.z, SCHERM.y + SCHERM.hoog / 2);
  }
  return {
    id: eigen.id, naam: 'Zelfscankassa', bereik: BEREIK,
    plek() {
      // Komt er een kassa vrij, dan blijft de knop voor je neus tot je erheen loopt.
      const wacht = staat.rij.plek(wie) === null ? null : wachtplek() ?? rij.find(beurt.staOp);
      return wacht ? voorJeNeus(wacht) : waar();
    },
    sta: () => wachtplek() ?? naarPoort() ?? staVoor(meubel(), 0, meubel().diep + 0.42),
    handelingen() {
      if (wachtplek()) return rijknop(staat, wie, beurt);
      const uit = naarPoort();
      // Je loopt er vanzelf heen; daar hangt de scanner, en die neemt het dan over.
      if (uit) return beurt.staOp(uit) ? [] : [{ id: 'poort', naam: 'Naar het poortje', doe: () => undefined }];
      return [...pakBon(staat, kassa(), wie), ...knoppen(staat, kassa(), wie, waar)];
    },
    eerst: () => wachtplek() !== null || moetBetalen(staat, kassa(), wie),
    /** Bij het poortje laat de kassa je los, en komt de scanner daar in beeld. */
    voorbij() {
      const uit = naarPoort();
      return uit !== null && beurt.staOp(uit);
    },
    reden() {
      if (wachtplek()) return nogVoorJe(beurt);
      if (knoppen(staat, kassa(), wie).length > 0) return null;
      const bezet = !kassa().vrij(wie) && staat.kassas.some((een) => een.vrij(wie));
      return bezet ? 'Iemand anders is hier bezig. Kies een andere kassa.' : schermbeeld(staat, kassa(), wie).uitleg;
    },
  };
}

interface Kaartplek {
  kaart: readonly string[];
  plekken: { ophalen: Stand | null };
}

interface Klantcontact {
  beurt: Beurt;
  zeg?: ((tekst: string) => void) | undefined;
}

/** Wat je hebt betaald en nog krijgt. Tot die tijd gaat het aan de toonbank alleen daarover. */
function maakBesteld(plek: Stand | null, staat: Winkelstaat, wie: string, beurt: Beurt) {
  const klaar = () => staat.bereiding.voor(wie)[0];
  const bezig = () => plek !== null && staat.bereiding.aantal(wie, BALIE) > 0;
  return {
    bezig,
    /** Je staat al bij het dienblad; dan kijk je daarnaar, en niet meer naar de kassa. */
    erbij: () => bezig() && beurt.staOp(plek!),
    sta: () => (bezig() ? plek : null),
    handelingen(): Handeling[] {
      const kopje = klaar();
      if (kopje) {
        const naam = `${metHoofdletter(product(kopje.product).naam)} pakken`;
        return [{ id: 'pak', naam, gebaar: 'pakken', doe: () => void staat.haalOp(wie, kopje.id) }];
      }
      // Je loopt er vanzelf heen; daar hoef je alleen nog te wachten.
      return beurt.staOp(plek!) ? [] : [{ id: 'afhalen', naam: 'Naar het afhaalpunt', doe: () => undefined }];
    },
    reden: () => (klaar() ? 'Je bestelling staat klaar' : zegBezig(staat.bereiding.van(wie))),
  };
}

/** Toonbank: bestellen van de kaart, en alles in één keer afrekenen bij het personeel. */
function balieDing(
  meubel: Meubel, kassa: Kassa, { kaart, plekken }: Kaartplek, staat: Winkelstaat, wie: string, { beurt, zeg }: Klantcontact,
): Bedienbaar {
  const besteld = maakBesteld(plekken.ophalen && staVoor(meubel, ophaalRechts(meubel), meubel.diep + 0.42), staat, wie, beurt);
  const meer = maakMeer();
  const opBeurt = (doe: () => void) => () => (beurt.aanDeBeurt() ? doe() : staat.dienst('voordringen', wie));
  const bestel = (id: string): Handeling => ({
    id: `bestel-${id}`, naam: `${metHoofdletter(product(id).naam)}, ${euro(product(id).prijs)}`, gebaar: 'praten',
    doe: opBeurt(() => {
      if (staat.neemAan(wie, id, BALIE)) zeg?.(`${metHoofdletter(product(id).naam)} besteld. Je kunt nu afrekenen.`);
    }),
  });
  function handelingen(): Handeling[] {
    const { fase, wie: van } = kassa.stand();
    if (van === wie && fase !== 'welkom' && fase !== 'bon') return knoppen(staat, kassa, wie);
    if (besteld.bezig()) return besteld.handelingen();
    if (beurt.voorJe() > 0) return rijknop(staat, wie, beurt);
    const dingen = staat.dingen(wie);
    const betaal: Handeling[] = dingen.length > 0
      ? [{ id: 'afrekenen', naam: 'Afrekenen', gebaar: 'praten', doe: opBeurt(() => void rekenAfBijPersoneel(staat, kassa, wie)) }] : [];
    return meer([...betaal, ...(dingen.length < staat.ruimte(wie) ? kaart.map(bestel) : [])]);
  }
  return {
    id: kassa.id, naam: 'Toonbank', bereik: BEREIK, handelingen,
    eerst: () => besteld.bezig() || moetBetalen(staat, kassa, wie),
    plek() {
      const wacht = staat.rij.plek(wie) === null || besteld.bezig() ? null : beurt.wachtplek();
      if (wacht) return voorJeNeus(wacht);
      if (besteld.erbij()) return opMeubel(meubel, ophaalRechts(meubel), meubel.diep * 0.7, 1.1);
      return opMeubel(meubel, kassaRechts(meubel), BALIESCHERM.z, BALIESCHERM.y);
    },
    sta: () => besteld.sta() ?? beurt.wachtplek() ?? staVoor(meubel, kassaRechts(meubel), meubel.diep + 0.42),
    reden() {
      if (besteld.bezig()) return besteld.reden();
      if (beurt.voorJe() > 0) return nogVoorJe(beurt);
      if (handelingen().length > 0) return null;
      if (kassa.stand().fase === 'betalen') return schermbeeld(staat, kassa, wie).uitleg;
      if (staat.bon(wie)) return 'Betaald. Eet smakelijk!';
      return kassa.vrij(wie) ? 'Pak eerst iets lekkers' : schermbeeld(staat, kassa, wie).uitleg;
    },
  };
}

/** Waar je drankje klaar komt te staan; bij de automaat kies je daar ook wat je wilt. */
function ophaalDing(id: string, naam: string, plek: Meubel, rechts: number, staat: Winkelstaat, wie: string, zelf: boolean): Bedienbaar {
  const tap = (soort: string): Handeling => ({
    id: `tap-${soort}`, naam: `${metHoofdletter(product(soort).naam)} tappen, ${euro(product(soort).prijs)}`, gebaar: 'drukken',
    doe: () => staat.tap(wie, soort),
  });
  const meer = maakMeer();
  const vol = () => zelf && staat.dingen(wie).length >= staat.ruimte(wie);
  function handelingen(): Handeling[] {
    const klaar = staat.bereiding.voor(wie)[0];
    if (vol()) return [];
    if (klaar) {
      const doe = () => void staat.haalOp(wie, klaar.id);
      return [{ id: 'pak', naam: `${metHoofdletter(product(klaar.product).naam)} pakken`, gebaar: 'pakken', doe }];
    }
    return zelf && !staat.bereiding.nu() ? meer(WARM.map(tap)) : [];
  }
  return {
    id, naam, bereik: BEREIK, handelingen,
    eerst: () => staat.bereiding.voor(wie).length > 0,
    plek: () => opMeubel(plek, rechts, plek.diep * 0.7, 1.1),
    sta: () => staVoor(plek, rechts, plek.diep + 0.42),
    reden() {
      const nu = staat.bereiding.nu();
      if (vol()) return 'Je handen zijn vol';
      return nu ? STAPTEKST[nu.stap] : null;
    },
  };
}

/** Een toonbank met de plek waar je krijgt wat je betaald hebt. Meer heeft een kraam op straat ook niet nodig. */
export const balieBediening = (
  balie: Meubel, indeling: Kaartplek, staat: Winkelstaat, wie: string, contact: Klantcontact,
): Bedienbaar[] => [
  balieDing(balie, staat.kassas[0]!, indeling, staat, wie, contact),
  ...(indeling.plekken.ophalen ? [ophaalDing('ophalen', 'Afhalen', balie, ophaalRechts(balie), staat, wie, false)] : []),
];

export function kassaBediening(indeling: Indeling, staat: Winkelstaat, wie: string, contact: Klantcontact): Bedienbaar[] {
  const { meubels, zelfscan, plekken } = indeling;
  const van = (soort: Meubel['soort']) => meubels.filter((meubel) => meubel.soort === soort);
  const balie = van('toonbank')[0];
  const lijst = zelfscan
    ? van('zelfscan').flatMap((een, i, alle) =>
      [zelfscanDing(i, alle, staat, wie, contact.beurt, plekken), bonDing(i, een, staat, wie)])
    : balie ? balieBediening(balie, indeling, staat, wie, contact) : [];
  const automaat = van('koffie')[0];
  if (automaat) lijst.push(ophaalDing('automaat', 'Koffieapparaat', automaat, -automaat.breed / 2 + 0.44, staat, wie, true));
  return lijst;
}
