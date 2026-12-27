import { gesprek } from '@/lib/gesprek/schrijf';

/** Ouders die met hun kind door de stad lopen, en daar zelf ook van opkijken. */
export default [
  gesprek('ouder-waarom',
    { over: 'dagelijks', titel: 'De honderdste waarom van vandaag', kenmerk: 'metKind', leeftijd: ['volwassen', 'oud'],
      als: { plek: ['stad'] } }, {
    begin: ['blij', 'Weet jij waarom water nat is? Ik heb het antwoord vóór de hoek nodig.', {
     'Omdat het water is.': 'water', 'Vraagt je kind dat?': 'kind', 'Omdat het anders kriebelt.': 'kriebel' }],
    water: ['neutraal', 'Dat heb ik gezegd. Toen kwam er: waarom? En toen was ik weer waar ik begon.', {
     'Vraag het terug.': 'terug', 'Hoeveel heb je er al gehad?': 'tel' }],
    kind: ['blij', 'Al sinds het ontbijt. Waarom is brood vierkant, waarom heeft opa een nek, waarom ben jij van mij.', {
     'Die laatste is lastig.': 'mama', 'Waarom heeft opa een nek?': 'nek' }],
    kriebel: ['verbaasd', 'Omdat het anders kriebelt. … Wacht. Het is stil. Het is stil! Wat heb jij gedaan?', {
     'Snel doorlopen.': 'eindstil', 'Een beetje toveren.': 'eindstil' }],
    terug: ['blij', 'Heb ik geprobeerd. "Waarom denk je zelf?" Ik kreeg een verhaal van een halfuur, met een draak erin.', {
     'En was het water nat?': 'einddraak', 'En wat was het antwoord?': 'einddraak' }],
    tel: ['blij', 'Bij zestig ben ik gestopt. Er waren er ook bij waar ik nu zelf niet van kan slapen.', {
     'Zoals?': 'nek', 'Stuur ze maar door naar oma.': 'eindoma' }],
    mama: ['verdrietig', 'Ik zei: omdat ik heel veel geluk had. Toen was het antwoord: "Nee, waarom ben je niet een hond?"', {
     'Een eerlijke vraag.': 'eindhond', 'Dat meende je kind vast.': ['eindhond', 'Met heel het hart.'] }],
    nek: ['neutraal', 'Anders valt zijn hoed op zijn buik. Dat vond ik zelf heel sterk.', {
     'Dat is ook gewoon waar.': 'eindoma', 'En de reactie?': ['eindoma', 'Eén woord. Raad maar welk.'] }],
    eindstil: ['blij', 'Ik ga heel zachtjes weg. Dank je. Je hebt een middag gered.',
      { weerzien: 'Het kriebelt nog steeds, dat antwoord. Het heeft bijna een week gewerkt.' }],
    einddraak: ['blij', 'Water is nat omdat de draak erin gehuild heeft. Hij had zijn staart gestoten. Klaar.',
      { weerzien: 'De draak heeft nu een vrouw en een spaarrekening. Ik kom er niet meer onderuit.' }],
    eindhond: ['blij', 'Ik heb erover nagedacht, en ik vind het ook jammer.',
      { weerzien: 'Ik mocht gisteren een halfuur hond zijn. Het was de rustigste tijd van mijn week.' }],
    eindoma: ['blij', 'Vanavond bel ik mijn eigen moeder. Om sorry te zeggen. Voor alles vanaf mijn derde.',
      { weerzien: 'Mijn moeder moest zo lachen dat ze niet meer kon praten. Ze zei alleen: waarom?' }],
  }),

  gesprek('ouder-zakken-vol-stenen',
    { over: 'dagelijks', titel: 'Alle stenen moeten mee naar huis', kenmerk: 'metKind', leeftijd: ['volwassen', 'oud'],
      als: { plek: ['stad'] } }, {
    begin: ['blij/pakken', 'Hier, hou eens vast. Dat is een steen. Dat is ook een steen. En die heet Kees.', {
     'Dag Kees.': 'kees', 'Waarom draag jij die?': 'draag', 'Mooie steen.': 'mooi' }],
    kees: ['blij', 'Kees mag niet bij de andere. Hij slaapt nog, en ze maken zoveel lawaai.', {
     'Stenen?': 'lawaai', 'Ik hou hem wel even stil.': 'stil' }],
    draag: ['neutraal', 'Omdat de kinderzakken vol zijn. Dan komen mijn zakken. Daarna komt de voering.', {
     'Er zit iets in je voering!': 'capuchon', 'Leg er stiekem een terug.': 'terug' }],
    mooi: ['neutraal', 'Niet zeggen! Als je zegt dat hij mooi is, moet de hele stoep mee.', {
     'Hoeveel heb je er al?': ['capuchon', 'Even voelen.'], 'Hij is heel gewoon.': 'gewoon' }],
    lawaai: ['blij', 'Ik hoor het ook niet. Maar ik ben dan ook geen kenner. Dat is mij verteld.', {
     'Door wie?': 'kenner', 'Dan luister ik mee.': 'stil' }],
    stil: ['blij', 'Dank je. Zo rustig is hij de hele dag nog niet geweest. Je hebt een steenhand.', {
     'Dan wil ik hem wel adopteren.': 'eindkees', 'Mag ik hem houden?': 'eindkees' }],
    capuchon: ['verbaasd', 'O. Daar zit een halve oprit in. Ik dacht al, wat loop ik scheef.', {
     'Goed voor je spieren.': 'eindoprit', 'Leeg hem in de tuin.': ['eindoprit', 'Daar ligt de andere helft al.'] }],
    terug: ['verdrietig', 'Eén keer gedaan. Dat werd gemerkt. Aan het getal. We zijn vier straten teruggegaan om sorry te zeggen.', {
     'Tegen de steen?': 'eindsorry', 'Hoeveel waren het er?': 'kenner' }],
    gewoon: ['neutraal', 'Dat was ook fout. Nu voelt hij zich vergeten. Zie je hoe hij kijkt?', {
     'Een beetje grijs.': 'eindsorry', 'Kom maar, steen.': 'stil' }],
    kenner: ['blij', 'Iemand van vier. Er zijn er nu negenentachtig, en ze hebben allemaal een naam. Ik ken alleen Kees.', {
     'Begin met naambordjes.': 'eindoprit', 'Kees is ook de leukste.': 'eindkees' }],
    eindkees: ['blij', 'Kees blijft nog even bij ons. Maar ik zal zeggen dat je gevraagd hebt. Dat vindt hij fijn.',
      { weerzien: 'Kees vroeg naar je. Of nou ja. Hij lag met zijn gezicht jouw kant op.' }],
    eindoprit: ['blij', 'Nog één wandeling, en ik kan een muurtje bouwen. Dan heb ik daar tenminste privacy.',
      { weerzien: 'Het muurtje staat! Op een vensterbank. Er woont een slak in, en die heet ook Kees.' }],
    eindsorry: ['blij', 'Je moet het menen, anders telt het niet. Ik heb er een knietje voor gebogen.',
      { weerzien: 'Vandaag alleen takken. Eén is langer dan ikzelf. Kijk niet zo, hij heet Bertus.' }],
  }),

  gesprek('ouder-driftbui',
    { over: 'dagelijks', titel: 'Op de grond om een blauwe beker', kenmerk: 'metKind', leeftijd: ['volwassen', 'oud'],
      als: { plek: ['stad'] } }, {
    begin: ['neutraal', 'Ik moet even bijkomen. We lagen net samen op de stoep. Het ging over een beker.', {
     'Wat was er met de beker?': 'beker', 'Kan ik iets doen?': 'doen', 'Dat ken ik.': 'ken' }],
    beker: ['neutraal', 'Hij is blauw. Er was om blauw gevraagd. En toen kwam hij, en toen was hij blauw.', {
     'O nee.': 'ken', 'Dat zou mij ook raken.': 'raak' }],
    doen: ['blij', 'Kijk even mee naar de lucht. Dat helpt ons allebei. Een wolk of drie, en dan is het weg.', {
     'Die daar lijkt op een schaap.': 'schaap', 'Ging jij er gewoon bij liggen?': 'liggen' }],
    ken: ['blij', 'Van je kinderen of van jezelf?', { 'Van mezelf, gisteren nog.': 'raak', 'Van mijn neefje.': 'neef' }],
    raak: ['blij', 'Eerlijk? Vanochtend was mijn yoghurt op en toen had ik ook wel willen gaan liggen.', {
     'Waarom deed je het niet?': 'liggen', 'Volwassen zijn is zwaar.': 'eindzwaar' }],
    schaap: ['verbaasd', 'Schaap? … Hoor je dat? Het gemopper is gestopt. Zeg het nog eens, maar dan harder.', {
     'EEN SCHAAP MET EEN HOED!': 'eindschaap',
      'Nee, het is een geitje.': ['eindschaap', 'Oei. Nu hoor ik iemand heel streng fluisteren: het is een SCHAAP.'] }],
    liggen: ['blij', 'Vorige week deed ik het zelfs midden in een winkel. Het hielp meteen. Bij mij dan.', {
     'Keken er mensen?': 'eindzwaar', 'En je kind?': 'eindnaast' }],
    neef: ['neutraal', 'En, wat hielp er bij je neefje?', { 'Een banaan.': 'eindnaast', 'Achttien worden.': 'eindzwaar' }],
    eindzwaar: ['blij', 'Tja. Je mag autorijden, maar je mag niet meer krijsen. Ik vind het nog altijd een slechte ruil.',
      { weerzien: 'Vandaag geen beker. Vandaag is het de sok. Er zit een naadje in.' }],
    eindschaap: ['blij', 'Het is over! Om een schaap! Ik ga mijn hele opvoeding op wolken bouwen.',
      { weerzien: 'Geen wolk te zien vandaag. Ik ben best zenuwachtig.' }],
    eindnaast: ['blij', 'Weet je, soms gaat er iemand naast je liggen en dan is het ineens minder erg. Dat geldt voor iedereen.',
      { weerzien: 'Alles goed? Mooi. Zo niet: de grond is hier redelijk schoon.' }],
  }),

  gesprek('ouder-eendjes',
    { over: 'dagelijks', titel: 'De eendjes hebben een mening', kenmerk: 'metKind', leeftijd: ['volwassen', 'oud'],
      als: { plek: ['stad'] } }, {
    begin: ['blij', 'We gaan naar de eendjes. Voor de derde keer. De eendjes beginnen ons te ontwijken.', {
     'Hoezo ontwijken?': 'ontwijk', 'Wat geven jullie ze?': 'geven', 'Gezellig toch?': 'gezellig' }],
    ontwijk: ['neutraal', 'Er staat er altijd één op de uitkijk. Als wij de hoek om komen, zegt die iets. En dan zwemmen ze.', {
     'Wat zegt die eend dan?': 'zegt', 'Wat doen jullie ze aan?': 'zingen' }],
    geven: ['blij', 'Sla. Brood is niet goed voor ze. Ze kijken naar die sla zoals mijn kind naar sla kijkt.', {
     'Ze eten het niet?': 'sla', 'Doe er dressing op.': ['sla', 'Zeg dat niet. Er zijn oren in de buurt die dat gaan proberen.'] }],
    gezellig: ['blij', 'Voor ons wel. Wij zingen erbij. Zes liedjes, en elk liedje heeft veertien coupletten.', {
     'Aha. Dat is het dus.': 'zingen', 'Welk liedje?': ['zingen', 'Altijd hetzelfde.'] }],
    zegt: ['blij', '"Daar zijn ze weer met die sla." Ik versta het niet, maar ik zie het aan zijn schouders.', {
     'Eenden hebben geen schouders.': 'eindschouder', 'Neem eens iets anders mee.': 'sla' }],
    zingen: ['blij', '"Alle eendjes zwemmen in het water." Ik snap ze wel. Het is een heel lang lied over iets wat ze al wisten.', {
     'Zing eens over fietsen.': 'eindlied', 'Laat de eenden iets kiezen.': ['eindlied', 'Ze kwaken iets over wielen, geloof ik.'] }],
    sla: ['neutraal', 'Er was er één die een blaadje pakte. Die keek me aan, legde het neer, en ging.', {
     'Dat is een duidelijke eend.': 'eindschouder', 'Doe er doperwten bij.': 'einderwt' }],
    eindschouder: ['blij', 'Bij deze zag ik ze toch echt. Eerst omhoog, dan omlaag. Zo doet mijn chef het ook.',
      { weerzien: 'Vandaag bleven ze! We hadden de sla thuisgelaten. De schouders hingen heel ontspannen.' }],
    eindlied: ['blij', 'Goed idee. "Alle fietsen staan nog op het Rietveld." Daar kunnen we een middag mee vooruit.',
      { weerzien: 'Ze zwommen mee, op de maat! Of ze zwommen weg op de maat. Wij kiezen het eerste.' }],
    einderwt: ['verbaasd', 'Doperwten! Dat ik daar niet aan dacht! Die lust hier thuis ook niemand, dus we hebben er zat.',
      { weerzien: 'Doperwten, dat was het! Ze staan nu op óns te wachten. Er is er één die tikt met zijn voet.' }],
  }),

  gesprek('ouder-bakfiets',
    { over: 'dagelijks', titel: 'Alles past in een bakfiets', kenmerk: 'metKind', leeftijd: ['volwassen', 'oud'],
      als: { plek: ['stad'] } }, {
    begin: ['blij', 'Mis je een step, een pompoen of een laars? Die liggen bij ons thuis in de bakfiets.', {
     'Hoeveel laarzen?': 'laars', 'Een pompoen?': 'pompoen', 'Hoe rijdt dat?': 'rijdt' }],
    laars: ['neutraal', 'Eén. De tweede is onderweg uitgestapt. We hebben geen getuigen, alleen twee giechelende verdachten.', {
     'Pak ze apart.': 'verhoor', 'Ligt hij in het water?': 'gracht' }],
    pompoen: ['blij', 'Die mocht niet alleen thuisblijven. Hij heeft een gordel om. Mijn eigen kinderen protesteren dan, hij niet.', {
     'De ideale passagier.': 'eindpompoen', 'Wat ga je ermee doen?': 'soep' }],
    rijdt: ['neutraal', 'Rechtdoor gaat goed. Voor een bocht stuur ik eerst een brief.', {
     'En remmen?': 'remmen', 'Ik ga alvast opzij.': 'eindbrief' }],
    verhoor: ['blij', 'De jongste zegt: "de laars wilde zelf". De oudste zegt: "ik zeg niks zonder appelsap".', {
     'Geef dat appelsap.': 'eindsap', 'De laars wilde zelf. Klaar.': 'eindlaars' }],
    gracht: ['verbaasd', 'Ik hoop het niet. Vorig jaar viste iemand een want voor ons op. Er zat nog een half koekje in.', {
     'En dat koekje?': 'eindkoekje', 'Doe er een touwtje aan.': 'eindlaars' }],
    soep: ['verdrietig', 'Soep, was het plan. Maar nu heeft hij een naam en een mutsje. Ik kan het niet meer.', {
     'Dan heb je er drie.': 'eindpompoen',
      'Koop er stiekem nog een.': ['eindpompoen', 'Dat zei mijn vriendin ook. En ik zag haar met die tweede praten.'] }],
    remmen: ['blij', 'Dat doe ik met mijn stem. Ik roep: "Hóóóó!" En dan houden we allemaal onze adem in.', {
     'Dat hoor ik dus van ver.': 'eindbrief', 'Zelfs de pompoen?': 'eindpompoen' }],
    eindpompoen: ['blij', 'Hij is de enige die zijn mond houdt als ik bel. Ik ben best op hem gesteld.',
      { weerzien: 'De pompoen is met pensioen. In de tuin. We zwaaien elke ochtend.' }],
    eindbrief: ['blij', 'Doe dat. En als je "hóóó" hoort: tegen een muur gaan staan. Dag!',
      { weerzien: 'Heb je mijn brief gehad, over die bocht? Mooi. Hij komt er nu aan.' }],
    eindsap: ['blij', 'Omkopen dus. Tja. Dat is eigenlijk ook de hele opvoeding, als je het goed bekijkt.',
      { weerzien: 'Na twee pakjes sap kwam het eruit. De laars zat al die tijd in de step. Vraag niet hoe.' }],
    eindlaars: ['blij', 'Zo schrijf ik het op. En morgen gaan we op klompen. Die hoor je tenminste vallen.',
      { weerzien: 'De laars is terug! Hij stond gewoon voor de deur. Rechtop. Alsof hij had gelopen.' }],
    eindkoekje: ['blij', 'Dat was nog goed. Vroeg er iemand. Ik heb gezegd van niet, maar ik was te laat.',
      { weerzien: 'De laars is terecht, en er zat niks eetbaars in. Dat was even spannend.' }],
  }),
];
