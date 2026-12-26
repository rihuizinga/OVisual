import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen in en rond Delft. Over de stad zelf beweren ze niets. */
export default [
  gesprek('molen-omhoog',
    { over: 'steden', titel: 'De molen die omhoogging', leeftijd: ['oud', 'volwassen'], aard: ['nuchter', 'uitbundig', 'grappig'] }, {
    begin: ['blij', 'Heb jij weleens een molen omhoog zien gaan? Een hele, een meter de lucht in, met alles erop en eraan? Ik wel.', {
     'Een hele molen? Waarom?': 'waarom', 'Dat geloof ik niet.': 'geloof', 'Waaide het niet genoeg?': 'waait' }],
    geloof: ['neutraal', 'Mijn man ook niet, en hij stond ernaast. Ik had mijn bril op. Hij had de zijne in zijn hand.', {
     'Waarom deden ze dat?': 'waarom', 'Hoe til je een molen op?': 'vijzel' }],
    waait: ['blij', 'Ha! Nee, hij moest aan de kant, maar een molen kan niet aan de kant. Dus ging hij omhoog.', {
     'Voor wat?': 'waarom', 'Hoe doe je zoiets?': 'vijzel' }],
    waarom: ['neutraal',
      'Er kwam bij ons een tunnel onderdoor, voor de trein. Tot die tijd denderde hij boven de grond, zo langs de slaapkamers.', {
     'Woonde jij zo dicht op dat spoor?': 'viaduct', 'En die molen dan?': 'vijzel' }],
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
    barst: ['blij', 'Geen barst. Hij draait weer alsof er niks is gebeurd. Ik heb er een zak meel gekocht, uit beleefdheid. Ik bak nooit.',
      { 'Dan moet je nu wel.': 'eindmeel', 'Geef mij die zak maar.': 'eindmeel2' }],
    eindstil: ['neutraal', 'Soms. Dan zet ik een kopje tegen een ander kopje aan. Even maar.',
      { weerzien: 'Mijn kleinzoon heeft een oude treinopname gevonden. Kopjes in de kast en al. Ik sliep als een roos.' }],
    eindzin: ['blij', 'Precies, en toen bleek dat hij al die jaren niks te zeggen had. Grapje. Hij kan er wel om lachen.',
      { weerzien: 'Daar ben je! Weet je nog, van die trein langs het raam? Ik praat nog steeds in korte stukken. Merk je?' }],
    eindclub: ['neutraal', 'Knikken. Soms zei iemand: zo. En dan ging je naar huis met het idee dat je had meegewerkt.',
      { weerzien: 'De club bestaat nog. We kijken nu naar een nieuwe riolering. Niet van hetzelfde niveau.' }],
    eindmeel: ['blij', 'Dat zegt mijn man ook. Die zak staat op het aanrecht en hij kijkt naar me. De zak, bedoel ik.',
      { weerzien: 'Ik heb gebakken, van dat meel! Het werd een soort dakpan. Maar wel een dakpan met karakter.' }],
    eindmeel2: ['blij', 'Moedig. Dan geef ik je mijn recept, uit mijn hoofd. Half om half, en langer kneden dan je zin in hebt.',
      { weerzien: 'En? Is het brood gerezen? Zeg eerlijk. Bij ons was het de derde keer pas raak.' }],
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
     'In welke kast?': 'kast', 'Vijf wieken. Dan maalt hij wel sneller.': 'wiek' }],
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
    wiek: ['blij',
      'Dat zei ik ook! Hij vond het niet grappig. Maar in de auto hoorde ik hem ineens lachen. In zijn eentje, met het raam dicht.', {
     'Heb je hem betrapt?': 'auto', 'En waar is dat bord nu?': 'kast' }],
    auto: ['blij',
      'Ik heb gezwaaid. Hij zette de ruitenwissers aan, van schrik. Het was kurkdroog. Sindsdien vraagt hij bij elke molen: hoeveel?', {
     'En wat zeg je dan?': 'eindvijf', 'Heeft hij zelf nooit een fout gemaakt?': 'kast' }],
    eindvijf: ['blij', 'Vier. En dan zegt hij: jammer. Heel zacht. Volgens mij wil hij er stiekem nog een.',
      { weerzien:
        'Ik heb er een met vijf wieken gemaakt, voor zijn verjaardag. Hij telde ze twee keer. Toen moest hij even naar de auto.' }],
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
    hoe: ['neutraal', 'Bij een oude toren. Ik vind dat hij scheef staat. Dus iedereen gaat dan een foto maken alsof hij hem tegenhoudt.', {
     'En waarom staat hij scheef?': 'scheef', 'Dan staan ze daar nog.': 'daar' }],
    scheef: ['neutraal',
      'Zachte grond, zei ik. Dat zeg je hier van alles wat scheef is: torens, schuttingen, mijn oom. Niemand vraagt ooit door.', {
     'Jij staat zelf ook wat scheef.': ['daar', 'Van dat bordje omhooghouden, de hele ochtend. O, dat bordje. Daar zit een pijl op.'],
      'Wat vertel je nog meer?': 'nieuwe' }],
    nieuwe: ['neutraal',
      "Over een oud grafbeeld met een hondje aan de voeten. Ik ken alle jaartallen, maar dat hondje krijgt de meeste foto's.", {
     'Vertel dat straks aan je groep.': 'daar', 'Logisch. Het is een hondje.': 'eindhond' }],
    daar: ['verbaasd', 'Wacht. Er zit een ijssalon in de buurt. En het zonnetje kwam erdoor. O, ik weet precies waar ze zitten.', {
     'Ga maar gauw.': 'eindijs', 'En nu doen alsof het zo hoorde.': 'eindplan' }],
    eindruben: ['blij', 'Dat is bijna een levensles. Ik schrijf hem op: laat Ruben gewoon.',
      { weerzien: 'Ruben is terecht. Hij was bij iemand thuis. Hij had er thee gekregen en een deurbel gerepareerd.' }],
    eindhond: ['blij', 'Ja, het hondje wint altijd. Ik ga ze zoeken. Als je stickers ziet: wijs ze naar mij.',
      { weerzien: 'Ik begin mijn rondleiding tegenwoordig bij het stenen hondje. Niemand loopt meer weg.' }],
    eindijs: ['blij', 'En dan neem ik er zelf ook een. Een gids moet haar groep begrijpen.',
      { weerzien: "Ze zaten er, alle achttien. Ze hadden voor mij citroen besteld. Ik heb nog nooit zo'n fooi gehad." }],
    eindplan: ['blij', 'Dames en heren, en dan nu het onderdeel ijs! Ja. Zo doe ik het. Jij bent een natuurtalent.',
      { weerzien: 'Het onderdeel ijs zit nu vast in de rondleiding. Mijn baas denkt dat het geschiedenis is.' }],
  }),

  gesprek('gele-lichtvlek',
    { over: 'delft', titel: 'Zoeken naar een gele lichtvlek', leeftijd: ['volwassen',
      'oud', 'jong'], aard: ['dromerig', 'vriendelijk', 'verlegen'] }, {
    begin: ['neutraal/kijken', 'Ik ben op zoek naar een lichtvlek. Geel, op een dak. Van een schilderij, dus hij is wel al een tijdje weg.',
      { 'Van welk schilderij?': 'schilderij', 'Dan ben je wat laat.': 'laat', 'Waarom zoek je die?': 'waarom' }],
    laat: ['blij', 'Een paar eeuwen. Mijn vrouw zegt dat ik altijd al wat traag van start ga.', {
     'Wat is het voor schilderij?': 'schilderij', 'Is zij ook mee?': 'waarom' }],
    schilderij: ['neutraal',
      'Een heel oud stadsgezicht. Ik ben geen kenner, hoor. Maar ik denk dat ik weet waar die schilder stond, en daar ga ik nu staan.', {
     'Bestaat die plek nog?': 'plek', 'Wat hoop je te zien?': 'licht' }],
    waarom: ['neutraal',
      'Mijn vrouw had er een poster van boven haar bed in het ziekenhuis. Zij keek naar dat stukje geel en ik keek naar haar.', {
     'Is ze beter geworden?': 'beter', 'En nu ga jij kijken.': 'plek' }],
    beter: ['blij',
      'Ja. Ze is thuis, ze moppert op de tuin. Ze mag nog niet zo ver lopen. Dus ik ga vast vooruit en ik bel haar vanaf daar.', {
     'Laat haar het licht horen.': ['eindbel', 'Horen? Hoe klinkt licht dan? … Nou ja, zij zou het wel weten.'],
      'Wat ga je haar zeggen?': 'eindwoord' }],
    plek: ['neutraal', 'Dat weet ik pas als ik er sta. Huizen komen en gaan. Ik zoek een stuk water en een toren, en dan ben ik warm.', {
     'En het licht?': 'licht', 'Hoe lang ga je er staan?': 'lang' }],
    licht: ['blij',
      'Voor in het beeld is het schaduw, een grote wolk. En verderop breekt de zon door. Dat zie ik thuis ook weleens, boven de schuur.', {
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
    eindwoord: ['verdrietig',
      'Dat weet ik niet. We praten over schilderijen, zij en ik. Over haar knie, haar hart, dat laten we een beetje liggen.',
      { weerzien: 'Ik heb het haar toch gevraagd. Hoe gaat het écht. Ze was even stil. En daarna hebben we een uur gebeld.' }],
  }),

  gesprek('laantje',
    { over: 'delft', titel: 'Het laantje waar de trein omheen moest', leeftijd: ['oud',
      'volwassen'], aard: ['grappig', 'nuchter', 'kortaf'] }, {
    begin: ['blij', 'Mijn opa vertelde altijd over een spoorlijn die om één laantje heen moest. Of het waar is? Ik hoop het zo.', {
     'Wiens laantje?': 'gaag', 'Mooi. Ik hou van koppig.': 'koppig',
      'Een laantje, meer niet?': ['gaag', 'Meer niet. Maar het lag precies waar de rails moesten komen, zei opa.'] }],
    koppig: ['blij', 'Dan ben je bij mij goed. Ik heb er een heel museum van, in mijn hoofd. Dit is het topstuk.', {
     'Laat dat topstuk maar zien.': 'gaag', 'Ben je zelf ook zo?': 'zelf' }],
    gaag: ['neutraal',
      'Van een herbergier, volgens opa. En die verkocht het. Niet aan het spoor, maar aan een rijke heer met een kwaaie kop.', {
     'Wat moest die met een laantje?': 'heer', 'Verkeerde koper dus.': 'verkeerd' }],
    heer: ['blij', 'Niks! Hij was boos. Hij had een station gewild bij zijn landgoed en dat kreeg hij niet.',
      'Dus kocht hij het stukje grond dat zij nodig hadden.', {
     'Dat is kinderachtig.': 'bocht', 'Dat is geniaal.': 'bocht', 'Heeft hij gewonnen?': 'winnaar' }],
    bocht: ['neutraal',
      'Allebei. En toen legden ze er een bocht omheen. Dat deed opa voor, met zijn vinger door de jus. Helemaal om de aardappel heen.', {
     'En die ligt er nog?': 'winnaar', 'Ik zou hebben toegegeven.': ['zelf', 'Ja, zo ben ik ook. Dat is het erge.'] }],
    winnaar: ['blij',
      'Een paar dagen reden ze door die bocht. En toen gaf hij de grond ineens weg. Gratis! Bij dat stuk sloeg opa altijd op tafel.', {
     'Dan was het nooit om de grond.': 'eindpunt', 'Een paar dagen? Voor al dat werk?': 'eindvijf', 'Heb jij ook zo iemand?': 'zelf' }],
    zelf: ['neutraal',
      'Mijn zwager wil al jaren mijn schuur voor zijn boot. Ik zeg steeds misschien. Dat is geen nee en geen ja, dat is laf.', {
     'Waarom gun je het hem niet?': 'schuur', 'Zeg gewoon nee.': 'eindnee' }],
    schuur: ['verdrietig', 'Omdat hij nooit heeft gevraagd hoe het met míj ging, na mijn operatie. Wel hoe het met de schuur ging.', {
     'Weet hij dat?': 'eindzeg', 'Dan is die schuur jouw laantje.': 'eindgeef' }],
    eindpunt: ['neutraal', 'Nee. Hij wilde gehoord worden. Had iemand hem een kop koffie gegeven, dan was er nooit een bocht gekomen.',
      { weerzien: 'Ik heb het verhaal van het laantje aan mijn zwager verteld. Hij vroeg: gaat dit over de schuur?' }],
    eindvijf: ['blij', 'Voor al dat werk. En ik denk weleens aan de man die de laatste bout aandraaide. Die ging naar huis en was trots.',
      { weerzien: 'Weet je nog, die bocht voor een paar dagen? Ik heb een tuinhek gezet. Op de verkeerde plek. Ik dacht aan jou.' }],
    eindnee: ['boos', 'Nee. … Zo. NEE. … Het smaakt een beetje naar azijn, maar je knapt ervan op.',
      { weerzien: 'Ik heb nee gezegd. En weet je wat hij zei? Oké. Oké! Daar lig ik dus zes jaar over wakker.' }],
    eindzeg: ['verbaasd', 'Dat ik… nee. Ik heb gewacht tot hij het zelf bedacht. Drie jaar. Dat is ook een soort bocht, hè.',
      { weerzien: 'Ik heb het gezegd, van die operatie. Hij werd vuurrood. Nu belt hij elke zondag. Best vermoeiend, eigenlijk.' }],
    eindgeef: ['neutraal', 'Verdraaid. En dan zou ik hem dus gratis moeten weggeven, als ik er klaar mee ben. … Bijna. Ik ben er bijna.',
      { weerzien: 'De boot staat in de schuur. Voor niks. Hij heeft er mijn naam op geschilderd, de slijmbal.' }],
    verkeerd: ['blij', 'Voor het spoor wel! Opa deed het gezicht na van de man die dat moest gaan vertellen.',
      'Met zijn pet in zijn handen: meneer, er is een laantje.', {
     'Die arme man met die pet.': 'pet', 'En wat wilde die rijke heer ermee?': 'heer' }],
    pet: ['neutraal',
      'Ja, die vond ik als kind het zieligst. Iedereen heeft het altijd over de heer. Ik wilde weten of die man thuis nog eten kreeg.', {
     'Had je opa daar een antwoord op?': 'aardappel', 'Wat moest die heer met dat laantje?': 'heer' }],
    aardappel: ['blij', 'Hij schoof zijn eigen aardappel naar het randje van mijn bord. En hij zei: hier. Voor de man met de pet.', {
     'Wat een opa.': 'eindopa', 'Die heer was slim. Of gemeen.': 'bocht' }],
    eindopa: ['neutraal', 'Ja. Of het nou allemaal klopte, dat verhaal, dat weet ik niet. Maar die aardappel, die was echt.',
      { weerzien:
        'Ik heb het laantje aan mijn neefje verteld. Hij vroeg meteen naar de man met de pet. Ik had gelukkig een aardappel over.' }],
  }),
];
