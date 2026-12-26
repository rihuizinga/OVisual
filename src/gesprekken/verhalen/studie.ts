import { gesprek } from '@/lib/gesprek/schrijf';

/** Leren op alle leeftijden. */
export default [
  gesprek('kapotte-fiets',
    { over: 'studie', titel: 'Eerstejaars met een kapotte fiets', leeftijd: ['jong'], aard: ['uitbundig', 'grappig', 'vriendelijk'] }, {
    begin: ['verdrietig', 'Weet jij toevallig iets van fietsen? Mijn achterwiel zit eraan zoals een deur zonder scharnier.', {
     'Wat is er gebeurd?': 'brug', 'Laat hem gewoon maken.': 'geld', 'Nee, niks. Sorry.': 'niks' }],
    brug: ['neutraal', 'Ik ben eerstejaars werktuigbouw in Delft, hè. Dus ik dacht: dat tandwiel, dat kan efficiënter.',
      'Op de eerste de beste brug schoot de ketting eraf en stond ik stil. Met een bakfiets achter me.', {
     'Een eigen tandwiel? Gewoon zelf gemaakt?': 'printen', 'En de bakfiets?': 'bakfiets' }],
    geld: ['verdrietig', 'De fietsenmaker keek ernaar en ging toen zitten. Dat vond ik geen goed teken voor de prijs.', {
     'Hoeveel wilde hij hebben?': 'prijs', 'Dan ga je lopen.': 'lopen' }],
    niks: ['blij', 'Eerlijk! De helft van mijn jaar zegt dan: ja hoor, en gaat er vervolgens met een inbussleutel naar staan kijken.', {
     'Dat had ik ook kunnen doen, ja.': 'brug', 'Is er dan niemand die het echt kan?': 'huisgenoot' }],
    printen: ['blij', 'Uit de 3D-printer! Prachtig ding, helemaal paars. Hield het bijna vierhonderd meter vol.', {
     'Vierhonderd meter is ook een resultaat.': 'eindverslag', 'Waarom niet gewoon van metaal?': 'metaal' }],
    bakfiets: ['blij', 'Daar zaten drie kleuters in. Die hebben me aangemoedigd. Eentje gaf me een halve rijstwafel.', {
     'Dat is meer dan je van studenten krijgt.': 'huisgenoot', 'En toen ben je gaan lopen.': 'lopen' }],
    prijs: ['neutraal', 'Meer dan de fiets. Die was van mijn tante en heeft al een keer in de gracht gelegen, dus we zijn wel wat gewend.',
      { 'Vraag je tante om raad.': 'eindtante', 'Is er niemand in huis die kan sleutelen?': 'huisgenoot' }],
    lopen: ['neutraal', 'Doe ik nu ook. Best mooi eigenlijk, je ziet ineens gevels. Maar college begint om kwart voor negen en ik ben ik.',
      {
     'Eerder opstaan dus.': 'eindvroeg',
      'Wat voor gevels?': ['eindlopen', 'Oude. Met trappetjes en van die luiken. Ik fiets er al twee jaar met tachtig langs.'] }],
    huisgenoot: ['verbaasd', 'Nou je het zegt: Noor. Doet filosofie, maar heeft altijd zwarte handen. Ik heb nooit gevraagd waarom.', {
     'Vraag het haar.': 'eindvraag',
      'Misschien zijn dat moeilijke boeken.': ['eindnoor', 'Boeken geven af, dat is waar. Maar tot aan je ellebogen?'] }],
    metaal: ['verbaasd', 'Omdat paars sneller is. Nee, oké. Omdat ik nog niet bij de metaalwerkplaats mag. Eerst een cursus.', {
     'Dan weet je wat je te doen staat.': 'eindverslag', 'Snap ik ook wel weer.': 'eindverslag' }],
    eindverslag: ['blij', 'Ik ga er een verslag van maken. Hoofdstuk één: wat ik wilde. Hoofdstuk twee: de brug.',
      { weerzien: 'Ik heb een zeven voor dat verslag! Er stond bij: mooi eerlijk, vooral de foto met de kleuters.' }],
    eindtante: ['blij', 'Die zegt vast dat ik er een boom doorheen moet laten groeien. Zo is ze. Ik ga haar toch bellen.',
      { weerzien: 'Mijn tante heeft een andere fiets gestuurd. Per aanhanger. Hij is nog ouder.' }],
    eindlopen: ['neutraal',
      'Ja, en als je omhoogkijkt, zitten er gezichtjes tussen de stenen. Eentje lijkt op mijn docent. Zou je toch zo voorbij fietsen.',
      { weerzien: 'Ik loop nog steeds! Mijn fiets staat er gewoon nog. Ik begin hem een beetje te zien als kunst.' }],
    eindnoor: ['blij', 'Ik app haar nu. Als zij een geheime fietsenmaker is, trakteer ik. Als het inkt is, ook.',
      { weerzien: 'Noor repareert dus bromfietsen, in de kelder, onder mijn kamer. Dáár kwam dat geluid vandaan.' }],
    eindvroeg: ['boos', 'Eerder opstaan. Zeg dat nog eens? Nee. Ik loop, dat is al sport, en nu moet ik ook nog wakker zijn.',
      { weerzien: 'Ik heb het gedaan. Kwart over zes. De stad was leeg en roze. Ik vertel het aan niemand, anders moet ik vaker.' }],
    eindvraag: ['blij', 'Aan Noor? Gewoon vragen? … Dan weet ze dat ik het al twee jaar zie. Goed. Ik ga het vragen. Straks. Na de koffie.',
      { weerzien: 'Het was houtskool. Ze tekent. Ze had mij ook getekend, slapend op de bank. Best goed. Mond open.' }],
  }),

  gesprek('maquette', { over: 'studie', titel: 'Een maquette in de spits', leeftijd: ['jong'], aard: ['nuchter', 'verlegen', 'kortaf'] }, {
    begin: ['verbaasd', 'Pas op! Niet ademen aan die kant. Er zitten bomen op die nog niet vastzitten.', {
     'Is dat een gebouw?': 'gebouw', 'Hoe lang ben je ermee bezig?': 'uren', 'Ik adem de andere kant op.': 'adem' }],
    adem: ['blij', 'Dank je. De vorige zei: leuk poppenhuis. Die mag wat mij betreft doorademen tot Roosendaal.', {
     'Het is dus geen poppenhuis.': 'gebouw', 'Doorademen tot Roosendaal, die onthoud ik.': 'uren' }],
    gebouw: ['neutraal', 'Een buurthuis met een badhuis erin. Je kunt er leren lezen en daarna in bad.', {
     'Waarom een badhuis?': 'badhuis', 'Mag ik een punt van kritiek geven?': 'kritiek' }],
    uren: ['verdrietig', 'Van dinsdag tot vannacht. Met een mesje en een pincet. Ik droom in schaal één op tweehonderd.', {
     'Hoe groot ben ik in die droom?': 'schaal', 'En wat vindt je docent ervan?': 'docent' }],
    schaal: ['blij', 'Even rekenen. Een kleine negen millimeter. Met schoenen.', {
     'Zet mij er maar in.': 'poppetje', 'Dan pas ik wel in bad.': 'badhuis' }],
    badhuis: ['neutraal', 'Mijn moeder kwam hier zonder iemand te kennen.',
      'In het badhuis thuis sprak je elkaar altijd. Hier zat ze in haar eentje te douchen.', {
     'Weet ze dat je dit maakt?': 'moeder',
      'Dat maakt het een ander gebouw.': ['moeder', 'Vind je? Mijn docent vroeg waarom de bankjes zo dicht op elkaar stonden.'] }],
    kritiek: ['boos', 'Nu? Over een uur moet ik presenteren. Goed. Eén punt. Snel.', {
     'Waar is de ingang?': 'ingang', 'Laat maar. Het is mooi.': 'docent' }],
    ingang: ['verbaasd', 'Die zit… wacht. Die zat aan de… Nee.', 'O nee.', {
     'Heb je je mesje bij je?': 'eindmesje', 'Zeg dat je er via het dak in gaat.': 'einddak' }],
    docent: ['neutraal', 'Die zegt altijd: overtuig me. En dan leunt hij achterover, op een stoel die daar niet voor gemaakt is.', {
     'Begin over je eigen reden.': 'badhuis', 'Wacht tot hij omvalt.': 'einddak' }],
    poppetje: ['blij', 'Kan. Ik heb nog één mannetje over, met een hoed. Hij kijkt wel altijd naar de muur.', {
     'Dat ben ik helemaal.': ['eindpop', 'Dan is hij van jou. Ik geef je uitzicht.'], 'Zet hem voor een raam dan.': 'eindpop' }],
    moeder: ['neutraal', 'Nee. Ze denkt dat het een zwembad is. Ik wil het pas zeggen als het af is.', {
     'Het is af.': 'eindmoeder',
      'Vraag of ze komt kijken.': ['eindmoeder',
        'Hierheen? Zij neemt dan soep mee voor de hele klas. … Dat is eigenlijk precies het idee.'] }],
    eindmesje: ['neutraal', 'Altijd. Hou jij de doos vast? Nee, zo. Goed. Dit is dus een deur. Dank je, zeg ik later wel.',
      { weerzien: 'Jij van de ingang! Ze vonden dat de beste deur van de hele groep. Ik heb niets gezegd.' }],
    einddak: ['blij', 'Je bent geen architect, hè? Laat maar. Je hebt me wel aan het lachen gekregen.',
      { weerzien: 'Hij is omgevallen. Met stoel en al. Midden in mijn presentatie. Ik heb een acht.' }],
    eindpop: ['neutraal', 'Bij het raam op de eerste verdieping. Als iemand vraagt wie dat is, zeg ik: iemand uit de trein.',
      { weerzien: 'Je staat nu in een vitrine op de faculteit. Bij het raam. Er ligt wel wat stof op je hoed.' }],
    eindmoeder: ['blij', 'Misschien stuur ik straks een foto. Ja. Eerst de foto, dan uitleggen. Dat kan ik.',
      { weerzien: 'Ze heeft de maquette in de woonkamer gezet, op de tafel. We eten nu op schoot.' }],
  }),

  gesprek('spreekwoorden',
    { over: 'studie', titel: 'Nederlands leren met spreekwoorden', leeftijd: ['volwassen',
      'jong'], aard: ['vriendelijk', 'nuchter', 'grappig'] }, {
    begin: ['blij', 'Hallo. Mag ik met jou Nederlands oefenen? Vandaag heb ik huiswerk: drie spreekwoorden begrijpen.', {
     'Ja leuk! Welke?': 'mouw', 'Hoe lang leer je al Nederlands?': 'lang', 'Je praat al heel goed.': 'goed' }],
    lang: ['neutraal', 'Twee jaar en twee maanden. De eerste maanden kon ik alleen: ja, nee, en mag het raam open.', {
     'Waarom dat van het raam?': 'raam', 'Dan is dit wel een sprong.': 'mouw' }],
    raam: ['neutraal', 'In de opvang sliepen we met acht mannen. Dan leer je eerst wat je nodig hebt.', {
     'En nu heb je je eigen raam?': 'eigen', 'Dat snap ik. Wat was je huiswerk?': 'mouw' }],
    eigen: ['blij', 'Ja, twee! Een kijkt op een muur, maar een heel nette muur. De buurman zwaait vanaf zijn balkon met een theedoek.', {
     'Klinkt als een goede buurman.': 'buurman', 'En je spreekwoorden?': 'mouw' }],
    goed: ['blij', 'Dank je. Dat zeggen Nederlanders altijd en dan gaan ze Engels praten. Jij niet. Tien punten.', {
     'Ik geef je nog een spreekwoord cadeau.': 'cadeau', 'Welke moest je leren?': 'mouw' }],
    mouw: ['verbaasd', 'Nummer een: de aap komt uit de mouw. Waarom zit er een aap in de mouw? Wie heeft hem erin gedaan?', {
     'Het betekent: nu blijkt hoe het echt zit.': 'aap', 'Eerlijk? Geen idee.': 'geenidee' }],
    geenidee: ['blij', 'Dat zei mijn docente ook! Een heel land praat over apen en niemand weet iets.', {
     'Hebben jullie ook zulke rare?': 'thuis', 'Zoek je er zelf een verklaring voor?': 'aap' }],
    aap: ['blij', 'Ah. Dus als mijn collega aardig is, en dan vraagt of ik zaterdag wil werken: daar is de aap.', {
     'Precies. Helemaal goed.': 'werk',
      'En, ga je zaterdag werken?': ['werk', 'Ja. De aap betaalt anderhalf keer zoveel. Maar het is tijdelijk, hoop ik.'] }],
    werk: ['neutraal', 'In mijn land was ik apotheker. Hier vul ik nu vakken in de supermarkt. Ik zet wel alle hoestdrank recht.', {
     'Wil je weer apotheker worden?': 'apotheek', 'Gebruiken jullie op het werk spreekwoorden?': 'thuis' }],
    thuis: ['neutraal', 'Bij ons zegt mijn moeder: ga niet slapen naast een kameel die droomt. Maar ik denk dat ze die zelf heeft bedacht.',
      { 'Die ga ik gebruiken.': 'eindkameel2', 'Wat betekent hij?': 'eindkameel' }],
    buurman: ['blij', 'Hij heet Wim. Hij zegt altijd: doe maar gewoon. En dan geeft hij mij acht tomaten. Dat is niet gewoon.', {
     'Geef hem iets terug.': 'eindwim', 'Voor Wim is dat gewoon.': 'eindwim2' }],
    cadeau: ['blij', 'Kom maar. Ik schrijf op.', {
     'Met de deur in huis vallen.': 'eindcadeau',
      'Nu komt de mosterd na de maaltijd.': ['eindcadeau', 'Wat moet mosterd bij de deur? Nee, wacht. Zij is te laat, de mosterd.'] }],
    apotheek: ['neutraal',
      'Ja. In mei is het grote taalexamen. Daarna nog twee jaar studie. Ik ben tweeënveertig, ik heb haast, maar rustige haast.', {
     'Haastige spoed is zelden goed.': 'eindapo', 'Ik kom mijn hoestdrank bij jou halen.': 'eindhoest' }],
    eindkameel: ['blij', 'Niemand weet het! Zie je, wij zijn hetzelfde. Tot ziens, en pas op voor kamelen.',
      { weerzien: 'Ik heb mijn moeder gebeld over de kameel. Zij zegt dat ze het van jouw soort mensen heeft. Uit een film.' }],
    eindwim: ['blij', 'Ja. Morgen maak ik voor hem een schaal met eten. Heel gewoon. Voor twintig personen.',
      { weerzien: 'Wim heeft drie dagen van de schaal gegeten. Hij zei: niet verkeerd. Mijn docente zegt dat dat heel goed is.' }],
    eindcadeau: ['verbaasd', 'Eerst een aap en nu dit. Jullie huizen zijn gevaarlijk! Dank je, ik ga hem morgen in de les gebruiken.',
      { weerzien: 'Jouw spreekwoord was een succes! Er kwam wel een discussie van een uur. Over mosterd en deuren.' }],
    eindapo: ['blij', 'Die moet ik dus ook nog leren. Nee, ik begrijp hem al. Dank je wel. Goede reis.',
      { weerzien: 'Mijn examen: gehaald! Bij het mondeling heb ik de aap gebruikt. De man moest zijn bril afzetten.' }],
    eindkameel2: ['blij', 'Bij een vergadering, ja? Zeg het heel serieus, en wacht dan. Er is altijd iemand die knikt.',
      { weerzien: 'Ik zei de kameel tegen mijn docente. Zij schreef hem op. Nu staat hij in het boek van volgend jaar, denk ik.' }],
    eindwim2: ['neutraal', 'Voor hem gewoon. Bij ons is het andersom: een groot woord bij kleine tomaten. Allebei goed, denk ik.',
      { weerzien: 'Wim heeft nog iets gezegd: het was niet verkeerd. Dat was de tweede keer dat jaar. Mijn dag was goed.' }],
    eindhoest: ['blij', 'Afgesproken. Dan krijg jij van mij de goede, niet die met honing. Met honing is alleen lekker.',
      { weerzien: 'Mijn eerste stage in een apotheek! Ik mag nog niks verkopen. Wel sorteren. De drop staat op alfabet.' }],
  }),

  gesprek('wiskunde-op-zestig', { over: 'studie', titel: 'Alsnog wiskunde', leeftijd: ['oud'], aard: ['nuchter', 'grappig', 'kortaf'] }, {
    begin: ['boos', 'x. Altijd maar x. Waarom zoekt niemand eens een andere letter?', {
     'Ben je huiswerk aan het maken?': 'huiswerk', 'Omdat y al bezig was.': 'y', 'Zal ik helpen?': 'helpen' }],
    y: ['blij', 'Ha! Die houd ik erin. Mijn klasgenoten zijn zeventien, die vinden zoiets dan weer heel slecht.', {
     'Je zit bij zeventienjarigen in de klas?': 'huiswerk', 'Helpen ze je een beetje?': 'klas' }],
    huiswerk: ['neutraal', 'Volwassenenonderwijs. Ik ben er op mijn zestiende afgegaan, want mijn vader had iemand nodig in de viskraam.',
      'En nu is de kraam verkocht en heb ik tijd zat. Dus: wiskunde.', {
     'Waarom juist wiskunde?': 'waarom', 'Vond je dat erg, toen?': 'toen' }],
    helpen: ['neutraal', 'Kun jij een kwadraat afsplitsen?', { 'Eh. In theorie.': 'theorie', 'Alleen als het zich niet verzet.': 'y' }],
    theorie: ['blij', 'Zo zeg ik het ook altijd. In theorie kan ik het. In de praktijk splitst het mij af.', {
     'Wie heeft bedacht dat jij dit moest?': 'waarom', 'Vraag het aan iemand uit je klas.': 'klas' }],
    klas: ['blij', 'Er zit een jongen naast me, Jaïr. Die legt het uit alsof hij een brommer verkoopt. Bij hem snap ik het wel.', {
     'En wat krijgt hij terug?': 'ruil', 'Misschien moet hij leraar worden.': 'eindjair' }],
    ruil: ['neutraal', 'Haring. En ik overhoor hem Engels. Zijn uitspraak is beroerd en de mijne ook, dus dat gaat gelijk op.', {
     'Dat is een eerlijke handel.': 'eindjair', 'Slagen jullie samen?': 'eindsamen' }],
    waarom: ['neutraal',
      'Omdat ik er altijd mee gerekend heb. Een pond makreel, twee ons paling, geef maar terug van vijftig. Uit mijn hoofd.',
      'En toch stond er op mijn rapport: rekenen onvoldoende.', {
     'Dat klopte dus niet.': 'rapport',
      'Bewaar je dat rapport nog?': ['rapport', 'Natuurlijk bewaar ik dat. Je gooit een vijand niet weg.'] }],
    toen: ['verdrietig', 'Je zei geen nee tegen mijn vader. Hij ook niet tegen de zijne, dus van wie had ik het moeten leren?', {
     'Zou hij nu trots zijn?': 'vader', 'Je doet het nu toch maar.': 'waarom' }],
    vader: ['neutraal', "Hij zou zeggen: Wat kost dat, zo'n cursus? En dan een dag later: En, wat had je?", {
     'En, wat had je?': 'cijfer',
      'Dat is ook trots.': ['cijfer', 'Bij hem wel. Harder dan dat ging het niet, bij hem. En ja, wat had ik.'] }],
    rapport: ['neutraal', 'In een map. Als ik slaag, gaat het nieuwe er bovenop. Dan is het oude alleen nog ondergrond.', {
     'Hoe sta je er nu voor?': 'cijfer', 'Dan moet die x wel meewerken.': 'eindsamen' }],
    cijfer: ['blij', 'Een zes komma één voor de laatste toets. Ik heb hem op het prikbord gehangen, naast de vuilniskalender.', {
     'Gefeliciteerd! Taart?': 'eindzes',
      'Een één achter de komma. Dat telt.': ['eindzes', 'Daar heb ik het hardst voor geblokt, voor die één. Gevierd ook, natuurlijk.'] }],
    eindjair: ['blij', 'Ga ik hem zeggen. Dan zegt hij: doe normaal, meneer. En dan loopt hij de hele dag te glimmen.',
      { weerzien: 'Jaïr doet open dagen af. Voor leraar. Hij doet alsof het zijn eigen idee is, dus mondje dicht.' }],
    eindsamen: ['neutraal', 'Als het aan mij ligt wel. En nou stil, want ik geloof dat hij min vier is.',
      { weerzien: 'Hij was inderdaad min vier. Ik heb het je nooit kunnen vertellen, dus bij dezen.' }],
    eindzes: ['blij', 'Haring. Taart is voor een zeven. Je moet nog ergens naartoe kunnen.',
      { weerzien: 'Een zeven komma twee! Er was taart. Met haring ernaast, want tradities moet je respecteren.' }],
  }),

  gesprek('proefschrift',
    { over: 'studie', titel: 'Vier jaar onderzoek naar modder', leeftijd: ['jong',
      'volwassen'], aard: ['dromerig', 'verlegen', 'uitbundig'] }, {
    begin: ['neutraal', 'Als iemand jou vraagt: maar wat heb je nou eigenlijk ontdekt, wat zou jij dan zeggen?', {
     'Hangt ervan af. Wat heb je onderzocht?': 'modder', 'Is dit een examen?': 'verdediging', 'Dat ik het ook niet weet.': 'weetniet' }],
    verdediging: ['verbaasd',
      'Voor mij wel. Volgende week verdedig ik mijn proefschrift. In een zaal, met mensen in toga die mij willen horen zweten.', {
     'Waar gaat het over?': 'modder', 'Kun je zakken?': 'zakken' }],
    weetniet: ['blij', 'Dat is op bladzijde honderdtachtig letterlijk mijn conclusie, alleen dan met grafieken.', {
     'Waar gaan die grafieken over?': 'modder', 'En dan ben je toch doctor?': 'zakken' }],
    modder: ['blij', 'Modder! Slib, om precies te zijn. Hoe het in een haven naar de bodem zakt, en waarom het dan ineens niet meer zakt.',
      { 'Het stopt? Waarom?': 'vlokken', 'Vier jaar modder? Echt?': 'vier', 'Waar heb je dat voor nodig?': 'haven' }],
    zakken: ['neutraal', 'In theorie wel, in de praktijk ben je dan allang tegengehouden.',
      "Maar probeer dat om drie uur 's nachts eens tegen jezelf te zeggen.", {
     'Vertel het mij als oefening.': 'modder', 'Wie zit er in de zaal voor jou?': 'zaal' }],
    vlokken: ['blij',
      'De korreltjes gaan aan elkaar plakken. Dan krijg je vlokken, een soort sneeuw onder water, en die houden elkaar overeind.', {
     'Dat is eigenlijk heel mooi.': ['mooi', 'Dat mag ik niet opschrijven. Mooi is geen eenheid.'],
      'Dus ze zakken niet omdat ze elkaar vasthouden?': 'mooi' }],
    vier: ['neutraal',
      'Ja, en ik heb er thuis nog een emmer van staan. Mijn vriend vraagt elke maand voorzichtig wat de plannen met die emmer zijn.', {
     'En wat zijn de plannen?': 'emmer', 'Wat gebeurt er in die emmer?': 'vlokken' }],
    haven: ['neutraal',
      'Schepen. Als je weet hoe dik die laag is, hoef je minder te baggeren. Dat scheelt geld en heel veel gerommel op de bodem.', {
     'Dan heb je dus wél iets ontdekt.': 'eindzin', 'Waarom zeg je dat niet gewoon?': 'eindgewoonz' }],
    zaal: ['neutraal',
      'Mijn oma. Die heeft het hele boek gelezen, met een woordenboek ernaast. Ze heeft op bladzijde twaalf een tikfout gevonden.', {
     'Dan is oma je strengste lezer.': 'eindoma2', "Leg het haar uit, niet die toga's.": 'eindoma' }],
    mooi: ['blij', 'Zie je! Dat dacht ik in week één, en daarna ben ik het vier jaar lang ingewikkeld gaan opschrijven.', {
     'Begin je praatje met die sneeuw.': 'eindsneeuw', 'Zeg het zoals je het nu zegt.': 'eindsneeuw' }],
    emmer: ['blij', 'Ik wil hem meenemen naar de verdediging. Op tafel zetten. Verder niks zeggen.', {
     'Doen. Dat vergeet niemand.': 'eindemmer',
      'Met een deksel, hoop ik.': ['eindemmer', 'Eh. Ja. Nu wel. Gisteren in de bus nog niet.'] }],
    eindzin: ['verbaasd', 'Minder baggeren. Twee woorden. Ik heb er tweehonderd bladzijden omheen gelegd. Mag ik jou citeren?',
      { weerzien: 'Je staat in mijn dankwoord! Als: een reiziger. Ik wist je naam niet.' }],
    eindoma: ['blij', 'Dat ga ik doen. Ik kijk naar oma en ik praat tegen oma. Wat die anderen verstaan, zien ze dan wel.',
      { weerzien: 'Ik ben doctor! Oma stak haar hand op en vroeg iets. Dat mag helemaal niet. Het was de beste vraag.' }],
    eindsneeuw: ['blij', 'Sneeuw onder water. Ja. Zo begin ik. O, nu heb ik er ineens zin in, wat raar.',
      { weerzien: 'Het was doodstil toen ik over die sneeuw begon. Daarna kregen ze me niet meer stil.' }],
    eindemmer: ['blij', 'Met een deksel. Er zijn grenzen, ook in de wetenschap.',
      { weerzien: 'De emmer mocht de zaal niet in. Hij heeft op de gang gewacht, en iedereen is er even gaan kijken.' }],
    eindgewoonz: ['blij', 'Omdat ik dan na één minuut klaar ben, en ze hebben broodjes besteld voor een uur.',
      { weerzien: 'Ik heb het zo gezegd, bij de borrel, tegen een man van een baggerbedrijf. Hij gaf me zijn kaartje. Eén zin, hè.' }],
    eindoma2: ['neutraal', 'Ja. En ze was er niet bij toen ik ging studeren, met dat ziek zijn. Morgen zit ze op de eerste rij.',
      { weerzien: 'Oma huilde niet. Oma stak haar vinger op en stelde een vraag. De commissie heeft er een kwartier over gepraat.' }],
  }),

  gesprek('eerste-stagedag',
    { over: 'studie', titel: 'Eerste dag van een stage', leeftijd: ['jong'], aard: ['verlegen',
      'vriendelijk', 'nuchter'], als: { uur: [6, 11], weekend: false } }, {
    begin: ['verdrietig', 'Eh, hoi. Is dit te netjes, denk je? Of juist te weinig?', {
     'Waarvoor moet je netjes zijn?': 'stage', 'Je ziet er goed uit.': 'goed', 'Je hebt je trui binnenstebuiten.': 'trui' }],
    trui: ['verbaasd', 'Wat? O nee. O NEE. Ik heb zo al bij de bakker gestaan.', {
     'Beter nu dan straks. Waar ga je heen?': ['stage', 'Dat is waar. Oké. Ademen.'], 'Die bakker heeft wel erger gezien.': 'stage' }],
    goed: ['blij', 'Echt? Mijn broertje zei dat ik eruitzag als iemand die tapijt komt verkopen.', {
     'Dan wel goed tapijt.': ['stage', 'Heel hoogpolig, zei hij.'], 'Broertjes tellen niet. Is het voor werk?': 'stage' }],
    stage: ['neutraal', 'Mijn eerste dag stage, bij een dierenarts. Mbo, niveau drie. Ik heb alles al vier keer in mijn tas gestopt.', {
     'Waar zie je tegenop?': 'bellen', 'Waarom dierenarts?': 'waarom', 'Wat zit er in die tas?': 'tas' }],
    bellen: ['verdrietig', 'De telefoon. Dieren gaan wel. Maar iemand aan de lijn die iets wil en dat je dan niet weet wat je moet zeggen.',
      { 'Zeg: ik vraag het even na.': 'navragen', 'Schrijf een zinnetje op een briefje.': 'briefje' }],
    waarom: ['blij', 'We hadden een cavia, Beer, en die at niet meer. De assistente ging toen gewoon bij mij op de grond zitten.', {
     'En dat wil jij ook gaan doen.': 'grond', 'Kwam het goed met Beer?': 'beer' }],
    tas: ['neutraal', 'Brood, een schort, pleisters, nog meer brood, en een lintroller. Voor de haren. Had ik gelezen.', {
     'Jij bent beter voorbereid dan de dierenarts.': 'eindtas', 'Waarvoor zijn die pleisters?': 'pleister' }],
    pleister: ['neutraal', 'Voor mij. Er schijnt daar een poes te zijn die Prinses heet en niemand wil vertellen waarom dat grappig is.', {
     'Blijf uit de buurt van Prinses.': 'eindprinses', 'Misschien valt ze mee.': 'eindmee' }],
    navragen: ['verbaasd', 'Mag dat? Gewoon zeggen dat je het niet weet?', {
     'De besten doen het de hele dag.': ['eindbel', "Echt? Ook die met zo'n witte jas? Dat hadden ze op school mogen zeggen."],
      'Ja. En dan ook echt navragen.': 'eindbel' }],
    briefje: ['blij', 'Wacht. Goedemorgen, met de dierenkliniek, met… O nee, nu ben ik mijn eigen naam kwijt.', {
     'Zet die ook op het briefje.': ['eindbel', 'Slim. Bovenaan. Met een pijl naar mij.'], 'Dan heb je dat vast gehad.': 'eindbel' }],
    grond: ['blij', 'Ja. Precies dat. Ik zei het nog nooit zo, maar dat is het.', {
     'Dan komt die telefoon vanzelf.': 'eindgrond', 'Onthoud dat, als het even tegenzit.': 'eindgrond2' }],
    beer: ['blij', 'Hij is nog vier geworden! Hij had gewoon een te lange tand. En verdriet, zei mijn broertje, maar die zegt zoveel.', {
     'Dus een goede assistente maakt verschil.': 'grond', 'Jij gaat dat ook goed doen.': 'eindgrond' }],
    eindtas: ['blij', 'Hihi. Oké. Dank je. Ik neem nog snel een boterham, dan is de tas ook minder zwaar.',
      { weerzien: 'De lintroller was de hit van de week! Ik mag blijven tot de zomer.' }],
    eindprinses: ['neutraal', 'Ik ga gewoon heel beleefd tegen haar zijn. Dat werkt bij mijn oma ook.',
      { weerzien: 'Prinses slaapt nu op mijn schort. Bij niemand anders. De dierenarts zelf durft er niet bij.' }],
    eindbel: ['blij', 'Oké. Ik vraag het even na. Ik vraag het even na. Dat kan ik wel honderd keer zeggen.',
      { weerzien: 'Goedemorgen, met de dierenkliniek! Zie je? Gaat nu vanzelf. Ook als ik thuis opneem, helaas.' }],
    eindgrond: ['blij', 'Dank je. Nu ga ik eerst mijn haar goed doen, want ik voel dat het gek zit. Fijne dag, hè!',
      { weerzien: 'Ik heb al drie keer op de grond gezeten. Eén keer bij een konijn, twee keer bij een baasje.' }],
    eindmee: ['blij', 'Dan neem ik iets lekkers voor haar mee. Als ze dan toch bijt, ben ik in elk geval die van de worst.',
      { weerzien: 'Prinses heeft me gebeten, met die worst nog in haar bek. De dierenarts zei: gefeliciteerd, nu hoor je erbij.' }],
    eindgrond2: ['blij', 'Als het tegenzit, zit ik op de grond naast de kooi en zeg ik niks. Dat kan ik al sinds mijn vijfde.',
      { weerzien: 'Het zat tegen, op dag drie. Ik ben naast een kater gaan zitten. Na een uur zei hij mauw. Ik ook.' }],
  }),

  gesprek('uitwisseling',
    { over: 'studie', titel: 'Een halfjaar in Nederland', leeftijd: ['jong'], aard: ['uitbundig', 'dromerig', 'grappig'] }, {
    begin: ['verbaasd',
      'Jij bent Nederlands, ja? Dan moet jij mij iets uitleggen. Waarom staat er bij jullie een koekje bij de koffie, en is het er één?', {
     'Omdat twee gek zou zijn.': 'een', 'Waar kom je vandaan?': 'herkomst', 'Wie gaf je maar één koekje?': 'schoon' }],
    een: ['blij', 'Zie je! Jij weet het ook niet, maar je zegt het alsof het in de wet staat.', {
     'Hoe gaat dat dan bij jullie?': 'herkomst', 'Je neemt er zelf nooit twee?': 'schoon' }],
    herkomst: ['neutraal',
      'Uit Porto. Ik studeer hier een halfjaar. Bij mijn grootmoeder gaat de trommel pas dicht als jij niet meer kunt opstaan.', {
     'Heb je heimwee?': 'heimwee', 'Wat vind je hier wél leuk?': 'leuk' }],
    schoon: ['blij', 'De moeder van mijn vriendin. Ik nam er twee. Het werd heel even stil in die kamer, je hoorde de klok nadenken.', {
     'En toen?': 'klok', 'Zij vertellen dit nog jaren door.': ['klok', 'Dat hoop ik! Dan ben ik beroemd, bij één familie.'] }],
    klok: ['blij', 'Haar vader keek naar mij, keek naar de trommel, en nam er zelf ook twee. Zijn vrouw zegt: Henk!', {
     'Henk is een held.': ['eindhenk', 'Henk is mijn favoriete Nederlander.'], 'Dus het kan wel.': 'eindmag' }],
    heimwee: ['verdrietig',
      'Als het gaat schemeren. Bij jullie gaan dan de lampen aan maar niet de gordijnen dicht. Iedereen zit daar met zijn gezin.', {
     'En dan loop jij buiten.': 'buiten', 'Ga eens ergens eten.': 'bellen' }],
    buiten: ['neutraal', 'Ja, met mijn boodschappen. En dan bel ik mijn grootmoeder en zij vraagt alleen wat ik eet.', {
     'Wat eet je dan?': 'bellen', 'Dat is hoe ze je mist.': 'eindoma' }],
    bellen: ['neutraal', 'Brood. Jullie eten brood in de middag en noemen dat lunch! Tegen haar zeg ik dat het vis was.', {
     'Kook eens voor je huisgenoten.': 'eindkoken', 'Ze heeft je allang door.': 'eindoma' }],
    leuk: ['blij', 'De luchten! Ik dacht dat die schilders overdreven. En dat ik overal kan fietsen, ook al scheldt men mij af en toe uit.',
      { 'Waarom schelden ze?': 'fiets', 'En in de winter?': 'heimwee' }],
    fiets: ['blij', "Ik stop om foto's te maken. Midden op het fietspad. Een oude dame riep tegen mij een woord en dat heb ik opgezocht.", {
     'Wat was het?': 'eindwoord', 'Zoek het niet op.': ['eindwoord', 'Te laat. Maar het was niet zo erg.'] }],
    eindhenk: ['blij', 'Henk heeft mij later in de schuur nog een derde gegeven. Wij hebben daar niet over gepraat.',
      { weerzien: 'Henk doet je de groeten! Nou ja, hij weet niet wie je bent. Maar hij zou het doen.' }],
    eindoma: ['verdrietig', 'Ja. Vanavond zeg ik haar dat ik haar soep mis. Dan huilt ze, en dan stuurt ze een pakket.',
      { weerzien: 'Het pakket van mijn grootmoeder: negen kilo. De postbode vroeg of alles goed met mij was.' }],
    eindkoken: ['blij', 'Voor zes Nederlanders? Dan vraag ik eerst of ze tijd hebben. In hun agenda. Over een maand.',
      { weerzien: 'Mijn huisgenoten kwamen eten! Om zes uur precies. Ik stond nog onder de douche.' }],
    eindwoord: ['blij', 'Een soort vogel, zegt het woordenboek. Een druiloor? Ik vond het lief klinken en noem nu iedereen zo.',
      { weerzien: 'Hé, druiloor! Ik weet nu wat het betekent. Maar voor jou bedoel ik het aardig.' }],
    eindmag: ['blij', 'Het kan dus wel! Iedereen wil er twee en niemand zegt het. Nog drie maanden en ik heb jullie door.',
      { weerzien: 'Ik heb het mijn grootmoeder verteld, van dat ene koekje. Zij noemt het een noodsituatie. Zij stuurt een trommel.' }],
  }),
];
