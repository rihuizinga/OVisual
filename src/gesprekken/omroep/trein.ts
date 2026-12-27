import type { Omroepgrapje } from '@/lib/gesprek';

type Moment = NonNullable<Omroepgrapje['bij']>;
type Tekst = Omit<Omroepgrapje, 'plek' | 'bij'>;

const tijdens = (bij: Moment, teksten: readonly Tekst[]): Omroepgrapje[] => teksten.map((tekst) => ({ ...tekst, plek: ['trein'], bij }));
const VROEG = [5, 8] as const;
const LAAT = [22, 2] as const;
const OCHTENDSPITS = { uur: [7, 9], weekend: false } as const;
const AVONDSPITS = { uur: [16, 18], weekend: false } as const;
const VRIJDAG = 5;

const WELKOM: readonly Tekst[] = [
  { opzet: 'Zit u in de verkeerde trein?', clou: 'Dan toch leuk dat u er bent.' },
  { opzet: 'Ik ben vandaag uw conducteur.', clou: 'Morgen ook, maar dan bent u er misschien niet.' },
  { opzet: 'Zoekt u nog een plaats?', clou: 'Er zit vast ergens een tas op. Die tas weet wie ik bedoel.' },
  { opzet: 'Kijk gerust even naar uw buurman of buurvrouw.', clou: 'En nu weer snel naar buiten.' },
  { opzet: 'Goedemorgen. Wie nog slaapt, hoeft niet te antwoorden.', als: { uur: VROEG } },
  { opzet: 'Voor wie zich afvraagt waarom de wekker zo vroeg ging:', clou: 'ik ook.', als: { uur: VROEG } },
  { opzet: 'Welkom in de ochtendspits.', clou: 'Schuif gezellig aan. Letterlijk.', als: OCHTENDSPITS },
  { opzet: 'De werkdag zit erop.', clou: 'De mijne niet, maar let vooral niet op mij.', als: AVONDSPITS },
  { opzet: 'Het is vrijdag.', clou: 'Dat is geen dienstmededeling. Ik wilde het gewoon even zeggen.', als: { dag: [VRIJDAG] } },
  { opzet: 'U bent nat.', clou: 'Dat weet u al. Maar u bent hier niet de enige.', als: { weer: ['regen'] } },
  { opzet: 'Het sneeuwt, en wij rijden.', clou: 'Geniet er stilletjes van.', als: { weer: ['sneeuw'] } },
  { opzet: 'Fijn dat u meerijdt, zo laat.', clou: 'Alleen was ik ook maar alleen.', als: { uur: LAAT } },
];

/** Klinkt vlak nadat de trein is gaan rijden. */
const ONDERWEG: readonly Tekst[] = [
  { opzet: 'De trein heeft geen stuur.', clou: 'We gaan dus gewoon waar de rails heen gaan.' },
  { opzet: 'Links ziet u Nederland.', clou: 'Rechts ook, maar dan net een ander stukje.' },
  { opzet: 'Vooraan in de trein bent u er eerder.', clou: 'Een paar tellen. Ik zou er niet voor opstaan.' },
  { opzet: 'Wie achteruit rijdt, ziet waar we waren.', clou: 'Wie vooruit rijdt, moet afwachten.' },
  { opzet: 'Er zit iemand met een losse veter.', clou: 'Zo, nu kijkt iedereen. Dat wilde ik even zien.' },
  { opzet: 'Uw telefoon mag zachtjes.', clou: 'Behalve als het een heel goed verhaal is.' },
  { opzet: 'Hou uw kaartje bij de hand.', clou: 'Kwijt? Kijk eens onder uw eigen been.' },
  { opzet: 'Wat is het hier stil.', clou: 'Ik hoor iemand een appel dúrven eten.', als: { drukte: ['rustig'] } },
  { opzet: 'U hebt vandaag alle ruimte.', clou: 'Eén been per bank, graag. Zonder schoen.', als: { drukte: ['rustig'] } },
  { opzet: 'Het is druk.', clou: 'Dat betekent dat u een goede smaak hebt in treinen.', als: { drukte: ['druk'] } },
  { opzet: 'Koffie op schoot is dapper.', clou: 'Straks komt er een bocht.', als: { uur: [6, 11] } },
  { opzet: 'De druppels op het raam doen een wedstrijd.', clou: 'Kies er een uit.', als: { weer: ['regen'] } },
  { opzet: 'Het waait buiten hard.', clou: 'Wij hebben hem mee. Of tegen. Dat zeg ik achteraf.', als: { weer: ['wind'] } },
  { opzet: 'Het uitzicht is vandaag wit.', clou: 'Alles wat u mist, ligt er morgen weer.', als: { weer: ['mist'] } },
  { opzet: 'De zon schijnt.', clou: 'Wie aan de goede kant zit, mag dat rustig laten merken.', als: { weer: ['zon'], uur: [9, 17] } },
  { opzet: 'Buiten is het warm.', clou: 'Uw korte broek en de stoel worden vandaag goede vrienden.', als: { weer: ['warm'] } },
  { opzet: 'Het is weekend.', clou: 'Wie nu een laptop openklapt, krijgt van mij een blik.', als: { weekend: true } },
  { opzet: 'Voelt u uw ogen dichtvallen?', clou: 'Zet dan eerst een wekker. Ik spreek uit ervaring.', als: { uur: LAAT } },
];

/** Een plaatsnaam alleen met `als.station`: hier het station waar de trein binnenrijdt. */
const AANKOMST: readonly Tekst[] = [
  { opzet: 'Vergeet uw tas niet.', clou: 'Ik heb er al een, en die past niet bij die van u.' },
  { opzet: 'Kijk nog even achterom naar uw stoel.', clou: 'Niet voor het afscheid. Voor uw telefoon.' },
  { opzet: 'Vergeet niet uit te checken.', clou: 'En vergeet daarna dat ik zo zeurde.' },
  { opzet: 'Bedankt voor het zitten.', clou: 'En voor het staan. Dat was nog knapper.' },
  { opzet: 'Laat eerst iedereen uitstappen.', clou: 'Dat geldt voor buiten. U mag gewoon gaan.' },
  { opzet: 'Neem uw paraplu mee.', clou: 'Hij heeft hier niets te doen, en buiten wel.', als: { weer: ['regen'] } },
  { opzet: 'Pas op, het kan glad zijn.', clou: 'Loop als een pinguïn. Niemand kijkt, iedereen doet het.', als: { weer: ['sneeuw'] } },
  {
    opzet: 'Een heel goed weekend.', clou: 'Ik hoop u maandag weer te zien. U hoopt vast van niet.',
    als: { dag: [VRIJDAG], uur: [15, 22] },
  },
  { opzet: 'Welterusten voor straks.', clou: 'Niet nu. U moet er eerst nog uit.', als: { uur: LAAT } },
  { opzet: 'Werk ze vandaag.', clou: 'En als het niet lukt: vanavond rijden we weer terug.', als: OCHTENDSPITS },
  { opzet: 'Welkom in Delft.', clou: 'Ziet u iets blauws? Dan zit u goed.', als: { station: ['DT'] } },
  { opzet: 'Dit is Delft, de stad van Vermeer.', clou: 'Kijk bij het uitstappen even opzij, over uw schouder.', als: { station: ['DT'] } },
  { opzet: 'In Delft staat een kerktoren scheef.', clou: 'Dat ligt dus niet aan de trein.', als: { station: ['DT'] } },
  { opzet: 'Utrecht. Overstappers, zoek rustig uw spoor.', clou: 'Er is keuze genoeg.', als: { station: ['UT'] } },
  { opzet: 'Gouda.', clou: 'Wie nu trek krijgt in kaas of stroopwafels: dat hoort zo.', als: { station: ['GD'] } },
  {
    opzet: 'Schiedam, met de hoogste molens van de wereld.', clou: 'De trein past er niet in. Ik heb het gevraagd.',
    als: { station: ['SDM'] },
  },
];

export const IN_DE_TREIN: readonly Omroepgrapje[] = [
  ...tijdens('welkom', WELKOM), ...tijdens('onderweg', ONDERWEG), ...tijdens('aankomst', AANKOMST),
];
