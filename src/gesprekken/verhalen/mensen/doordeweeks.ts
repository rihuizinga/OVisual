import { gesprek } from "@/lib/gesprek/schrijf";

/** Mensen op een gewone dag die net iets meer is dan gewoon. */
export default [
  gesprek('pas-gestopt',
    { over: 'dagelijks', titel: 'Drie dagen zonder sigaret', leeftijd: ['volwassen', 'oud'], aard: ['kortaf', 'nuchter', 'grappig'] }, {
    begin: ['boos', 'NEE. … Sorry. Dat was niet tegen jou. Ik was in gesprek met mezelf.', {
     'Wie wint er?': 'wint', 'Gaat het wel?': 'gaat', 'Ik zei nog niks.': ['gaat', 'Dat weet ik. Ik ben overal vast tegen vandaag.'] }],
    wint: ['boos', 'Ik. Al drie dagen. Maar de ander is heel overtuigend, en die heeft ook nog mijn stem.', {
     'Waar gaat het over?': 'sigaret', 'Wat zegt hij dan?': 'stem' }],
    gaat: ['boos', 'Prima. Heerlijk. Ik heb vanmorgen ruzie gemaakt met een theedoek.', {
     'Wat had die gedaan?': 'theedoek', 'Waar komt dat van?': 'sigaret' }],
    sigaret: ['neutraal', 'Ik rook niet meer. Tweeënzeventig uur. Al die mensen hier ademen gewoon, alsof het niks is.', {
     'Waarom ben je gestopt?': 'waarom', 'Tweeënzeventig is veel.': 'handen' }],
    stem: ['blij', 'Eentje maar. Je hebt het verdiend.',
      'En vijf minuten later zegt hij: zie je wel, je kunt het niet. Het is een heel gemeen mannetje.', {
     'Geef hem een naam.': 'eindnaam', 'En wat zeg jij dan?': 'handen' }],
    theedoek: ['blij', 'Hij hing. Gewoon, zo, over die stoel. Provocerend.',
      'Ik heb hem in de tuin gegooid. En daarna heb ik hem weer opgehaald, natuurlijk.', {
     'Heb je sorry gezegd?': 'eindsorry', 'Is dit altijd zo, met jou?': 'sigaret' }],
    waarom: ['neutraal', 'Ik moest op de trap even gaan zitten. Bij mijn eigen voordeur.',
      'En mijn dochter keek naar beneden en zei niks. Dat was het ergste.', {
     'Weet zij dat je gestopt bent?': 'dochter', 'Dat was een goede reden.': 'eindtrap' }],
    handen: ['neutraal', 'Het zijn vooral mijn handen. Die weten niet waar ze heen moeten. Kijk dan. Net twee duiven.', {
     'Hier, hou mijn tas even vast.': 'eindtas', 'En wie weet dit, thuis?': 'dochter' }],
    dochter: ['neutraal',
      'Nog niemand. Als het misgaat, hoeft niemand het te weten. En als het lukt, dan wil ik haar verrassen. Met zuurstof.', {
     'Ik weet het nu ook.': 'eindweet', 'Zeg het haar gewoon.': 'eindzeg' }],
    eindnaam: ['blij', 'Dirk. Hou je kop, Dirk. … Hé. … Dat luchtte echt op.',
      { weerzien: 'Twee maanden! Dirk komt nog weleens langs. Meestal bij de koffie. Dan zeg ik: ga zitten, je krijgt niks.' }],
    eindsorry: ['blij', 'Aan de waslijn, ja. Mijn buurman stond erbij. Die zegt nu heel vriendelijk gedag, en vooral langzaam.',
      { weerzien: 'De theedoek en ik zijn weer goed. Drie weken nu. Ik heb er een nieuwe naast gehangen, voor de gezelligheid.' }],
    eindtrap: ['neutraal', 'Ja. Negentien treden. Ik ken ze nu persoonlijk.',
      { weerzien: 'Ik ben boven! Nou ja, nu sta ik hier. Maar thuis: negentien treden, in één keer. Met boodschappen.' }],
    eindtas: ['verbaasd', 'O. … O, dat is lekker, een tas. Mag ik hem nog heel even houden? Nog één minuut.',
      { weerzien: 'Ik loop nu altijd met een tas. Er zit niks in. Mijn handen weten van niks.' }],
    eindweet: ['boos', 'Verdorie. Ja. … Nou, dan kan ik jou dus niet teleurstellen. Dat is heel slim gedaan, dat zie ik wel.',
      { weerzien: 'Kijk mij eens aan. Nog steeds niks. Ik dacht steeds: straks kom ik jou tegen. Dank je wel. Vervelend mens.' }],
    eindzeg: ['neutraal', 'Vanavond dan. Bovenaan die trap. Als ik hijg, dan weet ze meteen waarom.',
      { weerzien: 'Mijn dochter heeft een ketting van paperclips gemaakt. Elke dag een erbij. Hij ligt al om de lamp heen.' }],
  }),

  gesprek('nakijken-in-de-trein',
    { over: 'studie', titel: 'Een leraar met een stapel toetsen', leeftijd: ['volwassen'], aard: ['grappig', 'vriendelijk', 'nuchter'] }, {
    begin: ['neutraal', 'Wat zou jij hiervan maken? Vraag drie: noem een oorzaak. Antwoord: ja.', {
     'Een half punt, voor de moed.': 'half', 'Fout, natuurlijk.': 'fout', 'Ben je leraar?': 'leraar' }],
    half: ['blij', 'Zo zit ik er ook in! Alleen heb ik dan een klas met dertig keer ja.', {
     'Van wie is dit antwoord?': 'sem', 'Kijk je altijd onderweg na?': 'leraar' }],
    fout: ['neutraal', 'Streng. Dat ben ik bij de eerste vijf ook. Bij de twintigste zou ik een tekening van een boot goed rekenen.', {
     'Zit er een boot tussen?': 'boot', 'Van wie is dat ja?': 'sem' }],
    leraar: ['neutraal', 'Geschiedenis. Tweede klas. Ik heb er nog achttien te gaan en een halve pen.', {
     'Wat is het beste antwoord tot nu toe?': 'beste', 'Vind je het nog leuk?': 'leuk' }],
    boot: ['blij', 'Vorige keer wel. Een heel goede, met touwen en al. Eronder stond: ik wist het niet, maar dit schip wel.', {
     'Wat heb je gegeven?': 'eindboot', 'Dat is een beter antwoord dan ja.': 'sem' }],
    sem: ['neutraal', 'Van Sem. Die schrijft nooit iets op. Dus dit ja is, als je het zo bekijkt, honderd procent meer dan de vorige keer.',
      { 'Dan is het vooruitgang.': 'eindja', 'Weet je waarom hij niks schrijft?': 'waarom' }],
    beste: ['blij',
      'Vraag zeven: waarom kwamen de mensen in opstand? Omdat ze honger hadden en niemand iets terugzei. Dertien is ze. Dertien!', {
     'Dat snapt ze beter dan het boek.': 'eindboek', 'Heb je het haar verteld?': 'leuk' }],
    leuk: ['neutraal',
      'In september wel. In december denk ik aan een baan bij een vijver. En dan zegt er één: o, dús daarom. En dan blijf ik weer.', {
     'Voor dat ene o.': 'eindo', 'Wanneer hoorde je dat het laatst?': 'sem' }],
    waarom: ['neutraal', 'Hij denkt sneller dan zijn hand. Als ik het hem vraag, na de les, dan vertelt hij de hele oorlog. Met geluiden.',
      { 'Laat het hem dan vertellen.': 'eindvertel', 'En dan telt dat niet mee?': 'eindtelt' }],
    eindboot: ['blij', 'Eén punt voor het schip. En nul voor de kapitein. We hebben er allebei om gelachen, en dat was ook wat waard.',
      { weerzien: 'Er zat er weer een boot tussen. Van iemand anders! Het verspreidt zich. Ik ben begonnen met iets heel moois.' }],
    eindja: ['blij', 'Goed. Een half punt. En ik schrijf erbij: welke? Dan moet hij volgende keer minstens twee woorden doen.',
      { weerzien: 'Sem heeft vier woorden geschreven! Er stond: dat zei ik toch. Technisch gezien klopte dat.' }],
    eindboek: ['neutraal',
      'Ja. Ik heb het boek dichtgedaan en er een tien onder gezet. Een tien geef ik nooit. Ik wist niet eens meer hoe je hem schrijft.',
      { weerzien: 'Dat meisje van de tien leest nu in de pauze. Ze vroeg of ik nog meer opstanden had.' }],
    eindo: ['blij', 'Het is een heel klein geluidje. Je moet er dertig stoelen voor stilzetten.',
      { weerzien: 'Ik hoorde er gisteren drie! Drie keer o! Ik ben op de fiets naar huis gegaan, terwijl ik met de auto was.' }],
    eindvertel: ['verbaasd', 'Gewoon, dat hij praat en ik streepjes zet. … Dat ik daar vier jaar voor heb gestudeerd en dat jij het zegt.',
      { weerzien: 'Sem mocht het vertellen. Een acht. Er stonden mensen op de gang te luisteren, vanwege de kanonnen.' }],
    eindtelt: ['verdrietig', 'Nee. Er is geen vakje voor. Dat is eigenlijk raar, hè. Ik ga daar eens over zeuren. Daar ben ik goed in.',
      { weerzien: 'Ik heb gezeurd. Drie vergaderingen lang. Er is nu een vakje. Sem weet niet dat het zijn vakje is.' }],
  }),

  gesprek('net-ruzie-gehad',
    { over: 'ontmoeting', titel: 'Weggelopen in een halve ruzie', leeftijd: ['volwassen',
      'jong'], aard: ['nuchter', 'dromerig', 'kortaf', 'verlegen'] }, {
    begin: ['boos/telefoon', 'Drie puntjes. Nu zijn ze weg. Nu zijn ze er weer. Wat typt iemand in vredesnaam zo lang?', {
     'Een ruzie?': 'ruzie', 'Of iemand typt het steeds opnieuw.': 'opnieuw', 'Leg hem even weg.': 'weg' }],
    ruzie: ['boos', 'Een halve. Ik ben weggelopen toen die net goed op gang kwam.',
      'Zonder jas. En nu heb ik het koud, dus nu is die jas ook al schuldig.', {
     'Waar ging het over?': 'waarover', 'Je wilt terug.': 'terug' }],
    opnieuw: ['verbaasd', 'Dat zou kunnen. Dan staan daar nu allemaal dingen die ik niet te zien krijg. Dat zijn vaak de goede.', {
     'Wat zou jij typen?': 'typen', 'Waar ging het over?': 'waarover' }],
    weg: ['neutraal', '… Zo. In mijn zak. Hij trilt. Nee, dat ben ik.', { 'Heb je het koud?': 'ruzie', 'Waar ben je bang voor?': 'bang' }],
    waarover: ['neutraal', 'De vakantie. Of nee. Over een lamp. Het begon bij een lamp, en toen ging het over wie er altijd alles regelt.',
      { 'En, wie is dat?': 'wie', 'Het gaat nooit over de lamp.': 'eindlamp' }],
    wie: ['verdrietig', 'Ik dacht: ik. En toen begon zij op te noemen.',
      'De tandarts, je moeder, de verzekering, het cadeau voor je baas. Ik wist niet eens van dat cadeau.', {
     'Oei.': 'typen', 'Dat had je haar mogen zeggen.': 'eindcadeau' }],
    terug: ['neutraal', 'Ja. Maar er is geen mooie manier om terug te komen als je met een deur hebt gegooid. Die deur weet het nog.', {
     'Begin met sorry tegen de deur.': 'einddeur', 'Neem iets te eten mee.': 'eindeten' }],
    typen: ['neutraal', 'Je had gelijk. Dat staat er al sinds de brug. Ik heb het vier keer gewist, omdat het zo kaal leek.', {
     'Kaal is goed.': 'eindkaal', 'Bel haar. Dan hoort ze het.': 'eindbel' }],
    bang: ['verdrietig', 'Dat ze niet boos is. Boos ken ik. Maar dat ze gewoon de afwas is gaan doen en denkt: laat maar.', {
     'Iemand die typt, denkt niet laat maar.': 'eindpunt', 'Ga dan nu naar huis.': 'terug' }],
    eindlamp: ['neutraal', 'Nee. Het is ook een heel gewone lamp. … Hij stáát wel lelijk. Dat zeg ik alleen tegen jou.',
      { weerzien: 'De lamp is weg. We hebben hem samen weggebracht. Het gaat nu over een kleed. Maar rustiger.' }],
    eindcadeau: ['neutraal', 'Straks. Als ik thuis ben. En dan ga ik niet uitleggen. Ik ga alleen vragen wat er morgen moet.',
      { weerzien: 'Ik doe nu de tandarts en mijn moeder. Zij het cadeau. Er is een lijst, op de binnenkant van een kastje.' }],
    einddeur: ['blij', 'Sorry, deur. … Dat zou ze wel grappig vinden, als ze dat door de brievenbus hoorde. Misschien doe ik dat echt.',
      { weerzien: 'Ik zei sorry tegen de deur. En van de andere kant kwam er: de deur denkt erover na. Toen wist ik dat het goed zat.' }],
    eindeten: ['blij', "Loempia's. Daar hebben we elkaar bij leren kennen. Dat is laag van mij. Ik ga het doen.",
      { weerzien: "Zij stond ook met loempia's in de keuken. We hadden er twaalf. We hebben er elf op." }],
    eindkaal: ['neutraal', '… Verstuurd. Nou. Dan wacht ik maar. Drie puntjes. Kijk. Drie puntjes.',
      { weerzien: 'Weet je wat ze toen stuurde? Ik ook. Meer niet. Al die puntjes, en toen dat.' }],
    eindbel: ['verbaasd', 'Bellen. Als in: met mijn mond. … Goed. Loop niet te ver weg.',
      { weerzien: 'Ze nam op en we begonnen allebei tegelijk. En toen weer. Het duurde heel lang voor er iemand aan de beurt was.' }],
    eindpunt: ['neutraal', '… Nee. Dat is waar. Dan zoekt ze naar woorden, net als ik. Dan wacht ik gewoon. Met koude armen.',
      { weerzien: 'Er kwam een heel lang bericht. Halverwege stond: doe je jas aan. Daar moest ik zo van huilen, van die jas.' }],
  }),

  gesprek('tweeling-verwisseld',
    { over: 'grappig', titel: 'Er loopt er nog zo een rond', leeftijd: ['volwassen',
      'jong'], aard: ['uitbundig', 'grappig', 'vriendelijk'] }, {
    begin: ['blij', 'Hallo! Voor je iets zegt: ik ben de andere.', {
     'De andere wat?': 'wat', 'Wij kennen elkaar niet, hoor.': 'kennen', 'Hoe weet ik dat zeker?': 'zeker' }],
    wat: ['blij', 'Tweeling. Lot werkt hier om de hoek. Ik krijg dus de hele dag knuffels van mensen die ik nooit eerder heb gezien.', {
     'En dan zeg je niks?': 'knuffel', 'Lijken jullie echt zo op elkaar?': 'lijken' }],
    kennen: ['verbaasd', 'Echt niet? O. Dan ben jij de eerste vandaag die mij als eerste ziet. Dat is best bijzonder.', {
     'Hoezo als eerste?': 'wat', 'Word je zo vaak verward?': 'knuffel' }],
    zeker: ['blij', 'Litteken. Hier, in mijn wenkbrauw. Lot heeft geen litteken. Lot had de schommel.', {
     'Dat klinkt als een verhaal.': 'schommel', 'Dus Lot is je tweeling?': 'wat' }],
    knuffel: ['neutraal',
      'Je moet snel zijn. Als je te lang wacht, zit je er al in. Vorige week heb ik iemand getroost. Ik weet nog steeds niet waarvoor.', {
     'Heb je het aan Lot verteld?': 'lot', 'Hielp het wel?': 'eindtroost' }],
    lijken: ['neutraal',
      'Van buiten wel. Vanbinnen niet. Lot is van de lijstjes en ik ben van: we zien wel. Samen zijn we één heel handig iemand.', {
     'En los van elkaar?': 'los', 'Wie is de oudste?': 'schommel' }],
    schommel: ['blij', 'Lot, elf minuten. En die elf minuten hoor ik al mijn hele leven. Ook bij die schommel: ik ben ouder, ik mag eerst.',
      { 'En toen stond jij erachter.': 'eindschommel', 'En nu, wie mag er nu eerst?': 'los' }],
    lot: ['blij', 'Ja. Dan zegt Lot: o, dat was Petra, van haar scheiding. En dan bel ik Petra.',
      'En dan zeg ik: hoi, het was de verkeerde, maar ik meende het.', {
     'Wat zei Petra?': 'eindpetra', 'Jullie delen dus vrienden.': 'los' }],
    los: ['verdrietig',
      'Lot gaat verhuizen. Naar het buitenland. En dan ben ik hier niet meer de andere. Dan ben ik gewoon… wie ben ik dan?', {
     'Dan ben jij de eerste.': 'eindeerste', 'Je blijft de andere. Alleen verder weg.': 'eindverder' }],
    eindtroost: ['blij',
      'Volgens mij wel. Ze zei: dank je, Lot. En ik zei: graag gedaan. Dat was niet eens gelogen, want Lot had het ook gedaan.',
      { weerzien: 'Ik ben het weer! De echte ik! Vandaag pas één knuffel. Van een man met een hond. Lot kent geen mannen met honden.' }],
    eindschommel: ['neutraal',
      'Bam. Drie hechtingen. En Lot heeft in het ziekenhuis de hele tijd mijn hand vastgehouden en zelf het hardst gehuild.',
      { weerzien: 'Lot heeft een litteken! Van een kastje! Aan dezelfde kant! We zijn weer niet uit elkaar te houden.' }],
    eindpetra: ['blij', 'Ze zei: dan heb ik er nu twee. We gaan volgende week naar de film. Zonder Lot. Dat vindt Lot wel een beetje gek.',
      { weerzien: 'Petra zegt dat ze ons nu uit elkaar kan houden. Aan de jas. We hebben die jassen dus meteen geruild.' }],
    eindeerste: ['verbaasd',
      'De eerste. … Dat heb ik in mijn hele leven nog nooit iemand horen zeggen. Elf minuten te laat, en toch. Dank je.',
      { weerzien: 'Hallo! Ik ben de eerste. Lot is de andere, maar dan ver weg. We hebben het zo afgesproken.' }],
    eindverder: ['neutraal',
      'Met een ander weerbericht. Ja. En dan knuffelen ze dáár straks de verkeerde, als ik op bezoek kom. Dat troost mij enorm.',
      { weerzien: 'Ik ben bij Lot geweest. Binnen een uur had iemand me omhelsd, in een taal die ik niet ken. Ik was meteen thuis.' }],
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
     'Ga gewoon bij haar langs.': 'langs', 'Een week lang de trap?': 'trap' }],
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
    trap: ['verdrietig',
      'Vijf hoog! Met een bekken onder mijn arm! En gisteren kwam ik haar op de trap tegen. Zij nam ook de trap. Zij ontwijkt mij óók.', {
     'Dan zijn jullie allebei bang.': 'allebei', 'Zei ze iets?': 'niks' }],
    niks: ['verbaasd', 'Ze keek naar het bekken. Ze keek naar mij. En toen zei ze: hm.',
      'Ik heb er de hele nacht over nagedacht. Hm. Dat kan van alles zijn.', {
     'Vraag haar wat haar stoort.': 'vraag', 'Ze nam wel de trap voor jou.': 'allebei' }],
    allebei: ['blij', 'Achtentachtig, en dan de trap nemen voor mij! Dat is eigenlijk… best een compliment? Of heel erg?', {
     'Morgen samen in de lift.': 'eindkies', 'Breng iets mee voor haar.': 'eindplant' }],
  }),
];
