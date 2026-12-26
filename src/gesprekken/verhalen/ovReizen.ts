import { gesprek } from '@/lib/gesprek/schrijf';

/** Over het reizen zelf: hoe je het leert, wat er lastig aan is en wat je kunt aanraden. */
export default [
  gesprek('voor-het-eerst-alleen',
    { over: 'reisadvies', titel: 'Voor het eerst alleen met de trein', leeftijd: ['oud'], aard: ['verlegen', 'vriendelijk', 'nuchter'] }, {
    begin: ['neutraal', 'Mag ik even bij u komen staan? U ziet eruit als iemand die de weg weet.', {
     'Dat lijkt maar zo.': 'schijn', 'Natuurlijk. Kan ik helpen?': 'hulp', 'Waar moet u heen?': 'waar' }],
    schijn: ['blij', 'O, gelukkig. Dan doen we samen alsof. Dat scheelt de helft.', {
     'Is dit nieuw voor u?': 'hulp', 'Waar gaat de reis heen?': 'waar' }],
    hulp: ['neutraal', 'Ik ben achtenzeventig en ik reis vandaag voor het eerst alleen.',
      'Mijn man deed altijd de kaartjes. Ik deed het eten. Zo was dat verdeeld.', {
     'En nu doet u beide.': 'beide', 'Is hij er niet bij?': 'man' }],
    waar: ['neutraal', 'Naar mijn zus. Ik heb alles opgeschreven, kijk.',
      'Overstappen, dat woord heb ik onderstreept. Wat zou u doen als u de overstap mist?', {
     'Rustig blijven en de volgende nemen.': 'mist',
      'Het aan iemand vragen.': ['mist', 'Aan een vreemde. Zoals nu, eigenlijk. Dat valt me reuze mee.'] }],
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
    mapje: ['neutraal', 'In mijn tas. Voor de moed. Er staat een prijs op in guldens, en met potlood heeft hij erbij gezet: zij lachte.', {
     'Bewaar het kaartje van vandaag ook.': 'eindmap',
      'Wat een lieve man.': ['eindmap', 'Dat was hij. Hij zei zoiets nooit hardop. Alleen met potlood.'] }],
    eindpiep: ['blij', 'Ging goed! Ik zei alleen hardop piep. Dat hoefde niet, hè? Nou ja. Het kan geen kwaad.',
      { weerzien: 'Dag! Ik doe het nu elke twee weken. En ik zeg geen piep meer. Alleen in gedachten.' }],
    eindvier: ['neutraal', 'Dat is waar. Zij wacht al op mij sinds 1949. Dank u wel. U staat er heel geruststellend bij.',
      { weerzien: 'Ik miste de overstap! En ik heb de volgende genomen. Er was niks aan. Ik heb er een koffie bij gedronken.' }],
    eindmap: ['neutraal', 'Ja. Achteraan, op datum. En dan schrijf ik er zelf iets bij. Iets met: zij ging.',
      { weerzien: 'Het mapje is bijna vol. Er staan nu zes reizen van mijzelf in. Achter die van ons.' }],
  }),

  gesprek('rolstoel-uitzicht',
    { over: 'ov', titel: 'Reizen in een rolstoel', leeftijd: ['jong', 'volwassen'], aard: ['nuchter', 'grappig', 'kortaf'] }, {
    begin: ['neutraal', 'Voor je begint: nee, ik heb geen hulp nodig. Ja, het is een mooie stoel. En ja, hij kan hard.', {
     'Hoe hard?': 'hard', 'Ik wilde naar de tijd vragen.': 'tijd', 'Hoe vaak krijg je dat?': 'vaak' }],
    tijd: ['blij', 'Ha. Oké, sorry. Punt voor jou. Dat was gewoon een normale vraag, daar moet ik weer aan wennen.', {
     'Wat vragen mensen dan?': 'vaak', 'Ga je ver weg vandaag?': 'weg' }],
    hard: ['blij', 'Harder dan goed is. In het centrum van Den Haag ben ik ooit aangehouden.',
      'De agent wist niet wat hij moest opschrijven. Fiets? Voetganger? Hij koos voor een gesprek.', {
     'En wat zei hij?': 'agent', 'Waar racet je heen?': 'weg' }],
    vaak: ['neutraal', 'Het ergst is als ze over me heen praten. Tegen mijn vriend: wil zij ook koffie?',
      'En hij kan geen koffie zetten én hij weet het niet, dus wat moet hij zeggen?', {
     'Wat zegt hij dan?': 'koffie',
      'Dat zou mij gek maken.': ['koffie', 'Mij ook. Maar hij is zo beleefd in de war, dat maakt veel goed.'] }],
    koffie: ['blij', 'Hij zegt: ik ken deze vrouw niet. En dan kijken ze allebei naar mij, en dan bestel ik.', {
     'Die houd je erin.': 'eindvriend', 'Dan heb je een goeie.': 'eindvriend' }],
    weg: ['neutraal', 'Naar een concert.',
      'Dat betekent: van tevoren hulp aanvragen voor de plank, uitzoeken of de lift het doet, en een plan voor als het niet zo is.',
      'Wat regel jij van tevoren?', {
     'Eerlijk? Niks.': 'niks', 'Mijn oplader, soms.': ['niks', 'Je oplader. Dat had ik in mijn hoofd ook willen hebben, die plek.'] }],
    niks: ['neutraal', 'Dat bedoel ik niet lullig. Maar daar ben ik dus jaloers op. Niet op lopen. Op zomaar gaan.', {
     'Zo had ik het nooit bekeken.': ['zomaar', 'Geeft niet. Ik zeg het ook niet elke dag.'], 'Ging het ooit wel zomaar?': 'zomaar' }],
    zomaar: ['blij',
      'Eén keer! De bus kwam, de plank ging uit, en er was plek. Ik ben gewoon meegegaan. Naar Kijkduin. Zonder jas. Het was februari.', {
     'Hoe was Kijkduin?': 'eindkijk', 'Dat moet vaker kunnen.': 'eindvaker' }],
    agent: ['neutraal', 'Hij zei: mevrouw, dit is een winkelstraat.',
      'Ik zei: dan moet u de winkels ook iets langzamer zetten. Daar moest hij over nadenken.', {
     'Ik ook, eigenlijk.': ['eindboete', 'Mooi. Dan zijn we met zijn drieën.'], 'Geen boete dus?': 'eindboete' }],
    eindvriend: ['blij', 'Ja, die mag blijven. Al zet hij nog steeds vreselijke koffie.',
      { weerzien: 'Hé. Mijn vriend heeft een cursus koffiezetten gedaan. Nu kent hij me weer wél, zegt hij.' }],
    eindkijk: ['blij', 'IJskoud. Fantastisch. Ik heb een oliebol gegeten met mijn wanten aan en ik heb met niemand iets afgesproken.',
      { weerzien: 'Ik ben weer zomaar ergens heen gegaan. Delfzijl. Vraag me niet waarom, dat is juist het punt.' }],
    eindvaker: ['neutraal',
      'Ja. Als jij ooit iets te zeggen krijgt over drempels: doe er iets aan. En tot dan: gewoon koffie vragen aan mij.',
      { weerzien: 'Al iets te zeggen gekregen over drempels? Nee? Ik ook niet. We houden vol.' }],
    eindboete: ['neutraal', 'Geen boete. Hij heeft een stukje met me meegerend. Voor de vorm, zei hij. Hij was snel buiten adem.',
      { weerzien: 'Nieuwe wielen. Ik zeg niks. Als je straks wind voelt, was ik dat.' }],
  }),

  gesprek('op-het-gehoor',
    { over: 'ov', titel: 'Reizen zonder te zien', leeftijd: ['volwassen', 'jong', 'oud'], aard: ['nuchter', 'grappig', 'vriendelijk'] }, {
    begin: ['neutraal/luisteren', 'Jij hebt nieuwe schoenen. Of je loopt nog niet lekker.', {
     'Hoe hoor je dat?': 'hoor', 'Nieuw, ja. Ze knellen.': 'hoor', 'Kun je mij zien?': 'zien' }],
    zien: ['neutraal', 'Nee. Een beetje licht, links. De rest doe ik met oren en een stok. Je stond trouwens net op mijn ribbels.', {
     'O, sorry! Je ribbels?': 'ribbels', 'Wat hoor je allemaal?': 'hoor' }],
    hoor: ['neutraal',
      'Je hoort heel veel als je niet kijkt. Of een ruimte hoog is. Of iemand staat te twijfelen. Twijfelen klinkt als schuiven.', {
     'Dan hoor je mij vast de hele dag.': 'twijfel', 'Hoe vind je hier de weg?': 'ribbels' }],
    ribbels: ['neutraal', 'Die strepen op de grond. Dat is mijn stoep.',
      "Mensen zetten er hun koffer op, want het is zo'n mooie rechte lijn. Mijn stok vindt dan jouw koffer.", {
     'Ik ga erop letten. Echt.': 'koffer', 'Wat was het gekste dat erop stond?': 'koffer' }],
    twijfel: ['blij', 'Jij schuift nu ook. Met links. Waar twijfel je over?', {
     'Of ik je iets mag vragen.': 'vragen', 'Over deze schoenen.': 'eindschoen' }],
    koffer: ['blij', 'Een man. Hij lag te slapen, met zijn hoofd op zijn rugzak, precies op de lijn.',
      'Ik tikte tegen zijn been en hij zei: vijf minuten nog, mam.', {
     'En gaf je hem die?': 'eindmam',
      'Zeg dat het niet waar is.': ['eindmam', 'Zo waar als ik hier sta. Ik moest zelf ook even slikken.'] }],
    vragen: ['neutraal', 'Alles mag. Behalve: hoeveel vingers steek ik op.', {
     'Hoe help ik iemand als jij goed?': 'helpen', 'Droom je in beelden?': 'droom' }],
    helpen: ['neutraal', 'Vraag het eerst. En pak me niet vast, bied je arm aan.',
      'Ooit heeft een aardige mevrouw me een trein in geduwd waar ik helemaal niet in wilde.', {
     'Nee! Waar kwam je terecht?': 'eindzwolle', 'Eerst vragen. Onthouden.': 'eindarm' }],
    droom: ['neutraal',
      'Vroeger wel, ik zag tot mijn negende. Nu vaker in stemmen. En in geuren. Mijn moeder is in mijn dromen altijd een gebakken ui.', {
     'Dat klinkt warm.': ['eindui', 'Warm en een beetje aangebrand.'], 'Weet ze dat?': 'eindui' }],
    eindschoen: ['blij', 'Terugbrengen. Je kunt nog. Een schoen die je na een dag hoort, die hoor je over een jaar nog.',
      { weerzien: 'Hé, andere schoenen. Dit klinkt veel beter. Goed gedaan.' }],
    eindmam: ['neutraal', 'Ik zei: goed, maar dan opstaan. En hij zei: ja mam. Ik ben omgelopen.',
      { weerzien: 'Je bent het, van de koffers. Je staat er netjes naast vandaag. Ja, dat hoor ik.' }],
    eindzwolle: ['blij', 'In Zwolle. Ik moest naar de overkant van de straat, zeg maar. Leuke middag gehad, dat dan weer wel.',
      { weerzien: 'Ik ben nog eens naar Zwolle geweest. Nu expres. Het was minder spannend.' }],
    eindarm: ['neutraal',
      'Dan ben je beter dan driekwart van het land. En zeg even gedag als je wegloopt. Anders sta ik tegen een pilaar te praten.',
      { weerzien: 'Dag! Vorige keer zei je netjes gedag. Weet je hoeveel mensen dat vergeten? Ik heb goede vrienden onder de pilaren.' }],
    eindui: ['blij', 'Ze was eerst beledigd. En toen ging ze uien bakken. Zo is ze.',
      { weerzien: 'Mijn moeder vraagt nu bij elk telefoontje of ze nog een ui is. Ja mam.' }],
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
      'En bij het uitstappen, heel zacht: doei bus.', { 'Prachtig.': 'einddoei', 'Zei je iets terug?': 'einddoei' }],
    wagen: ['neutraal', 'Er is een vrouw die zei: u heeft mij naar mijn eindexamen gebracht.',
      'Ik wist het niet meer. Dat vond ik erg. Dus ik zei: en, gehaald?', {
     'En?': 'eindexamen', 'Mooi geantwoord.': ['eindexamen', 'Gokken. Meer was het niet.'] }],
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
  }),

  gesprek('alle-stations',
    { over: 'treinen', titel: 'Op elk station geweest zijn', leeftijd: ['jong',
      'volwassen'], aard: ['uitbundig', 'nuchter', 'verlegen'] }, {
    begin: ['blij', 'Wacht even, ik moet dit bord aanraken. … Zo. Die telt.', {
     'Wat telt er?': 'telt', 'Doe je dit vaker?': ['telt', 'Bijna elke zaterdag. Het bord is het bewijs.'],
      'Het bord vond het goed.': ['telt', 'Gelukkig. Er zijn er ook die dan heel koud terugdoen.'] }],
    telt: ['neutraal',
      'Ik wil op elk station van Nederland geweest zijn. Echt uitstappen, met twee voeten. Het zijn er ongeveer vierhonderd.', {
     'Hoeveel heb je er al?': 'aantal', 'Waarom?': 'waarom', 'Wie zegt dat uitstappen moet?': 'regels' }],
    regels: ['boos', 'Ik! Doorrijden is geen bezoek. Je hebt ook niet in een restaurant gegeten als je erlangs gelopen bent.', {
     'Daar zit wat in.': 'aantal',
      'En als je alleen de menukaart leest?': ['aantal', 'Dan ben je dus een doorreiziger. Er is geen plek voor jou in mijn schrift.'] }],
    aantal: ['neutraal', 'Tweehonderdachtentachtig. De makkelijke zijn op.',
      'Nu komen die waar één keer per half uur iets stopt en je dan dus een half uur naar een sloot kijkt.', {
     'Wat doe je in dat halfuur?': 'halfuur', 'Welke vond je de mooiste?': 'mooiste' }],
    waarom: ['neutraal', 'Ik zat thuis. Lang. Ik durfde een tijd niet zo goed naar buiten.',
      'Mijn therapeut zei: kies één plek. Ik koos het station. En toen het volgende.', {
     'En nu tweehonderd plekken verder.': 'thuis',
      'Dat is knap.': ['thuis', 'Knap weet ik niet. Je zet je voeten op de grond en dan wacht je tot het zakt.'] }],
    halfuur: ['blij', 'Een rondje lopen, en dan zoek ik één ding dat ik nergens anders heb gezien.',
      'Een brievenbus als molen. Een geit op een trampoline.', { 'Een géít op een trampoline?': 'geit', 'Schrijf je dat op?': 'boek' }],
    mooiste: ['neutraal', 'De grote zijn mooi, dat weet iedereen. Haarlem, met al dat hout.',
      'Maar ik hou van een perron in een weiland. Met alleen een bankje. Wat is jouw station?', {
     'Waar ik elke dag opstap.': 'eigen', 'Delft.': 'eigen', 'Ik heb er geen.': 'geen' }],
    thuis: ['blij', 'Soms gaat het nog mis. Dan sta ik ergens en dan wil ik weg. En dan kan dat!',
      'Er komt altijd een trein. Dat is eigenlijk het hele trucje.', {
     'Er komt altijd een trein.': 'eindtrein', 'Wat doe je als je ze allemaal hebt?': 'eindlaatste' }],
    geit: ['blij', 'Hij kon het goed ook. De eigenaar kwam naar buiten en zei: hij heet Epke. Verder geen uitleg.', {
     'Dat was het halfuur waard.': 'eindgeit', 'Ga je nog eens terug?': 'eindgeit' }],
    boek: ['neutraal', 'In een schrift. Per station één regel. Bij deze komt jij te staan. Als je dat goedvindt.', {
     'Heel graag.': 'eindboek', 'Wat schrijf je dan?': 'eindboek' }],
    eigen: ['neutraal',
      'Ken je het echt? Ben je weleens aan de andere kant uitgegaan? De kant waar je nooit moet zijn. Daar begint het pas.', {
     'Nee. Dat ga ik doen.': 'eindkant',
      'Daar staan de vuilcontainers.': ['eindkant', 'Precies! Een containerkant is een eerlijke kant.'] }],
    geen: ['neutraal', "Dan heb je er nog vierhonderd om uit te kiezen. Daar kan ik dan weer jaloers op zijn, op zo'n begin.", {
     'Welke raad je aan als eerste?': 'eindkant', 'Ik begin bij het bankje in het weiland.': 'eindlaatste' }],
    eindtrein: ['neutraal', 'Ja. Je hoeft nooit ergens te blijven. En dan durf je het dus juist.',
      { weerzien: 'Tweehonderdnegenennegentig! De volgende bewaar ik voor een mooie dag.' }],
    eindlaatste: ['blij', 'De laatste ga ik pas doen als er weer een nieuwe geopend is. Dan ben ik nooit klaar.',
      { weerzien: 'Ze gaan ergens een nieuw station bouwen! Ik werd gebeld door mijn moeder. Alsof er iemand geboren was.' }],
    eindgeit: ['blij', 'Alleen als Epke een nieuwe oefening heeft. Dag! Ik moet het andere bord ook nog.',
      { weerzien: 'Ik ben weer bij de geit geweest. Hij kan nu een halve draai. De regel in mijn schrift was te kort.' }],
    eindboek: ['blij', 'Er stond iemand die niet raar keek. Zo. Dat is er één die ik nog niet had.',
      { weerzien: 'Jij staat in het schrift! Bladzijde negen. Je hebt een sterretje gekregen.' }],
    eindkant: ['blij', 'Altijd de achterkant. Daar staan de fietsen en de mensen die er echt wonen. Veel plezier!',
      { weerzien: 'En, ben je de achterkant uitgegaan? Je kijkt alsof je iets gevonden hebt.' }],
  }),

  gesprek('bang-voor-roltrap',
    { over: 'ov', titel: 'Bang voor de roltrap', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['verlegen', 'nuchter', 'vriendelijk'], als: { plek: ['hal', 'perron'] } }, {
    begin: ['neutraal/kijken', 'Ik sta niet te treuzelen, hoor. Ik kijk naar de treden. Ik wacht op een goeie.', {
     'Voor de roltrap?': 'trap', 'Zijn er slechte dan?': 'slecht', 'Neem je tijd.': 'tijd' }],
    tijd: ['blij', 'Dat zegt niemand. De meesten zeggen: gewoon doen. Als ik wist hoe gewoon moest, stond ik hier niet.', {
     'Wat vind je er eng aan?': 'eng', 'Gaat het naar boven makkelijker?': 'trap' }],
    trap: ['neutraal',
      'Omhoog gaat. Omlaag is de ellende. Dan loopt de grond weg en je moet erop stappen terwijl hij wegloopt. Wie heeft dat bedacht?', {
     'Iemand zonder angst.': 'eng', 'Zullen we samen?': 'samen' }],
    slecht: ['neutraal', 'Ja. De streep moet precies voor mijn tenen komen. Die was te vroeg. Die ook. Die… nee, dat was een kinderwagen.',
      { 'Ik tel met je mee.': 'samen', 'Is er iets gebeurd ooit?': 'eng' }],
    eng: ['neutraal', 'Ik was zes en mijn veter zat ertussen. Er is niks gebeurd, een meneer drukte op de knop.',
      'Maar mijn veter is weg. Die zit nog steeds in een warenhuis.', {
     'Draag je nu klittenband?': 'klit', 'Dan snap ik het helemaal.': 'samen' }],
    klit: ['blij', 'Instappers! Al dertig jaar. Goed gezien. Heb jij ook zoiets, waar anderen gewoon overheen lopen?', {
     'Telefoneren.': 'ook', 'Duiven.': 'ook', 'Over een brug lopen.': 'ook' }],
    ook: ['neutraal', 'Ach, dat ook hè. Fijn. Niet voor jou natuurlijk. Maar dan staan we hier dus allebei ergens voor.', {
     'Dan ga ik eerst, en jij kijkt mee.': 'samen', 'We mogen ook gewoon de trap nemen.': 'eindtrap' }],
    samen: ['neutraal', 'Samen. Oké. Niet duwen. Niet praten bij de stap zelf. En niet zeggen dat het meevalt.', {
     'Nu. Deze.': 'stap', 'Ik zeg niks. Knik maar.': ['stap', 'Goed zo. Knikken mag. Eén. Twee. Hup.'] }],
    stap: ['verbaasd', '… Ik sta. Ik sta erop! Mijn hand plakt aan de leuning maar ik sta.', {
     'Je staat er goed op.': 'eindsta', 'Nu het eind nog.': 'eindeind' }],
    eindtrap: ['blij', 'De trap! Die blijft tenminste waar hij is. Kom, wie het eerst beneden is.',
      { weerzien: 'Ik neem nog steeds de trap. Mijn kuiten zijn er blij mee. En jij, met dat van jou?' }],
    eindsta: ['blij', 'Als ik dit aan mijn man vertel, wil hij bewijs. Zwaai straks even mee op de foto.',
      { weerzien: 'Ik heb hem vandaag alleen genomen! Op de derde goede tree. Er stond een rij achter me, maar ik heb gewacht.' }],
    eindeind: ['verbaasd', 'Het eind! Daar had ik nog niet aan… hop! O. Gewoon doorlopen. Dat is alles? Dat is echt alles.',
      { weerzien: 'Weet je nog: hop? Dat zeg ik nu altijd. Hardop. Mensen gaan er soms van meedoen.' }],
  }),

  gesprek('wat-moet-ik-zien',
    { over: 'reisadvies', titel: 'Een toerist met één dag', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['vriendelijk', 'uitbundig', 'dromerig'] }, {
    begin: ['blij', 'Hallo! Ik kom uit Slovenië en ik heb één dag over. Eén! Waar moet ik heen? Maar niet wat in het boekje staat.', {
     'Wat vind je leuk?': 'leuk', 'Wat staat er in het boekje?': 'boekje', 'Blijf gewoon hier zitten.': 'hier' }],
    boekje: ['neutraal',
      'Molens, kaas, een huis waar je drie uur in de rij staat. Dat heb ik gedaan. Het was mooi. Ik heb vooral veel ruggen gezien.', {
     'Wil je rust?': 'rust', 'Wil je iets geks?': 'gek' }],
    leuk: ['neutraal', 'Bij ons zijn bergen. Dus alles wat plat is, is voor mij exotisch.',
      'Ik stond gisteren bij een weiland en ik heb een half uur gekeken. Er was niks! Zo veel niks!', {
     'Dan weet ik er nog wel een paar.': 'rust', 'Wij vinden bergen juist bijzonder.': 'ruilen' }],
    hier: ['verbaasd', 'Hier? Op een station? … Hm. Wat kan ik hier zien dan?', {
     'Wie er op wie staat te wachten.': 'wachten',
      'Iedereen, eigenlijk.': ['wachten', 'Iedereen. Bij ons kom je naar een station en dan ga je weg. Jullie blijven staan.'] }],
    rust: ['neutraal', 'Ja, rust met water erbij. En iets warms te eten. Dat is hier moeilijk, heb ik gemerkt, warm eten voor zes uur.', {
     'Een veerpontje over een rivier.': 'pont', 'De duinen, en dan soep.': 'duin' }],
    gek: ['blij', 'Ja! Iets waarvan ze thuis zeggen: dat heb je verzonnen.', {
     'In Giethoorn hebben ze sloten als straat.': 'giet', 'Onder de zeespiegel staan.': 'zee' }],
    ruilen: ['blij', 'Dan moet jij bij ons komen. Dan zet ik jou op een berg, en jij zet mij in een weiland. En dan bellen we.', {
     'Afgesproken.': 'eindruil', 'Wie belt wie?': 'eindruil' }],
    wachten: ['neutraal', '… O ja. Kijk, die vrouw met die bloemen. Ze heeft ze al drie keer recht gelegd. Voor wie is dat, denk jij?', {
     'Haar dochter, na een lange reis.': 'eindbloem',
      'Iemand die ze niet goed kent. Nog niet.': ['eindbloem', 'Nog niet. Dat is een spannend woord, nog niet.'] }],
    pont: ['neutraal',
      'Een pontje! Met een man die de hele dag van de ene kant naar de andere kant gaat? En wat doet hij als er niemand komt?', {
     'Dan drinkt hij koffie.': 'eindpont',
      'Dan ga je hem dat vragen.': ['eindpont', 'In het Nederlands? Dan ga ik oefenen. Me-neer, bent u een-zaam?'] }],
    duin: ['blij', 'Duinen, dat zijn jullie bergen! Ik zal beleefd zijn als ik boven ben. Ik zal hijgen.', {
     'Dat waarderen we.': 'eindduin',
      'Neem een trui mee.': ['eindduin', 'In de zomer? Boven op een berg van dertig meter? Goed. Een trui.'] }],
    giet: ['verbaasd', 'Dan komt de post met een boot? En als je ruzie hebt met de buren, dan moet je eerst varen? Dat is wijs geregeld.', {
     'Maar er zijn ook veel ruggen, in de zomer.': ['eindzee', 'Dan kijk ik naar ruggen. Ik ben niet moeilijk.'], 'Ga vroeg.': 'eindzee' }],
    zee: ['verbaasd', 'Onder de zee, maar dan droog? En jullie slapen gewoon? Mijn moeder zou met een zwemvest naar bed gaan.', {
     'We hebben goede pompen.': 'eindzee',
      'We denken er niet te veel aan.': ['eindzee', 'Niet aan denken. Dat ga ik thuis ook invoeren, met de belasting.'] }],
    eindruil: ['blij', 'Jij, want jullie vinden bellen gezellig. Mijn berg heet Nanos. Je vindt hem wel, hij is de hoge.',
      { weerzien: 'Ik ben terug! Met mijn zus. Ik heb haar in een weiland gezet. Ze is er nu nog.' }],
    eindbloem: ['neutraal', 'Ik ga dat nu afwachten. Ik hoef nergens meer heen. Dit is een heel goede tip, weet je dat?',
      { weerzien: 'De bloemen waren voor een man met een heel kleine koffer. Ze huilden allebei. Ik ben er drie uur gebleven.' }],
    eindpont: ['blij', 'Dan breng ik koek mee. En dan vaar ik de hele dag heen en weer. Thuis ga ik zeggen: ik heb gevaren in Nederland.',
      { weerzien: 'De pontman heet Cor. Ik ben zes keer overgevaren. Bij de zevende keer mocht ik de bel doen!' }],
    eindduin: ['blij', 'Trui, soep, hijgen. Ik heb een plan. Dank je, mens van het platte land!',
      { weerzien: 'Boven op het duin stond een bankje voor een prachtig uitzicht. Ik heb daar echt gehijgd. Van de wind.' }],
    eindzee: ['blij', 'Dit gelooft thuis dus niemand. Perfect. Dank je wel!',
      { weerzien: 'Ik zei het toch: ze geloofden me niet. Mijn oma vroeg of jullie kieuwen hebben. Ik heb gezegd dat ik het zou vragen.' }],
  }),
];
