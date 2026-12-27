import { gesprek } from '@/lib/gesprek/schrijf';

/** Iemand van de NS komt naar je toe omdat je achter een ander aan door het poortje glipte. */
export default [
  gesprek('glip-schaduw',
    { over: 'ov', titel: 'Twee mensen, één piep', rol: 'service', als: { gebeurt: 'zwartrijden', hoe: 'meegeglipt' } }, {
    begin: ['blij/kijken', 'Even tellen. Ik zag twee mensen en ik hoorde één piep.', 'Wie van jullie was de piep?', {
     'Die ander.': 'ander', 'Ik was een schaduw.': 'schaduw', 'Kun je echt zo goed tellen?': 'tellen' }],
    ander: ['neutraal', 'Dan was jij het stille stuk erachteraan.', { 'Ik ben altijd wat stil.': 'stil', 'Het ging heel vlug.': 'keus' }],
    schaduw: ['blij', 'Schaduwen reizen gratis, dat is waar. Maar die van jou heeft schoenen aan.', {
     'Hij krijgt snel koude voeten.': 'voeten', 'Goed. Ik ben een mens.': 'keus' }],
    tellen: ['blij', 'Tot twee wel. Bij drie moet er een collega bij komen.', {
     'Dan had ik een derde mee moeten nemen.': 'derde', 'Het klopt. Ik glipte mee.': 'keus' }],
    stil: ['blij', 'Dat siert je. Alleen vindt het poortje jou net iets té stil.', {
     'Hoe maak ik dan geluid?': 'keus', 'Ik kan ook fluiten.': ['smoes', 'Dat klonk mooi. Het poortje bleef er koud onder.'] }],
    voeten: ['verbaasd', 'Dit gesprek heb ik nog nooit gevoerd, en ik werk hier al lang.', {
     'Dan is het tijd voor de waarheid.': 'keus', 'Mag ik daarom door?': 'smoes' }],
    derde: ['blij', 'Dan had ik nu drie mensen en één piep. Je maakt van mij een rekenmachine.', {
     'Ik maak de som kloppend.': 'inchecken', 'Wat kost een foute som?': 'boete' }],
    keus: ['neutraal', 'We maken het gelijk. Jij piept ook, of je koopt een kaartje, of ik schrijf een boete in speelgeld.', {
     'Ik piep ook.': 'inchecken', 'Ik koop er een.': 'kaartje', 'Schrijf maar.': 'boete' }],
    inchecken: ['blij', 'Twee mensen, twee piepen. Kijk, zo ga ik vanavond met een gerust hart naar huis.',
      { weerzien: 'Eén mens, één piep. Je bent mijn favoriete som van vandaag.' }],
    kaartje: ['blij', 'Prima. Dan ben je op papier ook echt iemand, en niet alleen de achterkant van een ander.',
      { weerzien: 'Hé, daar ben je weer. Helemaal in je eentje dit keer. Knap hoor.' }],
    boete: ['neutraal', 'Eén boete in speelgeld, op naam van: de tweede.',
      { weerzien: 'De tweede! Loop maar door, je was de eerste vandaag.' }],
    smoes: ['blij', 'Je krijgt punten voor de moeite. En de volgende keer graag een eigen piep.',
      { weerzien: 'Ik vertel het nog steeds, van jou en die piep. Thuis geloven ze me niet.' }],
  }),

  gesprek('glip-samen',
    { over: 'ontmoeting', titel: 'Horen jullie bij elkaar?', rol: 'service', als: { gebeurt: 'zwartrijden', hoe: 'meegeglipt' } }, {
    begin: ['blij/kijken', 'Jij liep wel heel dicht op die ander. Zijn jullie samen?', {
     'Ja, al jaren.': 'jaren', 'Nee, ik ken die persoon niet.': 'niet', 'Was dat te dichtbij?': 'dicht' }],
    jaren: ['blij', 'Wat leuk! Dan weet je vast ook hoe diegene heet.', { 'Eh… Piet?': 'piet', 'Goed. We zijn niet samen.': 'niet' }],
    niet: ['neutraal', 'Dat dacht ik al. Want die keek om met een gezicht van: er zit iemand in mijn jas.', {
     'Zo dichtbij was het niet.': 'dicht', 'Ik had geen kaartje. Sorry.': 'eerlijk' }],
    dicht: ['verbaasd', 'Er paste nog net een krant tussen. Een dunne.', {
     'Ik hou van gezelligheid.': 'gezellig', 'Dat was niet zo netjes van me.': 'eerlijk' }],
    piet: ['neutraal', 'Piet. Zal ik hem even roepen? Dan kijken we of hij omkijkt.', {
     'Nee! Niet roepen.': 'eerlijk', 'Roep maar.': 'roepen' }],
    roepen: ['blij', 'PIET! … Er keken er drie om. Die van jou niet.', {
     'Dan heet hij anders.': 'smoes', 'Goed, je hebt gewonnen.': 'eerlijk' }],
    gezellig: ['blij', 'Dat mag. Alleen doet het poortje niet aan gezelligheid. Dat doet één mens per keer.', {
     'Een beetje streng.': 'smoes', 'Dan doe ik het over, alleen.': 'inchecken' }],
    eerlijk: ['blij', 'Dank je. Dat je het zegt, scheelt de helft. Voor de andere helft zijn er drie manieren.', {
     'Alsnog inchecken?': 'inchecken', 'Een kaartje kopen?': 'kaartje',
      'Een boete?': ['boete', 'In speelgeld, ja. Echt geld heb ik niet bij me.'] }],
    inchecken: ['blij', 'Heel goed. En nu mag je de hele rit naast wie je maar wilt.',
      { weerzien: 'Vandaag kwam je in je eentje binnen. En je kijkt zo tevreden.' }],
    kaartje: ['blij', 'Goed idee. Eentje is genoeg. Voor Piet hoef je niks te doen.',
      { weerzien: 'Hoe is het met Piet? Nog steeds geen familie?' }],
    boete: ['neutraal', 'Eén boete in speelgeld. En hou een beetje afstand tot je voorganger, net als op de weg.',
      { weerzien: 'Netjes afstand gehouden. Er pasten wel vier kranten tussen.' }],
    smoes: ['blij', 'Ik laat het deze keer bij een goed gesprek. Dat is ook een soort boete, als je haast hebt.',
      { weerzien: "Zin in nog zo'n gesprek? Nee? Dan ga je nu vast zelf piepen." }],
  }),

  gesprek('glip-eendje',
    { over: 'grappig', titel: 'Net een jong eendje', rol: 'service', als: { gebeurt: 'zwartrijden', hoe: 'meegeglipt' } }, {
    begin: ['blij', 'Weet je waar je mij net aan deed denken?', "Aan zo'n klein eendje, achter de moeder aan.", {
     'Kwak.': 'kwak', 'Dat is niet aardig.': 'aardig', 'Ik volgde gewoon de stroom.': 'stroom' }],
    kwak: ['blij', 'Ha! Daar heb ik geen formulier voor. Wel een vraag: heb je een kaartje?', {
     'Kwak.': 'nogkwak', 'Nee. Dat heb ik niet.': 'opties' }],
    aardig: ['neutraal', 'Je hebt gelijk. Eendjes zijn schattig, maar jij hebt niet ingecheckt.', {
     'Dat klinkt erger.': 'opties', 'Doe toch maar het eendje.': 'kwak' }],
    stroom: ['neutraal', 'De stroom had een pas bij zich. Jij niet, volgens dat alarm.', {
     'Wie zegt dat?': 'alarm', 'Klopt. En nu?': 'opties' }],
    nogkwak: ['neutraal', 'Ik kan dit de hele dag. Ik heb een neefje van drie.', { 'Je wint.': 'opties', 'Kwak kwak.': 'smoes' }],
    alarm: ['blij', 'Het piept, het loeit, en het heeft nog nooit iets gezegd om lollig te doen.', {
     'Dan geloof ik het alarm.': 'opties', "Zo'n ding kan ook stuk zijn.": ['smoes', 'Deze niet. Ik heb hem gisteren nog afgestoft.'] }],
    opties: ['neutraal', 'Drie vijvers, kies er een. Inchecken, een kaartje, of een boete in speelgeld.', {
     'De eerste vijver.': 'inchecken', 'De tweede.': 'kaartje', 'De derde, dan maar.': 'boete' }],
    inchecken: ['blij', 'Dapper eendje. Zelf piepen, zelf naar binnen. Ze worden zo snel groot.',
      { weerzien: 'Kijk nou, helemaal zelfstandig. Ik moet even slikken.' }],
    kaartje: ['blij', 'Heel goed. Loop maar naar een automaat. In een rechte lijn, je weet hoe dat moet.',
      { weerzien: 'Met een eigen kaartje! En er loopt vandaag niemand voor je uit.' }],
    boete: ['blij', 'Eén boete in speelgeld. Brood mag ik niet aannemen.', { weerzien: 'Daar hebben we het eendje weer. Alles droog?' }],
    smoes: ['blij', 'Goed, je krijgt een waarschuwing. In het eends: kwak, maar dan met een vinger omhoog.',
      { weerzien: 'Kwak. Zo, dan hoef jij niet te beginnen.' }],
  }),
];
