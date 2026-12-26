import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen met een reden om vandaag op pad te zijn. */
export default [
  gesprek('machinist-vrij',
    { over: 'treinen', titel: 'Machinist op een vrije dag', leeftijd: ['volwassen'], aard: ['nuchter', 'vriendelijk'] }, {
    begin: ['neutraal/kijken', 'Let maar niet op mij. Ik zit te luisteren hoe er geremd wordt.',
      'Beroepsafwijking. Ik ben machinist, en vandaag vrij.', {
     'Vrij, en dan ga je met de trein?': 'vrij', 'En, hoe wordt er geremd?': 'remmen', 'Is het eenzaam, daar voorin?': 'eenzaam' }],
    vrij: ['blij', 'Ja, erg hè. Mijn vrouw zei: ga eens iets anders doen. Dus ik zit nu achterin.', 'Dat is al heel wat voor mij.', {
     'Waar ga je naartoe dan?': 'zwembad', 'Mis je het nu al?': 'missen' }],
    remmen: ['neutraal', 'Netjes. Je moet het eigenlijk niet merken. Als de koffie blijft staan, is het goed.',
      'Een trein stopt niet als een auto. Je begint soms al meer dan een kilometer van tevoren.', {
     'Een kilometer? Dan zie je het perron nog niet eens.': 'kilometer', 'Heb je weleens koffie over iemand heen geremd?': 'koffie' }],
    eenzaam: ['neutraal', 'Alleen, ja. Eenzaam, nee. Je ziet elke ochtend de zon opkomen boven een weiland.',
      'En er staat bij een overweg een jongetje dat altijd zwaait. Al drie jaar.', {
     'Zwaai je terug?': 'jongetje', 'Drie jaar? Dan wordt hij groot.': 'groot' }],
    zwembad: ['verbaasd', 'Naar het zwembad met mijn dochter. Zij is daar al, met haar moeder. Ze durft vandaag van de hoge.',
      'Ik heb haar beloofd dat ik er ook af ga. En ik heb dus hoogtevrees.', {
     'Dan ga je samen, op drie.': 'einddurf', 'Je kunt ook beneden heel hard klappen.': 'eindklap' }],
    missen: ['blij', 'Een beetje. Vooral het moment dat je wegrijdt en alles nog donker is.',
      'Maar thuis ruikt het naar pannenkoeken. In de cabine ruikt het naar mijn eigen brood met kaas.', {
     'Dan is thuis winnen toch makkelijk.': 'zwembad', 'Neem een pannenkoek mee naar je werk.': 'eindpan' }],
    kilometer: ['neutraal', 'Klopt. Daarom leer je de lijn uit je hoofd. Een schuurtje, een bocht, een rij populieren.',
      'Vorig jaar hebben ze mijn schuurtje gesloopt. Toen was ik echt even van slag.', {
     'En wat is nu je nieuwe schuurtje?': 'eindschuur',
      'Heb je dat ooit aan iemand verteld?': ['eindschuur', 'Nee, dat snapt niemand. Mijn vrouw zei: het was een schuurtje.'] }],
    koffie: ['blij', 'Eén keer. Een conducteur. Witte blouse. Hij heeft er nooit iets over gezegd.',
      'Maar met Sinterklaas kreeg ik van hem een slab.', { 'Terecht.': 'eindpan', 'Draag je die ook?': 'eindslab' }],
    jongetje: ['blij', 'Altijd. En een kort fluitje, als het mag. Eén keer was ik ziek en toen reed een collega.',
      'Die belde me op: Er staat hier een kind heel boos naar mij te kijken.', {
     'Hij wilde jou.': 'eindzwaai',
      'Je moet je collega leren zwaaien.': ['eindzwaai', 'Hebben we geoefend, in de kantine. Hij kan het nu. Een beetje stijf.'] }],
    groot: ['verdrietig', 'Ja. Laatst stond hij er met een vriendje. Toen deed hij alsof hij alleen aan zijn haar zat.',
      'Maar zijn hand ging wel omhoog.', { 'Dat telt als zwaaien.': 'eindzwaai', 'Au. Dat hoort erbij, denk ik.': 'eindgroot' }],
    einddurf: ['verbaasd', 'Op drie. Oké. Ik kan een trein vol mensen naar het eind van het land rijden. Dan kan dit ook.',
      { weerzien: 'Ik ben gesprongen, hoor. Op drie. Zij ging op twee en stond me beneden uit te lachen.' }],
    eindklap: ['blij', 'Dat is laf en heel verstandig. Ik ga het haar zo voorstellen. Ze gaat nee zeggen.',
      { weerzien: 'Beneden klappen mocht niet. Ik moest eraf. Mijn zwembroek kwam iets later.' }],
    eindpan: ['blij', 'Haha. Nou. Ik ga weer naar de remmen luisteren. Dat was fijn, even praten.',
      { weerzien: 'Hé! Ik heb nu een pannenkoek in mijn tas. Koud, maar toch.' }],
    eindschuur: ['blij', 'Een koe. Dat is geen goed punt, dat weet ik. Ze loopt. Maar ik vind haar aardig.',
      { weerzien: 'De koe stond aan de verkeerde kant van het weiland vandaag. Ik heb toch gewoon op tijd geremd.' }],
    eindzwaai: ['blij/zwaaien', 'Ja. Zwaai jij ook eens naar een trein. Je hebt geen idee hoeveel dat uitmaakt daar voorin.',
      { weerzien: 'Heb je al gezwaaid? Naar een trein, bedoel ik. Wij zien dat echt, hoor.' }],
    eindgroot: ['verdrietig', 'Ja. Straks staat hij er niet meer, en dan weet ik niet op welke dag het de laatste keer was.',
      { weerzien: 'Hij stond er weer. Zonder vriendje. Hij zwaaide met twee armen, alsof hij ook iets in te halen had.' }],
    eindslab: ['blij', 'Vanmiddag, in dat zwembad. Er staat een locomotief op. Mijn dochter weet nog van niks.',
      { weerzien: 'Ik droeg mijn slab in het zwembad. Mijn dochter deed of ze bij een ander gezin hoorde. Wel een halfuur lang.' }],
  }),

  gesprek('halte-gemist',
    { over: 'grappig', titel: 'Twee keer de halte gemist', leeftijd: ['jong', 'volwassen'], aard: ['grappig', 'dromerig'] }, {
    begin: ['verbaasd', 'Mag ik iets vragen zonder dat je lacht? Ik heb mijn halte gemist.', 'Twee keer. Eén keer heen en één keer terug.',
      { 'Hoe dan?': 'hoe', 'Ik lach niet. Ik glimlach.': 'glimlach', 'Wat zit er aan die halte vast?': 'afspraak' }],
    hoe: ['neutraal', 'De eerste keer sliep ik. Dat mag. De tweede keer was ik zó bezig met niet slapen dat ik niet opkeek.', {
     'Wat deed je om wakker te blijven?': 'wakker', 'Zet een wekker.': 'wekker' }],
    glimlach: ['blij', 'Eerlijk. Mijn huisgenoot heeft dit ook gehad. Die werd wakker aan zee en is er toen maar een visje gaan eten.', {
     'Dat klinkt als een goede dag.': 'zee',
      'Jij kunt ook gewoon ergens gaan eten.': ['zee', 'In plaats van een bank sjouwen? Je praat gevaarlijk goed.'] }],
    afspraak: ['verdrietig', 'Mijn zus staat er te wachten met een aanhanger. We gaan een bank ophalen.',
      'Een bank die ik al heb betaald en waar zij nu op zit. Op een parkeerplaats.', {
     'Dan zit ze tenminste lekker.': 'bank', 'Heb je haar al gebeld?': 'bellen' }],
    wakker: ['blij', 'Alle hoofdsteden opnoemen. Ik bleef hangen bij Australië.', { 'Canberra.': 'canberra', 'Sydney, toch?': 'sydney' }],
    canberra: ['boos', 'CANBERRA! Daar heb ik dus twintig minuten voor doorgereden.', {
     'Graag gedaan.': ['eindwakker', 'Zo makkelijk zeg je dat. Alsof je er woont.'], 'Volgende keer: provincies.': 'eindprov' }],
    sydney: ['neutraal', 'Dat dacht ik dus ook, en toen dacht ik: nee. En toen reden we alweer.', {
     'Het is Canberra. Bedenk ik nu.': 'canberra', 'Zoek het straks op. Na het uitstappen.': 'eindwakker' }],
    wekker: ['neutraal', 'Heb ik. Hij gaat af in mijn tas, en mijn tas ligt bij mijn zus in de auto.', {
     'Je zus heeft dus een tas die piept?': 'bank', 'Zal ik je waarschuwen?': 'eindhulp' }],
    zee: ['neutraal', 'Weet je, daar zit wat in. Misschien mis je een halte niet. Misschien stap je alleen later uit.', {
     'Diep. Maar er wacht vast iemand op je.': 'afspraak', 'Ga dat visje halen.': 'eindvis' }],
    bank: ['blij', 'Ze stuurde net een foto. Er zit nu ook een meneer naast haar. Die was moe van het winkelen.', {
     'Dan is het officieel een bushokje.': 'eindbank',
      'Vraag of hij helpt tillen.': ['eindbank', 'Hij heeft het aan zijn rug, stuurt ze. Dat hebben ze allemaal, op een bank.'] }],
    bellen: ['verdrietig', 'Ze nam op met: Welke stad ben je nu?', { 'Ze kent je goed.': 'eindbank', 'Wat zei je?': 'eindzus' }],
    eindwakker: ['blij', 'Zo. Nu ben ik klaarwakker. En ik ga staan. Bij de deur. Als een beer in een kooi.',
      { weerzien: 'Canberra! Zie je wel, ik weet het nog. En ik ben de goede halte uitgestapt, de derde keer.' }],
    eindhulp: ['blij', 'Zou je dat doen? Je hoeft me niet te slaan of zo. Hoesten is genoeg.',
      { weerzien: 'Als jij hoest, sta ik nog steeds automatisch op. Dat is nu voor altijd zo.' }],
    eindvis: ['blij', 'Oké. Eén visje. En dan bel ik mijn zus, en dan krijgt zij er ook een.',
      { weerzien: 'Ik heb die vis gegeten. Mijn zus praat weer tegen me. Er was kibbeling voor nodig.' }],
    eindbank: ['blij', 'Je hebt gelijk. Ik ga nu heel goed opletten. Kijk mij eens opletten. Jeetje, wat is dit saai.',
      { weerzien: 'De bank staat! Hij past niet door de deur, dus hij staat in de tuin. Maar hij staat.' }],
    eindprov: ['verbaasd',
      'Provincies! Twaalf. Groningen, Friesland, Drenthe… Overijssel… O nee. Nu ben ik wéér aan het nadenken. Waar zijn we?',
      { weerzien: 'Flevoland! Die vergat ik steeds. Daardoor zat ik in Flevoland.' }],
    eindzus: ['verdrietig', 'Ik zei: de verkeerde. En zij zei: geeft niet, ik zit goed. Ze is al mijn hele leven aan het wachten op mij.',
      { weerzien: 'Ik was op tijd bij mijn zus! Een kwartier te vroeg zelfs. Ze deed niet open, ze geloofde niet dat ik het was.' }],
  }),

  gesprek('nachtdienst',
    { over: 'werk', titel: 'Na de nachtdienst', leeftijd: ['jong',
      'volwassen'], aard: ['nuchter', 'vriendelijk', 'grappig'], als: { uur: [6, 11] } }, {
    begin: ['neutraal/koffie', 'Goeiemorgen. Of welterusten. Ik weet het even niet meer.', 'Ik kom uit de nachtdienst. Kinderafdeling.', {
     'Hoe was de nacht?': 'nacht', 'En dan nog koffie?': 'koffie', 'Ik laat je met rust, hoor.': 'rust' }],
    nacht: ['neutraal', 'Rustig, tot een uur of vier. Toen werd er eentje wakker die dacht dat er een dinosaurus onder het bed zat.', {
     'En? Zat die er?': 'dino', 'Wat doe je dan?': ['dino', 'Eerst zelf kijken. Dat vinden ze belangrijk, dat je niet zomaar nee zegt.'] }],
    koffie: ['blij', 'Er zit thee in. Ik hou alleen van de beker. Dan denkt iedereen: die heeft het onder controle.', {
     'Heb je het onder controle?': 'controle', 'Slim. Dat ga ik ook doen.': 'slapen' }],
    rust: ['blij', 'Nee joh, juist fijn. Als ik nu stilval, word ik wakker in Duitsland.', {
     'Dan praat ik. Hoe slaap je overdag?': 'slapen', 'Vertel dan maar over je nacht.': 'nacht' }],
    dino: ['blij', 'Ik ben met een zaklamp onder dat bed gaan liggen. Op de grond, in uniform.',
      'En toen heb ik gezegd dat het een planteneter was. Dat vond hij goed.', {
     'Dat is het beste antwoord dat er bestaat.': 'trots', 'Sliep hij daarna?': 'gras' }],
    gras: ['blij', 'Nee. Hij wilde gras voor hem. Dus toen heb ik om half vijf een krop sla uit de keuken geregeld.', {
     'Jij verdient een lintje.': 'trots', 'En wie eet die sla nu op?': 'eindsla' }],
    controle: ['verdrietig', 'Nee. Niemand, denk ik. Maar je doet het samen, en dan lijkt het erop.', {
     'Is er iemand die voor jou zorgt?': 'zorg', 'Je doet het vast beter dan je denkt.': 'trots' }],
    zorg: ['blij', 'Mijn buurman. Zeventig is hij. Hij zet mijn vuilnisbak buiten als ik nachten heb. Nooit iets over gezegd.', {
     'Zeg jij er eens iets over.': 'eindbuur', 'Bak iets voor hem.': 'eindbuur' }],
    slapen: ['neutraal', 'Met oordoppen, een slaapmasker en een briefje op de deur. Er staat: Bel niet aan, tenzij je taart hebt.', {
     'Werkt dat?': 'taart', 'Ik zou aanbellen met taart.': 'taart' }],
    taart: ['verbaasd', 'Vorige week belde er iemand aan. Met taart! Verkeerd adres. Ik was zo moe dat ik hem aannam.', {
     'Was er iemand jarig dan?': ['eindtaart', 'Ja. Alleen niet ik. En dat hoorde ik pas toen de taart op was.'],
      'Je hebt hem opgegeten.': ['eindtaart', 'De helft! … Nou ja. De eerste helft, en toen de tweede.'] }],
    trots: ['verdrietig', 'Ah. Dank je. Zeg dat nog eens als ik uitgeslapen ben, want nu ga ik er bijna van huilen.', {
     'Ga lekker slapen.': 'eindslaap', 'Huilen mag ook gewoon.': 'eindhuil' }],
    eindsla: ['blij', 'Ik. Er zit hier een krop sla in mijn tas. Dat is mijn ontbijt en mijn bewijs.',
      { weerzien: 'Die jongen van de dinosaurus is naar huis. Hij heeft de sla-eter bij ons achtergelaten. Voor de volgende.' }],
    eindbuur: ['blij', 'Ja. Dat doe ik vandaag. Eerst slapen en dan bel ik bij hem aan. Hij schrikt zich rot.',
      { weerzien: 'Ik heb mijn buurman bedankt. Hij werd rood en begon over zijn heg. Ik denk dat hij blij was.' }],
    eindtaart: ['verbaasd',
      'Een meneer van tachtig, twee deuren verder. Ik heb het goedgemaakt. Met een grotere taart. En een excuus in glazuur.',
      { weerzien: 'Die meneer van de taart en ik eten nu elke maand samen gebak. Per ongeluk vrienden geworden.' }],
    eindslaap: ['blij', 'Dat ga ik doen. Welterusten. Of nee, voor jou: goeiemorgen.',
      { weerzien: 'Ik heb nu wél geslapen! Kijk, dit is mijn echte gezicht.' }],
    eindhuil: ['verdrietig',
      '… Zo. Drie tranen, dat is ook meteen genoeg. Er was er vannacht ook een met wie het minder ging. Dat hou ik meestal voor me.',
      { weerzien:
        'Jij stond bij me toen ik even moest huilen. Dank je dat je niks probeerde op te lossen. Dat kind is weer thuis, trouwens.' }],
  }),

  gesprek('taart-reunie',
    { over: 'ontmoeting', titel: 'Oma met een taart', leeftijd: ['oud'], aard: ['vriendelijk', 'uitbundig', 'grappig'] }, {
    begin: ['blij', 'Kind, kun jij even kijken of hij recht staat? De taart. In deze doos. Ik durf niet.', {
     'Laat maar zien.': 'kijk', 'Waar is die taart voor?': 'waarvoor', 'Ik durf ook niet.': 'samen' }],
    samen: ['blij', 'Dan doen we het samen. Op drie. Een. Twee. Nee, wacht. Eerst zeggen: het wordt niks.', {
     'Het wordt niks. Drie!': 'kijk', 'Voor wie is hij eigenlijk?': 'waarvoor' }],
    kijk: ['verbaasd', 'O! De roosjes zijn naar links gegleden. Alle roosjes. Ze staan nu allemaal op nummer vijftig.', {
     'Nummer vijftig?': 'waarvoor', 'Het lijkt expres. Als een tuin.': 'tuin' }],
    waarvoor: ['blij', 'Een reünie. Vijftig jaar geleden zaten we met zijn vieren op een kamer. Vier meisjes, één kookplaat.',
      'We hebben elkaar al twaalf jaar niet gezien.', {
     'Waarom zo lang niet?': 'ruzie', 'Waar kijk je het meest naar uit?': 'truus', 'Zijn jullie nog wel alle vier?': 'drie' }],
    ruzie: ['verdrietig', 'Ach. Een ruzie over een begrafenis en een ruzie over een kast. En toen was iedereen te trots om te bellen.', {
     'En wie belde er toch?': 'bellen', 'Welke van de twee was erger?': 'kast' }],
    truus: ['blij', 'Of Ria nog zo lacht. Als Ria lachte, kwamen de buren klagen. Eén keer kwam de brandweer.', {
     'Voor een lach?': 'brandweer',
      'En hoe lach jij?': ['brandweer',
        'Ik? Zonder geluid. Ik schud alleen, en dan loopt mijn neus. Maar Ria, die hoorde je tot op straat.'] }],
    drie: ['verdrietig', 'Drie. Joke is er niet meer. Dit was haar recept. Er moet eigenlijk een scheut rum in, zei ze altijd.', {
     'Heb je dat gedaan?': 'rum', 'Dan is ze er toch een beetje bij.': 'rum' }],
    kast: ['boos', 'De kast. Bij een begrafenis zegt iedereen sorry. Bij een kast blijft iemand gewoon met die kast zitten.', {
     'En wie heeft die kast nu?': 'eindkast',
      'Neem je hem mee, vandaag?': ['eindkast', 'In de trein? Kind, het is eikenhout. Mijn kleinzoon rijdt.'] }],
    bellen: ['blij', 'Ik. Ik dacht: ik ben zesenzeventig, waar wacht ik op? Drie keer overgaan en ze zei: Hè hè.', {
     'Hè hè. Dat is alles?': 'eindbel', 'Moest je huilen?': 'eindtrots' }],
    brandweer: ['blij', 'De benedenbuurman dacht dat het een alarm was! Zes mannen op de trap en wij in nachtpon.',
      'Een van die zes is later nog met Ria getrouwd.', {
     'Nee!': ['eindlach', 'Ja! In een geleende trouwjurk, en met een sirene.'], 'Dan komt hij vandaag ook?': 'eindlach' }],
    rum: ['blij', 'Een scheut? Kind, ruik eens aan die doos. Van een klein stukje word je al vriendelijk.', {
     'Ik ruik het vanaf hier.': 'eindrum', 'Dan zijn die roosjes gewoon dronken.': ['eindrum', 'Dan hebben ze een mooie reis gehad.'] }],
    tuin: ['blij', 'Een tuin! Dat ga ik zeggen. Het is een tuin, dames, en het heeft gewaaid.', {
     'Wie zijn die dames?': 'waarvoor', 'Niemand die er iets van durft te zeggen.': 'eindtuin' }],
    eindkast: ['blij', 'Ík. En hij is foeilelijk. Ik geef hem vandaag terug, met een strik eromheen. Mijn kleinzoon rijdt hem erachteraan.',
      { weerzien: 'Niemand wilde die kast. Hij staat nu bij mijn kleinzoon. Die heeft er een aquarium in gezet.' }],
    eindbel: ['blij', 'Later pas, bij het afwassen. Je moet altijd bellen, hoor. Ook als je gelijk hebt. Juist dan.',
      { weerzien: 'Heb jij al iemand gebeld? Ik zei het toch: juist als je gelijk hebt.' }],
    eindlach: ['blij', 'Hij rijdt! In een gewone auto, helaas. Ik had op die ladder gehoopt.',
      { weerzien: 'Ria lacht nog precies zo! In het restaurant ging iedereen kijken waar de brand was.' }],
    eindrum: ['blij', 'Precies! Op Joke. Nou, ik hou hem recht en jij duimt.',
      { weerzien: 'De taart is op. We hebben er alle drie een beetje van gezongen.' }],
    eindtuin: ['blij', 'Zo is het. Wie wat zegt, krijgt het stuk zonder roosje.',
      { weerzien: 'Ze vonden de tuin prachtig. Niemand geloofde dat het expres was.' }],
    eindtrots: ['verdrietig',
      'Ja. Om die twaalf jaar. Je denkt dat je gelijk bewaart, maar je bewaart alleen stilte. Bel jij maar gauw iemand.',
      { weerzien: 'We zijn nu elke eerste zaterdag samen, wij drieën. En Joke haar stoel zetten we er gewoon bij.' }],
  }),

  gesprek('eerste-date',
    { over: 'ontmoeting', titel: 'Op weg naar een eerste date', leeftijd: ['jong',
      'volwassen'], aard: ['verlegen', 'grappig', 'vriendelijk'] }, {
    begin: ['verbaasd', 'Sorry, rare vraag. Zit er iets tussen mijn tanden? Eerlijk zeggen.', {
     'Nee, helemaal schoon.': 'schoon', 'Heb je een belangrijke afspraak?': 'date', 'Eh, peterselie?': 'peterselie' }],
    peterselie: ['verbaasd', 'Ik heb geen peterselie gegeten! Waar komt die dan vandaan?', {
     'Grapje. Er zit niks.': 'schoon', 'Je bent wel erg gespannen.': 'date' }],
    schoon: ['blij', 'Oké. Goed. Ik heb drie keer gepoetst en daarna uit zenuwen een broodje gegeten.', {
     'Waarvoor moet je zo netjes zijn?': 'date', 'Date?': 'date' }],
    date: ['blij', 'Een eerste date. We hebben alleen nog maar berichten gestuurd. Zes weken. Vooral over soep.', {
     'Zes weken over soep?': 'soep', 'Waar ben je het bangst voor?': 'stilte', 'Wat gaan jullie doen?': 'plan' }],
    soep: ['blij', 'Het begon met de vraag of een gehaktbal in de soep moet drijven of zinken. En dat werd steeds persoonlijker.', {
     'Drijven, natuurlijk.': 'stilte', 'Zinken. Dan heb je iets om naar uit te kijken.': 'zinken' }],
    zinken: ['verbaasd', 'Dat is letterlijk wat ze antwoordde. Letterlijk. Daarom zit ik nu hier met schone tanden.', {
     'Dan zit het wel goed, denk ik.': 'eindsoep', 'Ik ben het niet, hoor.': 'eindniet' }],
    stilte: ['verdrietig', 'Stilte. Dat ik niks weet te zeggen en dan over mijn printer begin. Dat doe ik namelijk. Bij stilte.', {
     'Wat is er met je printer?': 'printer', 'Stilte kan ook fijn zijn.': 'fijn' }],
    printer: ['boos', 'Hij print alleen als niemand kijkt. Ik druk op de knop, ga koffie zetten, en dan hoor ik hem.', {
     'Dat is best een goed verhaal.': 'eindprinter', 'Begin nooit over je printer.': 'eindgeen' }],
    fijn: ['neutraal', 'Met mijn opa was dat zo. Uren vissen, geen woord. Bij hem voelde stilte als een deken.', {
     'Vertel dat aan je date.': 'eindopa', 'Misschien voelt het straks weer zo.': ['eindopa', 'Zou mooi zijn. Zonder hengels dan.'] }],
    plan: ['neutraal', 'Wandelen. Dan hoef je elkaar niet de hele tijd aan te kijken. En er lopen honden. Honden zijn gespreksstof.', {
     'En als er geen honden zijn?': 'stilte', 'Neem anders een eigen hond mee.': 'hond' }],
    hond: ['blij', 'Mijn buurvrouw heeft een teckel. Ik heb het gevraagd. Ze zei: Hij heeft al plannen.', {
     'Die teckel heeft het drukker dan ik.': ['eindhond', 'Ja. En hij hoeft er niet eens zijn tanden voor te poetsen.'],
      'Dan moet je het zelf doen.': 'eindhond' }],
    eindsoep: ['blij', 'Oké. Ik ga gewoon. En als het niks is, dan eten we soep. En als het wel iets is ook.',
      { weerzien: 'O, hoi! Ze bestelde soep. Met een bal. Hij zonk. We keken er allebei naar.' }],
    eindprinter: ['blij', 'Vind je? Dan is dat mijn noodplan. Printer op het tweede uur.',
      { weerzien: 'Ik begon al na vier minuten over de printer. Zij heeft er ook zo een!' }],
    eindgeen: ['verdrietig', 'Nooit. Oké. Ik schrijf het op mijn hand. Geen printer.',
      { weerzien: 'Ze zag mijn hand. Ze vroeg: Wat betekent geen printer? Toen moest ik alles uitleggen.' }],
    eindopa: ['blij', 'Ja. Dat is wie ik ben, eigenlijk. Dank je. Jij bent goed in vreemden.',
      { weerzien: 'Ik heb over mijn opa verteld. Zij was toen even stil. Een goede stilte, met een deken.' }],
    eindhond: ['blij', 'Het moet zonder teckel. Prima. Veel mensen hebben het zonder teckel gered.',
      { weerzien: 'Er was geen hond te zien, het hele park niet. We hebben er zelf maar een nagedaan.' }],
    eindniet: ['blij', 'Jammer! Of nee. Gelukkig. Dan heb ik vast geoefend met iemand die niets van me hoeft. En ik leef nog.',
      { weerzien: 'Weet je nog, de generale? De echte ging bijna net zo goed. Zij stelde alleen meer vragen over soep.' }],
  }),

  gesprek('na-de-date', { over: 'ontmoeting', titel: 'Hoe het verder ging na de date', als: { na: 'eerste-date' } }, {
    begin: ['blij', 'We hebben elkaar daarna nog drie keer gezien. Maar nu heb ik een nieuw probleem.', {
     'Wat voor probleem?': 'ouders', 'Drie keer! Wat deden jullie?': 'drie' }],
    drie: ['blij', 'Een keer markt, een keer museum, een keer drie uur in een wasserette omdat haar machine kapot was.', {
     'De wasserette klinkt als de beste.': 'was', 'En het probleem?': 'ouders' }],
    was: ['blij', 'Was hij ook. Er bleef één sok over. Niet van haar, niet van mij. Die hangt nu bij mij aan de muur.', {
     'Je hebt een vreemde sok ingelijst?': 'eindsok', 'En wat is dan het probleem?': 'ouders' }],
    ouders: ['verdrietig', 'Ik ben uitgenodigd bij haar ouders. Voor soep. Haar vader maakt hem zelf en vraagt daarna wat je proeft.', {
     'Zeg gewoon dat het lekker is.': 'lekker', 'Oefenen. Proef alles deze week met je ogen dicht.': 'oefen' }],
    lekker: ['neutraal', 'Dat zei haar vorige vriend ook. Daar hebben ze het nog steeds over. Lekker, zei hij. Lékker.', {
     'Wees eerlijk als je het niet weet.': 'eerlijk', 'Zeg selderij. Er zit altijd selderij in.': 'eindselderij' }],
    oefen: ['blij', 'Gisteren geblinddoekt aan het kruidenrek. Ik heb kaneel in mijn oog. Maar ik herken nu tijm.', {
     'Tijm is een goed begin.': 'eindselderij', 'Misschien moet je gewoon jezelf zijn.': 'eerlijk' }],
    eerlijk: ['neutraal', 'Dus: Meneer, ik proef vooral dat u er lang mee bezig bent geweest?', {
     'Dat is perfect. Niet meer aan komen.': 'eindzin',
      'Laat dat meneer weg.': ['eindzin', 'Zonder meneer. Dan klinkt het minder als een brief van de gemeente.'] }],
    eindsok: ['blij', 'Het is het begin van iets. Dat hangen mensen op. Sommigen een foto, ik een sok.',
      { weerzien: 'De eigenaar van de sok is nog steeds niet gevonden. Wij zijn wel nog samen.' }],
    eindselderij: ['blij', 'Ik schrijf het op mijn andere hand. Ik heb binnenkort meer handen nodig.',
      { weerzien: 'Het was pastinaak. Maar haar vader vond selderij een nette fout.' }],
    eindzin: ['blij', 'Ik ga hem oefenen in de spiegel. Als het goed gaat, eet jij een keer mee.',
      { weerzien: 'Haar vader heeft me de juslepel laten vasthouden. Dat schijnt heel wat te zijn.' }],
  }),

  gesprek('laatste-werkdag',
    { over: 'werk', titel: 'Voor het laatst naar kantoor', leeftijd: ['oud',
      'volwassen'], aard: ['nuchter', 'dromerig', 'vriendelijk'], als: { uur: [6, 11], weekend: false } }, {
    begin: ['neutraal/kijken', 'Eenenveertig jaar heb ik dit stuk gereden. En vandaag voor het laatst.', {
     'Gefeliciteerd! Of niet?': 'gevoel', 'Eenenveertig jaar? Wat deed je?': 'baan', 'Wat ga je morgen doen?': 'morgen' }],
    gevoel: ['verdrietig', 'Dat zegt iedereen. Gefeliciteerd. En dan kijken ze naar je alsof je uit het ziekenhuis komt.', {
     'Hoe voelt het echt?': 'echt', 'Sorry. Fijne laatste dag dan?': 'dag' }],
    baan: ['neutraal', 'Ik maakte formulieren. Echt. Als jij ooit een vakje te klein vond voor je achternaam, dan was ik dat.', {
     'Dat was jij! Dat vakje is altijd te klein.': 'vakje', 'Ben je er trots op?': 'trots' }],
    morgen: ['verbaasd', 'Dat is het gekke. Morgen is er niks. Ik heb in mijn agenda gekeken en daar stond: niks.', {
     'Dat klinkt heerlijk.': 'heerlijk', 'Dan moet je er iets in zetten.': 'agenda' }],
    echt: ['verdrietig', 'Alsof je een boek uit hebt en iedereen al opstaat. Ik wil nog even blijven zitten met de kaft dicht.', {
     'Dan blijf je toch zitten.': 'eindzit', 'Wat was het mooiste hoofdstuk?': 'trots' }],
    dag: ['neutraal', 'Er komt taart. En een speech. Mijn chef is eenendertig, die gaat dingen over mij zeggen die hij heeft opgezocht.', {
     'Wat hoop je dat hij zegt?': 'trots', 'Zeg zelf ook iets.': 'speech' }],
    vakje: ['blij', 'Ik wéét het! Ik heb er acht jaar over vergaderd. Twee vakjes erbij, dat is alles wat ik vroeg.', {
     'En is het gelukt?': 'gelukt', 'Je naam is zelf zeker lang?': 'naam' }],
    gelukt: ['blij', 'In 2009. Twee vakjes. Niemand heeft het gemerkt. Dat is het mooiste wat een formulier kan overkomen.', {
     'Ik ga er voortaan op letten.': 'eindvakje', 'Namens alle lange namen: bedankt.': 'eindnaam' }],
    naam: ['neutraal', 'Ik heet Bos. Drie letters. Het was nooit voor mijzelf.', {
     'Dat maakt het nog mooier.': 'eindvakje', 'En kreeg je ze?': 'gelukt' }],
    trots: ['blij', 'Er belde ooit een vrouw. Ze kon niet goed lezen, maar mijn formulier had ze zelf ingevuld. Alleen. Voor het eerst.', {
     'Dat moet je vandaag vertellen.': 'speech', 'Daar doe je het voor.': 'eindtrots' }],
    heerlijk: ['neutraal', 'Tot een uur of tien wel, denk ik. Daarna heb ik de vaatwasser al uitgeruimd en gaat het beginnen.', {
     'Wat gaat er beginnen?': 'agenda', 'Dan zit je met de kaft dicht.': 'eindzit' }],
    agenda: ['neutraal', 'Mijn dochter zegt: vrijwilligerswerk. Mijn vrouw zegt: de schuur. Ik dacht zelf aan een trompet.', {
     'De trompet!': 'eindtrompet', 'De schuur, en daarna een trompet in de schuur.': 'eindschuur' }],
    speech: ['verbaasd', 'Ik? Ik heb in die eenenveertig jaar nog nooit iets gezegd zonder bijlage.', {
     'Dan is het vandaag tijd.': 'eindtrots',
      'Drie zinnen is genoeg.': ['eindtrots', 'Drie. Dat is te doen. Dat is een half formulier.'] }],
    eindzit: ['neutraal', 'Ja. Ik blijf even zitten. Fijn dat je dat niet raar vindt.',
      { weerzien: 'Ik ben met pensioen en ik zit nog steeds in de trein. Maar nu kijk ik naar buiten.' }],
    eindvakje: ['blij', 'Kijk, en nu wordt mijn laatste dag toch nog goed.',
      { weerzien: 'Ik kreeg een lijst met een formulier erin. Iedereen had getekend. De vakjes waren te klein.' }],
    eindtrots: ['blij', 'Goed. Ik ga dat vertellen. En dan snel taart, voordat iemand moet huilen. Ik dus.',
      { weerzien: 'Ik heb gesproken! Drie zinnen. Bij de tweede ging het mis, maar op een mooie manier.' }],
    eindtrompet: ['blij', 'Mijn buren weten nog van niks. Dat is misschien het leukste eraan.',
      { weerzien: 'De trompet is er. Ik kan één toon. De buren zeggen dat het de verkeerde is.' }],
    eindnaam: ['blij', 'Van iemand met een lange naam? Welke? Nee, zeg maar niet. Ik ga hem in gedachten voor je invullen. Hij past.',
      { weerzien: 'Ik zag laatst een formulier zonder genoeg vakjes. Ik heb een brief gestuurd. Pensioen is niks voor mij.' }],
    eindschuur: ['blij', 'Dan is het schoon én vals. Zo hou je een huwelijk veertig jaar in balans, denk ik.',
      { weerzien: 'De schuur is leeg. De trompet is binnen. Mijn vrouw zit nu in de schuur, daar is het stil.' }],
  }),
];
