import { gesprek } from '@/lib/gesprek/schrijf';

/** Muzikanten, sporters en iedereen die er iets te fanatiek in is. */
export default [
  gesprek('straatmuzikant',
    { over: 'muziek', titel: 'De straatmuzikant', leeftijd: ['volwassen', 'jong'], aard: ['uitbundig', 'grappig', 'nuchter'] }, {
    begin: ['neutraal/zitten', 'Zes euro veertig, een knoop en een telefoonnummer. Dat was mijn ochtend.', {
     'Speel je op straat?': 'straat', 'Van wie is dat nummer?': 'nummer', 'Een knoop?': 'knoop' }],
    knoop: ['blij', 'Ja, die gooien ze erin zodat het rinkelt. Je ziet het aan het gezicht: heel vriendelijk, en dan snel doorlopen.', {
     'Bewaar je ze?': 'jas', 'Wat speel je dan?': 'straat' }],
    straat: ['neutraal',
      'Accordeon. Mensen denken dan aan Parijs. Ik kom uit Almelo. Maar als ik een alpinopet opzet, verdien ik het dubbele.', {
     'Dat is valsspelen.': 'pet', 'Wat willen ze horen?': 'verzoek' }],
    nummer: ['neutraal', 'Van een tandarts. Hij schreef erbij: voor je kies.',
      'Ik heb namelijk een keer met mijn mond open gezongen, te dicht bij een tandarts.', {
     'Ga je bellen?': 'kies', 'Je zingt er dus ook bij?': 'verzoek' }],
    pet: ['blij', 'Muziek is voor een kwart muziek. Eén keer had ik een geleende hond bij me.',
      'Toen verdiende ik drie keer zoveel. Hij deed niks! Hij sliep!', {
     'Dan moet je delen met de hond.': 'eindhond', 'En zonder pet en hond?': 'verzoek' }],
    verzoek: ['neutraal',
      'Altijd dezelfde vijf liedjes. Maar soms speel ik er stiekem een van mezelf tussendoor. Dan kijk ik wie er blijft staan.', {
     'En wie blijft er staan?': 'blijft', 'Mag ik dat horen?': ['blijft', 'Straks. Eerst moet mijn hand warm worden.'] }],
    blijft: ['neutraal', 'Peuters. Die weten nog niet wat ze mooi moeten vinden.',
      'En één keer een postbode. Die is er te laat door gekomen, een hele wijk lang.', {
     'Dat is beter dan zes euro veertig.': 'eindpost', 'Waarom speel je dat niet vaker?': 'vaker' }],
    vaker: ['verdrietig',
      'Als ze doorlopen bij Parijs, dan lopen ze door bij Parijs. Als ze doorlopen bij dat ene, dan lopen ze door bij mij.', {
     'Ik zou blijven staan.': 'eindspeel', 'Peuters liegen niet.': ['eindspeel', 'Dat is waar. Een peuter klapt nooit uit beleefdheid.'] }],
    kies: ['neutraal', 'Ik durf niet. Voor vierduizend man spelen: prima. Eén man met een lampje: nee.', {
     'Neem de accordeon mee.': 'eindtand', 'Vierduizend man?': 'vaker' }],
    jas: ['blij', 'Allemaal op één jas. Eenenzestig nu. Mijn dochter zegt dat ik eruitzie als een lift.', {
     'Ik vind dat een compliment.': 'eindlift', 'Heb je er plek voor nog een?': ['eindjas', 'Altijd. Desnoods neem ik een langere jas.'] }],
    eindhond: ['blij', 'Heb ik gedaan. Worst. Hij vond het een eerlijke verdeling.',
      { weerzien: 'Ik heb nu zelf een hond! Hij jankt bij alles in mineur. We zijn samen een duo.' }],
    eindpost: ['blij', 'Zo heb ik het ook in mijn hoofd opgeslagen. Zes veertig plus een postbode.',
      { weerzien: 'De postbode kwam terug! Met zijn trommel. We oefenen op dinsdag, na de laatste straat.' }],
    eindspeel: ['blij', 'Goed. Vanmiddag speel ik dat ene drie keer. En dan zie ik wel hoeveel knopen het oplevert.',
      { weerzien: 'Mijn eigen liedje: twaalf euro en geen enkele knoop! Ik ben er nog beduusd van.' }],
    eindtand: ['neutraal', 'Dan speel ik terwijl hij boort. In dezelfde toonsoort. Dat is het beste idee van deze week.',
      { weerzien: 'De kies is gedaan. Hij bleek mee te neuriën, die tandarts. Zuiver ook nog.' }],
    eindjas: ['blij', 'Er is een plekje vrij bij de linkerelleboog. Als je ooit een knoop verliest, weet je mij te vinden.',
      { weerzien: 'Jij! Heb je een knoop voor me? Die elleboog is nog steeds leeg.' }],
    eindlift: ['blij', 'Goed, een compliment. Een lift met zestig knopen gaat ook overal naartoe. Alleen langzaam.',
      { weerzien: 'Een kind drukte laatst op mijn tweede knoop en zei: naar boven graag. Ik ben op mijn tenen gaan staan.' }],
  }),

  gesprek('bas-in-het-koor',
    { over: 'muziek', titel: 'De enige bas van het koor', leeftijd: ['oud', 'volwassen'], aard: ['verlegen', 'nuchter', 'vriendelijk'] }, {
    begin: ['neutraal', 'Mmm. Mmm-mmm. … O. Hoorde je dat? Ik dacht dat ik het in mijn hoofd deed.', {
     'Het klonk mooi laag.': 'laag', 'Wat zong je?': 'stuk', 'Je mag best doorgaan.': 'laag' }],
    laag: ['neutraal', 'Ja, zo laag ben ik. Ik ben de enige bas in ons koor.',
      'De anderen zijn verhuisd, of gestopt. Eén is tenor geworden, dat neem ik hem kwalijk.', {
     'Kan dat, zomaar tenor worden?': 'tenor', 'Hoe is dat, in je eentje laag?': 'alleen' }],
    stuk: ['neutraal',
      'Mijn partij. Zonder de rest is het vooral: mmm. Achttien maten één noot. Mijn vrouw dacht dat de koelkast stuk was.', {
     'En met de rest erbij?': 'alleen',
      'Achttien maten! Verveelt dat niet?': ['alleen', 'Nee joh. Je hoort de rest op jou steunen. Al merken ze dat zelf niet.'] }],
    tenor: ['boos', 'Hij kon het nooit goed laag. Hij deed alsof. Hij bewoog zijn mond! Ik stond ernaast, ik hoor zoiets.', {
     'Heb je het verklapt?': 'verklapt', 'Dus eigenlijk zong jij al die tijd alleen.': 'alleen' }],
    alleen: ['neutraal', 'Niemand komt na afloop zeggen: wat een mooie bas. Maar ik was een keer ziek.',
      'Toen zei de dirigent: het was alsof de vloer weg was.', {
     'Jij bent de vloer.': 'vloer',
      'Zei ze dat tegen je?': ['vloer', 'Tegen iedereen. Met mij erbij. Ik wist niet waar ik kijken moest.'] }],
    verklapt: ['neutraal', 'Nee. Ik heb harder gezongen. Dat is ook een manier om iemand te helpen.', {
     'Dat is netjes van je.': 'vloer', 'Weet hij dat?': 'eindtenor' }],
    vloer: ['verdrietig', 'Volgende week hebben we een uitvoering, en er is een stukje solo. Vier maten. Nooit gehad, in negentien jaar.', {
     'Ben je zenuwachtig?': 'solo', 'Laat eens horen?': 'horen' }],
    solo: ['neutraal',
      'Ik sta altijd achteraan. Daar zie je niemand en niemand ziet jou. Nu moet ik een stap naar voren. Letterlijk, één stap.', {
     'De stap is het moeilijkste.': 'eindstap', 'Zing het naar één iemand.': 'eindiemand' }],
    horen: ['verbaasd', 'Hier? Nu? Nou. Heel zacht dan. Mmm — en de nacht was stil… Zo ongeveer.', {
     'Kippenvel. Echt.': 'eindkip', 'Eén keer nog, iets harder.': 'eindharder' }],
    eindtenor: ['neutraal', 'Hij stuurt me elk jaar een fles wijn. Zonder kaartje. Dus ja, ik denk het wel.',
      { weerzien: 'Hij wil terug naar de bassen! Ik heb gezegd: alleen als je echt zingt.' }],
    eindstap: ['blij', 'Eén stap. Ik ga thuis oefenen in de gang. Mijn vrouw moet dan maar even denken dat de koelkast loopt.',
      { weerzien: 'Ik heb de stap gezet! Te groot. Ik stond bijna tussen het publiek. Maar de noten zaten goed.' }],
    eindiemand: ['neutraal', 'Mijn kleinzoon zit op rij twee. Hij valt altijd in slaap. Dat is ergens wel een veilig idee.',
      { weerzien: 'Mijn kleinzoon werd er wakker van! Hij zei: opa, was jij dat? Beter wordt het niet.' }],
    eindkip: ['blij', 'Tja. Nou. Dan ga ik nu maar gauw, voor ik er te veel van ga denken. Dank je.',
      { weerzien: 'Mmm. Hoor je? Ik doe het nu gewoon hardop. Dat is door jou gekomen.' }],
    eindharder: ['neutraal', 'Harder? Hier? … MMMM. … O. Er kijkt een hond om. En die mevrouw glimlacht, geloof ik. Naar mij.',
      { weerzien: 'Ik heb mijn solo gedaan. Ik deed mijn ogen dicht en dacht aan die hond van het station. Er werd geklapt. Voor mij.' }],
  }),

  gesprek('contrabas-reist-mee',
    { over: 'muziek', titel: 'Reizen met een contrabas', leeftijd: ['jong', 'volwassen'], aard: ['grappig', 'nuchter', 'kortaf'] }, {
    begin: ['neutraal', 'Voordat je het vraagt: nee, er zit geen lijk in. Ja, hij is zwaar. En nee, ik had geen fluit moeten kiezen.', {
     'Ik wilde alleen hallo zeggen.': 'hallo', 'Hoe vaak krijg je dat?': 'vaak', 'En? Had je een fluit willen kiezen?': 'fluit' }],
    hallo: ['verbaasd', 'O. Hallo. Dat gebeurt nooit. Nu ben ik uit mijn ritme.', {
     'Hoe heet hij?': 'naam', 'Wat vragen ze dan altijd?': 'vaak' }],
    vaak: ['neutraal', 'Per reis een keer of acht. Dertig procent lijk, zestig procent fluit.',
      'En één man vroeg of het een heel grote gitaar was of dat ik zo klein ben.', {
     'Goede vraag, eigenlijk.': 'klein', 'Heeft hij een eigen naam?': 'naam' }],
    klein: ['blij', 'Een meter zesenvijftig. Als ik erachter sta, zie je twee handen en een kapsel. Mijn moeder klapt voor het kapsel.', {
     'Waarom koos je dan dit?': 'waarom',
      'Zit er een krukje bij?': ['waarom', 'Een kruk, ja. Dan zie je ook een kin. Maar het begon dus ooit staand.'] }],
    fluit: ['boos', 'Zie je! Je kon het niet laten.', { 'Sorry. Hij keek me aan.': 'naam', 'Waarom dan geen fluit?': 'waarom' }],
    naam: ['blij', 'Rob. Je moet Rob vastzetten in de trein, anders valt hij op mensen. Hij heeft al eens een wethouder geraakt.', {
     'Was die boos?': 'wethouder', 'Waarom juist Rob?': 'eindrob' }],
    waarom: ['neutraal', 'Op de muziekschool mocht je alles proberen.',
      'Ik streek één keer over die dikke snaar en ik voelde het in mijn knieën. Dat doet een fluit niet.', {
     'In je knieën!': 'knieen', 'Voel je dat nog steeds?': ['knieen', 'Voel je het jouwe weleens, bij muziek? Dan weet je het.'] }],
    wethouder: ['blij',
      'Hij zei: is dit van cultuur of van verkeer? We hebben daarna een optreden gekregen. Op een parkeergarage. In maart.', {
     'Rob is een netwerker.': 'eindrob', 'In maart, buiten?': 'eindmaart' }],
    knieen: ['neutraal', 'Elke keer. Je kunt je hand op de kast leggen, als je wilt, en dan tik ik een noot aan. Hier.', {
     'O! Dat zoemt tot in mijn schouder.': 'eindvoel', 'Dat is gek. En fijn.': 'eindgek' }],
    eindrob: ['blij', 'Omdat hij breed is, weinig zegt en altijd mee wil. Als je een Rob kent, snap je het.',
      { weerzien: 'Rob zegt hoi. Nou ja, hij zegt een lage e, maar ik vertaal.' }],
    eindmaart: ['neutraal', 'Met handschoenen zonder toppen. Eén bezoeker, en die zocht zijn auto. Hij is gebleven tot de toegift.',
      { weerzien: 'We spelen weer in die parkeergarage. Nu op etage twee, die is warmer.' }],
    eindvoel: ['blij', 'Zie je wel. Nu ben je verpest voor de fluit. Goede reis, en pas op voor Rob.',
      { weerzien: 'Jij hebt Rob gevoeld! Dat klinkt raar. Zeg maar niet dat ik dat zei.' }],
    eindgek: ['blij',
      'Gek en fijn, ja. Zo voelt het ook als ik voor vol huis speel en het even lukt. Meestal lukt het niet. Dan alleen gek.',
      { weerzien: 'Het lukte, laatst! Twaalf maten lang. Ik voelde het tot in de vloer. Rob vroeg na afloop of ik ziek was.' }],
  }),

  gesprek('tien-kilometer',
    { over: 'sport', titel: 'De eerste tien kilometer', leeftijd: ['volwassen', 'oud'], aard: ['nuchter', 'grappig', 'verlegen'] }, {
    begin: ['verdrietig', 'Zit mijn startnummer recht? Het maakt niks uit, maar dan is er tenminste iets recht.', {
     'Hij zit goed. Ga je hardlopen?': 'lopen', 'Nerveus?': 'nerveus', 'Iets naar links.': 'links' }],
    links: ['neutraal',
      'Zo? … Ik heb hem vannacht al vier keer opgespeld. Ik had net zo goed in pyjama kunnen gaan, dan zat hij daar al op.', {
     'Wat ga je lopen?': 'lopen', 'Waar ben je bang voor?': 'nerveus' }],
    lopen: ['neutraal', 'Tien kilometer. Een jaar geleden kreeg ik het al benauwd als ik de vuilnisbak aan de weg zette.', {
     'Wat is er toen gebeurd?': 'jaar', 'Waar ben je bang voor?': 'nerveus' }],
    nerveus: ['neutraal', 'Dat ik de laatste ben.',
      "Dat ze de hekken al aan het opruimen zijn, en dat er dan zo'n jongen met een bezem zegt: goed bezig, mevrouw.", {
     'Maar je bént dan goed bezig.': 'laatste',
      'Er is altijd iemand de laatste.': ['laatste', 'Ja, en daar stelt iedereen zich wel iemand bij voor. En dan ben ik het.'] }],
    jaar: ['neutraal',
      'De huisarts tekende een grafiekje op een servet. Hier bent u, en hier wilt u niet heen. Dat servet hangt op mijn koelkast.', {
     'En toen ben je gaan rennen.': 'begin2', 'Heb je hem nog gesproken?': 'arts' }],
    begin2: ['blij',
      'Van lantaarnpaal naar lantaarnpaal. In het donker, zodat niemand het zag. De hond van nummer acht heeft alles gezien.', {
     'Wat vond de hond?': 'hond', 'Dan ben je nu ver gekomen.': 'laatste' }],
    arts: ['blij',
      'Hij loopt vandaag ook mee! En weet je wat het is? Hij is langzamer dan ik. Dat heb ik uitgezocht, stiekem, in de uitslagen.', {
     'Haal hem in.': 'eindarts', 'Zwaai als je voorbijgaat.': ['eindarts', 'Zwaaien kost adem. Ik knik.'] }],
    hond: ['neutraal',
      'De eerste weken blafte hij. In mei stopte hij daarmee. In juli liep hij een stukje mee, achter het hek. Hij is mijn trainer.', {
     'Neem hem mee op de medaille.': 'eindhond', 'Loop voor de hond.': 'eindhond2' }],
    laatste: ['neutraal',
      'Dat zegt mijn zoon ook. Die staat bij acht kilometer, met een sinaasappel. Want daar wordt het zwaar, heeft hij gelezen.', {
     'Dan moet je alleen tot aan je zoon.': 'eindzoon', 'Lief. Vergeet hem niet te knuffelen.': 'eindknuffel' }],
    eindarts: ['blij', 'Ik zeg: goedemorgen dokter, hier ben ik. En dan zoef ik weg. Ongeveer zoef.',
      { weerzien: 'Ik ging hem voorbij bij kilometer zes! Hij riep: niet praten, ademen!' }],
    eindhond: ['blij', 'Ja. Als ik hem vanavond die medaille laat ruiken en hij kwispelt, dan is het officieel.',
      { weerzien: 'De hond heeft de medaille gelikt. Hij is nu ook officieel. We lopen samen, met een riem.' }],
    eindzoon: ['neutraal', 'Tot aan de sinaasappel. Goed. En de laatste twee dan met plakhanden. Dat kan ik wel.',
      { weerzien: 'Uitgelopen! Een uur en dertien minuten. Ik was niet de laatste. En de sinaasappel was een mandarijn.' }],
    eindhond2: ['blij', 'Voor de hond! Dan zet ik zijn naam op mijn shirt. Anders denken ze langs de kant dat ík Bennie heet.',
      { weerzien: 'Ze riepen allemaal: Hup Bennie! Het hele parcours. Ik heb nooit gezegd dat het de hond is.' }],
    eindknuffel: ['verdrietig', 'Vergeten? Hij is negentien. Hij knuffelt nooit meer, hij geeft een soort schouder. Maar vandaag moet hij.',
      { weerzien: 'Ik kreeg geen schouder. Hij hield me vast, bij acht kilometer. En hij huilde. Hij zegt dat het de sinaasappel was.' }],
  }),

  gesprek('keeper',
    { over: 'sport', titel: 'Een keeper na 11-0', leeftijd: ['jong', 'volwassen'], aard: ['kortaf', 'nuchter', 'grappig'] }, {
    begin: ['boos', 'Elf.', { 'Elf wat?': 'elf', 'Dat klinkt niet als elf goede dingen.': 'elf', 'Wil je erover praten?': 'praten' }],
    praten: ['boos', 'Nee.', '… Elf nul. Zaalvoetbal. Raad eens wie er op doel stond.', {
     'Jij?': ['elf', 'Zie je dat? Is het zo erg?'], 'Een heel moe iemand.': 'elf' }],
    elf: ['neutraal', 'Elf ballen erin. De twaalfde kreeg ik in mijn gezicht. Dat was mijn beste redding.', {
     'Waar was je verdediging?': 'verdediging', 'Doet het nog pijn?': 'gezicht' }],
    gezicht: ['neutraal', 'Alleen als ik lach. Dat kwam dus goed uit.', {
     'Oei. Waarom keep je eigenlijk?': 'waarom', 'Ik zal niks grappigs zeggen.': 'verdediging' }],
    verdediging: ['boos',
      'Joost stond te appen. Tijdens de wedstrijd. Zijn vrouw vroeg of hij brood wilde meenemen. En hij antwoordde! Uitgebreid!', {
     'Wat voor brood?': 'brood', 'Heb je Joost iets gezegd?': 'joost' }],
    brood: ['blij', 'Au. … Volkoren. Gesneden. Dat weet de hele zaal nu.', {
     'Je lachte.': 'waarom', 'En, heeft hij het gehaald?': 'joost' }],
    joost: ['neutraal',
      'Hij kwam naar me toe na afloop. Hij zei: ik zag er tien niet aankomen. Ik zei: ik zag ze alle elf, en dat hielp ook niet.', {
     'Dat is wel eerlijk.': 'waarom', 'Dan zijn jullie een goed team.': 'eindteam' }],
    waarom: ['neutraal', 'Vroeger was ik als laatste over bij het kiezen, dus moest ik op doel.',
      'En daar bleek: als je er een pakt, komen ze allemaal op je af rennen.', {
     'En vandaag kwam er niemand.': 'niemand', 'Dat gevoel wil je weer.': 'eindvolg' }],
    niemand: ['neutraal',
      'Eén. De keeper van de tegenpartij. Die liep het hele veld over en gaf me een hand. Hij zei: vorige week had ik er veertien.', {
     'Keepers begrijpen elkaar.': 'eindhand', 'Dan was elf nog netjes.': 'eindtroost' }],
    eindteam: ['neutraal', 'We zijn het slechtste team van de provincie. Maar wel het team dat na afloop het langst blijft zitten.',
      { weerzien: 'Vier drie verloren. Vier! We hebben het gevierd als een bruiloft. Joost had broodjes bij zich.' }],
    eindvolg: ['neutraal', 'Ja. Donderdag trainen. Joost zijn telefoon gaat in mijn tas.',
      { weerzien: 'Eentje gestopt, in de laatste minuut. Met mijn knie, per ongeluk. Ze kwamen allemaal rennen.' }],
    eindhand: ['neutraal', 'Hij heet Mo. We gaan samen trainen. Twee keepers, één doel. Dan is er eindelijk altijd iemand die het snapt.',
      { weerzien: 'Mo en ik trainen op dinsdag. We laten er nog steeds veel door, maar nu met techniek.' }],
    eindtroost: ['neutraal', 'Netjes. Elf. … Zeg dat eens tegen mijn vader. Die stond langs de lijn en die ging na zeven koffie halen.',
      { weerzien: 'Mijn vader was er weer. Drie nul verloren, en hij bleef staan. Drie is dus de grens. Dat is goed om te weten.' }],
  }),

  gesprek('scheidsrechter',
    { over: 'sport', titel: 'De scheidsrechter van zaterdag', leeftijd: ['volwassen',
      'oud'], aard: ['kortaf', 'nuchter', 'vriendelijk'] }, {
    begin: ['neutraal', 'Vraag maar niks. Ik heb vandaag al genoeg gehoord dat ik een bril nodig heb.', {
     'Van wie?': 'wie', 'Heb je er een nodig dan?': 'bril', 'Scheidsrechter?': 'wie' }],
    bril: ['blij', 'Ik draag lenzen! Dat heb ik ook gezegd. Toen vroeg een vader of ze er wel in zaten.', {
     'Vaders zijn het ergst?': 'ouders', 'En, was het buitenspel?': 'fout' }],
    wie: ['neutraal', 'De hele zijlijn. Jeugdwedstrijd, onder negen. De kinderen weten niet eens hoeveel het staat.',
      'De ouders kunnen het je per minuut vertellen.', { 'Wat riepen ze?': 'ouders', 'Waarom blijf je dit doen?': 'waarom' }],
    ouders: ['neutraal',
      'Een man riep: weet jij wel wie ik ben? En toen zei zijn dochtertje, midden op het veld: dat is mijn papa, die is altijd zo.', {
     'En toen?': 'stil', 'Goed kind.': ['stil', 'Ze is zes. Ik neem haar voortaan elke week mee, als versterking.'] }],
    stil: ['blij', 'Doodstil. Je hoorde een ouder zijn klapstoel inklappen. Dat meisje pakte de bal en vroeg: mag ik nu ingooien?', {
     'Zij moet scheidsrechter worden.': 'eindmeis', 'Heb je de vader nog gesproken?': 'eindvader' }],
    fout: ['verdrietig', 'Eerlijk? Nee. Ik zat fout. Ik zag het een seconde later. En dan heb je al gefloten.', {
     'Wat doe je dan?': 'toegeven', 'Dat gebeurt iedereen.': 'eindiedereen' }],
    toegeven: ['neutraal', 'Ik heb het in de rust tegen dat jochie gezegd. Sorry, die was goed, ik zat ernaast.',
      'Hij dacht na en zei: ik mis er ook weleens een.', { 'Dat is groter dan die goal.': 'eindjoch', 'En de zijlijn?': 'eindvader' }],
    waarom: ['neutraal', 'Omdat er anders niet gespeeld wordt. Zo simpel is het.',
      'Zonder mij staan er tweeëntwintig man en één bal en wordt het ruzie of picknick.', {
     'Picknick klinkt goed.': 'eindpick', 'Zegt iemand weleens dank je?': 'fout' }],
    eindmeis: ['blij',
      'Ik heb haar mijn reservefluit gegeven. Haar moeder keek me aan. Dat was achteraf misschien niet zo handig, een fluit.',
      { weerzien: 'Dat meisje fluit nu bij alles. Bij het eten. In bad. Haar vader is een stuk rustiger geworden.' }],
    eindvader: ['neutraal', 'Hij kwam na afloop met koffie. Hij zei niks. Er zat een koekje bij. Ik heb het aangenomen.',
      { weerzien: 'Die schreeuwende vader is nu grensrechter. Hij weet eindelijk hoe het is. Hij heeft lenzen genomen.' }],
    eindjoch: ['neutraal', 'Ja. Daarom ga ik volgende week weer. Voor dat soort jochies.',
      { weerzien: 'Ik heb weer een fout gemaakt en weer sorry gezegd. Je wordt er steeds beter in. In sorry, niet in fluiten.' }],
    eindpick: ['blij', 'Als ik ooit stop, doe ik dat. De laatste wedstrijd: fluitsignaal, kleed op de middenstip, broodjes.',
      { weerzien: 'Ik heb het voorgesteld bij het bestuur, die picknick. Er komt een werkgroep. Dus over negen jaar.' }],
    eindiedereen: ['neutraal', 'Iedereen, ja. Maar bij een bakker staan er dan geen veertig ouders bij die het brood hebben gezien.',
      { weerzien: 'Ik was bij de bakker en hij gaf me per ongeluk een heel tarwe. Ik floot even. We lagen allebei dubbel.' }],
  }),

  gesprek('tango',
    { over: 'sport', titel: 'Tangoles voor beginners', leeftijd: ['volwassen', 'oud'], aard: ['verlegen', 'dromerig', 'vriendelijk'] }, {
    begin: ['neutraal/wachten', 'Eén, twee, sluit… nee. Eén, twee, en dan? Mijn voeten doen wat anders dan ik tel.', {
     'Ben je aan het dansen?': 'dansen', 'En dan omvallen?': 'vallen', 'Zal ik tellen?': 'tellen' }],
    vallen: ['blij', 'Dat is les vier, zegt de docent. Eerst staan. Ik sta nu zes weken en ik word er al beter in.', {
     'Welke dans is dit?': 'dansen', 'Met wie dans je?': 'partner' }],
    tellen: ['blij',
      'Graag! Maar langzaam. Tango is geen haast, het is twijfel op muziek. Dat zei de docent. Of mijn ex, dat weet ik niet meer.', {
     'Met wie dans je het?': 'partner', 'Eén, twee…': 'stap' }],
    dansen: ['neutraal', 'Tango. Ik dacht: een roos tussen je tanden. In het echt loop je vooral achteruit door een gymzaal.', {
     'Met wie loop je achteruit?': 'partner', 'Waarom tango?': 'waarom' }],
    waarom: ['neutraal', 'Na de scheiding had ik al zo lang niemand vastgehouden. Behalve de kat, en die telt de passen niet mee.', {
     'Dat is een goede reden.': 'partner', 'En hoe voelde de eerste les?': 'eerste' }],
    eerste: ['verdrietig', 'Eng. Er legt een vreemde een hand op je rug, en je vergeet hoe je moet ademen.',
      'En na tien minuten denk je alleen nog: links, links!', {
     'En toen was het gewoon dansen.': 'partner',
      'Ging je de week erna weer?': ['partner', 'Ja. En de week daarna. Ik heb zelfs schoenen.'] }],
    partner: ['neutraal',
      'Je wisselt steeds. Er is een meneer, Gerard, die leidt heel zacht. Je merkt pas dat je draait als je al om bent.', {
     'Je kijkt er blij bij.': 'gerard', 'En wie leidt er slecht?': 'slecht' }],
    slecht: ['blij', 'Ik. Ik mocht het proberen en ik heb een notaris in een klimrek gedanst.', {
     'Lekker doen, met die notaris.': 'eindrek',
      'Bood hij een schikking aan?': ['eindrek', 'Een schikking! Nee. Hij pakte zijn bril van de grond.'] }],
    gerard: ['verbaasd', 'Doe ik dat? Nee joh. Het is gewoon een heel goede leider. Hij heeft ook nette schoenen.', {
     'Nette schoenen, ja.': 'eindschoen',
      'Vraag hem voor een kop thee.': ['eindger', 'Zomaar? En als hij nou nee zegt? Dan moet ik nog wel met hem dansen, volgende week.'] }],
    stap: ['blij', '… en sluit! Hé! Dat was hem! Zag je dat? Dat was een hele echte.', { 'Nog een keer.': 'eindstap', 'Olé.': 'eindstap' }],
    eindrek: ['blij', "Hij zei dat hij in dertig jaar niet zo'n avontuurlijke dinsdag had gehad. Dat is een compliment, bij notarissen.",
      { weerzien: 'De notaris wil alleen nog met mij dansen. Het klimrek is verplaatst, voor de zekerheid.' }],
    eindger: ['neutraal', 'Thee. Nou. Misschien vraag ik eerst waar hij die schoenen heeft gekocht. Klein beginnen.',
      { weerzien: 'We hebben theegedronken, Gerard en ik. Vier uur. De theepot was allang leeg.' }],
    eindstap: ['blij', 'Nog een! En nu zonder tellen. O, wat zullen ze dinsdag opkijken.',
      { weerzien: 'Kijk! Eén, twee, sluit. Zonder nadenken! Ik doe het nu ook in de supermarkt.' }],
    eindschoen: ['neutraal',
      'Ja, nette. Bruin. Met een klein gaatje opzij, dat heeft hij zelf bijgewerkt. … Dat valt me dus op, blijkbaar.',
      { weerzien: 'We hebben thee gedronken, Gerard en ik. Hij morste op zijn schoen. Ik had een doekje bij me. Toevallig.' }],
  }),

  gesprek('drumbuur',
    { over: 'muziek', titel: 'Een drumstel in een flat', leeftijd: ['jong'], aard: ['uitbundig', 'grappig', 'vriendelijk'] }, {
    begin: ['blij', 'Zeg eerlijk: hoe erg is het als je buurmeisje drumt? Op een schaal van één tot verhuizen.', {
     'Verhuizen.': 'erg', 'Hangt ervan af. Kan ze het?': 'kunnen', 'Ben jij dat buurmeisje?': 'kunnen' }],
    erg: ['verdrietig',
      'Dat stond ook op het briefje. In hoofdletters, met een liniaal onderstreept. Een liniaal! Dan is iemand echt boos.', {
     'Van welke buur?': 'briefje', 'Hoe laat drum je dan?': 'tijd' }],
    kunnen: ['neutraal',
      'Ik drum al elf jaar. Dus het is geen herrie, het is ingewikkelde herrie. Maar ik snap dat dat van beneden hetzelfde klinkt.', {
     'Heeft iemand geklaagd?': 'briefje', 'Hoe laat drum je?': 'tijd' }],
    tijd: ['neutraal',
      'Tussen vier en vijf. En op een oefenset met rubber. Maar de bastrom gaat door de vloer, die trekt zich nergens iets van aan.', {
     'Leg er iets onder.': 'mat', 'En de buren?': 'briefje' }],
    briefje: ['neutraal', 'Mevrouw De Wit, van beneden. Achtentachtig. Ik durf al een week niet met de lift, want zij gebruikt de lift.', {
     'Ga gewoon bij haar langs.': 'langs',
      'Een week lang de trap?': ['langs', 'Vijf hoog. Ik krijg er goede kuiten van. Maar langsgaan…'] }],
    mat: ['blij', 'Tennisballen! Die leg je onder een plank, en daar zet je alles op. Ik heb er al zestig. Van de tennisclub, ze zijn op.',
      { 'Dat is geniaal.': 'eindbal', 'Vertel dat aan je buurvrouw.': 'langs' }],
    langs: ['neutraal', 'En dan? Sorry dat ik besta, maar dan met een ritme?', {
     'Vraag wat haar het meest stoort.': 'vraag', 'Neem een plant mee.': 'eindplant' }],
    vraag: ['verbaasd',
      'Daar had ik nog helemaal niet aan gedacht. Misschien is het alleen dat ene stuk. Dat stuk stoort mij ook, eigenlijk.', {
     'Laat haar kiezen wat je oefent.': 'eindkeuze',
      'Misschien houdt ze van jazz.': ['eindkies', 'Jazz, ja. En ik speel dus geen jazz. Ik speel waar jazz voor vlucht.'] }],
    eindbal: ['blij', 'Als het werkt, bouw ik er een voor iedereen. Een heel land op tennisballen. Stel je voor.',
      { weerzien: 'De tennisballen werken! Alleen stuitert mijn kruk nu mee. Ik drum een beetje op zee.' }],
    eindplant: ['blij', 'Een rustige plant. Een varen. Een varen zegt: ik kom in vrede.',
      { weerzien: 'De varen staat bij mevrouw De Wit op de kast. Hij trilt mee, zegt ze, tussen vier en vijf.' }],
    eindkies: ['blij', 'Oké, ik ga. Vandaag. Met de lift. Als ik niet terugkom, dan mag jij mijn bekkens.',
      { weerzien: 'Mevrouw De Wit was vroeger danseres! Ze vond alleen dat ik uit de maat was. En ze had nog gelijk ook.' }],
    eindkeuze: ['blij',
      'Haar laten kiezen. Dat is slim. Dan is het ineens van haar en van mij. En als ze een wals kiest, dan leer ik een wals.',
      { weerzien: 'Het werd een wals! Eén twee drie, één twee drie. Ze tikt mee op de verwarming. We zijn bijna goed.' }],
  }),
];
