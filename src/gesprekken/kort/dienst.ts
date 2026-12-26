import type { Dienstzinnen } from '@/lib/gesprek';

/** Wat personeel zegt op het moment dat jij iets doet. Past bij elke winkel: nooit een product, prijs of naam. */
export const DIENSTZINNEN: Dienstzinnen = {
  bestellen: [
    'Komt eraan. Ik begin er meteen aan.',
    'Ja hoor, die maak ik voor je klaar.',
    'Goeie keus. Die had ik zelf ook willen hebben.',
    'Staat genoteerd. In mijn hoofd, maar daar is nog plek.',
    'Eén tel, ik was nog even mijn handen.',
    'Prima, ik ben er zo mee bij je.',
  ],
  betalen: [
    'Hij piepte, dus dat is gelukt. Dank je wel!',
    'Helemaal goed. En dit is je bonnetje.',
    'Betaald. Nu is het echt van jou.',
    'Dat ging vlot. Fijne dag nog!',
    'Ja, hij is binnen. Alles bij je? Pas ook weer opgeborgen?',
    'Dank je. Bewaar je bonnetje even, voor het geval dat.',
  ],
  ophalen: [
    'Alsjeblieft. Hou hem goed vast, het is druk bij de deur.',
    'Kijk eens, deze is voor jou.',
    'Daar is hij. Dank je voor het wachten.',
    'Hier, vers uit mijn handen in die van jou.',
    'Klaar! Veel plezier ermee.',
    'Jij was de volgende, toch? Dan is dit de jouwe.',
  ],
  nietBetaald: [
    'Ho, wacht even! Volgens mij heb je nog iets in je handen.',
    'Je bent iets vergeten: mij. Zullen we het even afrekenen?',
    'Dat gebeurt mij ook weleens, met mijn hoofd ergens anders. De kassa is hier.',
    'Hé, die is nog niet betaald. Afrekenen kan, terugleggen mag ook.',
    'Sorry, mag ik je bonnetje even zien? O, er is er nog geen. Kom maar, zo gebeurd.',
    'Niet schrikken, hoor. Leg het hier maar neer, dan kijken we samen even.',
  ],
  tasVol: [
    'Daar past niks meer bij, zie ik. Wil je eerst iets opeten?',
    'Die tas zit vol. Wat wil je er als eerste uit hebben?',
    'Als je nog harder duwt, komt er aan de onderkant iets uit.',
    'Zo, die is zwaar! Haal er eerst eens iets uit, ik wacht wel.',
    'Ik krijg hem ook niet dicht. En ik heb toch best wat tassen gezien.',
    'Dat wordt kiezen: dit erin, of iets anders eruit.',
  ],
  afvalWeg: [
    'Netjes in de bak. Daar word ik blij van.',
    'Raak! Dank je wel.',
    'Zo, dat scheelt mij weer bukken.',
    'Ik zag het. Goed bezig.',
    'Bedankt. De bak was al een beetje eenzaam.',
    'Kijk, dan blijft het hier voor iedereen fijn. Merci!',
  ],
  voordringen: [
    'Momentje, deze mensen stonden er al. Sluit je achteraan aan?',
    'Ik help je zo, echt waar. Eerst iedereen die voor je was.',
    'De rij begint daar, bij de laatste rug.',
    'Had je de rij niet gezien? Geeft niks. Hij staat achter je, en hij kijkt.',
    'Haast? Vraag even of je voor mag. Vaak mag het gewoon.',
    'Sorry, op volgorde. Anders krijg ik de hele rij over me heen.',
  ],
};
