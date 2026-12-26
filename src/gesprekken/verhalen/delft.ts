import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen in en over Delft. Wat hier over de stad staat, klopt. */
export default [
  gesprek('molen-op-tunnel',
    { over: 'delft', titel: 'De molen boven de tunnel', leeftijd: ['oud',
      'volwassen'], aard: ['nuchter', 'uitbundig', 'grappig'], als: { station: ['DT'] } }, {
    begin: ['blij', 'Wist je dat er vlak bij dit station een molen staat die ze een meter hebben opgetild? Met alles erop en eraan.', {
     'Een hele molen? Waarom?': 'waarom', 'Dat geloof ik niet.': 'geloof', 'Waaide het niet genoeg?': 'waait' }],
    geloof: ['neutraal', 'Molen De Roos. Zoek maar op. Ik heb het met eigen ogen gezien, en ik was mijn bril niet vergeten.', {
     'Waarom deden ze dat?': 'waarom', 'Hoe til je een molen op?': 'vijzel' }],
    waait: ['blij', 'Ha! Nee, hij moest aan de kant, maar een molen kan niet aan de kant. Dus ging hij omhoog.', {
     'Voor wat?': 'waarom', 'Hoe doe je zoiets?': 'vijzel' }],
    waarom: ['neutraal', 'De spoortunnel loopt er vlak onderlangs.',
      'Vroeger denderden de treinen hier over een viaduct, zo langs de slaapkamers. Dat is sinds 2015 weg.', {
     'Woonde jij aan dat viaduct?': 'viaduct', 'En die molen dan?': 'vijzel' }],
    vijzel: ['neutraal', 'Met vijzels. Heel langzaam. Er mocht geen barst in komen.',
      'De molenaar stond ernaast zoals je bij je kind op de eerste hulp staat.', {
     'En, nog barsten?': 'barst', 'Heb je er lang staan kijken?': 'kijken' }],
    viaduct: ['neutraal',
      'Dertig jaar. Elke trein, en de kopjes in de kast rinkelden. Je ging praten in stukjes. Tussen twee treinen door.', {
     'Wat deed je toen het stopte?': 'stil',
      'Werd je er gek van?': ['stil', 'Gek niet. Je werd er kort van. Korte zinnen, kort lontje.'] }],
    stil: ['verbaasd', 'De eerste nacht werd ik wakker. Van niks! Mijn man ook. Lagen we daar, om half een, te luisteren naar geen trein.',
      { 'Mis je hem?': 'eindstil', 'Dan kun je eindelijk een zin afmaken.': 'eindzin' }],
    kijken: ['blij',
      'Iedere dag een uur. Er stond een heel groepje mannen met de handen op de rug. Ik ben er de enige vrouw geworden. Erelid.', {
     "Wat deed zo'n club?": 'eindclub',
      'Handen ook op de rug?': ['eindclub', 'Op de rug, ja. Er was er één die ze in zijn zakken had, maar die kwam uit Rotterdam.'] }],
    barst: ['blij', 'Geen barst. Hij maalt nog gewoon. Je kunt er meel kopen, en als je brood mislukt, ligt het dus aan jou.', {
     'Ik ga erheen.': 'eindmeel', 'Dat risico neem ik.': ['eindmeel', 'Dat zei mijn man ook. Wij hebben toen drie weken pap gegeten.'] }],
    eindstil: ['neutraal', 'Soms. Dan zet ik een kopje tegen een ander kopje aan. Even maar.',
      { weerzien: 'Mijn kleinzoon heeft een oude treinopname gevonden. Kopjes in de kast en al. Ik sliep als een roos.' }],
    eindzin: ['blij', 'Precies, en toen bleek dat hij al die jaren niks te zeggen had. Grapje. Hij kan er wel om lachen.',
      { weerzien: 'Daar ben je! Weet je nog, dat viaduct? Ik praat nog steeds in korte stukken. Merk je?' }],
    eindclub: ['neutraal', 'Knikken. Soms zei iemand: zo. En dan ging je naar huis met het idee dat je had meegewerkt.',
      { weerzien: 'De club bestaat nog. We kijken nu naar een nieuwe riolering. Niet van hetzelfde niveau.' }],
    eindmeel: ['blij', 'Doe de groeten. Van die mevrouw die altijd in de weg stond, dan weten ze het wel.',
      { weerzien: 'En, ben je bij de molen geweest? Je hebt geen meel op je jas, dus ik denk van niet.' }],
  }),

  gesprek('blauwschilder',
    { over: 'delft', titel: 'Schilderen in Delfts blauw', leeftijd: ['volwassen', 'jong'], aard: ['dromerig', 'nuchter', 'verlegen'] }, {
    begin: ['neutraal', 'Sorry van mijn vingers. Het is geen inkt. Het is Delfts blauw, en het is nog niet eens blauw.', {
     'Het is zwart?': 'zwart', 'Schilder je borden?': 'borden', 'Gaat dat er nog af?': 'vingers' }],
    vingers: ['blij', 'Zondagavond meestal. En maandag begint het weer. Mijn nagels hebben al een jaar geen weekend gehad.', {
     'Waarom is het zwart?': 'zwart', 'Wat schilder je dan?': 'borden' }],
    zwart: ['neutraal',
      'De verf is grijszwart als je schildert. Pas in de oven wordt het blauw. Je werkt dus de hele dag aan iets wat je niet kunt zien.', {
     'Dat vergt vertrouwen.': 'vertrouwen', 'Gaat dat vaak fout?': 'fout' }],
    borden: ['neutraal', 'Borden, tegels, vazen. Vandaag een schip. Je zet een lijn en die lijn zit.',
      'Gummen bestaat niet, het trekt meteen in de witte laag.', {
     'Nooit iets kunnen verbeteren?': 'fout', 'Schilder je liever iets anders dan schepen?': 'liever' }],
    vertrouwen: ['blij', 'Ja, en het is een oven met een eigen mening. Je doet er een kalme zee in, en er komt weleens storm uit.', {
     'Dan is het toch juist mooi?': 'fout', 'Wat was je mooiste storm?': 'liever' }],
    fout: ['neutraal',
      'Mijn eerste molen had vijf wieken. Ik zag het pas toen hij eruit kwam. Mijn baas zei niks. Hij zette hem in de kast.', {
     'In welke kast?': 'kast',
      'Vijf wieken. Dan maalt hij wel sneller.': ['kast',
        'Dat zei ik ook! Hij vond het niet grappig. Pas in de auto, toen hoorde ik hem lachen.'] }],
    kast: ['blij',
      'De kast met fouten van iedereen. Een koe met de poten aan één kant. Een bruidspaar met de verkeerde naam. Daar gaan we lunchen.', {
     'Die kast wil ik zien.': 'eindkast', 'Heeft je baas er ook iets in staan?': 'eindbaas' }],
    liever: ['neutraal',
      'Op zaterdag doe ik tegels voor mezelf. Geen molens. Ik schilder dan wat ik die week zag. Een plastic tasje in een boom.', {
     'In Delfts blauw? Geweldig.': 'eindtasje', 'Wat wordt het deze week?': 'eindmij' }],
    eindkast: ['blij', 'Die is niet voor bezoekers. Maar ik zal zeggen dat hij een bewonderaar heeft.',
      { weerzien: 'Er is een nieuwe in de kast: een vis met een oor. Niet van mij. Dat wil ik even gezegd hebben.' }],
    eindbaas: ['blij', 'Eén vaas. Helemaal achterin, gedraaid naar de muur. We weten het allemaal, en niemand zegt er iets over.',
      { weerzien: 'De vaas van mijn baas stond gisteren ineens met de goede kant naar voren. Het is een heel lelijke zwaan.' }],
    eindtasje: ['neutraal', 'Over driehonderd jaar denken ze dat wij die dingen vereerden. En misschien klopt dat dan ook wel.',
      { weerzien: 'Het tasje is verkocht! Aan iemand die dacht dat het een kwal was. Ik heb het zo gelaten.' }],
    eindmij: ['neutraal', 'Dit misschien. Twee mensen die staan te praten. Ik doe je wel een andere jas aan.',
      { weerzien: 'Ik heb onze tegel gebakken. Je bent heel mooi blauw geworden. Alleen je neus is uitgelopen.' }],
  }),

  gesprek('gids-verdwaald',
    { over: 'delft', titel: 'Een gids zonder groep', leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['uitbundig', 'grappig', 'vriendelijk'], als: { station: ['DT'], uur: [9, 18] } }, {
    begin: ['verbaasd', 'Heb jij toevallig achttien mensen gezien met een sticker op hun jas? Nee? Echt niet één?', {
     'Ben je ze kwijt?': 'kwijt', 'Hoe raak je achttien mensen kwijt?': 'hoe', 'Eentje misschien.': 'eentje' }],
    eentje: ['blij', 'Die eentje is Ruben. Ruben raakt altijd kwijt. Hij is wel altijd het blijst van allemaal.', {
     'En de andere zeventien?': 'hoe', 'Laat Ruben gewoon.': 'eindruben' }],
    kwijt: ['neutraal', 'Ik ben stadsgids, vandaag voor het eerst alleen. Dus ik loop voorop, ik praat, ik praat, ik draai me om. Niemand.',
      { 'Waar stond je toen?': 'hoe', 'Hoelang praatte je al tegen niemand?': 'niemand' }],
    niemand: ['blij', 'Een minuut of vier. Er stond wel een meneer met een hondje. Hij heeft een vraag gesteld, een goede ook.', {
     'Wat vroeg hij?': 'scheef', 'Dan heb je nu een groep van één.': 'eindhond' }],
    hoe: ['neutraal',
      'Bij de Oude Kerk. Die toren staat bijna twee meter uit het lood. Iedereen gaat dan een foto maken alsof hij hem tegenhoudt.', {
     'En waarom staat hij scheef?': 'scheef', 'Dan staan ze daar nog.': 'daar' }],
    scheef: ['neutraal', 'Er is een gracht voor gedempt. Zachte grond.',
      'Al tijdens het bouwen zakte hij en toen hebben ze hem er verder maar recht op gezet. Kijk maar, hij knikt.', {
     'Een toren met een knik. Prachtig.': 'daar', 'Weet je ook iets over de andere kerk?': 'nieuwe' }],
    nieuwe: ['neutraal',
      "Daar ligt Willem van Oranje. En hij heeft een hondje aan zijn voeten, op het graf. Dat hondje krijgt meer foto's dan hij.", {
     'Vertel dat straks aan je groep.': 'daar', 'Logisch. Het is een hondje.': 'eindhond' }],
    daar: ['verbaasd', 'Wacht. Er zit een ijssalon in de buurt. En het zonnetje kwam erdoor. O, ik weet precies waar ze zitten.', {
     'Ga maar gauw.': 'eindijs', 'En nu doen alsof het zo hoorde.': 'eindplan' }],
    eindruben: ['blij', 'Dat is bijna een levensles. Ik schrijf hem op: laat Ruben gewoon.',
      { weerzien: 'Ruben is terecht. Hij was bij iemand thuis. Hij had er thee gekregen en een deurbel gerepareerd.' }],
    eindhond: ['blij', 'Ja, het hondje wint altijd. Ik ga ze zoeken. Als je stickers ziet: wijs ze naar mij.',
      { weerzien: 'Ik begin mijn rondleiding tegenwoordig bij het hondje op het graf. Niemand loopt meer weg.' }],
    eindijs: ['blij', 'En dan neem ik er zelf ook een. Een gids moet haar groep begrijpen.',
      { weerzien: "Ze zaten er, alle achttien. Ze hadden voor mij citroen besteld. Ik heb nog nooit zo'n fooi gehad." }],
    eindplan: ['blij', 'Dames en heren, en dan nu het onderdeel ijs! Ja. Zo doe ik het. Jij bent een natuurtalent.',
      { weerzien: 'Het onderdeel ijs zit nu vast in de rondleiding. Mijn baas denkt dat het geschiedenis is.' }],
  }),

  gesprek('vermeer-zoeker',
    { over: 'delft', titel: 'Zoeken naar een plek van Vermeer', leeftijd: ['volwassen',
      'oud', 'jong'], aard: ['dromerig', 'vriendelijk', 'verlegen'] }, {
    begin: ['neutraal/kijken', 'Ik ben op zoek naar een lichtvlek. Geel, op een dak, in Delft. Wel van ongeveer 1660.', {
     'Bedoel je een schilderij?': 'schilderij', 'Dan ben je wat laat.': 'laat', 'Waarom zoek je die?': 'waarom' }],
    laat: ['blij', 'Ruim driehonderdzestig jaar. Mijn vrouw zegt dat ik altijd al wat traag van start ga.', {
     'Zit die vlek op een schilderij?': 'schilderij', 'Is zij ook mee?': 'waarom' }],
    schilderij: ['neutraal',
      'Gezicht op Delft, van Vermeer. Hij hangt in Den Haag, in het Mauritshuis. Ik ga nu staan waar hij stond, aan het water.', {
     'Bestaat die plek nog?': 'plek', 'Wat hoop je te zien?': 'licht' }],
    waarom: ['neutraal',
      'Mijn vrouw had er een poster van boven haar bed in het ziekenhuis. Zij keek naar dat stukje geel en ik keek naar haar.', {
     'Is ze beter geworden?': 'beter', 'En nu ga jij kijken.': 'plek' }],
    beter: ['blij',
      'Ja. Ze is thuis, ze moppert op de tuin. Ze mag nog niet zo ver lopen. Dus ik ga vast vooruit en ik bel haar vanaf daar.', {
     'Laat haar het licht horen.': ['eindbel', 'Horen? Hoe klinkt licht dan? … Nou ja, zij zou het wel weten.'],
      'Wat ga je haar zeggen?': 'eindbel' }],
    plek: ['neutraal',
      'De kade is er nog, aan de zuidkant van de stad. De poorten zijn weg, het water ligt anders. Maar de torens kloppen. Eén vooral.', {
     'En het licht?': 'licht', 'Hoe lang ga je er staan?': 'lang' }],
    licht: ['blij', 'Voor in het beeld is het schaduw, een grote wolk. En verderop breekt de zon door.',
      'Dat gebeurt hier dus gewoon nog steeds, elke week.', {
     'Dan moet je op de goede wolk wachten.': 'lang', 'Nu ga ik er ook op letten.': 'eindlet' }],
    lang: ['neutraal', 'Tot het klopt. Ik heb een krukje, twee krentenbollen en een vrije middag.', {
     'Eén krentenbol te veel.': 'eindkrent', 'Ik hoop op een gat in de wolken.': 'eindwolk' }],
    eindbel: ['neutraal', 'Ik zeg niks. Ik hou de telefoon omhoog en zeg: kijk. En dan zegt zij dat ik mijn duim ervoor heb.',
      { weerzien: 'Ik had inderdaad mijn duim ervoor. Ze heeft zo hard gelachen dat de verpleegster kwam kijken. Bij wijze van spreken.' }],
    eindlet: ['blij', 'Doe dat. Je ziet het vanzelf. Het duurt een halve minuut, en daarna is het weer gewoon een dak.',
      { weerzien: 'Heb je al een geel dak gezien? Meld het me, ik hou een lijstje bij.' }],
    eindkrent: ['blij', 'Nee hoor. Er komt altijd wel iemand naast me staan die vraagt wat ik zoek.',
      { weerzien: 'Die tweede krentenbol ging naar een meisje met een skateboard. Zij zag de lichtvlek eerder dan ik.' }],
    eindwolk: ['blij', 'Dank je. Dat is het aardigste weerbericht dat ik vandaag gehoord heb.',
      { weerzien: 'Vier uur gestaan, en toen brak het open. Precies daar. Ik heb gezwaaid naar niemand.' }],
  }),

  gesprek('laantje',
    { over: 'delft', titel: 'De boer die de trein liet buigen', leeftijd: ['oud', 'volwassen'], aard: ['grappig', 'nuchter', 'kortaf'] }, {
    begin: ['blij', 'Mijn held is een man die geen nee zei, maar gewoon een heel hoog bedrag.', {
     'Wie was dat?': 'gaag', 'Dat is ook nee.': 'nee', 'Heeft hij het gekregen?': 'gaag' }],
    nee: ['blij', 'Juist! Maar dan beleefd. Daar gaat het hele verhaal over.', {
     'Vertel op.': 'gaag', 'Ik ben slecht in nee zeggen.': 'zelf' }],
    gaag: ['neutraal',
      'Van der Gaag, bij Delft, rond 1845. Ze legden de spoorlijn naar Rotterdam aan en die moest precies over zijn laantje.', {
     'En hij wilde niet?': 'laantje',
      'Een laantje, meer niet?': ['laantje', 'Meer niet. Wat zand en twee sloten. Maar het was zijn zand.'] }],
    laantje: ['blij',
      'Hij vroeg er zo veel voor dat de spoorwegmaatschappij dacht: weet je wat, wij gaan er wel omheen. Met een hele trein.', {
     'Dat meen je niet.': 'bocht', 'En reden ze er echt omheen?': 'bocht' }],
    bocht: ['neutraal', 'Een tijdelijke bocht, in 1847. Heel strak, je moest er stapvoets doorheen.',
      'Vlak voor de opening. En niet lang daarna kwam het alsnog goed.', {
     'Wat leer jij daarvan?': 'zelf', 'Wie heeft er dan gewonnen?': 'winnaar' }],
    winnaar: ['neutraal', 'De bocht, vind ik. Een mens die op zijn laantje blijft staan, en een ander die zegt: dan rijden wij om.',
      'Niemand dood, iedereen boos.', { 'Zo zou je alles moeten oplossen.': 'eindoplos', "Heb jij ook zo'n laantje?": 'zelf' }],
    zelf: ['neutraal', 'Ik heb een zwager. Die wil al jaren mijn schuur gebruiken voor zijn boot. En ik zeg elke keer: misschien.', {
     'Misschien is geen laantje.': 'bod', 'Zeg gewoon nee.': ['bod', 'Nee is zo kort. Daar kun je niet aan verdienen.'] }],
    bod: ['verbaasd', 'Ik kan natuurlijk een bedrag noemen. Een absurd bedrag. Een Van der Gaag-bedrag.', {
     'Doen. En hou je gezicht strak.': 'eindbod', 'En als hij ja zegt?': 'eindja' }],
    eindoplos: ['neutraal', 'Schrijf dat maar op een tegel. Dan rij ik er wel omheen.',
      { weerzien: 'Mijn zwager is om mijn schuur heen gegaan. Letterlijk. Die boot staat nu ernaast.' }],
    eindbod: ['blij', 'Ik oefen al. Zeventienduizend euro. Per boot. … Nee, ik moest lachen. Nog een keer.',
      { weerzien: 'Mijn gezicht hield het vier tellen. Hij heeft het bedrag gewoon gehalveerd, de schurk.' }],
    eindja: ['blij', 'Dan heb ik een boot in mijn schuur en geld voor een grotere schuur. Ik zie het probleem niet.',
      { weerzien: 'Hij zei ja! Ik heb nu een boot in huis en ik weet niet hoe ik me moet voelen.' }],
  }),
];
