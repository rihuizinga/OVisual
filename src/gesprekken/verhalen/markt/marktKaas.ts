import { gesprek } from '@/lib/gesprek/schrijf';

export default [
  gesprek('kaas-jong-of-oud',
    { over: 'dagelijks', rol: 'markt', titel: 'Jong, belegen of oud', als: { plek: ['buiten'], bij: 'kaaskraam' } }, {
    begin: ['blij', 'Jong, belegen of oud? Ik heb het over kaas. Naar mensen vraag ik dat niet meer.', {
     'Niet meer?': 'nietmeer', 'Jong.': 'jong', 'Oud, met van die korreltjes.': 'oud' }],
    nietmeer: ['neutraal', 'Ik vroeg het een keer aan een mevrouw. Oud of jong? Ze zei: raad eens.', {
     'O nee. En toen?': 'raad', 'Wat had je moeten zeggen?': 'belegen' }],
    jong: ['blij', 'Zacht, vrolijk en nog nergens over nagedacht. Smelt al als je er lief naar kijkt.', {
     'Ik heb het over de kaas.': 'eindjong', 'Komt die gedachte later?': 'later' }],
    oud: ['blij', 'Kijk, een kenner. Die korreltjes zijn geen zout, wist je dat?', {
     'Wat zijn het dan?': 'korrel', 'Laat mij maar in de waan.': 'eindwaan' }],
    raad: ['verdrietig', 'Ik zei: goed gerijpt. Er viel een stilte. Je kon de luifel horen klapperen.', {
     'Au.': 'stilte', 'Dat is toch een compliment?': 'compliment' }],
    belegen: ['neutraal', 'Niks. Een stukje kaas omhooghouden en heel vriendelijk kijken. Dat had ik moeten doen.', {
     'Dat werkt altijd.': 'eindniks', 'Wat zei je wél?': 'raad' }],
    later: ['neutraal', 'Dat gaat vanzelf. Je legt hem op een plank, je draait hem af en toe om, en je laat hem met rust.', {
     'Dat zou ik ook wel willen.': 'eindplank', 'En hoe weet je wanneer hij klaar is?': 'klaar' }],
    korrel: ['blij', 'Kleine kristalletjes. Die komen er vanzelf in als een kaas lang genoeg heeft liggen nadenken.', {
     'Dus oud worden knispert.': 'eindknisper', 'En wanneer is hij zover?': 'klaar' }],
    stilte: ['blij', 'En toen begon ze te lachen. Zo hard dat de buurman van het brood kwam kijken.', {
     'Gelukkig.': 'eindlach', 'Komt ze nog weleens?': ['eindlach', 'Elke week. Ze zegt: hier is uw gerijpte klant.'] }],
    compliment: ['verbaasd', 'Dat zei ik ook! Tegen kaas is het het mooiste wat er is.', {
     'En hoe nam ze het op?': 'stilte', 'Volgende keer gewoon niks zeggen.': 'eindniks' }],
    klaar: ['neutraal/luisteren', 'Je klopt erop en je luistert. Hoe ouder, hoe dieper hij terugpraat.', {
     'Wat zegt hij dan?': 'eindklop',
      'Mag ik ook een keer kloppen?': ['eindklop', 'Met je knokkel, in gedachten. Hij is een beetje moe vandaag.'] }],
    eindjong: ['blij', 'Ik ook. Meestal.', { weerzien: 'Nog steeds jong? De kaas niet meer. Die is weer een week verder.' }],
    eindwaan: ['blij', 'Prima. Een beetje geheim hoort erbij, anders is het maar melk met geduld.',
      { weerzien: 'Ik zeg nog steeds niks over die korreltjes. Al kost het me moeite.' }],
    eindniks: ['blij', 'Goed idee. Zwijgen en kaas. Er zijn huwelijken op gebouwd.',
      { weerzien: 'Je zegt niks en je kijkt vriendelijk. Je hebt het door.' }],
    eindplank: ['blij', 'Een plank, een beetje koel, en af en toe iemand die je omdraait. Klinkt als vakantie.',
      { weerzien: 'Je ziet er uitgerust uit. Heeft iemand je omgedraaid?' }],
    eindknisper: ['blij', 'Ja! Mijn knieën ook. Vanaf nu noem ik dat kristallen.', { weerzien: 'Hoor je dat? Ik bukte net. Kristallen.' }],
    eindlach: ['blij', 'Sindsdien vraag ik gewoon: zacht of pittig? Al keek er laatst ook iemand vreemd op.',
      { weerzien: 'Zacht of pittig? De kaas, hè. Ik leer het nooit.' }],
    eindklop: ['neutraal', 'Meestal: ga weg, ik lig. En dan leg ik hem terug.',
      { weerzien: 'Ik heb net weer geklopt. Er was niemand thuis. Dat was een jonge.' }],
  }),

  gesprek('kaas-wie-maakt-de-gaten',
    { over: 'grappig', rol: 'markt', titel: 'Wie maakt de gaten?', als: { plek: ['buiten'], bij: 'kaaskraam' } }, {
    begin: ['blij/praten', 'Er stond hier net een kind dat vroeg wie de gaten in de kaas maakt. Weet jij het?', {
     'Een muis?': 'muis', 'Lucht, denk ik.': 'lucht', 'Wat heb jij gezegd?': 'gezegd' }],
    muis: ['neutraal', 'Dat zei het kind ook. Maar dan moet het een heel ronde muis zijn.', {
     'En heel netjes.': 'netjes', 'Goed, hoe zit het echt?': 'echt' }],
    lucht: ['blij', 'Bijna goed! Er zitten piepkleine beestjes in die gas maken. Belletjes, net als in prik.', {
     'Beestjes? In mijn kaas?': 'beestjes', 'Zei je dat ook tegen dat kind?': 'gezegd' }],
    gezegd: ['neutraal', 'Ik zei: dat doe ik zelf, elke avond, met een lepeltje. Ik was moe.', {
     'En dat werd geloofd?': 'geloof', 'En hoe zit het nou echt?': 'echt' }],
    netjes: ['blij', 'Ja, want er ligt nergens een kruimel. Zo iemand zou ik meteen aannemen.', {
     'Als wat? Kaasproever?': 'eindmuis', 'Maar het is dus geen muis.': 'echt' }],
    echt: ['neutraal', 'Bacteriën. Die maken gas, dat kan er niet uit, en dan zit er een belletje. Klaar, een gat.', {
     'Een boertje van een beestje.': 'boertje', 'Ik vond de muis leuker.': 'eindmuis' }],
    beestjes: ['blij', 'Goeie! Net als in yoghurt. Zonder die kleintjes was het maar een plas melk.', {
     'Dan zeg ik niks meer.': 'einddank', 'Zijn het er veel?': 'veel' }],
    geloof: ['verbaasd', 'Dat kind keek naar mijn handen, en toen naar al die kazen. En toen zei het: arme jij.', {
     'Ach, wat lief.': 'eindlepel',
      'En nu durf je niet meer terug.': ['eindlepel', 'Nee. Ik heb nu een lepeltje in mijn zak. Voor de zekerheid.'] }],
    boertje: ['blij', 'Zo ga ik het voortaan uitleggen. Ouders zullen niet blij zijn. Kinderen wel.', {
     'Dat is de juiste volgorde.': 'eindboer', 'En een kaas zonder gaten?': 'zonder' }],
    veel: ['verbaasd', 'Meer dan er mensen in Delft wonen, in één plakje. En nooit iemand die moppert over de drukte.', {
     'Daar kan de trein wat van leren.': 'eindtrein', 'Arme beestjes.': 'einddank' }],
    zonder: ['neutraal', 'Dan waren ze er rustig bij. Of beleefd. Dat kun je aan de buitenkant niet zien.', {
     'Beleefde kaas. Mooi.': 'eindboer', 'Dus een verrassing bij het snijden?': 'eindsnij' }],
    eindmuis: ['blij', 'Ik hou de vacature open. Klein, rond, netjes, en van nature nieuwsgierig.',
      { weerzien: 'Nog geen muis gemeld. Wel iemand van wie ik het niet zeker weet.' }],
    einddank: ['blij', 'Zeg ze anders even gedag voor je hapt. Doet niemand, ze zullen er blij mee zijn.',
      { weerzien: 'Je zwaaide naar de kaas. Ik zag het. Netjes.' }],
    eindlepel: ['blij', 'Volgende week vertel ik de waarheid. Of ik neem een grotere lepel.',
      { weerzien: 'Het kind was er weer. Met een lepeltje. Om te helpen.' }],
    eindboer: ['blij', 'Ik schrijf het op het bord. Nee, dat doe ik niet. Maar ik denk het wel.',
      { weerzien: 'Hoorde je dat? Nee? Dan was het een beleefde.' }],
    eindtrein: ['blij', 'Ja. Iedereen een eigen belletje om je heen. Dat zou wat zijn in de spits.',
      { weerzien: 'Was het vol in de trein? Denk aan de kaas. Die klaagt ook niet.' }],
    eindsnij: ['blij', 'Elke keer weer. Daarom snij ik nog altijd graag. Je bent de eerste die binnenkijkt.',
      { weerzien: 'Ik sneed er net eentje aan met een gat als een maan. Je was er bijna bij.' }],
  }),

  gesprek('kaas-de-waag',
    { over: 'delft', rol: 'markt', titel: 'Waar vroeger gewogen werd', als: { plek: ['buiten'], bij: 'kaaskraam' } }, {
    begin: ['neutraal/praten', 'Weet je dat er achter het stadhuis een gebouw staat dat alleen was om te wegen?', {
     'Een heel gebouw? Waarom?': 'waarom', 'De Waag!': 'kenner', 'Wat werd daar gewogen?': 'wat' }],
    waarom: ['neutraal', 'Omdat niemand elkaars weegschaal vertrouwde. Dus had de stad er zelf eentje.', {
     'Slim bedacht.': 'slim', 'En nu vertrouwen we jou?': 'vertrouw' }],
    kenner: ['blij', 'Kijk, jij hebt de bordjes gelezen. Dan weet je ook wat ze er op de schaal legden.', {
     'Nee, wat dan?': 'wat', 'Ik gokte maar wat, hoor.': 'gok' }],
    wat: ['blij', 'Alles wat per gewicht verhandeld werd. Ook kaas, tot in de tijd van mijn opa. De grote weegschaal hangt er nog.', {
     'Zou jij daar willen werken?': 'werken', 'En iedereen in de rij?': 'rij' }],
    slim: ['neutraal', 'Ja. Eén schaal voor iedereen. En als je boos was, was je boos op de stad.', {
     'Dat is niet veranderd.': 'eindboos', 'En iedereen in één rij?': 'rij' }],
    vertrouw: ['blij', 'Kijk naar dit gezicht. En kijk daarna naar de weegschaal, want die is geijkt.', {
     'Het gezicht niet?': 'eindgezicht', 'En als ik dan toch boos word?': 'eindboos' }],
    gok: ['blij', 'En dan nog goed ook. Zo ben ik ook in de kaas gekomen.', {
     'Door te gokken?': 'gegokt', 'En wat wogen ze daar?': 'wat' }],
    werken: ['neutraal', 'Een jaar, denk ik. Dan begint alles op een getal te lijken. Ook je vrienden.', {
     'Wat voor getal ben ik dan?': 'eindgetal',
      'Je staat liever buiten.': ['eindbuiten', 'Ja. Hier waait het gewicht er een beetje af.'] }],
    rij: ['blij', 'Met karren en vaten, stel ik me zo voor. En altijd eentje die riep dat het sneller moest.', {
     'Die staat er nog steeds.': 'eindrij',
      'Hadden ze maar nummertjes.': ['eindrij', 'Dan had er vast ook iemand het zijne laten vallen.'] }],
    gegokt: ['blij', 'Ik zou een week helpen. Er was iemand ziek. Ik weet niet meer wie, en ook niet hoelang geleden.', {
     'En nu is het jouw kraam.': 'eindweek',
      'Weet die zieke dat?': ['eindweek', 'Die verkoopt nu zonnebrillen, aan zee. Dus het is goed gekomen.'] }],
    eindboos: ['blij', 'Daar hebben ze een stadhuis voor. Dat staat er handig tegenover, dan hoef je niet ver.',
      { weerzien: 'Ben je nog boos op iemand? Het stadhuis staat er nog, hoor.' }],
    eindgezicht: ['blij', 'Dat wordt elk jaar een beetje zwaarder. Daar is geen sticker voor.',
      { weerzien: 'Je kijkt weer naar de weegschaal. Vertrouw je mijn gezicht nog niet?' }],
    eindgetal: ['blij', 'Een heel getal. Geen half, geen ongeveer. Ik rond je niet af.',
      { weerzien: 'Nog steeds een heel getal? Mooi. Laat je door niemand afronden.' }],
    eindbuiten: ['blij', 'Na de kaas hebben er zelfs fietsen in gestaan. In Delft wordt alles ooit een keer fietsenstalling.',
      { weerzien: 'Ik ben nog even langs de Waag gelopen. Geen fiets te zien. Er wordt nu gegeten.' }],
    eindrij: ['blij', 'Eeuwen oud, en we schuifelen nog steeds op dezelfde manier naar voren.',
      { weerzien: 'Er was net een rij van drie. Eentje zuchtte. Het was net vroeger.' }],
    eindweek: ['blij', 'Als iemand vraagt of je een week kunt helpen, trek dan goede schoenen aan.',
      { weerzien: 'Heb je volgende week iets? Nee, wacht. Ik vraag niks. Dat is veiliger.' }],
  }),

  gesprek('kaas-geur-in-de-trein',
    { over: 'treinen', rol: 'markt', titel: 'Kaas in een volle trein', als: { plek: ['buiten'], bij: 'kaaskraam' } }, {
    begin: ['neutraal/praten', 'Ga je straks met de trein? Dan moet ik je waarschuwen voor de oude.', {
     'De oude kaas?': 'kaas', 'Waarom, wat doet hij?': 'ruikt', 'Ik ben met de fiets.': 'fiets' }],
    kaas: ['blij', 'Ja, niet de oude man van de tram. Die is lief. De kaas is een ander verhaal.', {
     'Vertel.': 'ruikt', 'Is hij zo sterk?': 'sterk' }],
    ruikt: ['neutraal', 'Hij gaat praten. Bij het eerste station nog zacht. Bij het derde kent de hele coupé hem.', {
     'Heb je dat meegemaakt?': 'mee', 'Dan zit je wel lekker ruim.': 'ruim' }],
    fiets: ['blij', 'Mooi. In de wind heeft niemand er last van, behalve wie achter je rijdt.', {
     'Dan fiets ik extra hard.': 'eindfiets', 'Niemand? Ook geen honden?': 'hond' }],
    sterk: ['verbaasd', 'Hij lag een keer een nacht in mijn auto. De auto heeft het er nog steeds over.', {
     'Welke auto rijd je nu?': 'auto', 'Zo eentje neem je niet mee op reis.': 'mee' }],
    mee: ['neutraal', 'Eén keer. Drie haltes. Iemand keek onder zijn eigen schoen. Toen de buurman ook.', {
     'En jij zei niks?': 'niks', 'O, wat pijnlijk.': 'schoenen' }],
    ruim: ['blij', 'Dat dacht ik ook. Maar er kwam juist iemand naast me zitten. Met een zak crackers.', {
     'Dat meen je niet.': 'cracker', 'Dat is lef.': ['cracker', 'Vond ik ook. Ik heb meteen mijn tas voor hem opgepakt.'] }],
    hond: ['blij', 'Die komen mee. Je gaat met één kaas weg en je komt thuis met een roedel.', {
     'Klinkt als een goede dag.': 'eindhond', 'Dan toch maar de trein.': 'ruikt' }],
    auto: ['blij', 'Dezelfde. Ik rij met het raam open. In de winter ook. Je raakt gehecht.', {
     'Aan de auto of aan de lucht?': 'eindauto', 'Goed voor de longen.': ['eindauto', 'En goed tegen lifters.'] }],
    niks: ['neutraal', 'Ik keek ook onder mijn schoen. Heel lang. Ik heb die schoen nog nooit zo goed bekeken.', {
     'Dat had ik ook gedaan.': 'eindschoen', 'En toen kwam de conducteur?': 'conducteur' }],
    schoenen: ['verdrietig', 'Er is iemand om uitgestapt. Een halte te vroeg, denk ik. Aan de schoenen lag het niet.', {
     'Dat zul je nooit goedmaken.': 'eindschoen', 'En de conducteur?': 'conducteur' }],
    cracker: ['blij', 'Hij zei: ik ruik dat wij samen moeten reizen. We zijn elkaar nooit meer kwijtgeraakt.', {
     'Van een kaas een vriend.': 'eindcracker', 'En wat zei de rest?': ['eindcracker', 'Die vroeg of er nog een cracker was.'] }],
    conducteur: ['blij', 'Die snoof, keek mij aan, en zei: belegen? Ik zei: ouder. Hij knikte met respect.', {
     'Een vakman.': 'eindknik',
      'Er staat vast niets over in de regels.': ['eindknik', 'Nee, dat heb ik nagekeken. Er staat alleen iets over fietsen.'] }],
    eindfiets: ['blij', 'Precies. En in de bocht even omkijken of er nog iemand achter je zit. Meestal niet.',
      { weerzien: 'Nog mensen ingehaald? Of vielen ze vanzelf af?' }],
    eindhond: ['blij', 'De beste. Alleen de weg naar huis duurt langer, want iedereen moet even aan een paal.',
      { weerzien: 'Je bent alleen! Geen enkele hond. Blijf hier even staan, dan verandert dat.' }],
    eindauto: ['blij', 'Aan allebei. En ik ben hem in een parkeergarage nog nooit kwijt geweest.',
      { weerzien: 'De auto staat om de hoek. Welke hoek? Dat ruik je zo.' }],
    eindschoen: ['neutraal', 'Dus als er ooit iemand in de trein naar zijn schoen kijkt: kijk even in de tas ernaast.',
      { weerzien: 'Je keek net naar je schoen. Dat was ik niet. Dat was de oude.' }],
    eindcracker: ['blij', 'Hij komt hier nog elke week langs. Zijn zak crackers steekt altijd uit zijn jas.',
      { weerzien: 'Je hebt hem net gemist, die van de crackers. Je ziet nog waar hij stond.' }],
    eindknik: ['blij', 'Een goede doos met een deksel is wel zo aardig. Voor iedereen, ook voor de kaas.',
      { weerzien: 'Goede reis gehad? Zonder dat er mensen verhuisden?' }],
  }),

  gesprek('kaas-de-rode-jas',
    { over: 'ontmoeting', rol: 'markt', titel: 'De kaas met de rode jas', als: { plek: ['buiten'], bij: 'kaaskraam' } }, {
    begin: ['blij/kijken', 'Allemaal geel, en dan die rode ertussen. Iedereen wijst hem aan, niemand durft iets te vragen.', {
     'Waarom is hij rood?': 'jas', 'Hij valt wel op, ja.': 'opvallen', 'Zou hij het erg vinden?': 'erg' }],
    jas: ['neutraal', 'Dat is alleen zijn jas. Een laagje eromheen, zodat hij niet uitdroogt. Vanbinnen is hij geel.', {
     'Eet je die jas ook op?': 'opeten', 'Dus hij is net als de rest.': 'rest' }],
    opvallen: ['blij', 'Mijn moeder deed dat ook. Rode jas, in een dorp vol bruin. Je zag haar al bij de brug.', {
     'Was ze trots?': 'moeder', 'Vonden mensen dat gek?': 'dorp' }],
    erg: ['neutraal', 'Ik denk van niet. Hij ligt altijd vooraan. Achteraf wil iedereen met hem op de foto.', {
     'Er zijn mensen die dat ook hebben.': 'opvallen', 'En die gele dan?': 'gele' }],
    opeten: ['verbaasd', 'Nee! Al was er iemand die het deed. Hij zei: stevig ding. Ik zei: dat was de verpakking.', {
     'En leefde hij nog?': 'eindjas', 'Dat had mij kunnen gebeuren.': ['eindjas', 'Dan had je het nu geweten. Rood eraf, geel erin.'] }],
    rest: ['blij', 'Ja en nee. Zachtjes van smaak, en toch met een beetje zout. Hij schreeuwt alleen aan de buitenkant.', {
     'Zo ken ik er ook een.': 'ken', 'En de gele?': 'gele' }],
    moeder: ['blij', 'Ze zei: dan hoef je me nooit te zoeken. En dat klopte. Op de markt was ik haar nooit kwijt.', {
     'Wat een fijn mens.': 'eindmoeder', 'Heb jij die jas nog?': 'bewaard' }],
    dorp: ['neutraal', 'Een beetje. Tot de winter dat het mistte. Toen liep iedereen achter haar aan naar huis.', {
     'Achter die jas aan.': 'eindmoeder', 'Is hij er nog, die jas?': 'bewaard' }],
    gele: ['blij', 'Die doen het werk. Die gaan op brood, in de saus, over de ovenschotel. En nooit een foto.', {
     'Ik neem het op voor de gele.': 'eindgeel', 'Zal ik er een foto van maken?': 'eindfoto' }],
    ken: ['blij', 'Neem die mee naar de markt. Zulke mensen moet je naast een kaas zetten, dan begrijpen ze zichzelf.', {
     'Dat ga ik doen. Zonder uitleg.': 'eindken',
      'Volgens mij ben ik het zelf.': ['eindken', 'Dan sta je er nu al naast. Voel je iets?'] }],
    bewaard: ['neutraal', 'Hij hangt in de gang. Hij past me niet. Maar als ik thuiskom, zie ik hem al door het raam.', {
     'Dan ben je er.': 'eindgang', 'Dat is een mooie plek.': ['eindgang', 'Ja hè? Op een haakje, klaar om te gaan.'] }],
    eindjas: ['blij', 'Hij kwam terug, hoor. Hij vroeg of hij hem ook in het groen kon proberen.',
      { weerzien: 'Eerst de jas uit, dan aan tafel. Dat geldt voor iedereen, ook voor kaas.' }],
    eindmoeder: ['blij', 'En nu heb ik een kraam met een rode ertussen. Dat is geen toeval, denk ik nu ik het zeg.',
      { weerzien: 'Ik heb hem vandaag in het midden gelegd. Zij zou het goed vinden.' }],
    eindgeel: ['blij', 'Mooi. Ik zal het ze zeggen. Ze worden er vast een beetje geler van.',
      { weerzien: 'De gele vroegen naar je. Nou ja. Ze lagen er blij bij.' }],
    eindfoto: ['blij', 'Doe maar. Allemaal even lachen! Ja, zo kijken ze altijd.',
      { weerzien: 'Ben je er voor de familiefoto? Ze liggen al klaar.' }],
    eindken: ['blij', 'Goed zo. En geen zorgen. Hoe harder de jas, hoe zachter de binnenkant. Meestal.',
      { weerzien: 'Heb je die ander meegenomen? Nee? Of sta ik er nu mee te praten?' }],
    eindgang: ['neutraal', 'Ja. Nou. Zo sta je kaas te verkopen, en zo sta je in de gang van je moeder.',
      { weerzien: 'Ik heb je over die jas verteld, hè? Hij hangt er nog. Ik heb vanochtend gedag gezegd.' }],
  }),
];
