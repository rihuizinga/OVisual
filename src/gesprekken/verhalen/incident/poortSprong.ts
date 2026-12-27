import { gesprek } from '@/lib/gesprek/schrijf';

/** Iemand van de NS komt naar je toe omdat je over het poortje sprong. De naam van het einde zegt wat je kiest. */
export default [
  gesprek('poort-cijfer',
    { over: 'ov', titel: 'Een cijfer voor je sprong', rol: 'service', als: { gebeurt: 'zwartrijden', hoe: 'gesprongen' } }, {
    begin: ['blij/kijken', 'Hallo daar. Mooie sprong.', 'Alleen gaat dat poortje ook gewoon open, wist je dat?', {
     'Het was een ongelukje.': 'ongeluk', 'Ik had haast.': 'haast', 'Krijg ik er een cijfer voor?': 'cijfer' }],
    ongeluk: ['verbaasd', 'Over een poortje, met een aanloop. Je struikelde dus omhoog?', {
     'Eh… ja. Omhoog.': 'omhoog', 'Goed dan. Ik sprong gewoon.': 'keus' }],
    haast: ['neutraal', 'Dat snap ik. Alleen is dat alarm nog sneller dan jij. En nu zijn we allebei laat.', {
     'Wat moet ik doen?': 'keus', 'Mijn trein komt zo!': 'trein' }],
    cijfer: ['blij', 'Voor de afzet een zeven. Voor het inchecken een nul.', {
     'Een zeven is voldoende.': 'zeven', 'Hoe haal ik die nul op?': 'keus' }],
    omhoog: ['neutraal', 'In al mijn jaren hier heb ik nog nooit iemand omhoog zien struikelen. Nog één keer, maar nu met de waarheid?', {
     'Ik had geen kaartje.': 'keus', 'Ik hou het op omhoog.': 'smoes' }],
    trein: ['neutraal', 'Dan maken we het kort. Inchecken duurt één piep.', {
     'Eén piep. Doe ik.': 'inchecken', 'En als ik niet wil?': 'boete' }],
    zeven: ['blij', 'Voor gym wel. Voor de trein niet.', {
     'Dan koop ik een kaartje.': 'kaartje', 'Dan ga ik voor een acht.': ['boete', 'Ik hoorde een aanloop in je stem. Niet doen.'] }],
    keus: ['neutraal', 'Je mag kiezen. Alsnog inchecken, een kaartje kopen, of een boete. In speelgeld, dat wel.', {
     'Ik check in.': 'inchecken', 'Ik koop een kaartje.': 'kaartje', 'Doe de boete maar.': 'boete' }],
    inchecken: ['blij', 'Mooi. Hou je pas er gewoon tegenaan. Het poortje is niet boos, het piept alleen graag.',
      { weerzien: 'Beide voeten op de grond vandaag. Het poortje vroeg nog naar je.' }],
    kaartje: ['blij', 'Goed zo. Zoek even een automaat. Met een kaartje hoef je nergens meer overheen.',
      { weerzien: 'Kijk, daar gaat iemand gewoon ergens doorheen. Prachtig om te zien.' }],
    boete: ['neutraal', 'Eén boete, in speelgeld. Bij opmerkingen schrijf ik: nette landing.',
      { weerzien: 'De springer! Ik heb je landing nog een keer nagedaan. Mijn knie vond het niks.' }],
    smoes: ['neutraal', 'Dan schrijf ik op: reden onbekend, ging vanzelf. En volgende keer neem je het deurtje.',
      { weerzien: 'Nog omhoog gestruikeld de laatste tijd? Ik let er nu op bij iedereen.' }],
  }),

  gesprek('poort-horde',
    { over: 'sport', titel: 'Train je voor de Spelen?', rol: 'service', als: { gebeurt: 'zwartrijden', hoe: 'gesprongen' } }, {
    begin: ['blij/kijken', 'Even voor mijn administratie.', 'Train jij voor de Spelen, of had je geen kaartje?', {
     'Voor de Spelen.': 'spelen', 'Geen kaartje.': 'eerlijk', 'Mag ik een advocaat?': 'advocaat' }],
    spelen: ['blij', 'Dan ben je hier verkeerd. Bij horden staan er tien achter elkaar. En die zijn niet van glas.', {
     'Ik begin klein.': 'klein', 'Betrapt.': 'eerlijk' }],
    eerlijk: ['blij', 'Kijk, dat is lekker duidelijk. Dat scheelt ons een heel toneelstuk.', {
     'Je bent niet boos?': 'boos', 'Hoe lossen we het op?': 'oplossen' }],
    advocaat: ['verbaasd', 'Voor een poortje? Dan moet die er zelf ook wel doorheen kunnen.', {
     'Laat maar. Ik had geen kaartje.': 'eerlijk', 'Hij kan heel hoog springen.': 'hoog' }],
    klein: ['neutraal', 'Begin dan met inchecken. Dat is een korte beweging, uit de pols. Iedereen kan het leren.', {
     'Goed, ik probeer het.': 'inchecken', 'Is dat ook een sport?': 'oplossen' }],
    boos: ['neutraal', 'Ik niet. Ik schrik alleen van dat alarm. Elke keer. Ik had net koffie.', {
     'Sorry van je koffie.': 'oplossen', 'Zit het op je broek?': 'broek' }],
    hoog: ['blij', 'Een kantoor vol springers. Daar hoor ik graag meer over, terwijl jij je kaartje pakt.', {
     'Ik heb er geen.': 'oplossen', 'Hij belt je nog.': 'smoes' }],
    broek: ['verdrietig', 'Een beetje. De vlek lijkt op Frankrijk.', {
     'Dan koop ik voor mijn straf een kaartje.': 'kaartje', 'Een boete is wel het minste.': 'boete' }],
    oplossen: ['neutraal', 'Simpel. Inchecken, een kaartje, of een boete in speelgeld. Van alle drie word je weer een gewone reiziger.', {
     'Dan check ik in.': 'inchecken', 'Een kaartje.': 'kaartje', 'Geef mij de boete.': 'boete' }],
    inchecken: ['blij', 'Pas ertegen, piep, en klaar. Je hoeft er niet eens voor op te warmen.',
      { weerzien: 'Goede techniek vandaag. Rustig, uit de pols. Je hebt geoefend.' }],
    kaartje: ['blij', 'Een goede keus. Daar kun je de hele rit op teren, zonder om te kijken.',
      { weerzien: 'Je loopt heel anders met een kaartje op zak. Een stuk minder hordelopen.' }],
    boete: ['blij', 'Eén boete in speelgeld. Als je er vier hebt, krijg je niks. Dat moet je dus niet willen.',
      { weerzien: 'Spaar je nog door, voor die vier? Ik raad het je af.' }],
    smoes: ['neutraal', 'Zeg maar dat hij via het poortje moet komen. En doe jij dat dan ook even.',
      { weerzien: 'Je advocaat heeft nog niet gebeld. Hij hangt zeker ergens in de lucht.' }],
  }),

  gesprek('poort-broek',
    { over: 'grappig', titel: 'Is je broek nog heel?', rol: 'service', als: { gebeurt: 'zwartrijden', hoe: 'gesprongen' } }, {
    begin: ['verbaasd', 'Ho, wacht even! Is je broek nog heel?', 'Dat vraag ik altijd als eerste.', {
     'Ja, gelukkig.': 'heel', 'Eh. Even voelen.': 'voelen', 'Waarom vraag je dat?': 'waarom' }],
    heel: ['blij', 'Dan heb je geluk gehad. Dat poortje eet zakken. Vorige week nog een hele portemonnee.', {
     'Eet hij ook kaartjes?': 'eten', 'Ik zal het niet meer doen.': 'beloofd' }],
    voelen: ['neutraal', 'Neem de tijd. Ik kijk wel even naar de klok.', { 'Hij is heel.': 'heel', 'Er zit een scheurtje.': 'scheur' }],
    waarom: ['neutraal', 'Vorige maand bleef er iemand met zijn zak hangen. Op zijn tenen. We hebben gepraat tot de monteur er was.', {
     'Waarover?': 'monteur', 'Dan had ik dus geluk.': 'heel' }],
    eten: ['blij', 'Graag zelfs. Hij geeft ze ook weer terug, en dan gaat hij open. Zo is hij ooit bedoeld.', {
     'Dan geef ik hem mijn pas.': 'inchecken', 'Ik heb niks om te geven.': 'leeg' }],
    beloofd: ['neutraal', 'Dat is fijn om te horen. Alleen ben je nu wel binnen, zonder piep.', {
     'Ik ga terug om te piepen.': 'inchecken', 'Is een belofte niet genoeg?': 'smoes' }],
    scheur: ['verdrietig', 'Ach. En dat voor een poortje dat gewoon opengaat. Dat is zuur.', {
     'Ik ben al genoeg gestraft.': 'smoes', 'Eigen schuld. Geef me een boete.': 'boete' }],
    monteur: ['blij', 'Over zijn moeder, en over lijm. Hij had al die tijd gewoon een pas bij zich. In die zak.', {
     'In díé zak?': 'leeg', 'Arme man.': ['leeg', 'Hij lacht er nu om. Hij draagt alleen nog zakken met een knoop.'] }],
    leeg: ['neutraal', 'En jij? Zit er bij jou iets in je zak waar het poortje blij van wordt?', {
     'Mijn pas. Ik check in.': 'inchecken', 'Nee. Ik koop een kaartje.': 'kaartje', 'Alleen een boete past er nog in.': 'boete' }],
    inchecken: ['blij', 'Dan maak je hem heel gelukkig. Luister maar naar die piep, dat is puur plezier.',
      { weerzien: 'Broek heel, pas gescand. Zo zie ik mijn mensen graag.' }],
    kaartje: ['blij', 'Verstandig. Stop het in je andere zak, voor de zekerheid.',
      { weerzien: 'Welke zak was het ook weer? Goed zo. Die andere.' }],
    boete: ['neutraal', 'In speelgeld dan. Vouw hem dubbel, dan is hij ook handig als lapje.',
      { weerzien: 'Zit de boete er nog op? Mooi genaaid, zeg.' }],
    smoes: ['blij', 'Vooruit. Je krijgt een waarschuwing met een glimlach. Die krijg je maar één keer.',
      { weerzien: 'Eén glimlach had je al gehad. Dit is een nieuwe. Verpest hem niet.' }],
  }),
];
