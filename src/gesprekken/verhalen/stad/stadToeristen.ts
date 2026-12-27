import { gesprek } from '@/lib/gesprek/schrijf';

/** Bezoekers in Delft. De feiten over de stad kloppen; de rest is vakantie. */
export default [
  gesprek('toerist-nieuwe-kerk', {
    over: 'delft', titel: 'De Nieuwe Kerk is niet zo nieuw', kenmerk: 'toerist', leeftijd: ['oud'],
    als: { plek: ['stad'], station: ['DT'] },
  }, {
    begin: ['blij', 'Pardon. Er is hier een Nieuwe Kerk. Maar die is toch heel oud?', {
     'Honderden jaren oud.': 'oud', 'De andere is nog ouder.': 'ander', 'Nieuw is hier een ruim begrip.': 'ruim' }],
    oud: ['verbaasd', 'En in al die tijd kwam er niemand op een andere naam?', {
     'Hier went alles.': ['ruim', 'Dus wat lang genoeg blijft staan, heet gewoon nieuw?'], 'Er is ook een Oude Kerk.': 'ander' }],
    ander: ['blij', 'O! Dan is de Oude oud, en de Nieuwe een beetje minder oud. Nu wordt het logisch. En nu word ik bang.', {
     'De oude staat ook nog scheef.': 'scheef', 'Ga gerust naar boven, in de nieuwe.': 'boven' }],
    ruim: ['blij', 'Dan ben ik hier een nieuw mens. Ik ben eenenzeventig.', {
     'Dan kunt u de toren nog op.': 'boven', 'De Oude Kerk is ouder, en scheef.': 'scheef' }],
    scheef: ['verbaasd', 'Scheef? Ik dacht dat het aan mijn lunch lag!', {
     'Hij staat echt schuin.': ['lunch', 'Gelukkig! Ik gaf de haring al de schuld.'], 'Wat had u dan gegeten?': ['lunch', 'Haring.'] }],
    boven: ['neutraal', 'Hoeveel treden zijn dat dan?', {
     'Bijna vierhonderd.': 'treden', 'Genoeg voor twee dagen.': ['treden', 'Mijn gids weet het precies. Even bladeren…'] }],
    lunch: ['blij', 'Met ui, was hij. Mijn vrouw zei: kijk eens naar die toren. En ik zei: ik doe het al.', {
     'En nu durft u weer te kijken.': 'eindscheef', 'Nog een haring?': ['eindscheef', 'Straks. Eerst een foto.'] }],
    treden: ['verbaasd', 'Bijna vierhonderd! Mijn knie heeft het gehoord. Mijn knie wil terug naar het hotel.', {
     'Boven kunt u heel ver kijken.': 'eindboven', 'Beneden is het ook mooi.': 'eindonder' }],
    eindscheef: ['blij', 'Ik neem een foto en ik hou het toestel schuin. Dan staat hij thuis recht.',
      { weerzien: 'Thuis geloofden ze me niet. Er staat nu één rechte toren op de foto, en twintig scheve mensen.' }],
    eindboven: ['blij', 'Dan ga ik. Heel langzaam. Als ik niet terugkom, ben ik daar nog. Zwaai dan even.',
      { weerzien: 'Ik ben boven geweest! Mijn knie praat niet meer met me.' }],
    eindonder: ['blij', 'Dat is het beste nieuws van vandaag. Dan drink ik iets, en kijk ik hoe anderen naar boven gaan.',
      { weerzien: 'Ik heb er twaalf naar boven zien gaan. Er kwamen er elf naar beneden. Ik let nog op.' }],
  }),

  gesprek('toerist-op-het-fietspad',
    { over: 'ov', titel: 'Het rode pad is voor fietsen', kenmerk: 'toerist', leeftijd: ['jong', 'volwassen', 'oud'],
      als: { plek: ['stad'] } }, {
    begin: ['verbaasd', 'Mensen bellen hier de hele tijd naar mij! Zo vriendelijk!', {
     'Dat is een fietsbel.': 'bel', 'U loopt op het fietspad.': 'pad', 'En u zwaait terug?': 'zwaai' }],
    bel: ['neutraal', 'Ja, ding ding! En dan roepen ze ook iets. Ik versta het niet, maar het klinkt heel levendig.', {
     'Dat was "opzij".': 'opzij', 'Dat klinkt als een groet.': ['zwaai', 'Dat dacht ik ook! Dus ik zwaai terug.'] }],
    pad: ['verbaasd', 'Dat rode? Ik dacht dat het een loper was. Voor bezoekers.', {
     'Voor fietsers.': 'opzij', 'Het is wel een mooie gedachte.': 'loper' }],
    zwaai: ['blij', 'Altijd. Eén meneer zwaaide met zijn hele arm. Hij bleef maar omkijken.', {
     'Hij wilde erlangs.': 'opzij', 'Die vergeet u nooit.': 'eindarm' }],
    opzij: ['verdrietig', 'O nee. En ik heb tegen iedereen "insgelijks" gezegd.', {
     'Voortaan gewoon op de stoep.': 'eindgelijk', 'Moest er iemand lachen?': 'bak' }],
    loper: ['blij', 'Ik heb zelfs een buiging gemaakt. Er kwamen er zes langs, en eentje boog terug!', {
     'Dan was het toch een loper.': 'eindarm', 'Misschien bukte die voor de wind.': 'bak' }],
    bak: ['neutraal', 'Er kwam ook een bakfiets langs, met twee kinderen erin. Die hebben mij van top tot teen bekeken.', {
     'Kinderen weten het altijd.': 'eindkind', 'Dan stapt u nu even opzij.': 'eindgelijk' }],
    eindarm: ['blij', 'Dit land bevalt me heel goed. Ik ga alleen iets meer naar links. Voor de zekerheid.',
      { weerzien: 'Ik loop nu op de stoep. Er wordt veel minder gebeld. Een beetje stil is het wel.' }],
    eindgelijk: ['blij', 'Goed. Stoep is voor voeten. Rood is voor haast. Ik schrijf het op mijn hand.',
      { weerzien: 'Kijk, stoep! En ik heb zelf gebeld naar iemand. Met mijn mond. Ding ding!' }],
    eindkind: ['blij', 'Eén zei er: "Mam, die is verdwaald." En dat was ik ook. Al twee dagen. Heerlijk.',
      { weerzien: 'Ik ben niet meer verdwaald. Dat is jammer. Ik begin morgen opnieuw.' }],
  }),

  gesprek('toerist-maak-een-foto',
    { over: 'vakantie', titel: 'Een foto met de schoenen erop', kenmerk: 'toerist', leeftijd: ['jong',
      'volwassen', 'oud'], los: true, als: { plek: ['stad'], bij: 'gracht' } }, {
    begin: ['blij', 'Zou u een foto van mij kunnen maken? Met de lucht, en de gracht, en mijn schoenen?', {
     'Natuurlijk.': 'klaar', 'De schoenen ook?': 'schoen', 'Ik ben er niet goed in.': 'slecht' }],
    klaar: ['blij', 'Fijn! Ik ga daar. Nee, dáár. Nee, wacht, eerst mijn buik in.', { 'Rustig aan.': 'buik', 'Zeg eens kaas!': 'kaas' }],
    schoen: ['verbaasd', 'Nieuwe! Speciaal voor hier. Ze hebben al vier landen gezien en twee pleisters.', {
     'Dan staan ze er zeker op.': 'klaar', 'Doen ze pijn?': 'pijn' }],
    slecht: ['blij', "Beter dan mijn neef. Die had negentig foto's van zijn eigen duim. Hij heeft een heel mooie duim, hoor.", {
     'Dan durf ik het wel.': 'klaar', 'Bewaart u die duim?': 'duim' }],
    buik: ['neutraal', 'Ik hou dit acht tellen vol. Zes. Vijf. Maakt u hem?', {
     'Klik!': 'gelukt', 'O, er fietst iemand door het beeld.': 'fiets' }],
    kaas: ['blij', 'Kaas! Is dat hier niet gewoon een bestelling?', {
     'Hier werkt het dubbel.': ['gelukt', 'Wat een praktisch land.'], 'Nog een keer, met minder tanden.': 'gelukt' }],
    pijn: ['neutraal', 'Alleen als ik loop. En ik loop de hele dag.', {
     'Dan staat u er nu lekker stil bij.': 'klaar', 'Stap in de gracht, dat koelt.': 'eindgracht' }],
    duim: ['blij', 'Er zit er een in een lijstje. We noemen hem "zonsondergang in Praag".', {
     'Kunst.': 'eindduim', 'Dan ga ik voor "ochtend in Delft".': 'gelukt' }],
    fiets: ['blij', 'Laat maar staan! Zonder fiets gelooft niemand dat ik hier ben geweest.', {
     'Hij zwaaide nog ook.': 'gelukt', 'U ademt weer uit.': 'eindbuik' }],
    gelukt: ['verbaasd', 'O, kijk nou! De lucht! De gracht! En mijn ogen zijn open, dat is voor het eerst dit jaar!', {
     'Alleen is uw buik weer terug.': 'eindbuik', 'En de schoenen staan erop.': ['eindgracht', 'Allebei. Ze zien er zo gelukkig uit.'] }],
    eindgracht: ['blij', 'Dank u wel! Nu weet ik ook weer waar ik het voor doe. Au. Kom, schoenen.',
      { weerzien: 'Ik heb nu sandalen. De schoenen blijven in het hotel. Die mogen ook eens uitrusten.' }],
    eindduim: ['blij', 'Wat fijn dat u dat ziet. Hij hangt in de gang. Kom gerust eens kijken.',
      { weerzien: 'De neef heeft weer gefotografeerd. Dit keer zijn wijsvinger. Hij ontwikkelt zich.' }],
    eindbuik: ['blij', 'Er is er altijd maar één goed: óf de buik, óf de ogen. Ik ben eraan gewend.',
      { weerzien: 'De foto hangt! Iedereen vraagt wie die mooie fietser is.' }],
  }),

  gesprek('toerist-zoute-drop',
    { over: 'vakantie', titel: 'Het snoepje dat terugbijt', kenmerk: 'toerist', leeftijd: ['jong',
      'volwassen', 'oud'], los: true, als: { plek: ['stad'] } }, {
    begin: ['verdrietig', 'Iemand gaf mij een snoepje. Een zwart. Ik denk dat ik iets verkeerd heb gedaan.', {
     'Drop! Zoute drop.': 'drop', 'Heb je hem nog in je mond?': 'mond', 'Wie gaf je dat?': 'wie' }],
    drop: ['verbaasd', 'Zout? In een snoepje? Wie is hier boos op wie?', {
     'Wij vinden dat lekker.': 'lekker', 'Het is een soort toegangsproef.': 'proef' }],
    mond: ['neutraal', 'Ja. Al drie straten. Ik wil hem niet uitspugen, want jullie zijn zo aardig.', {
     'Uitspugen mag.': 'uit', 'Doorslikken en glimlachen.': 'proef' }],
    wie: ['neutraal', 'Een heel oude mevrouw. Zij at er vier. Ze keek mij aan, en ze knipoogde niet eens.', {
     'Dat was dus een les.': 'proef', 'Respect voor die mevrouw.': 'lekker' }],
    lekker: ['neutraal', 'Jullie zwemmen ook in de winter, hè? En jullie eten staand, uit een muur. Nu begrijp ik jullie.', {
     'Dat is wel ongeveer het hele land.': 'eindland', 'Wat eten jullie thuis dan?': 'thuis' }],
    proef: ['blij', 'Ben ik geslaagd?', { 'Nog één te gaan. De dubbelzoute.': 'dubbel', 'Met glans. Je traant wel.': 'eindtraan' }],
    uit: ['blij', 'Dank u. Dank u. … O nee. Het smaakt nog steeds. Het blijft!', {
     'Dat duurt tot morgen.': ['eindland', 'Tot morgen? Dan mag mijn baas dit ook weten.'],
      'Drink wat water.': ['eindtraan', 'Nu is het zeewater! Wat hebt u gedaan?'] }],
    thuis: ['blij', 'Wij hebben een kaas met beestjes erin. … Goed. Ik zeg verder niks meer over drop.', {
     'Laten we ruilen.': 'eindruil', 'Beestjes?': ['eindruil', 'Kleintjes. Je proeft ze bijna niet. Ruilen?'] }],
    dubbel: ['verbaasd', 'Dubbel? Er is een dubbele? Waarom zou iemand na de eerste denken: méér?', {
     'Dat vraagt niemand zich af.': 'eindland', 'Hier, probeer.': 'eindtraan' }],
    eindland: ['blij', 'Ik neem een zak mee voor mijn baas. Zeg maar niks. Dit wordt een heel mooie maandag.',
      { weerzien: 'Mijn baas vond het lekker! Nu moet ik voor hem elke maand een zak bestellen.' }],
    eindtraan: ['blij', 'Dit zijn tranen van geluk. En een beetje van iets anders.',
      { weerzien: 'Raad eens wat ik in mijn wang heb? Ja. Ik kan niet meer stoppen. Help.' }],
    eindruil: ['blij', 'Afgesproken. Eén kaas tegen één zak. En dan spreken we elkaar nooit meer.',
      { weerzien: 'De kaas is onderweg. Doe hem open op het balkon. En zet hem vast.' }],
  }),

  gesprek('toerist-gracht-uitspreken',
    { over: 'vakantie', titel: 'Oefenen op het woord gracht', kenmerk: 'toerist', leeftijd: ['jong', 'volwassen', 'oud'],
      als: { plek: ['stad'] } }, {
    begin: ['blij', 'Help mij eens. Hoe zeg je dat water? Grakt? Krast? Ik oefen al de hele dag.', {
     'Gracht.': 'gracht', 'Laat eens horen.': 'horen', 'Zeg maar kanaal.': 'kanaal' }],
    gracht: ['verbaasd', 'Ggg… chh… Sorry! Zit er iets op uw jas?', { 'Dat hoort zo.': 'hoort', 'Dat was heel goed!': 'goed' }],
    horen: ['blij', 'Kgrrr… aaagt. Ik zei het tegen een ober. Hij bracht me een glas water.', {
     'Dat klopt ook.': 'water', 'Meer achter in de keel.': 'hoort' }],
    kanaal: ['neutraal', 'Nee. Ik ben hier voor het echte. Ik wil thuiskomen met een nieuw geluid.', {
     'Dan beginnen we met de g.': 'hoort', 'Dan ook meteen "Scheveningen".': 'scheve' }],
    hoort: ['neutraal', 'Alsof je een kruimel hebt, en je wilt niet dat iemand het merkt?', {
     'Precies zo.': 'goed', 'Een grote kruimel.': ['goed', 'Een korstje, dus. Daar gaat hij.'] }],
    goed: ['blij', 'Gracht. Gracht! Ik voel me vijf centimeter groter. En mijn keel voelt zich vijf jaar ouder.', {
     'Nu een zin: "acht grachten".': 'acht', 'U mag blijven.': 'eindblijf' }],
    water: ['blij', 'Ja! Het was koud, en gratis, en ik had er zelf om gevraagd. In het Nederlands. Bijna.', {
     'Zo leer je het.': 'eindblijf', 'Probeer nu eens "koffie".': 'eindkoffie' }],
    scheve: ['verbaasd', 'Schhh… U maakt een grap. Dat is geen woord. Dat is iemand die in slaap valt op een radio.', {
     'Het is een strand.': 'eindstrand', 'U was er bijna.': ['eindstrand', 'Echt? Ik voelde ook al iets schuiven.'] }],
    acht: ['blij', 'Acht… grachten… Mijn vrouw loopt al een stukje verderop. Ze doet of ze bij een andere groep hoort.', {
     'Nu iets makkelijks: "koffie".': 'eindkoffie', 'Harder! Dan hoort ze het.': 'eindacht' }],
    eindblijf: ['blij', 'Fijn. Dan ga ik nu iedereen vragen waar de gracht is. Ook als ik ernaast loop.',
      { weerzien: 'Gracht! Gracht! Hoort u dat? Thuis doet de hond er al aan mee.' }],
    eindkoffie: ['blij', 'Kof-fie. O! Die kan ik al! Waarom begon u daar niet mee?',
      { weerzien: 'Ik heb vandaag koffie besteld en ook koffie gekregen. Een grote dag.' }],
    eindstrand: ['blij', 'Dan zeg ik wel: "die plek met zand". Dat red ik ook zonder pijn.',
      { weerzien: 'Ik ben er geweest! Ik heb de buschauffeur alleen een schep laten zien.' }],
    eindacht: ['verbaasd', 'ACHT GRACHTEN! … Er draaiden zich drie mensen om. Eentje gaf me een hand.',
      { weerzien: 'Ik kan het nu met mijn mond vol. Dat is, denk ik, hoe het bedoeld is.' }],
  }),

  gesprek('toerist-delfts-blauw',
    { over: 'delft', titel: 'Eerst zwart en dan pas blauw', kenmerk: 'toerist', leeftijd: ['jong', 'volwassen', 'oud'],
      als: { plek: ['stad'], station: ['DT'] } }, {
    begin: ['verbaasd', 'Ik heb net zelf een tegeltje geschilderd! En weet u wat? Die verf is zwart!', {
     'Dat wordt blauw in de oven.': 'oven', 'Wat heb je geschilderd?': 'molen',
      'Zwart is ook mooi.': ['oven', 'Dat dacht ik ook! Maar ze zeiden: wacht maar tot hij uit de oven komt.'] }],
    oven: ['blij', 'Ja, dat zeiden ze. Dus je ziet niet wat je doet. En je mag ook niets uitvegen. Net als het leven.', {
     'Dat is een tegelspreuk.': 'spreuk', 'En je maakte een fout?': 'fout' }],
    molen: ['neutraal', 'Een molen. Hij heeft vijf wieken. Ik was aan het praten, en toen was er plek over.', {
     'Dan draait hij harder.': ['fout', 'Veel harder. Ik schrok er zelf van.'],
      'Vijf is een goed aantal.': ['fout', 'Dank u! Alleen ging het daarna mis.'] }],
    spreuk: ['blij', 'O! Had ik dat er maar op gezet! Nu staat er een koe naast de molen. Denk ik.', {
     'Denk je?': 'koe', 'Zet het op het volgende.': 'eindspreuk' }],
    fout: ['verbaasd', 'Mijn hand schoot uit. Het stond er, en het ging nooit meer weg. Dus heb ik er een vogel van gemaakt.', {
     'Slim gered.': ['vogel', 'Dat hielp maar even.'], 'Dat is kunst.': 'vogel' }],
    koe: ['neutraal', 'Hij heeft poten. Dat is zeker. Hoeveel, daar waren we het aan tafel niet over eens.', {
     'Het is ook lastig.': ['eindkoe', 'Vooral van opzij.'], 'Dan is het een tafel.': 'eindkoe' }],
    vogel: ['blij', 'Daarna schoot hij nog een keer uit. Dus nu is het een zwerm.', {
     'En de molen?': 'eindzwerm', 'Het wordt steeds beter.': ['eindzwerm', 'Het wordt in elk geval steeds voller.'] }],
    eindspreuk: ['blij', '"Je ziet pas wat je deed als het heet is geweest." Ja. Die hang ik op de wc.',
      { weerzien: 'De spreuk hangt er! Bezoek blijft er opvallend lang zitten.' }],
    eindkoe: ['blij', 'Dat zeg ik thuis gewoon: een Hollandse tafel, in een wei. Heel oud gebruik.',
      { weerzien: 'Hij is uit de oven! Hij is blauw! En het is toch een koe. Iedereen zag het meteen. Bijna.' }],
    eindzwerm: ['blij', 'Je ziet hem bijna niet meer. Maar je voelt dat hij er is. Achter al die vogels.',
      { weerzien: 'Hij hangt in de keuken. Mijn moeder zei: wat een mooie storm. Laat haar maar.' }],
  }),
];
