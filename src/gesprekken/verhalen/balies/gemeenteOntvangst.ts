import { gesprek } from '@/lib/gesprek/schrijf';

/** Gemeente: de ontvangstbalie, het nummer en het wachten. Niemand vraagt hier naar echte gegevens. */
export default [
  gesprek('gemeente-welkom',
    { over: 'delft', rol: 'gemeente', titel: 'Welkom bij de gemeente', als: { plek: ['hal'], bij: 'ontvangstbalie' } }, {
    begin: ['blij/zwaaien', 'Welkom! Kom je iets regelen, of kwam je alleen kijken naar de zuilen?', {
     'Iets regelen.': 'regelen', 'De zuilen, eerlijk gezegd.': 'zuilen', 'Is dit echt de gemeente?': 'echt' }],
    regelen: ['neutraal', 'Dan trek je een nummer bij zo’n witte paal. Kies waar je voor komt en ga lekker zitten.', {
     'En dan?': 'dan', 'Wat als mijn vraag er niet bij staat?': 'anders' }],
    zuilen: ['blij', 'Mooi, hè? Allemaal scherven. Ik heb eens geteld hoeveel blauwe er in de eerste zitten.', {
     'En?': ['geteld', 'Heel veel. Preciezer wordt het niet.'], 'Had je niks te doen?': ['geteld', 'Het regende en er kwam geen mens.'] }],
    echt: ['blij', 'Ik knipper en ik praat, maar ik ben een figuurtje in een spel. Een echt paspoort krijg je hier niet mee.', {
     'En als ik er echt een nodig heb?': 'echtnodig', 'Mag ik dan wel een nummertje?': 'nummertje' }],
    dan: ['neutraal', 'Wachten tot je nummer op het scherm komt. Er staat bij naar welke balie je mag.', {
     'Hoe lang duurt dat?': 'duur', 'Klinkt simpel.': 'eindsimpel' }],
    anders: ['neutraal', 'Dan druk je op "Iets anders". Daar zitten de leukste vragen achter, zeggen ze bij de balies.', {
     'Zoals?': 'zoals', 'Dat wordt hem dan.': 'eindsimpel' }],
    geteld: ['neutraal', 'Bij de achterkant raakte ik de tel kwijt. Er kwam iemand met een vraag. Dat is het nadeel van ontvangst.', {
     'Zal ik je helpen tellen?': 'eindtellen', 'Sorry. Ik heb er ook een.': 'regelen' }],
    echtnodig: ['neutraal',
      'Dan maak je een afspraak bij de echte gemeente. En je echte gegevens bewaar je ook voor hen. Hier hoef je niks te geven.', {
     'Fijn om te weten.': 'eindspel', 'Wat kan ik hier wel?': 'nummertje' }],
    nummertje: ['blij', 'Zoveel je wilt. Trekken, zitten, wachten, opgeroepen worden. Sommige mensen vinden dat het mooiste deel.', {
     'Wie dan?': 'zoals', 'Ik eigenlijk ook.': 'eindspel' }],
    duur: ['neutraal', 'Dat weet ik niet. Dat hangt af van wie er voor je zit, en of die goed uit zijn woorden komt.', {
     'Ik ben snel klaar.': 'eindsnel', 'Dan pak ik een plekje bij het raam.': 'eindsimpel' }],
    zoals: ['blij', 'Er was iemand die elke week een nummer trok en weer naar huis ging. Hij vond het zo’n fijn geluid, als hij mocht.', {
     'Dat begrijp ik wel.': ['eindgeluid', 'Ik ook. Het is een vrolijk pingetje.'], 'Mocht dat zomaar?': 'eindgeluid' }],
    eindsimpel: ['blij', 'Zo simpel is het. Hou je papiertje goed vast, en ga niet naast iemand zitten die zucht. Dat steekt aan.',
      { weerzien: 'Daar ben je weer! Je weet de weg: paal, papiertje, bank.' }],
    eindtellen: ['blij', 'Jij links, ik rechts, en in het midden vergelijken we. Na sluitingstijd. Ik breng thee mee.',
      { weerzien: 'Ik kwam gisteren een heel eind met tellen. En toen moest ik niezen.' }],
    eindspel: ['blij', 'Veel plezier dan. En doe tegen de collega’s of het allemaal heel belangrijk is. Dat vinden ze leuk.',
      { weerzien: 'Jij kwam hier voor de lol, toch? Precies goed. De palen staan aan.' }],
    eindsnel: ['blij', 'Dat zegt iedereen. En dan hoor ik van balie zes een half uur lang gelach.',
      { weerzien: 'Snel klaar, zei je. Ik heb je horen lachen bij die balie. Ik zeg niks.' }],
    eindgeluid: ['neutraal', 'Van mij wel. Hij groette iedereen en liet zijn stoel netjes achter. Dat noem ik een goede klant.',
      { weerzien: 'Hoor je dat? Ping. Ik moet dan altijd even glimlachen, sinds die ene bezoeker.' }],
  }),

  gesprek('gemeente-verkeerd-nummer',
    { over: 'dagelijks', rol: 'gemeente', titel: 'Het verkeerde nummer getrokken', als: { plek: ['hal'], bij: 'ontvangstbalie' } }, {
    begin: ['neutraal/kijken', 'Je staart nogal naar dat papiertje. Staat er iets op wat je niet had verwacht?', {
     'Ik heb op het verkeerde gedrukt.': 'verkeerd', 'Ik heb er per ongeluk drie.': 'drie',
      'Ik denk dat mijn beurt voorbij is.': 'voorbij' }],
    verkeerd: ['blij', 'Welkom bij de club. De knoppen staan ook wel heel gezellig dicht op elkaar. Wat had je gedrukt?', {
     'Verhuizen. Ik wil helemaal niet weg.': 'verhuizen', 'Geen idee. Ik drukte gewoon.': 'geenidee' }],
    drie: ['verbaasd', 'Drie! Dan ben jij straks je eigen voorganger. Hoe is dat zo gekomen?', {
     'Ik dacht dat hij het niet deed.': 'geduld', 'Ik vond het leuk.': 'leuk' }],
    voorbij: ['neutraal', 'Kan gebeuren. Even weggedroomd, zeker? Die banken doen dat met mensen.', {
     'Ik zat naar buiten te kijken.': 'dromen', 'Wat moet ik nu doen?': 'nieuw' }],
    verhuizen: ['blij', 'Blijf dan vooral wonen. Een collega had al een doos voor je klaargezet, bij wijze van spreken.', {
     'Hoe maak ik het goed?': 'nieuw', 'Misschien is het een teken.': 'eindteken' }],
    geenidee: ['neutraal', 'Dat zijn de besten. Die komen bij de balie en zeggen: verrast u mij maar.', {
     'Kan dat?': 'eindverras', 'Nee, ik wil graag de goede.': 'nieuw' }],
    geduld: ['neutraal', 'Hij denkt even na en dan komt het papiertje. Dat zijn precies de tellen waarin iedereen nog eens drukt.', {
     'Hij kan toch piepen?': 'piepen', 'Wat doe ik met de andere twee?': 'over' }],
    leuk: ['blij', 'Dat is het ook. Dat ritseltje. Maar de mensen achter je vinden het minder leuk als er steeds niemand opstaat.', {
     'O ja. Dat is waar.': 'over', 'Ik kan toch drie keer opstaan?': 'eindverras' }],
    dromen: ['blij', 'Er lopen ook zoveel mensen voorbij buiten. Ik heb er een die elke dag zwaait. Ik weet niet wie het is.', {
     'Zwaai je terug?': 'eindzwaai', 'En mijn beurt?': 'nieuw' }],
    nieuw: ['neutraal', 'Gewoon een nieuwe trekken. Rustig lezen, één keer drukken en dan wachten tot hij ritselt.', {
     'Eén keer drukken. Check.': 'eindritsel', 'Kun jij me niet even voor laten gaan?': 'voor' }],
    piepen: ['neutraal', 'Dat deed hij vroeger, geloof ik. Toen dacht iedereen dat hij stuk was.', {
     'Je kunt het ook nooit goed doen.': 'eindritsel', 'Wat doe ik met mijn extra papiertjes?': 'over' }],
    over: ['blij', 'Geef maar hier. Ik maak er kleine bootjes van. Kijk, er ligt al een hele haven achter mijn scherm.', {
     'Mag ik er een?': ['eindboot', 'Kies maar. Nee, die niet, die is van mij.'], 'Je moet ook wat, hè.': 'eindboot' }],
    voor: ['neutraal', 'Dan heb ik straks een hele zaal die mij aankijkt. Nee. Maar je mag wel hier even klagen, dan lijkt het korter.', {
     'Dat helpt wel een beetje.': 'eindritsel', 'En als ik heel lief kijk?': 'eindverras' }],
    eindteken: ['neutraal', 'Dat zei er laatst ook een. Die woont nu op een boot. Pas op met die knop.',
      { weerzien: 'En, woon je er nog? Gelukkig. Ik had het al zien aankomen met die knop.' }],
    eindverras: ['blij', 'Officieel niet. Maar ik zou er een goed gevoel bij hebben, als ik aan de andere kant zat.',
      { weerzien: 'Eén papiertje, zie ik. Je hebt jezelf goed in de hand.' }],
    eindzwaai: ['blij/zwaaien', 'Elke dag. We zijn inmiddels een soort vrienden, met glas ertussen.',
      { weerzien: 'Ze stond gisteren stil, die zwaaier. Ze wees op haar horloge en toen op mij. Ik denk dat we te laat waren.' }],
    eindritsel: ['blij', 'Je hebt het door. Tot zo, en let op het scherm. Niet op de duiven.',
      { weerzien: 'Goed nummer deze keer? Laat eens zien. Ja, ja. Vakwerk.' }],
    eindboot: ['blij', 'Neem deze. Hij heeft een zeil. Het nummer staat op de zijkant, net als bij echte.',
      { weerzien: 'Drijft hij nog, je bootje? Ik zit inmiddels op een kleine vloot.' }],
  }),

  gesprek('gemeente-eigenlijk-de-trein',
    { over: 'delft', rol: 'gemeente', titel: 'Eigenlijk zocht ik de trein', als: { plek: ['hal'], bij: 'ontvangstbalie',
      station: ['DT'] } }, {
    begin: ['blij/kijken', 'Laat me raden. Je loopt te snel voor iemand die een rijbewijs komt halen.', {
     'Ik zoek mijn trein.': 'trein', 'Dit is toch het station?': 'station', 'Loop ik zo snel?': 'snel' }],
    trein: ['neutraal', 'Dan ben je één deur te ver. Terug naar de grote hal, daar zie je de poortjes. Hier vertrekt alleen papier.', {
     'Hoe laat gaat hij?': 'hoelaat', 'Komt dat vaker voor?': 'vaker' }],
    station: ['blij', 'Ja en nee. Eén gebouw, twee soorten wachten. Daar wacht je op een trein, hier op een nummer.', {
     'Wat duurt langer?': 'langer', 'En waar zijn de treinen?': 'trein' }],
    snel: ['neutraal', 'Wie voor de gemeente komt, slentert. Die heeft een map onder zijn arm en vermoedt dat er iets in ontbreekt.', {
     'En ontbreekt er dan iets?': 'map', 'Ik heb geen map. Ik zoek een trein.': 'trein' }],
    hoelaat: ['neutraal',
      'Dat moet je mij niet vragen, dan ga ik gokken. Bij de reisinformatie in de hal weten ze het beter. Of kijk op het bord.', {
     'Eerlijk is eerlijk.': 'eindhal', 'Weet jij écht niks van treinen?': 'voelen' }],
    vaker: ['blij', 'Er heeft hier eens iemand een nummer getrokken voor de trein. En die ging ermee zitten wachten, met de jas aan.', {
     'Hoe liep dat af?': 'eindjas', 'Dat had ik kunnen zijn.': ['eindjas', 'Daarom vertel ik het. Je bent in goed gezelschap.'] }],
    langer: ['neutraal', 'Daar zijn wij en het spoor het nooit over eens geworden. We hebben er een keer een taart om verwed.', {
     'Wie won er?': 'eindtaart', 'Ik weet wie ik zou kiezen.': ['eindtaart', 'Zeg het zachtjes, er zitten hier mensen te wachten.'] }],
    map: ['blij', 'Altijd. En het is altijd het blad dat thuis op de trap ligt, zodat ze het niet zouden vergeten.', {
     'Dat herken ik.': 'eindtrap', 'Ik ga gauw, mijn trein.': 'eindhal' }],
    voelen: ['blij', 'Ik voel ze. Heel licht, in mijn voeten. Alsof het gebouw spint.', {
     'Nu wil ik dat ook voelen.': 'eindspin', 'Mooi. Maar ik moet er wel een hebben.': 'eindhal' }],
    eindhal: ['blij', 'Die kant op dus. En kom terug als je een keer niets te doen hebt. Het is hier warm en er zijn stoelen.',
      { weerzien: 'Weer verkeerd gelopen, of kwam je voor de stoelen?' }],
    eindjas: ['blij', 'Toen het nummer op het scherm kwam, is er iemand meegerend naar de poortjes. Gehaald ook.',
      { weerzien: 'Jas aan, geen papiertje in je hand. Jij gaat het halen vandaag, ik zie het.' }],
    eindtaart: ['neutraal', 'Niemand weet het. De taart was op voordat de laatste klaar was met wachten.',
      { weerzien: 'Er is weer een weddenschap. Appeltaart, dit keer. Wat zeg jij: zij of wij?' }],
    eindtrap: ['blij', 'Iedereen heeft zo’n trap. Zelfs mensen die gelijkvloers wonen.',
      { weerzien: 'En, ligt er nog iets op je trap? Zie je wel.' }],
    eindspin: ['neutraal', 'Even stilstaan. Schoenen plat. Nee, je moet niet zo hard je best doen.',
      { weerzien: 'Schoenen plat? Voel je hem? Dat was een lange.' }],
  }),

  gesprek('gemeente-lang-wachten',
    { over: 'dagelijks', rol: 'gemeente', titel: 'Ben ik al bijna aan de beurt?', als: { plek: ['hal'], bij: 'ontvangstbalie' } }, {
    begin: ['neutraal', 'Je bent nu drie keer langs me gelopen. De eerste twee keer deed je alsof je naar buiten keek.', {
     'Ben ik al bijna aan de beurt?': 'beurt', 'Ik kan niet stilzitten.': 'stil', 'Betrapt.': 'betrapt' }],
    beurt: ['neutraal', 'Dat kan ik hier niet zien. Alleen het scherm weet het, en dat zegt het pas als het zover is.', {
     'Dat vind ik gemeen.': 'gemeen', 'Mag ik bij jou wachten?': 'bijmij' }],
    stil: ['blij', 'Dan moet je bij het raam gaan staan. Daar mag je van de ene voet op de andere, dat valt niet op.', {
     'Doe jij dat ook?': 'voeten', 'Ik ben zenuwachtig, denk ik.': 'zenuw' }],
    betrapt: ['blij', 'Geeft niks. Je liep mooi. Heel ontspannen, op je kaken na.', {
     'Zie je dat?': 'zenuw', 'Ik haat wachten.': 'gemeen' }],
    gemeen: ['neutraal', 'Wachten is ook niet leuk. Maar kijk eens rond. Waar zie je anders zoveel mensen die niks hoeven?', {
     'Zo had ik het nog niet gezien.': 'rond', 'Ik hoef juist van alles.': 'zenuw' }],
    bijmij: ['blij', 'Graag. Maar dan moet je wel meedoen. Wij raden hier waar mensen voor komen.', {
     'Die met de bloemen?': 'bloemen', 'Ik ben slecht in raden.': 'rond' }],
    voeten: ['neutraal', 'De hele dag. Links is voor de ochtend, rechts voor de middag. Om vijf uur weten ze allebei niks meer.', {
     'Ga dan zitten!': ['eindzit', 'Lief dat je het zegt.'], 'Dat is een goed systeem.': ['eindzit', 'Het heeft alleen geen avond.'] }],
    zenuw: ['neutraal', 'Dan is het iets wat ertoe doet. Voor een formulier wordt niemand zenuwachtig, wel voor wat erachter zit.', {
     'Het is best een grote stap.': 'eindstap', 'Nee hoor, het is alleen een formulier.': 'eindform' }],
    rond: ['neutraal', 'Daar, iemand die aan het oefenen is. Je ziet de lippen bewegen. Die zegt straks precies het omgekeerde.', {
     'Dat doe ik ook altijd.': 'eindform', 'En die daar, met de bloemen?': 'bloemen' }],
    bloemen: ['blij',
      'Die komt een kindje aangeven, of is de sleutel vergeten en gaat het goedmaken. Kijk naar het hoofd, niet naar de bloemen.', {
     'Dat hoofd heeft niet geslapen.': 'eindbaby', 'Ik zeg: sleutel.': 'eindsleutel' }],
    eindzit: ['blij', 'Ik heb een kruk. Maar daar staat mijn plant op, en die zit er al langer.',
      { weerzien: 'Kijk, ik zit! De plant is verhuisd. Na lang overleg.' }],
    eindstap: ['blij', 'Dan is het goed dat er een bank tussen zit. Even ademen, en dan loop je er zo naartoe. Je kunt het.',
      { weerzien: 'En, is hij gezet, die grote stap? Je loopt in elk geval een stuk losser.' }],
    eindform: ['blij', 'Precies. En als je iets vergeet, vragen ze het gewoon nog een keer. Daar zijn ze voor.',
      { weerzien: 'Weer een formulier? Je wordt nog een vaste klant.' }],
    eindbaby: ['blij', 'Zie je wel dat je het kunt? Een shirt binnenstebuiten, en zo gelukkig als wat.',
      { weerzien: 'Kom je weer raden? Die daar, met de fietshelm nog op. Zeg het maar.' }],
    eindsleutel: ['verbaasd', 'O, kijk, daar gaat de telefoon. "Nee schat, ik sta al voor de deur." Je hebt gewonnen.',
      { weerzien: 'De raadkampioen! Ik heb geoefend. Jij komt vandaag… nergens voor. Toch?' }],
  }),
];
