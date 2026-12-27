import { gesprek } from '@/lib/gesprek/schrijf';

/** Reisinformatie: de weg vragen in en om station Delft. */
export default [
  gesprek('info-lift',
    { over: 'delft', rol: 'reisinfo', titel: 'Waar is de lift?', als: { station: ['DT'], plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['blij/kijken', 'Je kijkt naar de trap alsof hij iets van je wil. Zoek je de lift?', {
     'Ja, waar is die?': 'waar', 'Ik ben gewoon een beetje moe.': 'moe', 'Zijn er twee?': 'twee' }],
    waar: ['neutraal', 'Er is er een aan elke kant van de roltrappen. Boven de lift hangt een bord met de sporen.', {
     'Moet ik dan eerst inchecken?': 'poort', 'Dus ik kan de verkeerde nemen?': 'verkeerd' }],
    twee: ['blij', 'Twee, ja. Ze lijken op elkaar, maar ze komen niet op hetzelfde perron uit.', {
     'Hoe weet ik welke ik moet hebben?': 'waar', 'Dat gaat vast weleens mis.': 'verkeerd' }],
    moe: ['blij', 'Moe mag ook met de lift. Er staat niemand bij die vraagt waarom.', {
     'Fijn. Waar is hij?': 'waar', 'Krijg ik dan geen boze blikken?': 'blikken' }],
    poort: ['neutraal', 'Er staat een breed poortje voor. Kaart ertegen, even wachten, en dan heb je alle ruimte.', {
     'Ook met een koffer?': 'eindkoffer', 'En als het poortje niet opengaat?': 'dicht' }],
    verkeerd: ['blij', 'Kan. Dan sta je beneden heel tevreden op het verkeerde perron. Gewoon weer omhoog en de andere pakken.', {
     'Overkomt dat jou ook?': 'overkomt', 'Eerst op het bord kijken dus.': 'eindbord' }],
    blikken: ['neutraal', 'Je ziet aan niemand waarom hij de lift neemt. Een knie, een rug, een slechte nacht. Dus laat ze maar blikken.', {
     'Dat is lief gezegd.': 'eindlief', 'Dan neem ik hem. Moet ik inchecken?': 'poort' }],
    dicht: ['neutraal',
      'Dan kom je hierheen, en dan kijken we samen. Achter iemand aan glippen is geen plan. Die deurtjes zijn sneller dan jij.', {
     'Dat klinkt als ervaring.': ['overkomt', 'Met het poortje niet. Met de lift wel, toen stond ik op het verkeerde perron.'],
      'Afgesproken.': 'eindkoffer' }],
    overkomt: ['verbaasd', 'Op mijn eerste werkdag. In uniform. Er vroeg nog iemand of hij goed stond, en ik zei ja.', {
     'Nee!': 'eindeerste', 'En stond hij goed?': ['eindeerste', 'Nee. Totaal niet.'] }],
    eindkoffer: ['blij', 'Komt goed. En laat de mensen eruit voordat jij erin gaat. Scheelt een hoop gepuzzel.',
      { weerzien: 'Lift gevonden, laatst? Ik zag je in elk geval niet op de trap.' }],
    eindbord: ['blij', 'Precies. Eerst kijken, dan drukken. Dat zou op een tegeltje moeten.',
      { weerzien: 'Eerst kijken, dan drukken. Je weet het nog, hè?' }],
    eindlief: ['blij', 'Zeg het maar door. En ga beneden meteen even zitten, dan heb je er ook echt iets aan.',
      { weerzien: 'Je ziet er uitgerust uit. Of heb je weer de lift genomen? Mag allebei.' }],
    eindeerste: ['blij', 'Zijn trein kwam aan de overkant binnen. We hebben er samen naar gezwaaid. Hij groet me nog steeds.',
      { weerzien: 'Hij was er weer, die man van mijn eerste dag. Hij vroeg of hij goed stond. Dat vraagt hij nu elke keer.' }],
  }),

  gesprek('info-wc',
    { over: 'dagelijks', rol: 'reisinfo', titel: 'Waar is de wc?', als: { station: ['DT'], plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['neutraal', 'Die kant op, bij het bordje Toilet. Je hoefde het niet te vragen, je stond al te wiebelen.', {
     'Zie je dat?': 'zie', 'Is hij vrij?': 'vrij', 'Kan ik beter in de trein gaan?': 'trein' }],
    zie: ['blij', 'Na een paar jaar achter deze balie zie je alles. Honger, haast, ruzie, en dit.', {
     'Wat zie je nog meer aan mij?': 'aanmij', 'En zijn er veel wiebelaars?': 'wiebel' }],
    vrij: ['neutraal', 'Dat kan ik van hier niet zien. Is de deur op slot, dan zit er iemand. Niet rammelen, dat maakt het langer.', {
     'Rammelen mensen dan?': 'rammel', 'En als het echt niet meer gaat?': 'trein' }],
    trein: ['neutraal', 'Niet elke trein heeft er een, en soms is hij dicht. Ik zou hier gaan, dan weet je het zeker.', {
     'Verstandig. Ik ga meteen.': 'eindga', 'Dat klinkt alsof je iets hebt meegemaakt.': 'meegemaakt' }],
    aanmij: ['blij', 'Dat je dit gesprek best leuk vindt, maar dat het niet te lang moet duren.', {
     'Klopt precies.': 'eindga', 'Ik hou het nog wel even vol.': 'wiebel' }],
    wiebel: ['blij', 'Je hebt de wiebelaar, de kruiser en de wandelaar. De wandelaar doet net of hij de folders bekijkt.', {
     'En wat ben ik?': 'eindsoort', 'En jij, als je hier niet weg kunt?': 'meegemaakt' }],
    rammel: ['verbaasd', 'Ja! Alsof degene binnen dan denkt: o, er is nog iemand op de wereld. Ik schiet even op.', {
     'Ik klop alleen.': 'kloppen', 'Ik wacht wel netjes.': 'eindga' }],
    kloppen: ['neutraal', 'Kloppen is al netter. Maar wat moet je terugzeggen? Ik zeg altijd "bezet". Een kennis van mij zegt "binnen".', {
     '"Binnen"?!': 'eindbinnen', 'Ik zou "bijna" zeggen.': ['eindbinnen', '"Bijna"! Die is het beste van allemaal.'] }],
    meegemaakt: ['neutraal', 'Een keer, in een stoptrein, met een grote beker thee op. Ik ken elke boom tussen de stations nu bij naam.', {
     'En heb je het gehaald?': 'eindthee', 'Dan ga ik maar gauw.': 'eindga' }],
    eindga: ['blij', 'Snel. We praten hierna verder, als je dan nog wilt.',
      { weerzien: 'Zo, jij staat een stuk rustiger. Waar hadden we het over?' }],
    eindsoort: ['blij', 'Jij bent de prater. Die doet of er niks is, en die moet het allernodigst.',
      { weerzien: 'Hé, de prater! Moet je weer, of kom je echt voor mij?' }],
    eindbinnen: ['blij', 'Je had het gezicht van die ander moeten zien. Die is toen maar naar huis gegaan.',
      { weerzien: 'Er klopte iemand, gisteren. En ik dacht aan jou en ik zei… nee, ik zei toch gewoon "bezet".' }],
    eindthee: ['blij', 'Op het nippertje. Er staat sindsdien een heel klein kopje op mijn bureau.',
      { weerzien: 'Klein kopje, kijk maar. Ik heb mijn les geleerd.' }],
  }),

  gesprek('info-bus',
    { over: 'ov', rol: 'reisinfo', titel: 'Waar gaat de bus?', als: { station: ['DT'], plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['blij/kijken', 'Trein, tram of bus? Ik doe ze alle drie, maar ik wijs steeds een andere kant op.', {
     'De bus.': 'bus', 'De tram.': 'tram', 'Wat raad je aan?': 'raad' }],
    bus: ['neutraal', 'Volg de borden met het busje naar het Stationsplein. Bij elke halte staat welke lijn er stopt.', {
     'En wanneer gaat hij?': 'wanneer', 'Hoe weet ik aan welke kant ik moet staan?': 'kant' }],
    tram: ['neutraal', 'Ook het plein op, achter het bord met het trammetje aan. En dan op het haltebord kijken welke kant hij op gaat.', {
     'Dat is altijd de vraag.': 'kant', 'Weet jij wanneer hij komt?': 'wanneer' }],
    raad: ['neutraal', 'Ver weg? Trein. Zware tas? Bus. Mooi weer en geen haast? Dan zeg ik: heb je al aan je voeten gedacht?', {
     'Doe toch maar de bus.': 'bus', 'Is lopen te doen dan?': 'lopen' }],
    wanneer: ['neutraal', 'Dat weet ik hier niet. Mijn scherm gaat over treinen. Bij de halte staat het, en in je reisplanner ook.', {
     'Dus jij weet niks van bussen?': 'niks', 'Dan kijk ik daar.': 'eindhalte' }],
    kant: ['blij', 'Kijk op het bord naar het eindpunt. En vraag het bij het instappen nog even. Dat vinden ze echt niet erg.', {
     'Ik ben bang dat ik dan de rij ophoud.': 'ophouden', 'Doe ik.': 'eindhalte' }],
    lopen: ['blij', 'De binnenstad wel, ja. Je steekt het water over, en binnen de kortste keren ruik je ergens wafels.', {
     'Ik ga voor de wafels.': 'eindwafel', 'Met deze tas toch maar de bus.': 'bus' }],
    niks: ['blij', 'Eén ding. Als je je afvraagt of die ene de jouwe is, rijdt hij net weg.', {
     'Dat is waar!': 'eindweg', 'Dan ga ik nu alvast staan.': 'eindhalte' }],
    ophouden: ['neutraal', 'Eén vraag duurt drie tellen. In de verkeerde bus zitten duurt de hele middag.', {
     'Zo bekeken.': 'eindhalte', 'Heb jij dat weleens gehad?': 'eindmiddag' }],
    eindhalte: ['blij', 'Goede rit. En steek je hand op als hij eraan komt, dan weet hij dat je op hém wacht.',
      { weerzien: 'En, zat je in de goede bus? Of heb je een mooie omweg gemaakt?' }],
    eindwafel: ['blij', 'Neem er een voor mij mee. Grapje. Of nou ja, half.',
      { weerzien: 'Ik ruik geen wafel. Je bent zonder teruggekomen, hè?' }],
    eindweg: ['neutraal', 'Ik heb het nagevraagd bij de bussen. Zij zeggen dat het andersom is. Dat jullie pas komen als zij gaan.',
      { weerzien: 'Net reed er weer een weg. Was die van jou? Nee? Dan hebben we het lot verslagen.' }],
    eindmiddag: ['blij', 'Ja, en ik heb een heel aardig dorp gezien. Er was een kerk en een ijssalon. Ik ga er in de zomer weer heen.',
      { weerzien: 'Ik ben terug geweest in dat dorp. Expres, deze keer. De ijssalon was dicht.' }],
  }),

  gesprek('info-markt',
    { over: 'delft', rol: 'reisinfo', titel: 'Hoe kom ik op de Markt?', als: { station: ['DT'], plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['blij/kijken', 'Voor het eerst in Delft? Je kijkt zo netjes om je heen.', {
     'Ja! Hoe kom ik op de Markt?': 'markt', 'Nee, maar ik verdwaal hier elke keer.': 'verdwaal', 'Wat moet ik zien?': 'zien' }],
    markt: ['neutraal', 'Het plein op, de borden naar het centrum achterna, en dan let je op de torens.', {
     'Welke toren moet ik hebben?': 'toren', 'En als ik ze niet zie?': 'nietzien' }],
    verdwaal: ['blij', 'Dat hoort hier. De grachten lijken op elkaar, en dan kom je ook nog drie keer langs dezelfde fiets.', {
     'Heb je een truc?': 'toren', 'Dus ik ben niet de enige.': 'enige' }],
    zien: ['blij', 'De Markt, want daar kom je toch vanzelf uit. En een brug. Maakt niet uit welke. Blijf er even op staan.', {
     'Waarom een brug?': 'brug', 'Hoe loop ik naar de Markt?': 'markt' }],
    toren: ['blij', 'Er is een scheve en een hoge. De scheve is de Oude Kerk. De hoge is de Nieuwe Kerk, en die staat aan de Markt.', {
     'Dus op de rechte af.': 'recht', 'Hoe scheef is scheef?': 'scheef' }],
    nietzien: ['neutraal',
      'Dan loop je langs het water tot er een gat in de huizen zit. En anders vraag je het iemand. Delftenaren wijzen graag.', {
     'Wijzen ze ook goed?': 'enige', 'Ik ga het proberen.': 'eindloop' }],
    enige: ['blij', 'Ik ken iemand die hier geboren is en nog steeds omloopt. Noemt het een wandeling.', {
     'Dat ga ik ook doen.': 'eindwandeling', 'Wijs mij toch maar de Markt.': 'toren' }],
    brug: ['neutraal', 'Omdat iedereen eroverheen loopt. En als je stopt, zie je ineens de lucht twee keer.', {
     'In het water. Mooi.': 'eindbrug', 'En dan door naar de Markt?': 'toren' }],
    recht: ['blij', 'Nou, recht. Naast die andere lijkt álles recht.', {
     'Dan kan het niet misgaan.': 'eindloop',
      'Dat zeg je vast tegen iedereen.': ['eindloop', 'Ja. En tot nu toe komt iedereen ook weer terug.'] }],
    scheef: ['verbaasd', 'Zo dat je ervoor gaat staan en je hoofd een beetje schuin houdt. En dan staat iedereen op de foto te hangen.', {
     'Dat wil ik zien.': 'eindscheef', 'Is dat niet gevaarlijk?': ['eindscheef', 'Daar zijn knappere koppen dan ik mee bezig geweest.'] }],
    eindloop: ['blij', 'Kom je er toch niet uit, dan zoek je de treinen weer op en begin je opnieuw bij mij.',
      { weerzien: 'Gevonden? Mooi. En was er taart?' }],
    eindwandeling: ['blij', 'Zo hoor ik het graag. Verdwalen is ook gewoon lopen, maar dan met een verrassing.',
      { weerzien: 'Weer omgelopen? Prachtig. Welke fiets heb je deze keer drie keer gezien?' }],
    eindbrug: ['blij', 'Ja. Niet verder vertellen, straks staat er een rij.',
      { weerzien: 'Heb je op een brug gestaan? Zie je wel. Je loopt er anders van.' }],
    eindscheef: ['neutraal', 'Hij hangt al eeuwen zo. Ik zou me eerder zorgen maken om je nek.',
      { weerzien: 'Je houdt je hoofd nog een beetje scheef. Je bent dus bij de Oude Kerk geweest.' }],
  }),
];
