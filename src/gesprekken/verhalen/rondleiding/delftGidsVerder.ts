import { gesprek } from '@/lib/gesprek/schrijf';

const KOP = { over: 'delft', rol: 'gids', als: { station: ['DT'] } } as const;

/** De stadsgids bij de laatste drie haltes. Zie `delftGids.ts`. */
export default [
  gesprek('gids-oude-kerk', { ...KOP, titel: 'Waarom de Oude Kerk scheef staat' }, {
    begin: ['blij', 'De Oude Kerk. Nee, het ligt niet aan je ogen. In Delft heet hij Scheve Jan.', {
     'Hoe scheef is hij?': 'hoeveel', 'Waarom staat hij scheef?': 'waarom', 'Valt hij om?': 'om' }],
    hoeveel: ['neutraal', 'Bijna twee meter uit het lood, op een hoogte van zo\'n 75 meter.', {
     'Hoe komt dat?': 'waarom', 'Durven mensen eronder te wonen?': 'om' }],
    waarom: ['neutraal', 'Waar de toren moest komen, liep een gracht. Die is waarschijnlijk verlegd en gedempt. Daarop bouwden ze.',
      'Rond 1325 begon dat, en de zachte grond zakte weg.', {
     'En toen bouwden ze gewoon door?': 'knik', 'Welke gracht was dat?': 'gracht' }],
    gracht: ['blij', 'De Oude Delft, van daarnet! Let maar op: bij de kerk maakt hij een bocht.', {
     'En de bouwers?': 'knik', 'Wie liggen er binnen?': 'vermeer' }],
    knik: ['blij', 'Ja, maar dan rechtop. Daarom zit er een knik in de toren. Eigenlijk is hij dus krom.', {
     'Scheef én krom. En hij staat nog?': 'om', 'En wat is er binnen?': 'vermeer' }],
    om: ['neutraal', 'Hij staat er al bijna zeven eeuwen. Ik zou zeggen: de toren is eraan gewend.', {
     'Liggen er beroemde mensen?': 'vermeer', 'Genoeg gezien. Wat nu?': 'markt' }],
    vermeer: ['neutraal', 'Johannes Vermeer, de schilder. Hij werd hier in december 1675 begraven.', {
     'Is zijn graf mooi?': 'steen', 'Die van het meisje met de parel?': 'parel' }],
    parel: ['blij', 'Die. Hij is hier geboren en hier gestorven, en hij maakte maar een paar dozijn schilderijen.', {
     'En nu een groot graf?': 'steen', 'Door naar de volgende.': 'markt' }],
    steen: ['neutraal', 'Er ligt een steen met zijn naam. Maar waar zijn graf precies was, weet niemand meer.', {
     'Wat jammer. Waar gaan we heen?': 'markt', 'Dan stop ik hier, bij Vermeer.': 'stoppen' }],
    markt: ['neutraal', 'Naar de Markt. Een groot plein, met aan de ene kant de kerk en aan de andere het bestuur.', {
     'Loop maar voor.': 'verder', 'Mijn voeten zeggen nee.': 'stoppen' }],
    verder: ['blij', 'Volg de pijlen, dan komen we recht voor het stadhuis uit.'],
    stoppen: ['blij', 'Prima. Loop nog wel even om de toren heen, van elke kant is hij anders scheef.'],
  }),

  gesprek('gids-stadhuis', { ...KOP, titel: 'Het stadhuis na de brand' }, {
    begin: ['neutraal', 'Het stadhuis. Kijk eens goed: één gebouw, maar twee heel verschillende leeftijden.', {
     'Welk stuk is het oudst?': 'toren', 'Waarom twee?': 'brand', 'Ik zie vooral goud en rood.': 'gevel' }],
    toren: ['neutraal', 'De toren in het midden. Die is van rond 1300, en heet De Steen.', {
     'En de rest?': 'brand', 'Waar was die toren voor?': 'cel' }],
    cel: ['neutraal', 'Er zaten onder meer gevangenen. Rechters en cellen in één gebouw, dat scheelde lopen.', {
     'En wat gebeurde er toen?': 'brand', 'Gezellig. Wie maakte de rest?': 'keyser' }],
    brand: ['verbaasd', 'In 1618 brandde het oude stadhuis af. Alleen de toren bleef staan.', {
     'Wat deden ze toen?': 'keyser', 'Was dat de enige brand?': 'grote' }],
    grote: ['neutraal', 'Was het maar waar. In 1536 verwoestte een brand al een groot deel van de stad.', {
     'En toch bouwden ze door?': 'keyser', 'En later ging het goed?': 'donder' }],
    donder: ['neutraal', 'Nee. In 1654 ontplofte de opslag met buskruit. Dat noemen we de Delftse Donderslag.', {
     'Wat bleef er over?': 'fabritius', 'En dit gebouw stond er nog?': 'gevel' }],
    fabritius: ['verdrietig', 'Van die buurt bijna niets. Ook de schilder van Het puttertje kwam om: Carel Fabritius.', {
     'Arme stad.': 'plein', 'En het stadhuis?': 'gevel' }],
    keyser: ['neutraal', 'Ze vroegen Hendrick de Keyser. Hij zette in twee jaar een nieuw stadhuis om de oude toren heen.', {
     'Twee jaar? Dat is vlot.': 'gevel', 'Heeft hij meer gemaakt in Delft?': 'plein' }],
    gevel: ['blij', 'Het moest indruk maken. En moet je zien waar het naar kijkt: recht naar de kerk aan de overkant.', {
     'Daar gaan we heen?': 'plein', 'Ik blijf hier nog even staan.': 'stoppen' }],
    plein: ['blij', 'Aan de overkant staat onze laatste halte. En binnen staat nog een meesterwerk van De Keyser.', {
     'Kom, het plein over.': 'verder', 'Ik vind het mooi zo.': 'stoppen' }],
    verder: ['neutraal', 'Dan steken we de Markt over, naar de Nieuwe Kerk.'],
    stoppen: ['neutraal', 'Goed hoor. Je staat op de beste plek van de stad om niets te doen.'],
  }),

  gesprek('gids-nieuwe-kerk', { ...KOP, titel: 'Prinsen onder de Nieuwe Kerk' }, {
    begin: ['blij', 'De laatste halte: de Nieuwe Kerk. Nieuw is hij alleen als je hem naast de Oude zet.', {
     'Wie liggen hier begraven?': 'oranje', 'Hoe hoog is die toren?': 'hoog', 'Wie is dat standbeeld?': 'hugo' }],
    hoog: ['neutraal', 'Bijna 109 meter. Een hogere kerktoren dan deze vind je in Nederland bijna nergens.', {
     'En wat is er binnen?': 'oranje', 'En die man op het plein?': 'hugo' }],
    hugo: ['neutraal', 'Hugo de Groot, een geleerde uit Delft. Hij zat gevangen in Slot Loevestein.',
      'In 1621 ontsnapte hij, verstopt in een kist voor boeken.', {
     'In een boekenkist? Echt?': 'kist', 'Ligt hij hier ook?': 'oranje' }],
    kist: ['blij', 'Dat hij erin zat, staat vast. Alleen welke kist? Er zijn er meer die de echte zouden zijn.', {
     'Prachtig. En wie ligt er binnen?': 'oranje', 'En dan nu het koninklijke graf.': 'graf' }],
    oranje: ['neutraal', 'Willem van Oranje. En na hem bijna iedereen van de koninklijke familie, in een kelder onder de vloer.', {
     'Kun je die kelder in?': 'kelder', 'Hoe ziet zijn graf eruit?': 'graf' }],
    kelder: ['neutraal', 'Nee, die is dicht voor bezoekers. Ook voor stadsgidsen.', {
     'Maar het graf zie je wel?': 'graf', 'Dan was dit het einde?': 'klaar' }],
    graf: ['neutraal', 'Groot en van marmer, van Hendrick de Keyser. Aan de voeten van de prins ligt zijn hond.', {
     'Zijn hond? Waarom?': 'hond', 'Dezelfde De Keyser?': 'keyser' }],
    keyser: ['blij', 'Van het stadhuis, ja. Hij heeft het graf niet af gezien. Hij stierf in 1621, en zijn zoon Pieter maakte het af.', {
     'En die hond?': 'hond', 'Mooi einde.': 'klaar' }],
    hond: ['neutraal', 'Ze zeggen dat hij na de moord niet meer at of dronk, en van verdriet stierf. Of dat waar is, weet niemand.', {
     'Ik geloof het graag.': 'klaar', 'Zullen we het daarop houden?': 'klaar' }],
    klaar: ['blij', 'Dat was hem: van een natte greppel tot een koninklijk graf. Wat neem je mee?', {
     'Dat Delft Gegraven heet.': 'verder', 'Dat ik nu wil gaan zitten.': 'stoppen' }],
    verder: ['blij', 'Dan heb je goed geluisterd! Dank je dat je meeliep. Tot ziens in Gegraven.'],
    stoppen: ['blij', 'Verdiend. Op de Markt vind je vast een plekje. Dank je dat je meeliep!'],
  }),
];
