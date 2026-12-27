import { gesprek } from '@/lib/gesprek/schrijf';

/** Over het reizen zelf: hoe je het leert, wat er lastig aan is en wat je kunt aanraden. */
export default [
  gesprek('voor-het-eerst-alleen',
    { over: 'reisadvies', titel: 'Voor het eerst alleen met de trein', leeftijd: ['oud'], aard: ['verlegen', 'vriendelijk', 'nuchter'] }, {
    begin: ['neutraal', 'Mag ik u even iets vragen? U ziet eruit als iemand die de weg weet.', {
     'Dat lijkt maar zo.': 'schijn', 'Natuurlijk. Kan ik helpen?': 'hulp', 'Waar moet u heen?': 'waar' }],
    schijn: ['blij', 'O, gelukkig. Dan doen we samen alsof. Dat scheelt de helft.', {
     'Is dit nieuw voor u?': 'hulp', 'Waar gaat de reis heen?': 'waar' }],
    hulp: ['neutraal', 'Ik ben achtenzeventig en ik reis vandaag voor het eerst alleen.',
      'Mijn man deed altijd de kaartjes. Ik deed het eten. Zo was dat verdeeld.', {
     'En nu doet u beide.': 'beide', 'Is hij er niet bij?': 'man' }],
    waar: ['neutraal', 'Naar mijn zus. Ik heb alles opgeschreven, kijk.',
      'Overstappen, dat woord heb ik onderstreept. Wat zou u doen als u de overstap mist?', {
     'Rustig blijven en de volgende nemen.': 'mist', 'Het aan iemand vragen.': 'vragen' }],
    man: ['verdrietig', 'Hij is in het voorjaar overleden. Ik kwam zijn mapje met kaartjes tegen.',
      'Alles op datum. Er zat er ook een bij van onze eerste reis samen.', {
     'Heeft u dat bij u?': 'mapje', 'Dan is dit een grote dag.': 'beide' }],
    beide: ['neutraal', 'Ja. Ik heb voor mijzelf brood gesmeerd en toen dacht ik: nu nog een kaartje.',
      'En ik heb geoefend met inchecken, op de man van mijn buurvrouw.', {
     'Op haar man?': ['oefen', 'Er was niemand anders met een vestzak op de goede hoogte.'], 'En dat ging goed?': 'oefen' }],
    oefen: ['blij', 'Albert ging in de deuropening staan en dan zei hij piep.', 'Vier keer. Bij de vijfde keer kwam ik er zo doorheen.', {
     'De beste oefening die er is.': 'eindpiep', 'En vandaag, het echte werk?': 'eindpiep' }],
    mist: ['neutraal', 'De volgende nemen. Ja. Dat klinkt zo logisch als u het zegt. Vannacht om vier uur klonk het heel anders.', {
     'Om vier uur klinkt alles anders.': ['eindvier', 'Dan is alles een kwartier groter, hè?'], 'Uw zus wacht heus wel.': 'eindvier' }],
    mapje: ['neutraal',
      'In mijn binnenzak. Voor de moed. Er staat een prijs op in guldens, en met potlood heeft hij erbij gezet: zij lachte.', {
     'Bewaar het kaartje van vandaag ook.': 'eindmap', 'Wat een lieve man.': 'eindpotlood' }],
    eindpiep: ['blij', 'Ging goed! Ik zei alleen hardop piep. Dat hoefde niet, hè? Nou ja. Het kan geen kwaad.',
      { weerzien: 'Dag! Ik doe het nu elke twee weken. En ik zeg geen piep meer. Alleen in gedachten.' }],
    eindvier: ['neutraal', 'Dat is waar. Zij wacht al op mij sinds 1949. Dank u wel. U bent heel geruststellend.',
      { weerzien: 'Ik miste de overstap! En ik heb de volgende genomen. Er was niks aan. Ik heb er een koffie bij gedronken.' }],
    eindmap: ['neutraal', 'Ja. Achteraan, op datum. En dan schrijf ik er zelf iets bij. Iets met: zij ging.',
      { weerzien: 'Het mapje is bijna vol. Er staan nu zes reizen van mijzelf in. Achter die van ons.' }],
    eindpotlood: ['verdrietig', 'Hij schreef het klein. Ik moest er een vergrootglas bij pakken.',
      'Ruim veertig jaar, en dan zie je dat pas als hij er niet meer is.',
      { weerzien: 'Ik heb zijn hele mapje nagekeken met mijn vergrootglas. Bij bijna elk kaartje staat iets. Zij lachte. Zij sliep.' }],
    vragen: ['blij',
      'Aan een vreemde. Zoals nu, eigenlijk. Dat valt me reuze mee. Ik dacht dat ze allemaal zouden zuchten. U zucht helemaal niet.', {
     'Ik vind het gezellig.': 'gezellig', 'En als u de trein dan toch mist?': 'mist' }],
    gezellig: ['blij', 'Mijn man zei vroeger altijd: niet iedereen aanspreken, Toos.',
      'En dan deed ik het niet. Maar hij is er nu niet bij, dus ik praat er maar op los.', {
     'Hij had het vast leuk gevonden.': 'man', 'Praat vooral door.': 'eindtoos' }],
    eindtoos: ['blij', 'U bent al mijn derde vandaag. De eerste was een jongen met een skateboard.',
      'Ik weet nu wat een kickflip is. Vraag het maar gerust.',
      { weerzien:
        'Daar bent u! Ik ben nu bij nummer zesentwintig. Van mensen die ik aanspreek. Mijn zus zegt dat ik nooit meer op tijd kom.' }],
  }),

  gesprek('buschauffeur',
    { over: 'ov', titel: 'Achttien jaar op de bus', leeftijd: ['volwassen', 'oud'], aard: ['nuchter', 'vriendelijk', 'kortaf'] }, {
    begin: ['neutraal', 'Zeg jij gedag tegen de buschauffeur? Als je uitstapt?', {
     'Altijd.': 'altijd', 'Alleen als ik voorin zit.': 'voorin', 'Eh. Niet altijd.': 'eerlijk' }],
    altijd: ['blij',
      'Dan heb ik jou gehoord. Dat klinkt raar, maar ik zit met mijn rug naar iedereen toe. Een bus vol stemmen zonder gezicht.', {
     'Rij je al lang?': 'lang', 'Hoeveel zeggen er gedag?': 'tel' }],
    voorin: ['neutraal', 'Dat hoor ik vaker. Vanaf achterin moet je roepen, en dan kijkt iedereen.',
      'Er was een jongen die deed het toch. DOEI BUS. Elke dag, om tien voor vier.', {
     'Held.': 'jongen', 'Mis je dat?': ['jongen', 'Toen het ophield wel. Op een dag zijn ze veertien en dan zeggen ze niks.'] }],
    eerlijk: ['neutraal', 'Dank je dat je niet liegt. Iedereen zegt altijd: ja hoor. Dan heb ik een vreemde telling, want ik hou het bij.',
      { 'Je houdt het bij?': 'tel', 'Ik ga het vaker doen.': 'eindgedag' }],
    lang: ['neutraal', 'Achttien jaar, meest dezelfde lijn.',
      'Ik heb kinderen zien instappen met een zwemtas, en later met een verhuisdoos, en dan met een kinderwagen.', {
     'Herkennen ze jou ook?': 'wagen', 'Wat was je mooiste rit?': 'rit' }],
    tel: ['neutraal', 'In mijn hoofd. Op maandag vier van de tien. Vrijdag acht.',
      'En als het regent en ik heb gewacht terwijl ze kwamen aanrennen: tien. Met een duim.', {
     'Wacht je vaak op renners?': ['wachten', 'Als ik ze zie. Er zijn er ook die gaan rennen áls ik al rij.'],
      'Dan moet je altijd wachten.': 'wachten' }],
    wachten: ['neutraal', 'Als het kan. Je hebt mensen die achter je zuchten en er is een dienstregeling.',
      'Dus je kijkt in je spiegel en je beslist. Wat zou jij doen: iemand op vijftig meter, met tassen?', {
     'Wachten.': 'eindwacht', 'Rijden. De rest wacht ook.': 'eindrij' }],
    jongen: ['blij', 'Hij is nu een man van twee meter. Laatst stapte hij in met zijn vriendin, heel stoer.',
      'En bij het uitstappen, heel zacht: doei bus.', { 'Prachtig.': 'eindlicht', 'Zei je iets terug?': 'einddoei' }],
    wagen: ['neutraal', 'Er is een vrouw die zei: u heeft mij naar mijn eindexamen gebracht.',
      'Ik wist het niet meer. Dat vond ik erg. Dus ik zei: en, gehaald?', { 'En?': 'eindexamen', 'Mooi geantwoord.': 'eindgok' }],
    rit: ['neutraal', 'Oudejaarsavond, laatste rit, één passagier. Een oude heer.',
      'Hij ging voorin zitten en had twee appelflappen bij zich. Hij had op mij gerekend, zei hij.', {
     'Hebben jullie gepraat?': 'eindflap',
      'Dat je dat mag meemaken.': ['eindflap', 'Ja. Op papier was het de slechtste dienst van het jaar.'] }],
    eindgedag: ['neutraal', 'Je hoeft het niet hard te zeggen. Een hand omhoog zie ik ook, in de spiegel.',
      { weerzien: 'En? Zeg je gedag? Ik kan het navragen, hoor. Wij chauffeurs praten met elkaar.' }],
    eindwacht: ['blij', 'Goed zo. Die mensen met tassen vergeten dat nooit. En de zuchters zijn het bij de volgende halte kwijt.',
      { weerzien: 'Ik moest laatst zelf rennen voor de bus, met tassen. Hij wachtte. Ik was bijna ontroerd.' }],
    eindrij: ['neutraal', 'Kan ook. Dan ben je op tijd, en dan zie je die tassen de hele dag nog voor je. Zo werkt dat bij mij.',
      { weerzien: 'Jij was van het doorrijden. Ik heb er nog over nagedacht. Soms heb je gelijk. Soms.' }],
    einddoei: ['neutraal', 'Ik heb even geknipperd met de lichten. Dat is bus voor doei.',
      { weerzien: 'Doei-bus is vader geworden. Hij heeft het kindje al laten zwaaien. Op twee weken! Dat was vooral hijzelf.' }],
    eindexamen: ['blij',
      'Met een zeven gemiddeld. Ik was de rest van de dag trots op iets waar ik niks voor had gedaan. Behalve remmen, op tijd.',
      { weerzien: 'Het is weer examentijd geweest. Ik rij dan extra zacht. Niemand die het weet, behalve jij nu.' }],
    eindflap: ['neutraal', 'Nauwelijks. We hebben bij het eindpunt naar het vuurwerk gekeken, met de deuren open.',
      'Hij zei: zo, die zit erop. Ik weet niet of hij het jaar bedoelde of de rit.',
      { weerzien: 'Ik neem nu met oud en nieuw altijd twee appelflappen mee. Je weet nooit wie er voorin komt zitten.' }],
    eindlicht: ['blij', 'Ja. Ik heb die avond de bus gewassen. Dat hoefde niet, dat doen anderen. Maar ik had zin in iets.',
      { weerzien: 'Hij was er weer, met een baby. Hij pakte dat handje vast en hij zei: zeg maar doei bus.' }],
    eindgok: ['neutraal',
      "Je moet zo'n kind niet laten merken dat je het kwijt was. De meeste mensen willen alleen dat je het niet kwijt was.",
      { weerzien: 'Er stapt nu een meisje in dat nooit iets zegt. Ik heb het opgeschreven, thuis: paarse muts, spreekbeurt, donderdag.' }],
  }),

  gesprek('alle-stations',
    { over: 'treinen', titel: 'Op elk station geweest zijn', leeftijd: ['jong',
      'volwassen'], aard: ['uitbundig', 'nuchter', 'verlegen'], als: { bij: 'bord', houding: ['staat'] } }, {
    begin: ['blij', 'Wacht even, ik moet dit bord aanraken. … Zo. Die telt.', {
     'Wat telt er?': 'telt', 'Doe je dit vaker?': 'vaker',
      'Het bord vond het goed.': ['telt', 'Gelukkig. Er zijn er ook die dan heel koud terugdoen.'] }],
    telt: ['neutraal',
      'Ik wil op elk station van het land geweest zijn. Echt uitstappen, met twee voeten. De lijst past niet op mijn koelkast.', {
     'Hoeveel heb je er al?': 'aantal', 'Waarom?': 'waarom', 'Wie zegt dat uitstappen moet?': 'regels' }],
    regels: ['boos', 'Ik! Doorrijden is geen bezoek. Je hebt ook niet in een restaurant gegeten als je erlangs gelopen bent.', {
     'Daar zit wat in.': 'aantal',
      'En als je alleen de menukaart leest?': ['aantal', 'Dan ben je dus een doorreiziger. Er is geen plek voor jou in mijn schrift.'] }],
    aantal: ['neutraal',
      'Tweehonderdnegen. De makkelijke zijn op. Nu komen die waar je na het uitstappen een hele tijd naar een sloot kijkt.', {
     'Wat doe je dan, al die tijd?': 'halfuur', 'Welke vond je de mooiste?': 'mooiste' }],
    waarom: ['neutraal', 'Ik zat thuis. Lang. Ik durfde een tijd niet zo goed naar buiten.',
      'Mijn therapeut zei: kies één plek. Ik koos het station. En toen het volgende.', {
     'En nu tweehonderd plekken verder.': 'thuis', 'Dat is knap.': 'eindknap' }],
    halfuur: ['blij', 'Een rondje lopen, en dan zoek ik één ding dat ik nergens anders heb gezien.',
      'Een brievenbus als molen. Een geit op een trampoline.', { 'Een géít op een trampoline?': 'geit', 'Schrijf je dat op?': 'boek' }],
    mooiste: ['neutraal',
      'De grote zijn mooi, dat weet iedereen. Maar ik hou van een perron in een weiland. Met alleen een bankje. Wat is jouw station?', {
     'Waar ik elke dag opstap.': 'eigen', 'Delft.': 'eigen', 'Ik heb er geen.': 'geen' }],
    thuis: ['blij', 'Soms gaat het nog mis. Dan sta ik ergens en dan wil ik weg. En dan kan dat!',
      'Er komt altijd een trein. Dat is eigenlijk het hele trucje.', {
     'Er komt altijd een trein.': 'eindtrein', 'Wat doe je als je ze allemaal hebt?': 'eindlaatste' }],
    geit: ['blij', 'Hij kon het goed ook. De eigenaar kwam naar buiten en zei: hij heet Epke. Verder geen uitleg.', {
     'Dat was het halfuur waard.': 'eindgeit', 'Ga je nog eens terug?': 'eindterug' }],
    boek: ['neutraal', 'In een schrift. Per station één regel. Bij deze komt jij te staan. Als je dat goedvindt.', {
     'Heel graag.': 'eindboek', 'Wat schrijf je dan?': 'eindboek' }],
    eigen: ['neutraal',
      'Ken je het echt? Ben je weleens aan de andere kant uitgegaan? De kant waar je nooit moet zijn. Daar begint het pas.', {
     'Nee. Dat ga ik doen.': 'eindkant',
      'Daar staan de vuilcontainers.': ['eindkant', 'Precies! Een containerkant is een eerlijke kant.'] }],
    geen: ['neutraal', "Dan heb je ze allemaal nog. Daar kan ik dan weer jaloers op zijn, op zo'n begin.", {
     'Welke raad je aan als eerste?': 'eindkant', 'Ik begin bij het bankje in het weiland.': 'eindlaatste' }],
    eindtrein: ['neutraal', 'Ja. Je hoeft nooit ergens te blijven. En dan durf je het dus juist.',
      { weerzien: 'Tweehonderdveertig! De volgende bewaar ik voor een mooie dag.' }],
    eindlaatste: ['blij', 'De laatste ga ik pas doen als er weer een nieuwe geopend is. Dan ben ik nooit klaar.',
      { weerzien: 'Mijn moeder belde: misschien bouwen ze er ergens een bij! Ze klonk alsof er iemand geboren was.' }],
    eindgeit: ['blij', 'Alleen als Epke een nieuwe oefening heeft. Dag! Ik moet het andere bord ook nog.',
      { weerzien: 'Ik ben weer bij de geit geweest. Hij kan nu een halve draai. De regel in mijn schrift was te kort.' }],
    eindboek: ['blij', 'Er stond iemand die niet raar keek. Zo. Dat is er één die ik nog niet had.',
      { weerzien: 'Jij staat in het schrift! Bladzijde negen. Je hebt een sterretje gekregen.' }],
    eindkant: ['blij', 'Altijd de achterkant. Daar staan de fietsen en de mensen die er echt wonen. Veel plezier!',
      { weerzien: 'En, ben je de achterkant uitgegaan? Je kijkt alsof je iets gevonden hebt.' }],
    eindterug: ['neutraal',
      'Nee. Als je teruggaat, dan staat hij daar gewoon als een geit. Dit is de enige keer dat ik iets niet over wil doen.',
      { weerzien: 'Ik ben toch teruggegaan. De geit stond er gewoon als een geit. En dat vond ik ook goed.' }],
    eindknap: ['neutraal', 'Dat zegt niemand. Ze zeggen: wat een leuke hobby. En dan zeg ik ja, want de rest duurt langer dan een halte.',
      { weerzien: "Ik heb het aan mijn collega's verteld, waarom ik het doe. Eentje zei: ik heb dat ook. We gaan zondag samen." }],
    vaker: ['blij', 'Bijna elke zaterdag. Vorige week tikte ik een bord aan en toen zei een jongetje: tikkie, jij bent hem.',
      'Dus ik ben hem nog steeds.', { 'Dan geef je hem nu aan mij.': 'tikkie', 'Hoeveel borden heb je al gehad?': 'aantal' }],
    tikkie: ['blij', 'Tik! Zo. Nu loop jij ermee. Het voelt meteen lichter. Ik kan weer verder met mijn lijst.', {
     'Wat is dat voor lijst?': 'telt', 'Hoever ben je met je lijst?': 'aantal' }],
  }),

  gesprek('bang-voor-roltrap', {
    over: 'ov', titel: 'Bang voor de roltrap', leeftijd: ['volwassen', 'jong', 'oud'], aard: ['verlegen', 'nuchter', 'vriendelijk'],
    als: { plek: ['hal', 'perron'], bij: 'roltrap', houding: ['staat', 'loopt'] },
  }, {
    begin: ['neutraal/kijken', 'Ik treuzel niet, hoor. Ik kijk naar de treden. Ik wacht op een goeie.', {
     'Voor de roltrap?': 'trap', 'Zijn er slechte dan?': 'slecht', 'Neem je tijd.': 'tijd' }],
    tijd: ['blij', 'Dat zegt niemand. De meesten zeggen: gewoon doen. Als ik wist hoe gewoon moest, was ik allang weg.', {
     'Wat vind je er eng aan?': 'eng', 'Gaat het naar boven makkelijker?': 'trap' }],
    trap: ['neutraal',
      'Omhoog gaat. Omlaag is de ellende. Dan loopt de grond weg en je moet erop stappen terwijl hij wegloopt. Wie heeft dat bedacht?', {
     'Iemand zonder angst.': 'eng', 'Zullen we samen?': 'samen' }],
    slecht: ['neutraal', 'Ja. De streep moet precies voor mijn tenen komen. Die was te vroeg. Die ook. En die… nee, die keek me aan.', {
     'Ik tel met je mee.': 'samen', 'Is er iets gebeurd ooit?': 'eng' }],
    eng: ['neutraal', 'Ik was zes en mijn veter zat ertussen. Er is niks gebeurd, een meneer drukte op de knop.',
      'Maar mijn veter is weg. Die zit nog steeds in een warenhuis.', {
     'Draag je nu klittenband?': 'klit', 'Dan snap ik het helemaal.': 'samen' }],
    klit: ['blij', 'Instappers! Al dertig jaar. Goed gezien. Heb jij ook zoiets, waar anderen gewoon overheen lopen?', {
     'Telefoneren.': 'ook', 'Duiven.': 'ook', 'Over een brug lopen.': 'eindbrug' }],
    ook: ['neutraal', 'Ach, dat ook hè. Fijn. Niet voor jou natuurlijk. Maar dan hebben we dus allebei iets.', {
     'Zullen we samen oefenen?': 'samen', 'We mogen ook gewoon de trap nemen.': 'eindtrap' }],
    samen: ['neutraal', 'Samen. Oké. Maar eerst droog oefenen, op de gewone vloer. Niet duwen. En niet zeggen dat het meevalt.', {
     'Goed. Eén, twee, stap.': 'stap', 'Ik zeg niks. Knik maar.': 'knik' }],
    stap: ['verbaasd', '… Stap. Zo. Op een vloer die stilligt, kan ik het dus al. Nu die andere nog.', {
     'Je deed het precies goed.': 'eindsta', 'En bij het eind, als je eraf moet?': 'eindeind' }],
    eindtrap: ['blij', 'De trap! Die blijft tenminste waar hij is. Ik loop zo, op mijn gemak. Dank je wel.',
      { weerzien: 'Ik neem nog steeds de trap. Mijn kuiten zijn er blij mee. En jij, met dat van jou?' }],
    eindsta: ['blij',
      'Dan neem ik zo meteen de eerste tree die ik aardig vind. En ik maak er een foto van. Anders gelooft mijn man het niet.',
      { weerzien: 'Ik heb hem alleen genomen! Op de derde goede tree. Er stond een rij achter me, maar ik heb gewacht.' }],
    eindeind: ['verbaasd',
      'Het eind! Daar had ik nog niet aan gedacht. Wat doe jij dan? Gewoon… hop, en doorlopen? Is dat alles? Hop. Goed.',
      { weerzien: 'Weet je nog: hop? Dat zeg ik nu altijd. Hardop. Mensen gaan er soms van meedoen.' }],
    eindbrug: ['verbaasd',
      'Een brug? In dit land? Dan sta je elke dag voor jouw roltrap! Je bent veel dapperder dan ik. Dat wil ik even gezegd hebben.',
      { weerzien: 'Ik dacht aan jou op de brug. Ik ben blijven staan, midden erop, om te kijken wat jij dan voelt. Pff. Ja.' }],
    knik: ['neutraal', 'Goed. Alleen knikken. … Je knikt te snel. Zo knikt mijn tandarts ook. Doe eens alsof je alle tijd hebt.', {
     'Heel langzaam knikken.': 'traag', 'Eén, twee, hup?': 'stap' }],
    traag: ['blij', 'Ja. Zo. Als een koe in een wei. Zo rustig moet mijn voet straks dus ook.', {
     'Probeer het eens, op de gewone vloer.': 'stap', 'We kunnen ook de trap nemen.': 'eindtrap' }],
  }),
];
