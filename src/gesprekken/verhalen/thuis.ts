import { gesprek } from '@/lib/gesprek/schrijf';

/** Families, huizen en de dieren die erbij horen. */
export default [
  gesprek('verse-vader',
    { over: 'dagelijks', titel: 'Vader van tien weken', leeftijd: ['jong', 'volwassen'], aard: ['grappig', 'verlegen', 'vriendelijk'] }, {
    begin: ['neutraal', 'Praat gerust, hoor. Maar wel op één toon. Als je omhooggaat aan het eind van een zin, wordt ze wakker.', {
     'Hoe oud is ze.': 'oud', 'Slaapt ze?': 'omhoog', 'Slaap jij ook weleens.': 'slaap' }],
    omhoog: ['verbaasd', 'Omhoog! Dat was omhoog! … Oké. Ze trok alleen een wenkbrauw op. We hebben geluk gehad.', {
     'Sorry. Hoe oud is ze.': 'oud', 'Ze lijkt op jou.': 'lijkt' }],
    oud: ['neutraal',
      'Tien weken. In die tien weken heb ik geleerd dat je een rompertje niet over het hoofd uittrekt als er iets misgegaan is.',
      'Je trekt het naar beneden.', { 'Dat wist ik niet.': 'leren', 'Wat heb je nog meer geleerd.': 'leren' }],
    slaap: ['neutraal',
      'In porties. Laatst sliep ik staand, bij de magnetron. Ik werd wakker van de piep en ik dacht dat ze iets had gezegd.', {
     'Wat zei ze.': 'leren', 'Hoe krijg je háár in slaap.': 'liedje' }],
    lijkt: ['blij', 'Vind je? Iedereen ziet mijn schoonvader. Die heeft ook geen haar, en ook altijd een beetje een boze blik na het eten.',
      { 'Hij zal vereerd zijn.': 'eindopa', 'Hoe gaat het met jou eigenlijk.': 'jou' }],
    leren: ['neutraal', 'Dat iedereen advies heeft. Op haar rug, op haar zij, inbakeren, niet inbakeren.',
      'Wat is het jouwe? Kom maar. Er past er nog één bij.', { 'Ik heb er geen.': 'geen', 'Wissel elkaar af.': 'jou' }],
    geen: ['blij', 'Geen! Jij bent de eerste. Mag ik je een hand geven? Of nee, blijf staan, ik heb geen hand.', {
     'Hoe krijg je haar stil, als ze huilt.': 'liedje', 'En hoe gaat het met jou.': 'jou' }],
    jou: ['verdrietig', 'Met mij? Dat vraagt niemand. Ik geloof dat ik bang ben. De hele dag, een klein beetje.',
      'Dat ik iets verkeerd doe en dat het dan pas over twintig jaar blijkt.', {
     'Dat hoort denk ik bij houden van.': 'eindbang', 'Je vader had dat vast ook.': 'eindbel' }],
    liedje: ['neutraal', 'Ik ken geen slaapliedjes. Dus ik zing plaatsnamen. Zwólle, Méppel, Hóógeveen. Bij Assen is ze meestal weg.', {
     'En als ze Assen haalt.': ['eindassen', 'Dan gaat papa improviseren.'], 'Zing eens een stukje.': 'eindzing' }],
    eindopa: ['blij',
      'Hij heeft een foto van haar in zijn portemonnee, naast zijn rijbewijs. De mevrouw van de gemeente heeft ze verwisseld.',
      { weerzien: 'Ze heeft haar gekregen! Eén pluk. Mijn schoonvader is een beetje beledigd.' }],
    eindbang: ['neutraal', 'Dan hou ik dus heel veel. Goed. Daar kan ik wel iets mee. Dank je, op één toon.',
      { weerzien: 'Je mag weer omhooggaan aan het eind van je zinnen, hoor. Ze slaapt nu door alles heen.' }],
    eindbel: ['neutraal', 'Die zei altijd: ik doe maar wat. Ik dacht dat hij een grapje maakte.',
      { weerzien: 'Ik heb mijn vader gevraagd of hij bang was. Hij zei: was? En toen lachten we heel hard.' }],
    eindassen: ['blij',
      'Dan door naar Groningen, en dan met de bus terug. Verder dan Zuidlaren ben ik nog nooit gekomen. Sst. Kijk. Weg is ze.',
      { weerzien: 'Ze zei haar eerste woord! Meppel. Nee, het was mama. Maar het begon goed, met een m.' }],
    eindzing: ['blij', 'Goed. Zacht dan. Zwólle, Méppel… … Kijk, haar ogen! Ze doet het. O. Nu gapen er drie andere mensen ook.',
      { weerzien: "Ze is nu vier maanden. Ze wil alleen nog intercity's. Stoptreinen duren haar te lang." }],
  }),

  gesprek('vader-en-dochter',
    { over: 'dagelijks', titel: 'Een middag met een dochter van vijftien', leeftijd: ['volwassen'], aard: ['nuchter',
      'verlegen', 'kortaf'] }, {
    begin: ['neutraal',
      'Mag ik je iets vragen, jij bent jonger dan ik, of je ziet er in elk geval zo uit. Waar praat een meisje van vijftien over?', {
     'Je dochter?': 'dochter', 'Dat verschilt per week.': 'week', 'Vooral niet over school.': 'school' }],
    week: ['neutraal', 'Dat is het probleem. Ik zie haar om de week. Dus ik loop altijd een onderwerp achter.', {
     'Wat was het onderwerp vorige keer?': 'paard', 'Wat ga je vandaag met haar doen?': 'plan' }],
    school: ['verbaasd', 'Daar ga ik dus altijd mee beginnen! Hoe was school. En dan zegt ze: gewoon. En dan zijn we er allebei klaar mee.',
      { 'Vraag iets waar gewoon niet op past.': 'vraag', 'Vertel zelf eerst iets.': 'zelf' }],
    dochter: ['neutraal',
      'Lotte. Ze woont bij haar moeder. Om de week zijn wij samen, en de eerste drie uur is het alsof we allebei op bezoek zijn.', {
     'En na die drie uur?': 'na', 'Wat gaan jullie doen vandaag?': 'plan' }],
    paard: ['neutraal', 'Paarden. Dus ik heb een boek gekocht over paarden, een dik boek.',
      'Toen ze kwam, was het Koreaanse muziek. Dat paard ligt nu onder de tafelpoot.', {
     'Dan staat de tafel tenminste recht.': 'zelf', 'Lees iets over die muziek.': 'eindmuziek' }],
    plan: ['neutraal', 'Bowlen. Dan hoef je niet te praten, je gooit gewoon om de beurt iets om. Of is dat stom?', {
     'Nee, best slim.': 'na', 'Laat haar anders kiezen.': 'eindkies' }],
    na: ['blij',
      'Na drie uur gaat er altijd iets mis. Ik laat wat aanbranden, of ik zeg een woord verkeerd. Dan lacht ze, en dan is ze er weer.', {
     'Laat dan meteen iets aanbranden.': 'eindbrand', 'Dus je hoeft niet perfect te zijn.': 'zelf' }],
    vraag: ['neutraal', 'Zoals wat? Ik ben loodgieter, ik ben goed in vragen als: waar zit de hoofdkraan?', {
     'Vraag dat. Bij haar.': 'eindkraan', 'Wat was het raarste van je week?': 'zelf' }],
    zelf: ['neutraal', 'Over mij? Ik heb deze week een trouwjurk uit een afvoer gehaald. Ja, een hele. Zou ze dat willen horen, denk je?', {
     'Iedereen wil dat horen.': 'eindjurk', 'Hoe komt die daar?!': 'eindkurk' }],
    eindmuziek: ['neutraal', 'Goed. Hoeveel zijn het er? … Negen? En moet ik die uit elkaar kunnen houden? Goed. Ik heb een kwartier.',
      { weerzien: 'Ik kon er zes van de negen noemen. Lotte moest gaan zitten. Ze heeft het aan al haar vrienden verteld.' }],
    eindkies: ['neutraal', 'En als ze dan zegt: maakt niet uit? … Dan zeg ik: mij ook niet, en dan gaan we samen niks doen. Best.',
      { weerzien: 'Ze koos: niks. We hebben vier uur op de bank gelegen met chips. Niemand vroeg waar we bleven.' }],
    eindbrand: ['blij', "Haha. Ik zet de tosti's vast op. Vierkant zwart. Het ijs breken met een brandlucht.",
      { weerzien: 'De brandweer hoefde net niet te komen. Maar we lachten al na tien minuten. Een record.' }],
    eindkraan: ['neutraal', 'Lotte, waar zit de hoofdkraan? … Weet je, die is niet slecht. Als een grap, maar ook niet.',
      { weerzien: 'Als het slecht gaat, appt ze nu: hoofdkraan. En dan bel ik. Dat is ons woord geworden.' }],
    eindjurk: ['blij', 'Kijk, jij gaat rechtop staan. Dan begin ik daarmee. Dank je. Ik hou de clou nog even achter de hand.',
      { weerzien: 'Die jurk was een succes! Lotte wil nu elke keer weten wat er in een afvoer zat. Ik kom steeds met iets beters.' }],
    eindkurk: ['blij', 'Zie je, dat wil jij weten. Dan wil zij het ook. Dat is het. Dan heb ik één verhaal voor een hele middag.',
      { weerzien: 'Ze vond de kurk een zes. Maar later hoorde ik haar het aan een vriendin vertellen. Daar was het een acht.' }],
  }),

  gesprek('hond-uit-asiel',
    { over: 'dagelijks', titel: 'Op weg om een hond op te halen', leeftijd: ['volwassen',
      'oud', 'jong'], aard: ['uitbundig', 'vriendelijk', 'verlegen'] }, {
    begin: ['blij', 'Lege riem, hè. Je ziet mensen zoeken waar de hond is. Die ga ik nu dus halen!', {
     'Je eerste hond?': 'eerste', 'Wat voor hond?': 'soort', 'Waar komt hij vandaan?': 'asiel' }],
    eerste: ['neutraal', 'De eerste van mijzelf. Ik heb er zeven jaar over nagedacht, en toen in vier minuten beslist. Heb jij dieren?', {
     'Ja, en ik beslis niks meer in huis.': 'baas', 'Nee, helaas.': 'geen', 'Wat gaf de doorslag?': 'asiel' }],
    soort: ['blij', 'Zijn paspoort zegt: kruising. Ik denk dat er een teckel in zit, een herder, en ergens een theemuts.', {
     'Heb je een foto?': 'foto', 'Een theemuts?': ['foto', 'Ja. Rond, warm, en hij zit het liefst over iets heen.'] }],
    asiel: ['neutraal',
      'Het asiel. Alle honden kwamen naar het hek. Hij niet. Hij bleef liggen en keek me aan van: ja, dat zeggen ze allemaal.', {
     'En toen wist je het.': 'wist', 'Hoelang zat hij er al?': 'lang' }],
    lang: ['verdrietig',
      'Een half jaar. Hij is acht, en hij snurkt, en hij houdt niet van fietsen. Van de fiets zelf. Niet van rijden, dat weten ze niet.', {
     'Een heer op leeftijd.': 'wist', 'Past precies bij Nederland, zonder fiets.': 'eindfiets' }],
    foto: ['blij', 'Kijk. Eén oor staat, het andere heeft pauze. Ze noemden hem Rambo. Dat kan natuurlijk niet, kijk dan naar dat hoofd.', {
     'Hoe ga je hem noemen?': 'naam',
      'Hij lijkt op een Rambo na zijn pensioen.': ['naam', 'Haha! Rambo met een krantje. Maar het wordt iets anders.'] }],
    baas: ['blij', 'O nee. Zo snel al? Ik heb nog regels opgeschreven. Niet op de bank. Niet op bed. Geen eten van tafel.', {
     'Die regels halen de avond niet.': 'eindregel',
      'Zet er een datum bij.': ['eindregel', 'Dan zie je meteen hoelang ze het hebben volgehouden. Je bent wel hard.'] }],
    geen: ['neutraal', 'Je mag die van mij wel aaien, als je hem tegenkomt. Als hij het goedvindt. We zijn allebei nog nieuw.', {
     'Hoe heet hij?': 'naam', 'Dan kijk ik naar hem uit.': 'eindaai' }],
    wist: ['neutraal', 'Ik ging naast het hek op de grond zitten en deed ook alsof het me niks kon schelen.',
      'Na een kwartier lag er een poot op mijn schoen.', {
     'Eén poot. Dan is het geregeld.': 'eindpoot', 'Jullie zijn hetzelfde.': 'eindzelfde' }],
    naam: ['neutraal', 'Ik twijfel. Tussen Koos en Professor. Wat zou jij roepen, in een park, in de regen, heel hard?', {
     'Koos!': 'eindkoos', 'PROFESSOR!': 'eindprof' }],
    eindfiets: ['blij', 'Ja, we gaan gewoon lopen, wij. Overal naartoe. Ik heb er al schoenen voor gekocht.',
      { weerzien: 'Hij is bang voor bakfietsen, en ik eigenlijk ook. Dus we steken samen over.' }],
    eindregel: ['blij', 'Vanavond acht uur, zeg je? Dan leg ik vast een kleed op de bank. Voor de zekerheid.',
      { weerzien: 'Je had ongelijk. Het was niet acht uur. Het was twintig over zes, en hij lag op mijn kussen.' }],
    eindaai: ['blij', 'Achter het linkeroor, dat stond in zijn papieren. Het oor met pauze.',
      { weerzien: 'Hij ligt thuis. Maar hij heeft jou nog te goed, achter het linkeroor. Ik heb het hem verteld.' }],
    eindpoot: ['neutraal', 'Ja. O, nu word ik echt zenuwachtig. Zit mijn haar goed? Laat maar. Hij heeft een oor dat niet eens staat.',
      { weerzien: 'Het gaat goed met ons! Hij legt nog steeds één poot op mijn schoen. Meer hoeft van ons allebei niet.' }],
    eindkoos: ['blij', 'Koos! Ja. Kóós! Je krijgt er meteen zin van om te komen. Dan wordt het dat.',
      { weerzien: 'Koos luistert! Alleen niet naar Koos. Maar als ik een kaasblokje pak, luistert hij heel goed.' }],
    eindprof: ['blij', 'Dat is te gek voor woorden. Twintig studenten die omkijken. Dat doen we.',
      { weerzien: 'In het park bij de campus riep ik Professor. Er kwam een man aanlopen. Heel aardige man. De hond bleef zitten.' }],
    eindzelfde: ['blij',
      'Ik hoop het voor hem niet. Ik snurk ook. En wie er straks als eerste op die bank ligt, dat weet ik nog zo net niet.',
      { weerzien: 'Hij slaapt op mijn kussen. Ik slaap op het zijne. We hebben het er nog nooit over gehad.' }],
  }),

  gesprek('laatste-sleutel',
    { over: 'dagelijks', titel: 'De sleutel van het ouderlijk huis', leeftijd: ['volwassen',
      'oud'], aard: ['nuchter', 'dromerig', 'verlegen'] }, {
    begin: ['neutraal', "Dit is hem. Zo'n klein ding. En daar past dan een heel huis achter.", {
     'Een nieuw huis?': 'nieuw', 'Je kijkt er niet blij bij.': 'inleveren', 'Mooie sleutel.': 'inleveren' }],
    nieuw: ['neutraal',
      'Andersom. Het huis waar ik ben opgegroeid. Vanmiddag geef ik hem aan de notaris, en die geeft hem aan een stel met een tweeling.', {
     'Hoe is dat voor je?': 'leeg', 'Dan komt er weer leven in.': 'tweeling' }],
    inleveren: ['neutraal', 'Ik moet hem inleveren. Mijn ouders zijn er niet meer en het huis is verkocht.',
      'Alles is geregeld. Ik loop alleen steeds langzamer.', {
     'Dan lopen we langzaam.': ['leeg', 'Dat is aardig van je. Er wacht toch niemand, daar.'], 'Is het al helemaal leeg?': 'leeg' }],
    leeg: ['neutraal', 'Helemaal. Het galmt. Je ziet waar de kast stond, waar het kruisbeeld hing.',
      'En op de deurpost staan wij nog, met potlood. Mijn broer won.', {
     'Hoe groot was jij?': ['potlood', 'Zo. Tot hier. En dan stond ik nog op mijn tenen.'], 'Laat je die staan?': 'potlood' }],
    potlood: ['verdrietig', 'De schilder vroeg of hij eroverheen moest. En ik hoorde mezelf zeggen: ja hoor, prima.',
      'En daar lig ik nu al vier nachten van wakker.', { 'Bel hem. Nu meteen.': 'bellen', 'Maak er nog een foto van.': 'foto' }],
    tweeling: ['neutraal', 'Ja. Ze stonden bij de bezichtiging in de tuin te graven, meteen al, zonder te vragen.',
      'Ik dacht: jullie snappen het. Heb jij nog een plek van vroeger?', {
     'Ja, en ik kom er nog.': 'plek', 'Nee, die is weg.': 'eindweg' }],
    plek: ['neutraal', 'Je hebt er dan eigenlijk twee, hè. De plek zelf, en die in je hoofd.',
      'Die tweede is altijd groter. En er is altijd iemand aan het koken.', {
     'Die kan niemand verkopen.': 'eindhoofd', 'Wat stond er bij jullie op?': 'eindsoep' }],
    bellen: ['verbaasd', 'Kan dat? Ik bedoel, het is hun deurpost.', {
     'Een deurpost kun je losmaken.': 'eindpost', 'Misschien willen zij hem ook wel.': 'eindstreep' }],
    foto: ['neutraal', 'Dat ga ik doen. En dan leg ik mijn hand op de hoogte van toen ik zes was. Gek, dat ik dat nodig heb.', {
     'Helemaal niet gek.': 'eindhoofd', 'Neem je broer mee.': 'eindbroer' }],
    eindhoofd: ['neutraal', 'Nee. Zo. Dan ga ik hem maar brengen. Je liep precies goed, qua snelheid. Dank je.',
      { weerzien: 'Ik liep laatst langs het huis. Er lag een kuil in de tuin en een kind erin. Ik kon wel lachen.' }],
    eindsoep: ['blij', 'Andijviestamppot, met te veel nootmuskaat. Ik ruik het als ik erover praat. Jij ook? Nee, dat kan niet. Jammer.',
      { weerzien: 'Ik heb de stamppot nagemaakt. Pas toen ik er echt te veel nootmuskaat in deed, was hij raak.' }],
    eindpost: ['neutraal', 'Ik heb een breekijzer. Mijn vader zijn breekijzer. Hij zou het niet goedvinden, en hij zou helpen dragen.',
      { weerzien: 'De deurpost staat in mijn gang. Er zit geen deur in. Je loopt er gewoon langs en dan ben je zes.' }],
    eindstreep: ['blij', 'Dat zij er dan streepjes bij zetten? Boven of onder die van ons? Dat zou… ja. Ik ga ze bellen.',
      { weerzien: 'Ze hebben de deurpost laten staan! De tweeling staat er nu op. Ze zijn kleiner dan mijn broer. Gelukkig.' }],
    eindbroer: ['neutraal', 'Dan begint hij weer over die twee centimeter. … Dat is goed. Laat hem maar beginnen.',
      { weerzien: 'Mijn broer stond bij die deurpost en hij zei niks over die centimeters. Toen wist ik dat hij het ook erg vond.' }],
    eindweg: ['verdrietig', 'Ja. Dan heb je alleen nog die ene. En daar komt nooit iemand eroverheen schilderen.',
      { weerzien: 'Ik ben er toch nog een keer langsgereden. Er stond een kinderfietsje in de tuin. Dat hielp meer dan ik dacht.' }],
  }),

  gesprek('zorgen-voor-mam',
    { over: 'dagelijks', titel: 'Zeventien, en het huishouden', leeftijd: ['jong'], aard: ['nuchter', 'verlegen', 'grappig'] }, {
    begin: ['neutraal', 'Kan jij zien of een avocado rijp is? Van buiten? Want ik gok altijd en het is altijd fout.', {
     'Zachtjes drukken bij het steeltje.': 'druk', 'Niemand kan dat.': 'niemand', 'Doe jij thuis de boodschappen?': 'thuis' }],
    druk: ['blij',
      'Oké. … Deze is een steen. Dan eten we die donderdag. Ik schrijf op wat we wanneer eten, anders wordt het zeven keer pasta.', {
     'Jij doet het koken?': 'thuis', 'Wat is er mis met pasta?': 'pasta' }],
    niemand: ['blij', 'Gelukkig. Ik dacht dat het een geheim was dat iedereen kende behalve ik. Zo voelen veel dingen.', {
     'Wat nog meer?': 'geheim', 'Kook jij thuis?': 'thuis' }],
    pasta: ['blij',
      'Niks, tot dag vijf. Mijn broertje heeft een staking gehouden. Met een bord. Van karton, geen etensbord. Er stond: RIJST.', {
     'Die gaat de politiek in.': 'eindrijst', 'Waarom kook jij eigenlijk?': 'thuis' }],
    thuis: ['neutraal', 'Mijn moeder is ziek. Al een tijdje. Ze wordt er niet dood van of zo, maar ze is vaak heel moe.',
      'Dus ik doe dingen. Is niet zielig, hoor.', {
     'Dat zei ik ook niet.': 'zielig', 'Weten ze dat op school?': 'school', 'Wat doe je voor jezelf?': 'zelf' }],
    zielig: ['neutraal', 'Dank je. Mensen gaan altijd zo kijken, met hun hoofd schuin. Dan moet ik hén gaan troosten.', {
     'Hoofd recht. Wat vind je het lastigst?': 'geheim', 'Waar krijg je wél energie van?': 'zelf' }],
    school: ['neutraal', 'Mijn mentor. Ik moest het drie weken oefenen om het te zeggen, en zij zei: goed dat je het zegt.',
      'Nu mag ik mijn telefoon aan in de les.', {
     'Dat scheelt?': 'telefoon',
      'Dat was moedig.': ['telefoon',
        'Het was vooral de vierde keer dat ze vroeg of alles goed was. Toen was ik gewoon te moe voor ja.'] }],
    telefoon: ['neutraal', 'Ja. Ze belt nooit. Maar ik weet dat ze kan bellen. Snap je?', {
     'Helemaal.': 'eindbel', 'Net als een paraplu bij je hebben.': ['eindbel', 'Ja! Dan regent het nooit. Die is goed.'] }],
    geheim: ['neutraal',
      'Verzekeringen. Kleine letters. En hoe je een dokter aan de lijn houdt als hij al bijna heeft opgehangen. Dat kan ik nu wel.', {
     'Hoe doe je dat?': 'dokter',
      'Dat kunnen veel volwassenen niet.': ['dokter', 'Dat merk ik. Die gaan dan bedanken, en dan is het te laat.'] }],
    dokter: ['blij', 'Je zegt: nog één ding. Dan gaan ze weer zitten. En dan zeg je er vier.', {
     'Die ga ik onthouden.': 'eindvier',
      'Jij wordt later iets heel goeds.': ['eindvier', 'Dat zegt iedereen. Dan moet je meteen weer iets goeds zijn.'] }],
    zelf: ['blij',
      'Op vrijdag komt mijn tante, en dan ga ik skaten. Tot het donker is. Dan hoef ik nergens aan te denken, alleen aan mijn knieën.', {
     'Doe je kunstjes?': 'eindskate', 'Hou die vrijdag vast.': 'eindvrij' }],
    eindrijst: ['blij', 'Hij heeft gewonnen ook. Woensdag is nu rijstdag. Hij doet de afwas, dat was mijn tegeneis.',
      { weerzien: 'Mijn broertje heeft een nieuw bord gemaakt: MINDER BONEN. We zitten midden in de onderhandelingen.' }],
    eindbel: ['neutraal', 'Ja. Precies. Oké, ik moet nog melk. Fijn gesprek. Zonder schuin hoofd.',
      { weerzien: 'Hoi! Het gaat best goed thuis. En de avocado was rijp, die donderdag. Op de minuut.' }],
    eindvier: ['blij', 'Iets met skaten en verzekeringen. Moet nog uitgevonden worden. Doei!',
      { weerzien: 'Nog één ding! Zie je, je bleef staan. Werkt altijd.' }],
    eindskate: ['blij', 'Ik kan bijna een kickflip. Bijna betekent: ik weet al precies hoe ik val.',
      { weerzien: 'IK HEB HEM! De kickflip! Eén keer. Er was niemand bij, dus je moet het maar geloven.' }],
    eindvrij: ['blij', 'Doe ik. Mijn tante past dan op mam. Zij noemen dat een meidenavond. Er wordt heel veel chips gegeten, zonder mij.',
      { weerzien: 'Ik kan hem! De kickflip! Mam zat op het bankje te kijken. Ze klapte op de verkeerde momenten. Het was top.' }],
  }),

  gesprek('losse-tand', { over: 'grappig', titel: 'De tand die bijna los is', leeftijd: ['kind'] }, {
    begin: ['blij', 'Wil je mijn tand zien? Hij kan helemaal plat. Kijk.', {
     'Oei! Doet dat pijn?': 'pijn', 'Laat zien!': 'zien', 'Liever niet, ik heb net gegeten.': 'vies' }],
    vies: ['blij', 'Er zit geen bloed aan. Nu niet.',
      'Gisteren wel, op een boterham, en toen wilde mijn zus niet meer eten, en toen kreeg ik die van haar ook.', {
     'Zo krijg je dus twee boterhammen.': 'slim', 'Oké, laat dan maar zien.': 'zien' }],
    pijn: ['neutraal', 'Nee. Een beetje, maar op een leuke manier. Heb jij nog losse tanden?', {
     'Ik hoop het niet.': ['groot', 'Hoop je het niet? Maar je krijgt er geld voor!'], 'Nee, alles zit vast.': 'groot' }],
    zien: ['blij', 'Zie je! Hij hangt aan één draadje. Mijn opa wil hem eraf trekken met een deur.',
      'Dat deden ze vroeger, toen ze nog geen internet hadden.', {
     'Doe maar niet, met die deur.': ['deur', 'Nee, hè? Dan heb je een deur met een tand eraan. Dat wil niemand.'],
      'Wat vind je zelf?': 'deur' }],
    groot: ['neutraal', 'Dan heb je dus geen geld meer te verdienen. Ik krijg twee euro per tand.',
      'En ik heb er nog heel veel, ik heb geteld met mijn tong.', {
     'Wat ga je kopen?': 'kopen', 'Je bent gewoon rijk, van binnen.': ['kopen', 'Van binnen! Haha! Ik ben een spaarpot met spuug.'] }],
    slim: ['blij', 'Ja, maar het was niet expres! De tweede keer wel.', { 'Eerlijk van je.': 'kopen', 'Wat zei je zus?': 'deur' }],
    deur: ['verdrietig',
      'Ik wil eigenlijk dat hij er nog even in blijft. Want iedereen kijkt nu naar mij. En als hij eruit is, dan ben ik gewoon weer ik.', {
     'Dan heb je een gat. Dat is ook bijzonder.': 'gat', 'Gewoon jij is best leuk.': 'eindgewoonik' }],
    kopen: ['neutraal', 'Een slot. Voor op mijn kamer. En dan geef ik iedereen een sleutel, want ik vind het ook wel gezellig.', {
     'Dan is het geen slot meer.': 'eindslot',
      'Ik snap dat heel goed.': ['eindslot', 'Je mag er ook een. Maar dan moet je wel kloppen.'] }],
    gat: ['verbaasd',
      'O ja! Met een gat kan je fluiten! En een rietje erdoor! En water spuiten, kan Milan uit mijn klas, tot aan het bord!', {
     'Waar was de juf?': 'eindgat', 'Dan is het opeens een voordeel.': ['eindgat', 'Een heel nat voordeel. Doei!'] }],
    eindslot: ['neutraal', 'Jawel, een vriendelijk slot. Dag! Ik ga weer wiebelen.',
      { weerzien: 'Hij is eruit! Hij zat in een appel. Ik heb hem ingeslikt, denk ik. Of de appel heeft hem.' }],
    eindgat: ['blij', 'Achter Milan. Die was nat. Doei! Ik ga hem nu toch een beetje draaien, denk ik.',
      { weerzien: 'Kijk! Fffiet! Hoor je dat? Door het gat! Nu mag ik niet meer aan tafel fluiten.' }],
    eindgewoonik: ['blij', 'Echt? … Dan ga ik er morgen een dag naar kijken. Naar gewoon ik. Dag!',
      { weerzien: "Hij is eruit! Ik was even gewoon ik, en toen was Milan z'n tand los. Nu is het zijn beurt." }],
  }),

  gesprek('opa-belt-met-beeld',
    { over: 'dagelijks', titel: 'Leren beeldbellen', leeftijd: ['oud'], aard: ['nuchter', 'grappig', 'kortaf', 'uitbundig'] }, {
    begin: ['neutraal/telefoon', 'Zit er bij jou ook een klein mannetje rechtsboven in beeld? Ik krijg hem niet weg.', {
     'Dat ben je zelf.': 'zelf', 'Met wie bel je?': 'wie', 'Zal ik even kijken?': 'kijken' }],
    zelf: ['verbaasd', 'Ben ík dat? Al die tijd? Ik heb hem gisteren nog gedag gezegd.', {
     'Hij zei vast ook gedag.': 'wie', 'Je houdt hem te laag.': 'laag' }],
    kijken: ['neutraal', 'Graag, maar nergens op drukken. De vorige drukte ergens op en toen praatte hij Italiaans.', {
     'Ik raak niks aan.': 'laag', 'Wie wil je bellen?': 'wie' }],
    wie: ['blij', 'Mijn kleinzoon. Die zit in Nieuw-Zeeland, op een schapenboerderij.',
      'Als het hier avond is, is hij daar al aan het ontbijt van morgen.', {
     'Dan weet hij al hoe het afloopt.': 'morgen', 'Mis je hem?': 'mis' }],
    laag: ['neutraal', 'Ja, hij zegt ook altijd: opa, ik zie alleen je kin. Alsof mijn kin niet van de familie is.', {
     'Hou hem op ooghoogte.': 'hoog', 'Dan ziet hij hem tenminste goed.': 'mis' }],
    morgen: ['blij', 'Dat vraag ik ook elke keer! Is er nog wat gebeurd, morgen? En dan zegt hij: gewoon doorgaan, opa, het komt goed.', {
     'Dat is de beste reden om te bellen.': 'eindmorgen', 'Heb je nog iets nieuws voor hem?': 'schaap' }],
    mis: ['neutraal',
      'Hij kwam elke zaterdag de goot schoonmaken. Die goot was niet eens vuil, joh. Dat wisten we allebei. Wie ruimt jouw goot op?', {
     'Niemand. Ik doe het zelf.': 'goot', 'Ik ben die kleinzoon, bij een ander.': 'eindbellen' }],
    goot: ['neutraal', 'Dan weet je het. Het gaat om de koffie erna. Nu zet ik de telefoon tegen de suikerpot en dan drinken we zo.', {
     'Dat werkt dus ook.': 'eindsuiker', 'Wanneer komt hij terug?': 'eindterug' }],
    hoog: ['blij', 'Zo? … Hé. Ja, zeg. Nu ben ik er helemaal. Ik moet nodig naar de kapper.', {
     'Je staat er netjes op.': ['eindkap', 'Netjes. Er hangt alleen een brok ei aan mijn kin, zie ik nu.'],
      'Zwaai eens naar jezelf.': 'eindkap' }],
    schaap: ['blij', 'Hij heeft een schaap naar mij genoemd. Het is een vrouwtje.',
      'Maar volgens hem heeft ze precies mijn blik als er visite te lang blijft.', {
     'Dat is de hoogste eer.': ['eindschaap', 'Zo heb ik het maar opgevat, ja.'], 'Laat haar eens bellen.': 'eindlisa' }],
    eindmorgen: ['neutraal', 'Ja, dan slaap ik beter. Als jij morgen ook wilt weten: het komt goed. Van de overkant gehoord.',
      { weerzien: 'Ik heb morgen al gesproken. Het regent er, maar verder prima.' }],
    eindsuiker: ['blij', 'Alleen de koekjes gaan er nog niet door. Maar daar zijn ze vast ook mee bezig.',
      { weerzien: 'Hij viel om, van de suikerpot. Recht in de koffie. Mijn kleinzoon zag alles bruin worden en riep: opa!' }],
    eindterug: ['blij', 'In het voorjaar. Ik heb al bladeren in de goot gelegd.',
      { weerzien: 'Hij is thuis geweest! De goot is schoon. We hebben er een hele middag over gedaan, het was zo klaar.' }],
    eindkap: ['blij', 'Kijk, hij zwaait terug, dat mannetje. Beleefd is hij wel.',
      { weerzien: 'Ik ben naar de kapper geweest. Voor rechtsboven in beeld.' }],
    eindschaap: ['blij', 'Heeft hij gedaan. Ze at de telefoon bijna op. Echt een familielid.',
      { weerzien: 'Mijn schaap heeft een lam! Ik ben op mijn leeftijd nog moeder geworden, zeg ik dan maar.' }],
    eindbellen: ['blij', 'Bel hem. Nu, voordat je het vergeet. Niet om iets te vragen. Zeg gewoon: ik was in de buurt van een telefoon.',
      { weerzien: 'Heb je hem gebeld, die opa van je? Goed zo. En, zag je alleen zijn voorhoofd?' }],
    eindlisa: ['blij', 'Een schaap opbellen! Ik ga het vragen. Dan zet ik haar tegenover me, bij de koffie.',
      { weerzien:
        'Ik heb een schaap gebeld. Ze zei niks en ik ook niet. We hebben elkaar lang aangekeken. Ze heeft inderdaad mijn blik.' }],
  }),
];
