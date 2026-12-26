import { gesprek } from "@/lib/gesprek/schrijf";

/** Losse praat waar je zelf ook iets in te brengen hebt. */
export default [
  gesprek('complimenten-ruil',
    { over: 'ontmoeting', titel: 'Een compliment ruilen', los: true, leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['vriendelijk', 'uitbundig', 'verlegen'] }, {
    begin: ['neutraal', 'Ik moet er vandaag nog één geven. Mag jij het zijn?', {
     'Eén wat?': 'wat', 'Zolang het geen klap is.': 'wat', 'Nee, dank je.': 'nee' }],
    wat: ['blij', 'Een compliment. Van mijn dokter. Of nee, van een kalender. Elke dag een aan iemand die je niet kent. Het is doodeng.', {
     'Kom maar op.': 'krijg', 'Hoe gaat het tot nu toe?': 'tot' }],
    nee: ['neutraal', 'Dat is ook goed. … Je zegt wel heel vriendelijk nee. O. Dat was hem al.', {
     'Dat telt niet!': 'tellen', 'Dank je, dan.': 'terug' }],
    tot: ['neutraal',
      'Maandag zei ik tegen een man dat hij mooie schoenen had. Het waren mijn schoenen. We hadden dezelfde. Dat werd raar.', {
     'Dan nu iets beters.': 'krijg', 'En dinsdag?': 'dinsdag' }],
    krijg: ['neutraal', 'Je blijft staan. De meeste mensen kijken al naar de klok voor ik klaar ben. Jij bent er gewoon even.', {
     'Daar moet ik even van slikken.': 'slik', 'Mag ik er een terugdoen?': 'terug' }],
    dinsdag: ['blij', 'Tegen een buschauffeur. Dat hij zo mooi de bocht nam. Hij heeft de volgende nog mooier gedaan. Iedereen viel om.', {
     'Dat is wel een compliment.': 'krijg', 'Doe je het volgend jaar weer?': 'eindjaar' }],
    tellen: ['blij', 'Waarom niet? Omdat je het niet zag aankomen? Dat zijn juist de beste.', {
     'Oké. Dank je.': 'slik', 'Dan wil ik er ook een geven.': 'terug' }],
    slik: ['neutraal', 'Ja, hè. Een belediging schud je zo van je af. Maar bij iets aardigs weet je ineens niet waar je armen moeten.', {
     'Mijn armen hangen er maar bij.': 'eindarmen', 'Ik ga het bewaren.': 'eindbewaar' }],
    terug: ['verbaasd', 'Aan mij? O. Nee, dat hoeft… Wacht. Ik ga even goed staan. Ja. Zeg maar.', {
     'Jij bent dapper.': 'einddapper', 'Je hebt een fijne stem.': 'eindstem' }],
    eindjaar: ['blij', 'Dan ga ik voor twee per dag. Nou ja. Anderhalf. Dan zeg ik: wat heb jij mooie… en dan loop ik weg.',
      { weerzien: 'Wat heb jij een mooie… Haha! Je keek meteen naar je jas. Het is de jas ook.' }],
    eindarmen: ['blij', 'Ze hangen keurig. Heel ontspannen. O nee, nu heb ik er al twee gegeven. Dan ben ik morgen vrij.',
      { weerzien: 'Hoe is het met je armen? Al een plek gevonden? Mooi. Ik heb vandaag al, hoor, je kunt rustig staan.' }],
    eindbewaar: ['neutraal', 'Doe dat. Voor een dag dat niemand iets zegt. Ze blijven best lang goed.',
      { weerzien: 'Heb je hem nog, die van mij? Van dat je er gewoon even bent? Hij klopt nog steeds.' }],
    einddapper: ['verdrietig',
      '… Dat zei mijn moeder vroeger. Bij de prikken. Ik had niet gedacht dat ik er vandaag een zou krijgen. Dank je wel.',
      { weerzien: 'Ik heb die van jou op de kalender geschreven. Bij die dag. In het vakje staat alleen: dapper.' }],
    eindstem: ['verbaasd', 'Mijn stém? Ik neem altijd op met: sorry dat ik zo klink! … Dan ga ik dat eens een week niet zeggen.',
      { weerzien: 'Hallo! Hoor je het? Ik heb gezongen, onder de douche. Met het raam open. Dat komt door jou.' }],
  }),

  gesprek('wat-zit-er-in-je-tas',
    { over: 'dagelijks', titel: 'Wat er onder in je tas zit', los: true, leeftijd: ['jong', 'volwassen', 'oud'], als: { heeft: 'tas' } }, {
    begin: ['neutraal', 'Er zit iets onder in mijn tas en het is nat. Ik durf niet verder te voelen.', {
     'Een banaan.': 'banaan', 'Haal alles eruit.': 'uit', 'Hoe lang zit het er al?': 'lang' }],
    banaan: ['verdrietig', 'Dat je dat meteen zegt. … Ja. Het heeft de vorm van een banaan. Hád de vorm.', {
     'Trek hem eruit. Snel.': 'uit', 'Iedereen heeft er weleens een gehad.': 'iedereen' }],
    lang: ['neutraal', 'Er zit ook een bonnetje bij van mei. Dus we kunnen niks uitsluiten.', {
     'Haal alles eruit.': 'uit', 'In die tas woont iets.': 'eindwoont' }],
    uit: ['blij', 'Goed. Drie pennen. Een halve kam. Een steen. Een sleutel. Van wie is die sleutel?', {
     'Vertel over die steen.': 'steen', 'Pas je sleutel nergens op?': 'sleutel' }],
    iedereen: ['blij', 'Heb jij hem ook gehad? Dan mag je het zeggen: wat is het ergste dat jij ooit in een tas hebt gevonden?', {
     'Een boterham van vorig schooljaar.': 'eindbrood', 'Een brief die ik had moeten geven.': 'brief',
      'Zeg ik niet. Laat jouw tas zien.': 'uit' }],
    steen: ['neutraal',
      'Die is van een strand. Ik had hem opgeraapt om aan iemand te geven. En toen vond ik hem ineens een beetje een gewone steen.', {
     'Geef hem alsnog.': 'eindsteen', 'Voor wie was hij?': 'wie' }],
    sleutel: ['verbaasd',
      'Niet van mijn huis. Niet van mijn fiets. Hij is wel heel mooi afgesleten. Iemand heeft hier jaren mee opengedaan.', {
     'Dan is er nu ergens iets dicht.': 'einddicht', 'Hou hem. Je weet nooit.': 'eindhou' }],
    brief: ['neutraal', 'O. Dat is erger dan een banaan. Heb je hem alsnog gegeven?', {
     'Ja, veel te laat.': 'eindlaat', 'Nee. Hij ligt er nog.': 'eindligt' }],
    wie: ['neutraal', 'Voor iemand die altijd zegt dat ze niks nodig heeft. Ik dacht: dat is dit. Dit is precies niks.', {
     'Dan is het perfect.': 'eindsteen', 'Zeg dat er dan bij.': 'eindniks' }],
    eindniks: ['blij', 'Hier. Niks. Alsjeblieft. … Ze gaat lachen en dan heel boos kijken omdat ze lacht. Zo is ze.',
      { weerzien: 'Ik zei: hier is niks. Ze zei: precies wat ik wilde. En ze heeft hem de hele avond vastgehouden.' }],
    eindwoont: ['blij', 'Als het huur gaat betalen, mag het blijven. … Het bewoog. Nee. Dat was mijn eigen hand.',
      { weerzien: 'Nieuwe tas! De oude staat op het balkon. De buurvrouw vroeg of hij misschien leefde.' }],
    eindbrood: ['blij', 'Met een kleur? Nee, zeg niks. Ik voel me al zoveel beter. Een banaan is eigenlijk heel gewoon fruit.',
      { weerzien: 'De banaan was een pruim. Een prúím. Ik wilde dat jij het van mij hoorde.' }],
    eindsteen: ['neutraal', 'Hij is wel nat nu. Van dat andere. Ik spoel hem af, en dan doe ik alsof hij rechtstreeks van zee komt.',
      { weerzien: 'De steen ligt nu op haar vensterbank. Ze zei: wat moet ik daarmee? En ze zette hem meteen in de zon.' }],
    einddicht: ['neutraal', 'Een kastje. Met iets erin wat iemand heel graag terug wil. … Dank je. Vannacht slaap ik dus niet.',
      { weerzien:
        'De sleutel is van mijn oma! Van haar naaidoos! Hij zat dicht sinds de zomer. Er zat een half koekje in, en alle knopen.' }],
    eindhou: ['blij', 'Zo is mijn tas dus zo vol geworden. Met je weet nooit. Hup, erin. Naast het natte.',
      { weerzien: 'Ik heb die sleutel aan een touwtje gehangen. Iedereen vraagt waarvan hij is. Ik zeg: dat weet je nooit.' }],
    eindlaat: ['neutraal', 'Te laat is ook gegeven. Dan ga ik nu die pruttel eruit halen. Als jij dat kon, kan ik dit.',
      { weerzien:
        'Ik heb aan die brief van jou gedacht. En toen heb ik er zelf een gepost. Dezelfde dag nog, voor hij in mijn tas zakte.' }],
    eindligt: ['neutraal', 'Dan ruimen we allebei iets op. Ik de banaan, jij de brief. Jij hebt het zwaarste stuk. Maar ik heb het vieste.',
      { weerzien: 'De banaan is weg. Ik zeg verder niks over die brief. Ik zeg alleen: de banaan is weg.' }],
  }),

  gesprek('slechte-grap',
    { over: 'grappig', titel: 'Een grap die niemand wil horen', los: true, leeftijd: ['jong',
      'volwassen', 'oud', 'kind'], aard: ['grappig', 'uitbundig', 'vriendelijk'] }, {
    begin: ['blij', 'Ik heb een grap. Hij is zo slecht dat ik hem thuis niet meer mag vertellen.', {
     'Kom maar op.': 'grap', 'Hoe slecht precies?': 'slecht', 'Ik heb er ook een.': 'jij' }],
    slecht: ['neutraal', 'Iemand is ervan de kamer uit gelopen. Het was haar eigen kamer.', {
     'Nu móét ik hem horen.': 'grap', 'Dan ken ik een slechtere.': 'jij' }],
    grap: ['blij', 'Het is wit en het springt van tak naar tak. Wat is het?', {
     'Een spook met haast.': 'spook', 'Geen idee.': 'clou', 'Een sneeuwbal met talent.': 'spook' }],
    spook: ['verbaasd', 'Dat is beter dan het echte antwoord. Nu durf ik niet meer.', {
     'Zeg het toch.': 'clou', 'Dan is hij nu van ons samen.': 'eindsamen' }],
    clou: ['blij', 'Tarzan in zijn pyjama. … Nee, wacht. Niet weglopen. Zie je je mondhoek? Die links?', {
     'Dat is pijn.': 'eindpijn', 'Oké. Een beetje.': 'beetje' }],
    beetje: ['blij', 'Ik wist het! Mijn opa vertelde hem bij elke verjaardag. Dertig jaar.',
      'En wij allemaal: opa, nee! En dan wachtten we tot hij het deed.', {
     'En nu vertel jij hem.': 'eindopa', 'Dertig jaar dezelfde?': 'eindzelfde' }],
    jij: ['blij', 'Jij eerst! Ik ben een heel makkelijk publiek. Ik lach al bijna.', {
     'Wat is bruin en plakt? Een stok.': 'stok', 'Ik ben hem kwijt.': 'kwijt' }],
    stok: ['verbaasd', 'Een… Maar een stok plakt hel… O. Nee. O nee. Omdat je dacht van… En het is gewoon hout.', {
     'Je mag lachen.': 'eindhout', 'Nu die van jou.': 'clou2' }],
    clou2: ['neutraal', 'Na deze? Daar kan ik niet overheen. Die van mij gaat over Tarzan. Ik schaam me ineens voor hem.', {
     'Vertel hem juist nu.': 'eindtarzan', 'Wij moeten een avond organiseren.': 'eindavond' }],
    kwijt: ['blij', 'Dat is het mooiste moment! Dat gezicht! Je weet alleen nog dat er een kikker in zat, hè?', {
     'Hoe weet je dat van die kikker?': 'eindkikker', 'Vertel jij hem dan.': 'grap' }],
    eindsamen: ['blij', 'Wit, van tak naar tak, met haast. Ik ga hem vanavond proberen. Dan mag ik misschien weer in de kamer.',
      { weerzien: 'Ik heb hem verteld, van het spook. Ze lachte! En toen vertelde ik de echte erbij. Dat had ik niet moeten doen.' }],
    eindpijn: ['blij', 'Dat zit heel dicht bij elkaar. Vraag maar aan iedereen die mij kent.',
      { weerzien: 'Daar is de mondhoek! Ik heb een nieuwe. Nee? Straks dan. Ik loop gewoon een stukje mee.' }],
    eindopa: ['neutraal', 'Iemand moet het doen. En als er dan iemand kreunt, hoor ik hem heel even weer lachen.',
      { weerzien: 'Mijn neefje van vijf vertelde hem gisteren. Helemaal fout. Het was groen en het was een auto. We hebben gehuild.' }],
    eindzelfde: ['blij', 'Eén keer had hij een andere. Er brak bijna paniek uit. Oma vroeg of hij koorts had.',
      { weerzien: 'Het is wit en het… Je weet het nog! Kijk, zo begint het. Over dertig jaar kun je niet meer zonder.' }],
    eindhout: ['blij', 'HA! Een stok! Hij is zo dom! Die ga ik stelen. Die is vanaf vandaag van mij.',
      { weerzien: 'De stok gaat de hele familie door. Mijn tante heeft hem op een taart laten zetten. Zonder uitleg.' }],
    eindtarzan: ['neutraal', 'Wit, springt van tak naar tak: Tarzan in zijn pyjama. … Dank je. Dat was een heel waardige stilte.',
      { weerzien: 'Ik heb geoefend op stiltes. Ik laat er nu eentje vallen vóór de grap. Dan is die tenminste goed.' }],
    eindavond: ['blij', 'Alleen slechte grappen. Entree gratis, naar buiten is een tientje. Dan worden we rijk.',
      { weerzien: 'Hij komt er, die avond! Er hebben zich vier mensen opgegeven. Drie daarvan zijn mijn ooms. Zet je schrap.' }],
    eindkikker: ['verbaasd', 'Zat er echt een kikker in? Ik zei maar wat! … Nou, dan was hij vast goed.',
      { weerzien: 'Weet je de kikker al weer? Nee? Ik heb iedereen gevraagd. Niemand kent hem. Hij wordt steeds beroemder.' }],
  }),

  gesprek('beste-raad',
    { over: 'dagelijks', titel: 'De slechtste raad ooit gekregen', los: true, leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['nuchter', 'dromerig', 'vriendelijk', 'grappig', 'kortaf'] }, {
    begin: ['neutraal', 'Wat is de slechtste raad die iemand jou ooit gegeven heeft?', {
     'Doe gewoon jezelf.': 'jezelf', 'Knip je eigen haar.': 'haar', 'Zeg jij het eerst.': 'eerst' }],
    jezelf: ['blij', 'Welke dan? De maandag-ik? Of die van als er taart is? Daar zitten hele verschillen tussen.', {
     'Die van de taart.': 'eindtaart', 'Wat was jouw slechtste?': 'eerst' }],
    haar: ['verbaasd', 'O nee. Met een keukenschaar? En toen ook nog recht willen maken, zeker. Elke keer een stukje hoger.', {
     'Ik heb een week een muts gedragen.': 'muts', 'Wat was jouw slechtste?': 'eerst' }],
    eerst: ['neutraal', 'Slaap er een nachtje over. Dat zei mijn oom. Er was een huisje te huur, aan een dijk, met een kersenboom.', {
     'En jij sliep.': 'sliep', 'Dat is toch goede raad?': 'goed' }],
    muts: ['blij', 'In de zomer? Dat is karakter. Als ik jou was tegengekomen, had ik gedacht: daar gaat een kunstenaar.', {
     'Mensen vroegen of ik ziek was.': 'eindmuts', 'Nu jij. Slechtste raad.': 'eerst' }],
    sliep: ['verdrietig', 'Heerlijk ook nog. Acht uur. En om negen uur was het weg. Aan iemand die slecht slaapt, denk ik.', {
     'Denk je nog aan die boom?': 'boom', 'Heb je het je oom verteld?': 'oom' }],
    goed: ['neutraal', 'Meestal wel. Dat is het vervelende aan raad. Die weet niet voor welke dag hij is.', {
     'En de beste die je ooit kreeg?': 'beste', 'En dat huisje?': 'sliep' }],
    boom: ['neutraal', 'Elke juni. Dan fiets ik erlangs. Er hangt nu een schommel in. Dat had ik zelf nooit bedacht, een schommel.', {
     'Dan is hij goed terechtgekomen.': 'eindboom', 'Vraag of je een keer mag plukken.': 'eindpluk' }],
    oom: ['blij', 'Hij zei: daar moet je niet te lang over nadenken. Dezélfde man!', {
     'Hij heeft altijd gelijk, zo.': 'eindoom', 'En de beste raad dan?': 'beste' }],
    beste: ['neutraal', 'Van een vrouw bij de bushalte. Ik huilde. Ze vroeg niks. Ze zei: eet eerst iets. Verder niks. Eet eerst iets.', {
     'En, hielp het?': 'eindeet', 'Zo simpel.': 'eindsimpel' }],
    eindtaart: ['blij', 'Dat dacht ik. Je hebt er precies het gezicht voor. Dan zeg ik: doe gewoon jezelf, met een vorkje.',
      { weerzien: 'Welke is er vandaag? Maandag of taart? … Ik zie het al. Dan ben ik er ook een van taart.' }],
    eindmuts: ['blij', 'En jij zei ja. Natuurlijk zei je ja. Ziek is makkelijker uit te leggen dan een pony.',
      { weerzien: 'Je haar zit goed! Echt. Ik zeg het voor de zekerheid. Blijf bij die schaar vandaan.' }],
    eindboom: ['neutraal', 'Dat denk ik ook steeds vaker. Er zit daar een kind op te zwaaien waar ik zou hebben zitten lezen.',
      { weerzien: 'De kersen waren er weer. Het kind op de schommel zwaaide naar mij. Ik kom daar nu blijkbaar vandaan.' }],
    eindpluk: ['verbaasd', 'Gewoon aanbellen? … Zonder er een nachtje over te slapen. Ja. Dat zou wel mooi zijn, hè.',
      { weerzien: 'Ik heb aangebeld! Ik kreeg een emmer. Een hele emmer. Zij kunnen er zelf niet tegenop eten.' }],
    eindoom: ['blij', 'Altijd. Achteraf. Hij wordt negentig en hij heeft nog nooit iets fout gezegd. Alleen op de verkeerde dag.',
      { weerzien: 'Mijn oom zei gisteren: neem een paraplu mee. Kijk hoe ik erbij loop. Met dat ding. En hoe het weer dus wordt.' }],
    eindeet: ['neutraal',
      'Ze gaf me een halve boterham met ei. Het hielp niet tegen het verdriet. Wel tegen de rest. En de rest was best veel.',
      { weerzien: 'Heb je al gegeten? Zo begin ik nu altijd. Het is verbazend hoe vaak mensen nee zeggen.' }],
    eindsimpel: ['neutraal', 'Ik heb boeken vol gelezen over hoe het moet. En dan komt het uit een boterhamzakje.',
      { weerzien: 'Ik zag iemand huilen, bij de halte. Ik had alleen een appel. Ik zei: eet eerst iets. Ze moest een beetje lachen.' }],
  }),

  gesprek('klein-geluk-tellen',
    { over: 'dagelijks', titel: 'De kleinste overwinning', los: true, leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['uitbundig', 'vriendelijk', 'dromerig', 'nuchter'] }, {
    begin: ['blij', 'YES! … Sorry. Ik heb net in één keer mijn oortjes uit de knoop gekregen.', {
     'Dat is een prestatie.': 'prestatie', 'Zonder te trekken?': 'trek', 'Daar word ik jaloers van.': 'jaloers' }],
    prestatie: ['blij', 'Er is nooit iemand die daar een medaille voor geeft. En aan hardlopen wel. Terwijl dat gewoon rechtdoor is.', {
     'Wat verdient er nog meer een medaille?': 'medaille', 'Ik wil jou er een geven.': 'geef' }],
    trek: ['neutraal', 'Eén keer voorzichtig, met mijn pink. Je moet doen of het je niks kan schelen. Knopen ruiken angst.', {
     'Werkt dat ook bij mensen?': 'mensen', 'Wat kun je nog meer zo goed?': 'medaille' }],
    jaloers: ['blij', 'Wat was jouw laatste? Iets heel kleins waarvan niemand het gezien heeft, maar dat wel heel goed ging.', {
     'Een dekbed, in één keer goed.': 'dekbed', 'Precies genoeg melk voor de koffie.': 'melk', 'Ik weet er geen.': 'geen' }],
    medaille: ['neutraal', 'Een doosje pillen aan de goede kant openmaken. Een usb-stick in één keer.',
      'Op tijd stoppen met praten. Die laatste heb ik nog niet.', {
     'Die usb gelooft niemand.': 'eindusb', 'Je kunt het nu proberen.': 'eindstop' }],
    mensen: ['verbaasd', '… Ja, eigenlijk. Mijn broer en ik zaten ook in de knoop. En hoe meer we trokken, hoe strakker het werd.', {
     'En toen kwam de pink?': 'eindpink', 'Zit het nog vast?': 'eindvast' }],
    geef: ['verbaasd', 'Nu? Zomaar? Wacht, dan moet ik ergens op staan. … Zo. Deze tegel is hoger. Zeg het maar.', {
     'Goud, bij het ontknopen.': 'eindgoud', 'Zilver. Iemand was sneller.': 'eindzilver' }],
    dekbed: ['blij', 'In één KEER? Alle hoeken? Ik zit er altijd zelf in. Dan sta ik daar, als een spook, en dan gaat de bel.', {
     'Ik ken de truc.': 'eindtruc', 'Doe je dan open?': 'eindspook' }],
    melk: ['neutraal', 'O, dat is een stille. Dat voel je alleen zelf. Tot de laatste druppel, en dan precies die kleur.', {
     'Ik heb het aan niemand verteld.': 'eindmelk', 'En dan is er morgen geen melk.': 'eindmorgen' }],
    geen: ['neutraal', 'Dan was hij zo klein dat je hem hebt gemist. Kijk vanavond eens in je zakken. Vaak zitten ze daar.', {
     'In mijn zakken?': 'eindzak', 'Vertel nog een van jou.': 'medaille' }],
    eindusb: ['blij', 'Ik heb getuigen! Eén. Mijn zus. En die zegt dat het de tweede keer was. Dus ik heb geen getuigen.',
      { weerzien: 'De usb-stick ging weer in één keer! En er was weer niemand bij! Ik word hier heel eenzaam van.' }],
    eindstop: ['neutraal', '… … Dit is moeilijk. … Tel je? Telt het nog als ik vraag of je telt?',
      { weerzien: 'Ik heb gisteren een heel gesprek op tijd gestopt! Midden in een zin zelfs. Ze belden terug of alles goed was.' }],
    eindpink: ['neutraal', 'Hij stuurde een kaartje met een foto van een hond. Er stond niks bij. Dat was hem. Dat was de pink.',
      { weerzien: 'Mijn broer komt eten. Ik heb die oortjes op tafel gelegd, in de knoop. Hij snapt dat niet, maar jij wel.' }],
    eindvast: ['neutraal', 'Ja. Maar nu heb ik oortjes en een goed voorbeeld. Ik ga eens stoppen met trekken.',
      { weerzien: 'Ik trek niet meer, aan mijn broer. Er is al een lusje losgekomen. We hebben het over fietsen gehad.' }],
    eindgoud: ['blij', 'Ik wil mijn pink bedanken. En jou. En de fabrikant, die ze zo slecht maakt. … Ik heb kippenvel. Belachelijk.',
      { weerzien: 'Daar is de jury! Ik heb een kerstlampjesketting thuis. Tweehonderd stuks. Ik train er al drie dagen voor.' }],
    eindzilver: ['boos', 'Wie? WIE was er sneller? … Oké. Zilver. Ik geef diegene netjes een hand. Maar niet met mijn pink.',
      { weerzien: 'Ik heb die ander gezocht, die sneller was. Hij bestaat niet, hè? … Hè?' }],
    eindtruc: ['blij', 'Binnenstebuiten, bij de punten pakken en dan bidden? Dat doe ik ook! Bij mij wordt het dan een tas.',
      { weerzien: 'Het dekbed! Alle hoeken! Ik heb er de hele nacht heel stil in gelegen, om het zo te houden.' }],
    eindspook: ['blij', 'Eén keer. Voor de pakketbezorger. Hij zei: handtekening, alstublieft. Hij heeft nergens naar gevraagd.',
      { weerzien: 'De pakketbezorger zei vandaag: hé, zonder laken. Ik had niet gedacht dat hij het nog wist.' }],
    eindmelk: ['neutraal', 'Dan ben ik de eerste. Daar voel ik me vereerd door. Ik zal er heel gewoon over doen.',
      { weerzien: 'Ik had het vanmorgen! Precies genoeg! Ik wilde iemand bellen, en toen dacht ik aan jou.' }],
    eindmorgen: ['blij', 'Morgen is morgen. Vandaag heb je gewonnen. Zo moet je ermee omgaan, zeggen alle sporters.',
      { weerzien: 'En? Was er melk, de volgende dag? Nee, hè. Maar dat neemt niemand je meer af.' }],
    eindzak: ['blij', 'Je vindt er altijd wat. Een dropje. Een oud kaartje van iets leuks. Zie je, je voelt nu al.',
      { weerzien: 'En, zat er iets in je zak? Bij mij een elastiekje. Net toen ik er een nodig had. Ik was er stil van.' }],
  }),
];
