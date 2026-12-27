import { gesprek } from '@/lib/gesprek/schrijf';

export default [
  gesprek('brood-wie-krijgt-het-kapje',
    { over: 'grappig', rol: 'markt', titel: 'Wie krijgt het kapje?', als: { plek: ['buiten'], bij: 'broodkraam' } }, {
    begin: ['blij/praten', 'Even een belangrijke vraag. Wie krijgt er bij jou thuis het kapje?', {
     'Ik! Altijd ik.': 'ik', 'Niemand wil het.': 'niemand', 'Is dat belangrijk?': 'belangrijk' }],
    ik: ['blij', 'Zonder ruzie? Of eet je het stiekem op, in de keuken, voor iemand het ziet?', {
     'Stiekem natuurlijk.': 'stiekem', 'Er is niemand anders.': 'alleen', 'We hebben een rooster.': 'rooster' }],
    niemand: ['verbaasd', 'Dan ligt er dus altijd eentje onder in de zak. Droog en alleen, te wachten.', {
     'Je zegt het zo zielig.': 'zielig', 'Dat zijn er nu vier.': 'vier' }],
    belangrijk: ['neutraal', 'Je kunt een heel huis begrijpen als je weet wie het kapje eet.', {
     'Dan ben ik het.': 'ik', 'En als niemand het eet?': 'niemand' }],
    stiekem: ['blij', 'Met boter?', {
     'Met véél boter.': 'eindboter', 'Droog. Er was geen tijd.': ['eindboter', 'Dat is geen eten. Dat is een sprint.'] }],
    alleen: ['neutraal', 'Dan heb je er twee. Voorkant en achterkant. Dat is een rijk leven, hoor.', {
     'Zo had ik het nog niet bekeken.': 'eindrijk', 'Ik deel ze soms met de buurvrouw.': 'buur' }],
    rooster: ['verbaasd', 'Op papier? Aan de koelkast?', {
     'Met een magneet. En handtekeningen.': 'eindrooster',
      'In mijn hoofd. Daar win ik altijd.': ['eindrooster', 'Dan is het geen rooster. Dan is het een regering.'] }],
    zielig: ['blij', 'Het is het enige stuk met een rug. De rest is maar midden.', {
     'Goed, ik geef het een kans.': 'eindkans', 'Wat moet ik er dan mee?': 'soep' }],
    vier: ['verbaasd', 'Vier! Dat is geen restje meer. Dat is een vergadering.', {
     'Wat doe ik ermee?': 'soep', 'Ik ga ze voorstellen aan de soep.': 'eindsoep' }],
    buur: ['blij', 'En zij is er dan blij mee?', {
     'Ze bakt er iets van. Ik krijg de helft terug.': 'eindbuur',
      'Dat heb ik nooit durven vragen.': ['eindbuur', 'Vraag het eens. Of kijk of er kruimels op haar mat liggen.'] }],
    soep: ['blij', 'In stukjes, een pan, een beetje olie, en je strooit het over de soep. Dan heet het ineens iets Frans.', {
     'Dat klinkt als werk.': ['eindkans', 'Valt mee. Een pan, en één liedje lang roeren.'], 'Ik zet vanavond een pan op.': 'eindsoep' }],
    eindboter: ['blij', 'Zo hoort het. En daarna de zak dichtvouwen alsof er niks gebeurd is.',
      { weerzien: 'Er zit een kruimel op je kraag. Ik heb niks gezien.' }],
    eindrijk: ['blij', 'Andere mensen moeten erover onderhandelen. Jij hoeft alleen maar te kiezen.',
      { weerzien: 'En? Voorkant of achterkant, vanochtend?' }],
    eindrooster: ['blij', 'Ik hoop dat er ook vakantiedagen in staan. Voor het kapje, bedoel ik.',
      { weerzien: 'Wie is er vandaag aan de beurt? Jij weer? Wat een toeval.' }],
    eindkans: ['blij', 'Meer vraagt hij niet. Rooster hem even, dan voelt hij zich nuttig.',
      { weerzien: 'Hoe gaat het tussen jou en het kapje? Neem rustig de tijd.' }],
    eindsoep: ['blij', 'Kijk, dat is een mooi einde voor een brood. Iedereen wordt er warm van.',
      { weerzien: 'Was er soep? Aan je gezicht te zien was er soep.' }],
    eindbuur: ['blij', 'Aan een kapje kun je zien of iemand goede buren heeft. Hou die.',
      { weerzien: 'Doe de buurvrouw de groeten. Zeg maar: van het brood.' }],
  }),

  gesprek('brood-de-koornbeurs',
    { over: 'delft', rol: 'markt', titel: 'Eerst vlees, toen graan', als: { plek: ['buiten'], bij: 'broodkraam' } }, {
    begin: ['neutraal/praten', 'Vlak achter dit plein staat de Koornbeurs. Daar ging het vroeger om graan. Mijn soort gebouw.', {
     'Een beurs voor koren?': 'koren', 'Met die koeienkoppen aan de gevel?': 'koppen', 'Hoe kom ik daar?': 'weg' }],
    koren: ['neutraal', 'Ja. Handelaren met een handje graan. Ruiken, bijten, knikken. En dan was het rond.', {
     'Kun jij dat ook, ruiken?': 'ruiken', 'Geen papier erbij?': 'papier' }],
    koppen: ['blij', 'Goed gezien! Want eerst was het een vleeshal. Het graan kwam pas veel later.', {
     'Dus eerst het beleg.': 'beleg', 'En de koppen mochten blijven.': 'blijven' }],
    weg: ['neutraal', 'Een steegje door, naar het water. Kijk omhoog, want er hangen dierenkoppen aan de gevel.', {
     'Dierenkoppen? Voor graan?': 'koppen2', 'Ik loop altijd met mijn neus omlaag.': 'omlaag' }],
    koppen2: ['blij', 'Voor het vlees! Dat was er het eerst. Toen kwam het graan, en niemand had een ladder.', {
     'Dus eerst het beleg.': 'beleg', 'Ik ga er straks heen.': 'eindkoppen' }],
    ruiken: ['blij', 'Ik ruik of een brood vanochtend of gisteren is. En of iemand thuis een oven heeft die liegt.', {
     'Een oven die liegt?': 'oven', 'Wat ruik je aan mij?': 'eindtrein' }],
    papier: ['neutraal', 'Een hand geven. Daar zat dan stof van het graan aan. Zo wist iedereen wie er iets verkocht had.', {
     'Dat is nog eens een bonnetje.': 'eindhand', 'Had jij dat gekund?': 'ruiken' }],
    beleg: ['blij', 'Ha! Eerst het beleg, toen het brood. Ik sta hier al jaren en dat heb ik nooit bedacht.', {
     'Je mag hem gebruiken.': 'eindbeleg',
      'Nu nog iemand voor de boter.': ['eindbeleg', 'Die zit al jaren aan de overkant. Kaas. Dat is bijna boter.'] }],
    blijven: ['neutraal', 'Gelukkig wel. Een stad die niks weggooit, heeft altijd iets te vertellen.', {
     'Zo ruimt mijn vader ook op.': 'eindvader', 'Ik ga eens omhoogkijken.': 'eindkoppen' }],
    omlaag: ['blij', 'Dan ken je de keien goed. Maar in Delft zit het mooiste boven de deuren.', {
     'Zoals wat?': 'deuren', 'Dan moet ik wel uitkijken voor de gracht.': 'eindgracht' }],
    oven: ['neutraal', 'Die zegt dat hij heet is. En dan is hij het niet. Ik ken er een paar. Ik noem geen namen.', {
     'De mijne staat er vast bij.': 'eindoven',
      'Hoe kom je daarachter?': ['eindoven', 'Een los thermometertje erin. Dan is het snel uit met de praatjes.'] }],
    deuren: ['blij', 'Leeuwen, jaartallen, een engel met een afgebroken neus. En boven een deur een keer: mijn schoonzoon, op een ladder.',
      {
     'Was die ook oud?': 'eindladder',
      'Hij hield de boel in stand.': ['eindladder', 'Met een kwast in de ene hand en een broodje in de andere.'] }],
    eindkoppen: ['blij', 'Doe ze de groeten. Ze kijken al eeuwen uit op het water en krijgen zelden bezoek.',
      { weerzien: 'Heb je ze gezien? Ze kijken een beetje verbaasd, vind je ook niet?' }],
    eindtrein: ['blij', 'Een beetje buitenlucht. Een beetje trek. Dat laatste ruik ik bij iedereen, dat is mijn vak.',
      { weerzien: 'Je hebt weer trek. Ik zei nog niks, ik snoof alleen.' }],
    eindhand: ['blij', 'Het beste. Alleen moet je daarna niet in je haar zitten, dan verkoop je de rest van de dag.',
      { weerzien: 'Hand geven? Pas op, er zit weer handel aan.' }],
    eindbeleg: ['blij', 'Eerst het beleg, toen het brood! Ik ga het zo aan de kaas vertellen.',
      { weerzien: 'Ik heb jouw grap verteld. Drie keer. Bij de derde lachte er iemand.' }],
    eindvader: ['blij', 'Dan heeft hij vast nog een doos met snoeren. Zeg maar dat het erfgoed is.',
      { weerzien: 'Heeft je vader weer iets bewaard? Mooi. Over een eeuw komen ze kijken.' }],
    eindgracht: ['neutraal', 'Drie stappen kijken, drie stappen lopen. Zo blijf je hier droog.',
      { weerzien: 'Je bent droog! Dan kun je het. Omhoogkijken met beleid.' }],
    eindoven: ['neutraal', 'Wees niet boos op hem. Hij doet zijn best, hij schept alleen een beetje op.',
      { weerzien: 'Hoe is het met die oven van je? Al iets toegegeven?' }],
    eindladder: ['blij', "Dat vond hij zelf ook, daarboven. Er stond een hele groep foto's van hem te maken.",
      { weerzien: 'Je kijkt al omhoog. Zie je wel, je went eraan.' }],
  }),

  gesprek('brood-midden-in-de-nacht',
    { over: 'werk', rol: 'markt', titel: 'Opstaan als iedereen slaapt', als: { plek: ['buiten'], bij: 'broodkraam' } }, {
    begin: ['neutraal', 'Als ik iets raars zeg, komt dat doordat mijn dag al heel lang bezig is.', {
     'Hoe vroeg sta jij op?': 'vroeg', 'Je ziet er fris uit.': 'fris', 'Zeg eens iets raars.': 'raar' }],
    vroeg: ['neutraal', 'Zo vroeg dat ik mensen tegenkom die nog naar bed moeten. We groeten elkaar beleefd.', {
     'Wie heeft er dan gelijk?': 'gelijk', 'Is dat niet eenzaam?': 'eenzaam' }],
    fris: ['blij', 'Dat is meel. Dat lijkt op een goede nachtrust als het licht erop valt.', {
     'Ik ga het ook proberen.': 'eindmeel', 'Hoelang ben je dan al op?': 'vroeg' }],
    raar: ['neutraal', 'Een brood is een huis voor lucht. Zo. Daar sta je dan.', {
     'Dat is eigenlijk best mooi.': 'huis', 'Je moet echt naar bed.': 'bed' }],
    gelijk: ['blij', 'Geen idee. Zij hebben gedanst en ik heb warm brood. Soms ruilen we een verhaal.', {
     'Wat voor verhaal?': 'verhaal', 'Ik zou voor het brood gaan.': 'eindwarm' }],
    eenzaam: ['neutraal', 'Een beetje stil. Maar dan gaat de oven open, en het hele huis ruikt alsof er iemand jarig is.', {
     'Daar zou ik voor opstaan.': 'eindwarm', 'En je familie slaapt?': 'familie' }],
    huis: ['blij', 'Vind je? Ik heb er een heleboel. Een korst is een brood dat zijn jas aanhoudt.', {
     'Heb je die ooit opgeschreven?': 'boekje', 'Bij die vorige was je beter.': 'eindkorst' }],
    bed: ['blij', 'Vanmiddag. Na het opruimen slaap ik een uur, met mijn schoenen nog aan.', {
     'Zie je je familie dan nog wel?': 'familie', 'Niet midden in een gesprek, hoop ik.': 'eindslaap' }],
    verhaal: ['blij', 'Er was een jongen die zijn schoenen kwijt was, en een meisje dat drie schoenen had. Reken maar uit.', {
     'Zijn ze nog samen?': 'eindschoen',
      'En die derde schoen?': ['eindschoen', 'Die was van niemand. Daar maken ze nu nog grappen over.'] }],
    familie: ['blij', 'Er staat een briefje op tafel. Kus erop, en eronder: vergeet je eigen boterham niet.', {
     'En vergeet je die?': 'boterham', 'Dat is lief.': 'eindbriefje' }],
    boekje: ['neutraal', 'Op broodzakken. Dus ze zijn allemaal de stad in. Ergens in Delft ligt mijn hele oeuvre in een keukenla.', {
     'Dan hoop ik dat iemand ze leest.': 'eindlade',
      'Ik zal thuis eens in de la kijken.': ['eindlade', 'Onder de elastiekjes. Daar ligt alles.'] }],
    boterham: ['verbaasd', 'Elke keer. Een hele kraam vol, en om elf uur een maag die roept.', {
     'Eet nu dan even iets.': 'eindeet', 'Dat briefje heeft dus gelijk.': 'eindbriefje' }],
    eindmeel: ['blij', 'Een heel klein beetje, op je wangen. Niet op je zwarte jas, want dan is het gewoon meel.',
      { weerzien: 'Jij ziet er ook fris uit. Is dat slaap of is dat van mij?' }],
    eindwarm: ['blij', 'Je bent welkom. Neem een kussen mee, want tussen het rijzen door is het vooral wachten.',
      { weerzien: 'Je bent er niet geweest vannacht. Je sliep, hè? Heel verstandig.' }],
    eindkorst: ['neutraal', 'De eerste is altijd het beste. Daarna gaat het bergafwaarts tot de lunch.',
      { weerzien: 'Ik heb er weer een. Nee, laat maar. Ik bewaar hem voor vannacht.' }],
    eindslaap: ['neutraal', 'Welnee. Ik val nooit in slaap terwijl ik… Grapje. Je schrok wel even.',
      { weerzien: 'Hm? Ja! Ik was er. Ik had alleen mijn ogen even dicht.' }],
    eindschoen: ['blij', 'Ze lopen hier soms samen over de markt. Allebei met schoenen aan. Ik let erop.',
      { weerzien: 'Ze waren er net! Vier voeten, vier schoenen. Alles klopt.' }],
    eindbriefje: ['blij', 'Ik bewaar ze allemaal. Er zit er altijd eentje in mijn schort. Daar word ik niet koud van.',
      { weerzien: 'Vandaag stond er: en zing niet zo hard bij de oven. Ik wist niet dat ze dat hoorden.' }],
    eindlade: ['blij', 'Als je er eentje vindt over een bolletje met heimwee: die was van mij.',
      { weerzien: 'Nog in de la gekeken? Er moeten er honderden zijn. Of drie.' }],
    eindeet: ['blij', 'Goed. Ik zoek een moment. Dat zei ik gisteren ook, maar toen keek jij er niet bij.',
      { weerzien: 'Ik heb gegeten! Staand, met één hand. Maar het telt.' }],
  }),

  gesprek('brood-gesneden-of-heel',
    { over: 'dagelijks', rol: 'markt', titel: 'Gesneden of heel?', als: { plek: ['buiten'], bij: 'broodkraam' } }, {
    begin: ['neutraal/praten', 'Er zijn twee soorten mensen. Gesneden, en heel. Welke ben jij?', {
     'Gesneden. Lekker makkelijk.': 'gesneden', 'Heel. Ik snij zelf.': 'heel', 'Ik trek er gewoon een stuk af.': 'trekker' }],
    gesneden: ['blij', 'Eerlijk. Je wilt gewoon slapen, brood, trein. Daar is niks mis mee.', {
     'Alleen zijn de plakken nooit dik genoeg.': 'dik', 'Klinkt wel een beetje saai.': 'saai' }],
    heel: ['blij', 'Een ambachtsmens. En worden ze ook recht?', {
     'Kaarsrecht.': 'recht', 'Van boven dun en van onder een drempel.': 'drempel' }],
    trekker: ['verbaasd', 'Een trekker! Een derde soort. Ik had van jullie gehoord.', {
     'We zijn met velen.': 'velen', 'Dat mag thuis alleen niet.': 'zicht' }],
    dik: ['neutraal', 'Dan leg je er twee op elkaar en noem je het één. Dat doet iedereen, niemand vertelt het.', {
     'En dan dubbel beleg.': 'einddubbel', 'Zal ik toch maar zelf gaan snijden?': 'les' }],
    saai: ['blij', 'Saai is dat er op dinsdagochtend gewoon een boterham is. Daar kun je een leven op bouwen.', {
     'Zo klinkt het als poëzie.': 'eindsaai', 'Toch wil ik het een keer zelf proberen.': 'les' }],
    recht: ['neutraal', "Dat zegt iedereen. En dan zie ik later de foto's.", {
     'Goed. Er zit een helling in.': 'drempel', 'De mijne kunnen in een museum.': 'eindmuseum' }],
    drempel: ['blij', 'Dan snij je te hard. Laat het mes het werk doen, jij gaat alleen mee.', {
     'Dat zei mijn rijleraar ook.': 'eindles', 'Doe eens voor?': 'les' }],
    velen: ['blij', 'En jullie herkennen elkaar aan de kruimels, zeker?', {
     'We knikken naar elkaar.': 'eindknik',
      'En aan de warme handen.': ['eindknik', 'Ja! Daar kun je er in de winter een van vasthouden.'] }],
    zicht: ['neutraal', 'Van wie niet? Wie durft er iets te zeggen van een mens met een warm stuk brood?', {
     'Mijn oma.': 'oma', 'Niemand, als ik ook iets afscheur voor hen.': 'eindknik' }],
    les: ['blij', 'Heen en weer, en zachtjes neuriën. Bij een marsje wordt het hoekig. Een wals geeft mooie plakken.', {
     'Eén, twee, drie. Eén, twee, drie.': 'eindwals',
      'Ik kan niet zingen.': ['eindwals', 'Dat hindert het brood niet. Dat heeft geen oren, alleen een korst.'] }],
    oma: ['neutraal', 'Dan leg ik mijn handen op tafel en zeg ik niks. Oma gaat boven brood.', {
     'Boven alles.': 'eindoma', 'Ze doet het zelf ook, hoor.': ['eindoma', 'Ha! Dan weet ik van wie je het hebt.'] }],
    einddubbel: ['blij', 'Dan heb je een torentje. In Delft valt dat niet op, zolang het maar een beetje scheef staat.',
      { weerzien: 'Hoe hoog was hij vandaag? Bleef hij staan?' }],
    eindsaai: ['blij', 'Ik zet het op een tegeltje. Er moet nog ergens een muur zijn zonder.',
      { weerzien: 'Is er vandaag gewoon een boterham geweest? Mooi. Dan is alles in orde.' }],
    eindmuseum: ['blij', 'Met een touwtje ervoor, en een bordje: niet aanraken, wel ruiken.',
      { weerzien: 'Hoe loopt het museum? Veel bezoek aan het ontbijt?' }],
    eindles: ['blij', 'Zie je. Autorijden, brood snijden, het is hetzelfde. Niet knijpen, en vooruit kijken.',
      { weerzien: 'Geslaagd? Laat je vingers eens zien. Tien. Heel goed.' }],
    eindknik: ['blij', 'Mooi volk. Als ik er vandaag eentje zie, knik ik terug. Namens de korst.',
      { weerzien: '(knikt langzaam) Ik zie kruimels. Welkom terug.' }],
    eindwals: ['blij', 'En doe het raam dicht, anders willen de buren ook een plakje.',
      { weerzien: 'Eén, twee, drie… Je neuriet het nog. Dan zijn ze recht geworden.' }],
    eindoma: ['blij', 'Doe haar de groeten, en laat haar het eerste stuk trekken.', { weerzien: 'Hoe is het met oma? Trekt ze nog?' }],
  }),

  gesprek('brood-gerrit-in-de-koelkast',
    { over: 'hobby', rol: 'markt', titel: 'Het deeg dat Gerrit heet', als: { plek: ['buiten'], bij: 'broodkraam' } }, {
    begin: ['blij/praten', 'Ik heb thuis een potje in de koelkast staan. Dat leeft. Het heet Gerrit.', {
     'Wat leeft er in jouw koelkast?!': 'desem', 'Waarom Gerrit?': 'naam', 'Bij mij leeft er ook van alles.': 'alles' }],
    desem: ['blij', 'Desem. Meel en water dat uit zichzelf is gaan bruisen. Daar laat je brood mee rijzen.', {
     'En dat blijft leven?': 'voeren', 'En dan noem je het Gerrit.': 'naam' }],
    naam: ['neutraal', 'Hij doet niks tot je hem eten geeft, en dan bromt hij. Zo was mijn oom ook.', {
     'Weet je oom dit?': 'oom', 'Wat eet Gerrit dan?': 'voeren' }],
    alles: ['blij', 'Dat is schimmel. Die heeft niemand uitgenodigd. Gerrit is familie.', {
     'En wat ís hij dan?': 'desem', 'De mijne betaalt ook geen huur.': 'eindhuur' }],
    voeren: ['neutraal', 'Een lepel meel, een slok water, en je praat een beetje. Dat laatste hoeft niet, maar het is wel zo netjes.', {
     'En als je op vakantie gaat?': 'vakantie', 'Wat zeg je dan zoal?': 'praten' }],
    oom: ['blij', 'Ja. Hij was eerst beledigd. Toen kreeg hij het eerste brood. Hij zei: ik smaak goed.', {
     'Twee Gerrits aan tafel.': 'eindoom', 'Lijken ze echt op elkaar?': ['eindoom', 'Allebei rond, en allebei wat zuur voor de koffie.'] }],
    vakantie: ['verbaasd', 'Dan heb je oppas nodig. Mijn zus heeft hem een week gehad. Ze belde om de dag.', {
     'Ging het goed?': 'zus', 'Oppas voor deeg?': 'oppas' }],
    praten: ['neutraal', "Wat er op de markt was. Of het druk was. Hij zegt bloep. Meer heb ik na zo'n dag niet nodig.", {
     'Dat is een goed gesprek.': 'eindbloep', "Ik wil ook zo'n Gerrit.": 'eigen' }],
    zus: ['blij', 'Hij was over de rand geklommen. Ze zei: hij wilde naar huis. Ze had hem tegengehouden met een schoteltje.', {
     'Dappere zus.': 'eindzus', 'Dappere Gerrit.': ['eindzus', 'Dat vond de rest van de familie ook. Er is over gestemd.'] }],
    oppas: ['blij', 'Er lag een hele lijst bij. Niet te warm. Niet te veel. En niet laten schrikken van de mixer.', {
     'En heeft je zus het gered?': 'zus', 'Dan begin ik liever met een eigen potje.': 'eigen' }],
    eigen: ['blij', 'Meel, water, een schoon potje, en een week geduld. En dan moet je een naam bedenken.', {
     'Ik noem hem naar mijn baas.': 'eindbaas', 'Bruisende Bea.': 'eindbea' }],
    eindhuur: ['blij', 'Dan moet je streng zijn. Alles met haren eruit, en alleen wie brood maakt mag blijven.',
      { weerzien: 'Koelkast al opgeruimd? Of hebben ze nu een vakbond?' }],
    eindoom: ['blij', 'Met kerst zitten ze naast elkaar. De een in een potje, de ander in een trui.',
      { weerzien: 'Mijn oom was hier net. Hij vroeg eerst hoe het met de ander was.' }],
    eindbloep: ['blij', 'Ja. Geen advies, geen telefoon, alleen bloep. Er zijn mensen die daar een cursus voor volgen.',
      { weerzien: 'Ik heb Gerrit over je verteld. Hij zei bloep. Dat is positief.' }],
    eindzus: ['blij', 'Ze praten nu ook samen, die twee. Als ik bel, vraagt ze eerst naar hem.',
      { weerzien: 'Mijn zus wil hem weer lenen. Ik begin te denken dat hij haar liever vindt.' }],
    eindbaas: ['blij', 'Goed plan. En als hij je dwarszit, bak je hem af.',
      { weerzien: 'Hoe is het met de baas? Die in het potje, bedoel ik.' }],
    eindbea: ['blij', 'O, die gaat het ver schoppen. Zet haar niet naast de mosterd, dan krijgt ze praatjes.',
      { weerzien: 'Hoe gaat het met Bea? Al over de rand geweest?' }],
  }),
];
