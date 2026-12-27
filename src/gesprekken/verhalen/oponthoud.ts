import { gesprek } from '@/lib/gesprek/schrijf';

/** Wachten, dingen die het niet doen en mensen die ze repareren. Nooit een oorzaak of tijd van een echte trein. */
export default [
  gesprek('wachtkunst',
    { over: 'vertraging', titel: 'Iemand die goed kan wachten', leeftijd: ['oud',
      'volwassen'], aard: ['dromerig', 'nuchter', 'vriendelijk'], als: { vertraging: true, plek: ['perron'], houding: ['staat'] } }, {
    begin: ['neutraal/wachten', 'Je staat verkeerd te wachten. Neem me niet kwalijk hoor. Maar je staat verkeerd.',
      'Er staat {minuten} minuten bij. Dat is zat om het te leren.', {
     'Kun je verkeerd wachten?': 'verkeerd', 'Ik sta gewoon te balen.': 'balen', 'Laat zien dan.': 'les' }],
    verkeerd: ['neutraal',
      'Je leunt naar voren. Daar gaat hij niet harder van rijden. En je kijkt steeds op je telefoon alsof die het goed kan maken.', {
     'Betrapt.': 'les', 'Waar heb jij het geleerd?': 'geleerd' }],
    balen: ['neutraal',
      'Dat mag ook, daar is het voor. Maar dan wel met je hele lijf. Half balen is zo vermoeiend. Waar kom je te laat voor?', {
     'Iets belangrijks.': 'belangrijk', 'Eigenlijk nergens voor.': 'nergens' }],
    les: ['neutraal',
      'Gewicht op twee voeten. Schouders laten zakken. En dan kies je iets uit om naar te kijken wat net zo lang blijft staan als jij.', {
     'Die lantaarnpaal.': 'paal', 'Jou, dan maar.': 'geleerd' }],
    geleerd: ['neutraal', 'Ik was brugwachter. Negenentwintig jaar. Mijn hele beroep was dat andere mensen boos op mij stonden te wachten.',
      {
     'Wat riepen ze zoal?': 'brug',
      'En jij bleef rustig?': ['brug', 'Ik had de knop. Dan is het makkelijk rustig blijven. Zij niet, die riepen.'] }],
    brug: ['blij', 'Van alles.',
      'Maar er was er een, een vrachtwagenchauffeur, die zette zijn motor uit en haalde een vishengel achter zijn stoel vandaan.', {
     'Die snapte het.': 'eindhengel', 'Ving hij wat?': 'eindhengel' }],
    belangrijk: ['neutraal',
      'Bel dan nu. Nu, en niet als je er al had moeten zijn. Dan is het geen smoes maar een bericht. Weet je al wat je gaat zeggen?', {
     'Dat ik eraan kom.': 'eindbel', 'Ik ben slecht in zulke telefoontjes.': 'slecht' }],
    slecht: ['blij',
      'Drie zinnen. Ik ben later. Het spijt me. Begin vast met de koffie. En dan ophangen, voor je gaat uitleggen hoe treinen werken.', {
     'Dat kan ik wel.': 'eindbel',
      'Mag ik dat van jou opschrijven?': ['eindbel', 'Schrijf maar op. Maar zeg niet van wie, want ik deed het zelf ook altijd fout.'] }],
    nergens: ['blij',
      'Dan ben je dus helemaal niet te laat! Dan sta je gewoon ergens. Gefeliciteerd, je bent nu op een perron voor je plezier.', {
     'Zo voelt het nog niet.': 'les', 'Dan wil ik hier ook koffie bij.': 'eindkoffie' }],
    paal: ['neutraal', 'Goede paal. Zie je dat iemand er een sticker op heeft geplakt, en iemand anders eraan heeft zitten peuteren?',
      'Die stonden hier dus ook.', {
     'Een lange rij wachters.': ['eindpaal', 'Ja. En allemaal kwamen ze uiteindelijk ergens.'],
      'Ik ga er niet aan peuteren.': 'eindkras' }],
    eindhengel: ['neutraal', 'Nooit iets. Er zat geen haakje aan, zei hij. Dat trok maar vissen aan.',
      { weerzien: 'Je staat er veel beter bij dan vorige keer. Schouders goed. Alleen die ene voet nog.' }],
    eindbel: ['blij', 'Ga maar. Ik hou je plek wel vrij. Niemand anders wil hem, maar toch.',
      { weerzien: 'En, hebben ze koffie voor je bewaard? Zie je. Drie zinnen.' }],
    eindkoffie: ['blij', 'Doen. Loop er rustig heen. En loop dan net zo rustig terug, dat is waar het bij de meesten misgaat.',
      { weerzien: 'Zonder haast vandaag? Kijk eens aan. De leerling is er bijna.' }],
    eindpaal: ['neutraal', 'Nee. Laat hem zo. Dan heeft de volgende ook wat om naar te kijken.',
      { weerzien: 'Je paal staat er nog. Ik ben langs geweest. Er zit een nieuwe sticker op, van een banaan.' }],
    eindkras: ['neutraal',
      'Niet? Kijk dan goed: hier onderaan staan twee letters. Die is van lang voor ons. Iemand heeft ook moeten wachten.',
      { weerzien: 'Er is een letter bij gekomen, op die paal. Ik verdenk niemand. Heb jij toevallig een R in je naam?' }],
  }),

  gesprek('bruiloft-speech',
    { over: 'vertraging', titel: 'Te laat voor een speech', leeftijd: ['jong',
      'volwassen'], aard: ['uitbundig', 'verlegen', 'grappig'], als: { vertraging: true } }, {
    begin: ['verbaasd', 'Weet jij een ander woord voor liefde? Snel. Het staat er nu zeven keer.', {
     'Genegenheid.': 'woord', 'Wat schrijf je?': 'speech', 'Warmte?': 'woord' }],
    woord: ['neutraal', 'Mooi. Een beetje als een kruik, maar mooi. Ik zet het erin.',
      'Het is voor een bruiloft, en ik ben ceremoniemeester en ik ben nog hier.', {
     'Wie gaat er trouwen?': 'wie', 'Halen ze het zonder jou?': 'zonder' }],
    speech: ['verdrietig', 'De speech. Voor mijn beste vriend.',
      'Ik zou hem gisteren afmaken, maar toen moest ik huilen bij alinea twee en ben ik gaan stofzuigen.', {
     'Lees alinea twee eens voor?': 'alinea', 'Zijn ze al begonnen?': 'zonder' }],
    wie: ['blij', 'Sam. We kennen elkaar van de zandbak. Hij at er zand en ik zei dat het niet mocht. En zo is het eigenlijk gebleven.', {
     'Dat is je eerste zin!': 'zin',
      'Eet hij nog steeds zand?': ['zin', 'Alleen op vakantie. Per ongeluk, zegt hij. … Wacht. Dat is mijn begin.'] }],
    zonder: ['neutraal',
      'Ik heb gebeld. Sam zei: dan doen we eerst de taart. Zijn verloofde zei iets anders, maar dat hoorde ik op de achtergrond.', {
     'Dan heb je tijd om te schrijven.': 'alinea', 'Wat zei die verloofde?': 'zei' }],
    alinea: ['neutraal', 'Oké. Hm. Toen mijn vader ziek was, stond jij elke dinsdag met pannen op de stoep.',
      'Je kunt niet koken. Het was vreselijk. Ik heb alles opgegeten.', {
     '… Laat dat precies zo.': 'laat',
      'Nu moet ik ook stofzuigen.': ['laat', 'Zie je! Dat doet zij dus ook. Je belt haar en je gaat ineens stofzuigen.'] }],
    zin: ['verbaasd', 'De zandbak! Ik had een gedicht. Met zee. Waarom had ik een gedicht met zee?', {
     'Omdat je dacht dat het zo hoorde.': 'eindhoort', 'Weg met de zee.': 'eindzand' }],
    zei: ['blij', 'Volgens mij: als hij niet op tijd is, trouw ik met de cateraar. Maar ze lachte. Ik geloof dat ze lachte.', {
     'Zet dat er ook in.': 'eindcater', 'Dan moet je echt opschieten.': 'eindhaast' }],
    laat: ['neutraal', 'Ga ik dat redden, denk je, zonder te huilen? Heb jij dat ooit gedaan, een speech?', {
     'Ja. Huilen mag gewoon.': 'eindhuil',
      'Nee, nooit. Ik zou niet durven.': ['eindhuil', 'Durf ik ook niet. Maar ze hebben al een microfoon gehuurd.'] }],
    eindzand: ['blij', 'Weg met de zee. Ik begin opnieuw. Eén bladzijde, en er zit zand in.',
      { weerzien: 'Ze moesten lachen bij het zand! En Sams moeder riep: hij doet het nog! Toen moest ik even gaan zitten.' }],
    eindcater: ['blij', 'Ja! Als slotzin. En dan het glas omhoog. Dank je. Als ik ooit trouw, dan mag jij in de zaal.',
      { weerzien: 'De cateraar kreeg het hardste applaus. Hij heeft een buiging gemaakt met een schaal bitterballen.' }],
    eindhuil: ['neutraal', 'Goed. Dan neem ik een zakdoek en dan zie ik wel. Misschien huilt hij eerst, dat scheelt.',
      { weerzien: 'Hij huilde eerst! Al bij goedenavond. Daarna kon ik gewoon alles voorlezen.' }],
    eindhoort: ['neutraal', 'Ja. Precies daarom. Ik ken die zee niet eens. Ik ken hém. Zand dus. Alleen zand.',
      { weerzien: 'Er was een oom met een gedicht over de zee. Vlak na mij. De hele zaal keek mijn kant op. Ik keek naar mijn bord.' }],
    eindhaast: ['verbaasd', 'Hoe laat is het? O nee. Ik heb een halve speech, één sok en geen strik. Dag! Als ik huil, denk ik aan jou!',
      { weerzien: 'Ik was op tijd, maar mijn linkersok niet. Op elke foto zit ik met mijn benen achter een bloembak.' }],
  }),

  gesprek('kaarten-op-koffer', {
    over: 'vertraging', titel: 'Kaarten op een koffer', leeftijd: ['volwassen', 'jong', 'oud'],
    aard: ['uitbundig', 'vriendelijk', 'grappig'], als: { vertraging: true, plek: ['trein'], houding: ['zit'], heeft: 'koffer' },
  }, {
    begin: ['blij/zitten', 'We zoeken nog een vierde man. Of vrouw. Of wat dan ook, als je maar kunt kaarten.', {
     'Wie zijn we?': 'wie', 'Welk spel?': 'spel', 'Ik kan niet kaarten.': 'kanniet' }],
    wie: ['blij', 'Dat is Hatice, dat is een meneer die Ton heet, en ik ben Bram.',
      'We kenden elkaar een kwartier geleden nog niet. Hatice staat al voor.', {
     'Waar spelen jullie op?': 'koffer', 'Welk spel is het?': 'spel' }],
    kanniet: ['blij', 'Ton ook niet! Die doet alsof, en we doen allemaal of we het niet zien.', {
     'Dan durf ik ook.': 'spel', 'Ik kijk eerst even.': 'kijken' }],
    spel: ['neutraal', 'Pesten. Maar we hebben allemaal andere regels geleerd.',
      'Bij Ton thuis mag je bij een boer van kleur veranderen, bij Hatice mag dat bij een acht.', {
     'Bij ons ook een boer.': ['regels', 'Zie je, Hatice! Nog een stem voor de boer. Ze doet of ze het niet hoort.'],
      'En wie heeft er gelijk?': 'gelijk' }],
    koffer: ['neutraal',
      'De koffer van Hatice. Er zit porselein in, dus je mag niet met je kaart slaan. Dat haalt voor Ton veel van de lol weg.', {
     'Porselein, in een koffer?': 'porselein', 'Dan leg ik ze heel zacht neer.': 'regels' }],
    regels: ['blij', 'We hebben gestemd. Vandaag gelden alle regels tegelijk.',
      'Niemand weet nu nog wanneer je mag. Zo mag het van mij altijd.', {
     'Deel mij in.': 'eindin', 'Dit gaat heel lang duren.': 'eindlang' }],
    kijken: ['neutraal', "Dan mag jij de stand bijhouden. We gebruiken pinda's. Je mag er geen opeten, want dan verliest er iemand.", {
     'Ton zit te kauwen.': 'pinda',
      "Hoeveel pinda's heeft Hatice?": ['pinda', 'Eenendertig. Ze heeft ze op kleur gelegd. Maar Ton, die heeft er ineens minder.'] }],
    porselein: ['neutraal',
      'Het servies van haar moeder. Vanavond eten ze ervan met de hele familie, voor het eerst sinds het in de kast staat.',
      'Zij draagt die koffer als een baby.', {
     'En jullie kaarten erop.': 'eindserv',
      'Dat is wel moedig van haar.': ['eindserv', 'Moedig? Ze heeft drie keer gevraagd of wij hoesten hadden.'] }],
    pinda: ['verbaasd', 'TON! … Hij zegt dat het zijn eigen pinda was. Juridisch wordt dit heel lastig.', {
     'Dan moet Ton een kaart pakken.': 'eindrechter', 'Ik zag niks.': 'eindgetuige' }],
    eindin: ['blij', 'Hier, zeven kaarten. Pas op voor Hatice, die lacht heel lief en dan heb je er ineens vier bij.',
      { weerzien: 'Hé, vierde man! Wij hebben een groepsapp. Hij heet Pinda. Jij moet er ook in.' }],
    eindlang: ['blij', 'Voor het eerst hoop ik dat het niet te vlug gaat. Zeg dat maar niet hardop hier.',
      { weerzien: 'Het potje is nooit afgemaakt. We hebben besloten dat het nog bezig is. Hatice staat nog steeds voor.' }],
    eindserv: ['neutraal', 'Ze zei: het heeft veertig jaar gewacht tot het ergens goed genoeg voor was. Dan kan dit er ook nog wel bij.',
      { weerzien: 'Hatice stuurde een foto. Alle borden op tafel. Eén met een scheurtje, dat was er al, zegt ze. Ton gelooft het niet.' }],
    eindrechter: ['blij', 'Een wijs oordeel. Edelachtbare, neem een pinda. Van Ton.',
      { weerzien: "Edelachtbare! Ton heeft in hoger beroep gewonnen. We hebben nu een regel over pinda's. Artikel negen." }],
    eindgetuige: ['blij', 'De getuige zwijgt. Mooi. Ton is vrij, bij gebrek aan bewijs. Kijk hem eens stralen, met die kruimels.',
      { weerzien: 'Jij hebt Ton vrijgepleit. Sindsdien verliest hij nooit meer een pinda. Wij verstoppen ze in de koffer nu.' }],
    gelijk: ['neutraal', 'Dat vroeg Ton ook. Heel hard. En toen zei Hatice: bij ons thuis had mijn oma gelijk.',
      'Ook als ze ongelijk had. Daar werd Ton stil van.', {
     'Zijn oma had dus ook gelijk.': 'oma', 'En hoe hebben jullie het opgelost?': 'regels' }],
    oma: ['blij', "Precies! Dus nu zijn er drie oma's in het spel. Wie er een zet doet, moet zeggen van welke oma het mag.", {
     'Van mijn oma mag alles.': 'eindoma', 'Wie heeft dat bedacht?': 'regels' }],
    eindoma: ['blij', 'Hoor je dat, Ton? Er is een oma bij gekomen en bij haar mag alles! Dan verlies jij dus nooit. Zit! Zeven kaarten!',
      { weerzien: 'We spelen nog steeds met jouw oma, op dinsdag. Zij wint het vaakst. Ton wil weten of ze ooit een keer niet kan.' }],
  }),

  gesprek('storingsmonteur',
    { over: 'storing', titel: 'De monteur die op pad gaat als het misgaat', leeftijd: ['volwassen',
      'jong'], aard: ['nuchter', 'kortaf', 'vriendelijk'] }, {
    begin: ['neutraal',
      'Weet je wat gek is aan mijn werk? Als ik ergens binnenkom, is iedereen al boos. En als ik wegga, is iedereen het vergeten.', {
     'Wat doe je?': 'werk', 'Klinkt als een tandarts.': 'tandarts', 'Word je daar niet somber van?': 'somber' }],
    tandarts: ['blij', "Bijna. Alleen ligt mijn patiënt in de grond, in de regen, en het is drie uur 's nachts.", {
     'Wat repareer je?': 'werk', "Drie uur 's nachts!": 'nacht' }],
    werk: ['neutraal', 'Storingsdienst, bij het stroomnet. Als jouw straat donker is, dan ben ik de man met de lamp.',
      'Heb jij weleens een grote gehad, thuis?', { 'Ja. Eerst paniek, toen kaarsen.': 'kaarsen', 'Nee, nooit.': 'nooit' }],
    somber: ['neutraal', 'Nee, er zit iets moois in. Jij denkt alleen aan stroom als het er niet is.',
      'Dus als niemand aan mij denkt, gaat het heel goed met Nederland.', {
     'Ik denk vanaf nu aan je.': 'eindaan', 'Wat is de gekste oorzaak die je ooit zag?': 'oorzaak' }],
    kaarsen: ['blij', 'Zo gaat het overal! Eerst staat iedereen op straat te bellen, en na een half uur staan er stoelen.',
      'Ik heb weleens een barbecue moeten verstoren met licht.', {
     'Waren ze blij?': 'barbecue',
      'Kun je dan niet nog even wachten?': ['barbecue',
        'Iemand vroeg het echt! Nog tien minuten, het is net gezellig. Maar er zat ook een bakker in die straat.'] }],
    nooit: ['neutraal',
      'Dan leg je nu een zaklamp klaar. Niet in de meterkast, want daar kun je dan niks vinden. In de la met de theedoeken.', {
     'Waarom juist daar?': 'la', 'Wat maak je zoal mee?': 'oorzaak' }],
    nacht: ['neutraal', 'Dan is het juist het mooist.',
      'Iedereen slaapt, er loopt een vos langs, en je bent met een kabel bezig die daar al ligt sinds je opa klein was.', {
     'Een vos?': 'eindvos', 'En dan springt alles aan.': 'eindaan' }],
    oorzaak: ['neutraal', 'Een man die een vijver ging graven. Met een graafmachine, op zondag, zonder te vragen.',
      'Zeshonderd huizen. En hij zei: ik voelde wel wat.', {
     'En de vijver?': 'vijver', 'Ik voelde wel wat!': ['vijver', 'Ja. Met zijn haar recht overeind. Ongedeerd, verder.'] }],
    barbecue: ['blij', 'Boe, riepen ze. Echt, boe! De straat sprong aan en ze riepen boe tegen de lantaarnpaal. Toen kreeg ik een worst.', {
     'Dan was het toch een goede avond.': 'eindworst', 'De beste storing ooit.': 'eindbeste' }],
    la: ['blij',
      'Omdat iedereen die blind kan vinden. Vraag aan honderd mensen waar hun zaklamp ligt en ze gaan nadenken. De theedoeken: meteen.', {
     'Je hebt gelijk. Derde la.': 'eindla', 'Je hebt hierover nagedacht.': 'eindnadenk' }],
    eindaan: ['neutraal', 'Dat moment, ja. Je zet hem om en je ziet ze één voor één aangaan. Dan denk ik altijd: welterusten allemaal.',
      { weerzien: 'Heb je nog aan me gedacht? Het licht deed het, hoop ik. Dan was ik dat. Of juist niet.' }],
    eindvos: ['blij', 'Altijd dezelfde, heb ik het idee. Hij gaat zitten kijken. Als het gelukt is, loopt hij weer weg.',
      { weerzien: 'De vos was er weer. Nu met drie kleintjes. Hij liet ze zien hoe een kabel werkt, denk ik.' }],
    vijver: ['blij', 'Die is er gekomen. Hij heeft er een beeldje bij gezet van een man met een schep. Dat vond ik dan wel weer sportief.',
      { weerzien: 'Ik kwam langs die vijver. Er zwemmen nu koikarpers in. Eentje heet Kortsluiting.' }],
    eindworst: ['blij', 'Volgens het boekje mag je niks aannemen. Maar het boekje was er die avond niet bij.',
      { weerzien: 'Ik werd uitgenodigd! Die straat doet het nu elk jaar: een avond zonder licht. Expres. Ik krijg een ereplek.' }],
    eindla: ['neutraal', 'Derde la, zeg je. Goed. Als het ooit misgaat bij jou, weet ik waar ik moet zoeken.',
      { weerzien: 'Ligt hij er? In de derde la, bij de theedoeken? Goed zo. En de batterijen?' }],
    eindnadenk: ['neutraal', 'Ja, dat hoor je aan me. Mijn vader is ooit in het donker van een trap gevallen.',
      'Sindsdien weet ik van elk huis waar de zaklamp ligt.',
      { weerzien: 'Er was vorige week geen stroom bij mij. Vier zaklampen had ik. Vier. Alle batterijen leeg. Schoenmaker, leest.' }],
    eindbeste: ['blij',
      'De beste, ja. Tot die avond met die geboorte. Bij zaklamp, op de derde. Toen het licht aanging, was er eentje bij.',
      { weerzien: 'Dat kind van de storing is een jaar geworden. Raad eens hoe ze heet. … Nee, geen Lampje. Gewoon Sophie.' }],
  }),

  gesprek('lift-vast',
    { over: 'storing', titel: 'Twee uur in een lift', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['uitbundig', 'grappig', 'vriendelijk'] }, {
    begin: ['blij', 'Ik heb mijn beste vriendin ontmoet tussen de derde en de vierde. Verdieping, bedoel ik.', {
     'In een lift?': 'lift', 'Tussen? Zat je vast?': 'lift', 'Dat is een rare plek om te wonen.': 'grap' }],
    grap: ['blij', 'Voor twee uur en tien minuten was het ons adres, ja. We hebben het zelfs een beetje ingericht.', {
     'Ingericht?': 'inricht', 'Met wie zat je daar?': 'lift' }],
    lift: ['neutraal', 'Ik, en een vrouw met een kamerplant van bijna twee meter.',
      'Hij viel stil, het licht ging uit, en toen zei die plant: o nee. Dacht ik.', {
     'De plant kan praten?': 'plant', 'Werd je bang?': 'bang' }],
    plant: ['blij', 'Zij stond erachter! Ik zag alleen bladeren. Dus ik zei heel beleefd: bent u ook bang, tegen een ficus.', {
     'En wat zei de ficus?': 'bang', 'Zo begin je dus een vriendschap.': 'inricht' }],
    bang: ['neutraal',
      'Zij wel. Ze ging tellen. En ik ga praten als ik bang ben, dus we hebben haar tellen en mijn praten door elkaar gedaan.',
      'Wat doe jij, als je bang bent?', { 'Ik word heel stil.': 'stil', 'Ik ga ook praten.': 'praten', 'Grapjes maken.': 'praten' }],
    stil: ['neutraal', 'Dan had jij de derde moeten zijn. Praten, tellen en stil, dan heb je alles.',
      'We hadden je bij de plant gezet, die was ook heel kalm.', { 'Hoe kwamen jullie eruit?': 'eruit', 'En die inrichting?': 'inricht' }],
    praten: ['blij',
      'Zie je, en dan zeg je dingen! Ik had na een kwartier al verteld dat ik van mijn man af wilde. Dat wist mijn man nog niet eens.', {
     'Oei. En toen?': 'man',
      'Tegen een vreemde gaat dat makkelijker.': ['man', 'Dat is het. Je ziet elkaar toch nooit meer. En er was geen uitweg.'] }],
    inricht: ['blij', 'Jassen op de grond, een zaklamp in de plant, een half pak eierkoeken.',
      'Als er iemand was komen kijken, hadden we gezegd: schoenen uit.', {
     'Hoe eindigde het?': 'eruit', 'En nu zijn jullie vriendinnen.': 'eindjaar' }],
    man: ['neutraal', 'Zij zei niks. Ze gaf me een eierkoek.',
      'En toen zei ze: als die deur opengaat, wat ga je dan als eerste doen? Dat heb ik onthouden.', {
     'En wat deed je?': 'deed', 'Goede vraag van haar.': 'deed' }],
    eruit: ['blij', 'De monteur trok de deuren open en wij zeiden tegelijk: nu al? Die man heeft het nog steeds over ons, schijnt het.', {
     'Dat zou ik ook onthouden.': 'eindjaar', 'En de plant?': 'eindplant' }],
    deed: ['neutraal',
      'Naar huis, thee zetten, en het gezegd. Het is goed gekomen. Voor hem ook. Hij kwam vorige week nog een lamp ophangen.', {
     'Door een kapotte lift.': 'eindkoek', 'Dapper.': 'einddapper' }],
    eindjaar: ['blij', 'Elk jaar, op de dag zelf, eten we eierkoeken in die lift. Op en neer, een keer of tien. De conciërge weet ervan.',
      { weerzien: 'Het was weer liftdag! Hij bleef niet hangen. We waren toch een beetje teleurgesteld.' }],
    eindplant: ['blij', 'Die staat nu bij mij. Hij heeft de hoogte van een lift nodig, zegt ze, anders voelt hij zich niet veilig.',
      { weerzien: 'De ficus doet de groeten. Hij is nu twee meter dertig. Hij neemt voortaan de trap.' }],
    eindkoek: ['neutraal', 'Soms heb je geen moed nodig maar gewoon een deur die even niet opengaat. Nou ja. En een eierkoek.',
      { weerzien: 'Weet je wat ze zei, mijn vriendin, toen ik over jou vertelde? Heb je wel een eierkoek gegeven? Nee dus. Sorry!' }],
    einddapper: ['neutraal', 'Dapper werd ik pas later. Op een dinsdag, met één bord op tafel. Toen dacht ik: o. Dit moet ik ook nog.',
      { weerzien: 'Ik heb nu twee borden op tafel. Nee, geen man. Die vrouw van de lift. Ze komt eten, met haar plant.' }],
  }),

  gesprek('telefoon-stuk',
    { over: 'storing', titel: 'Een dag zonder telefoon', leeftijd: ['jong', 'volwassen'], aard: ['uitbundig', 'nuchter', 'verlegen'] }, {
    begin: ['verbaasd', 'Mijn telefoon ligt in een bak rijst. Thuis. En ik ben hier. Zonder. Kijk, mijn hand doet nog steeds zo.', {
     'Wat is er gebeurd?': 'rijst', 'Hoe weet je dan waar je moet zijn?': 'papier', 'Hoe voelt het?': 'voelt' }],
    rijst: ['verdrietig', 'Wc. Meer zeg ik niet. En volgens mijn broer helpt rijst helemaal niks, maar ik wilde íets voor hem doen.', {
     'Dat snap ik wel.': 'voelt', 'Hoe kom je nu ergens?': 'papier' }],
    papier: ['blij',
      'Kijk! Ik heb het overgeschreven. Op papier. Met een pijl. Ik voel me net een ontdekkingsreiziger die naar de kapper gaat.', {
     'Dat is een heel mooie pijl.': 'pijl', 'En als je verdwaalt?': 'vragen' }],
    voelt: ['neutraal', 'Het eerste uur: paniek. Het tweede: jeuk.',
      'En nu heb ik net een hele tijd naar iemand zitten kijken die een mandarijn pelde. In één sliert!', {
     'Dat had je anders gemist.': 'sliert', 'Hoe laat is het, weet je dat?': 'tijd' }],
    vragen: ['neutraal', 'Dan vraag ik het. Aan een mens. Weet je hoe lang dat geleden is?',
      'Mijn hart ging tekeer en die man zei gewoon: links. Links! En hij had gelijk!', {
     'Mensen zijn best handig.': 'eindmens', 'Vraag het mij ook maar.': 'eindjij' }],
    pijl: ['blij', 'Dank je. Er was plek over, dus ik heb er ook een zeemonster bij getekend. Ter hoogte van de supermarkt.', {
     'Ik ken die supermarkt.': ['eindkaart', 'Echt? Dan weet je dus van het monster.'], 'Bewaar dat papier.': 'eindkaart' }],
    sliert: ['blij', 'En ze keek op, en ik stak mijn duim omhoog, en ze gaf me een partje.',
      'Dat gebeurt me nooit als ik zit te scrollen. Wanneer heb jij voor het laatst niks bij je gehad?', {
     'Dat weet ik niet eens meer.': 'eindniks',
      'Op vakantie, in een bos.': ['proef', 'Een bos! Zonder te weten hoeveel stappen? Wat dapper.'] }],
    tijd: ['verbaasd', 'Nee! Heerlijk hè? Ik ben of heel vroeg of heel laat. Tot iemand het zegt ben ik allebei.', {
     'Het is {tijd}.': 'eindtijd', 'Zal ik het zeggen of niet?': 'eindniet', 'Er hangt hier vast ergens een klok.': 'eindniet' }],
    proef: ['neutraal', 'Ik denk erover om het elke week een dag te doen. Zonder wc, dan. Gewoon neerleggen. Zou jij dat volhouden?', {
     'Eén dag? Ja, dat moet lukken.': 'eindproef', 'Tot een uur of elf.': 'eindproef' }],
    eindmens: ['blij', 'Ja, jullie vallen reuze mee. Dat ga ik iedereen vertellen, zodra ik weer kan appen.',
      { weerzien: 'Ik vraag nu altijd de weg, ook als ik hem weet. Je krijgt er zulke mooie armbewegingen bij.' }],
    eindkaart: ['blij', 'Die lijst ik in. Mijn eerste echte reis zonder blauw bolletje.',
      { weerzien: 'De kaart hangt aan de muur! Iemand vroeg wat dat monster deed. In de aanbieding zijn, zei ik.' }],
    eindtijd: ['blij', 'O! Dan ben ik precies… nou ja, dat zeg ik niet. Maar bedankt. Rennen is ook heel mooi zonder telefoon.',
      { weerzien: 'Jij was mijn klok, die ene keer! De kapper heeft gewacht. Hij vond het een goed verhaal.' }],
    eindniet: ['blij', 'Niet zeggen! Laat me nog heel even tussen alles in zitten.',
      { weerzien: 'Mijn telefoon doet het weer. De rijst had niks gedaan, zei mijn broer. Ik heb die rijst toch bedankt.' }],
    eindproef: ['blij', 'Dan doen we het allebei. Zondag. En we kunnen elkaar niet vertellen hoe het ging, dat is het mooie.',
      { weerzien: 'Zondag gedaan? Ik wel! Tot elf uur. Daarna heb ik heel eerlijk opgegeven.' }],
    eindniks: ['verdrietig',
      'Ik ook niet. Dat is toch raar? Ik weet nog wel wanneer ik mijn eerste telefoon kreeg. Maar niet hoe het daarvoor was.',
      { weerzien: 'Ik heb een middag zonder gedaan. In het begin voelde ik hem de hele tijd trillen in mijn zak. Hij lag thuis.' }],
    eindjij: ['blij', 'Aan jou? Goed. Waar is de uitgang? … Ik zie hem. Ik zag hem al. Ik vond het gewoon leuk om het te vragen.',
      { weerzien:
        'Ik vraag nog steeds dingen aan mensen, terwijl ik een nieuwe telefoon heb. Gisteren hoe laat het was. Een klok hing erboven.' }],
  }),
];
