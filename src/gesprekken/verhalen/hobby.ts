import { gesprek } from '@/lib/gesprek/schrijf';

/** Liefhebbers, verzamelaars en mensen die ergens te ver in zijn gegaan. */
export default [
  gesprek('schaker',
    { over: 'hobby', titel: 'Schaken tegen een onbekende', leeftijd: ['oud', 'volwassen'], aard: ['kortaf', 'nuchter', 'dromerig'] }, {
    begin: ['neutraal', 'Paard naar f3 of toch de loper. Wat zou jij doen?', {
     'Paard.': 'paard', 'Loper.': 'loper', 'Ik kan niet schaken.': 'kanniet' }],
    paard: ['neutraal', 'Hm. Dat zegt hij ook altijd. Mijn tegenstander.', {
     'Wie is dat?': 'post', 'Dan heeft hij gelijk.': ['post', "Hij heeft vaak gelijk. Heel vervelend, op zo'n kaart met een eland."] }],
    loper: ['verbaasd', 'Waarom?', {
     'Zomaar. Gevoel.': ['gevoel', 'Gevoel. Daar kom je ver mee. Een zet of vier.'], 'Die staat er ook maar te staan.': 'gevoel' }],
    kanniet: ['neutraal', 'Mooi. Dan zit je ook niet in de weg. Een schaker had me nu al onderbroken.', {
     'Tegen wie speel je?': 'post', 'Ben je aan het winnen?': 'winnen' }],
    gevoel: ['blij', 'Ha. Dat had mijn vader ook. Verloor alles, maar wel met plezier.', {
     'Leerde hij het je?': 'vader', 'Tegen wie speel je nu?': 'post' }],
    post: ['neutraal', 'Een man in Finland. Per ansichtkaart. Eén zet per kaart. Deze partij loopt sinds 2019.', {
     'Dat kan toch ook met de telefoon?': 'telefoon', 'Heb je hem ooit ontmoet?': 'ontmoet' }],
    telefoon: ['boos', 'Kan. En je kunt ook soep door een rietje eten.', {
     'Oké, punt voor jou.': 'ontmoet', 'Sta je wel voor?': 'winnen' }],
    winnen: ['neutraal',
      'Over een zet of vier wel. Dat is dus ongeveer een half jaar. Hij weet het ook. Hij schrijft de laatste tijd kleiner.', {
     'Ga je hem afmaken?': 'afmaken', 'Kun je nog remise aanbieden?': ['afmaken', 'Remise is ook uit. Alleen beleefder.'] }],
    vader: ['neutraal', 'Op zondag, na de kerk. Hij liet me altijd winnen, tot ik het doorhad. Toen won ik echt, en dat vond hij pas leuk.',
      { 'Dat is een goede vader.': 'eindvader', 'En nu mis je die zondagen.': 'eindzondag' }],
    ontmoet: ['neutraal', 'Nee. Ik weet dat hij een hond heeft en een slechte knie. Verder alleen dat hij te vroeg met zijn dame speelt.', {
     'Dan weet je eigenlijk best veel.': 'eindfin2', 'Ga er eens heen.': 'eindfin' }],
    afmaken: ['verdrietig',
      'Dan is het uit. En wie weet stuurt hij dan geen kaart meer. Daar zit ik dus over te denken. Niet over dat paard.', {
     'Begin dan meteen een nieuwe partij.': 'eindnieuw', 'Doe een rare zet.': 'eindraar' }],
    eindvader: ['neutraal', 'Ja. Goed. Loper dus. Voor hem.',
      { weerzien: 'Die loper was fout. Ik sta nu een stuk achter en ik heb me in tijden niet zo vermaakt.' }],
    eindfin: ['neutraal', 'Naar Finland? Om dan zwijgend tegenover elkaar te zitten? … Dat klinkt eigenlijk heel goed.',
      { weerzien: 'Ik heb een kaart gestuurd zonder zet. Alleen: zal ik een keer komen? Hij schreef terug: neem wol mee.' }],
    eindnieuw: ['blij', 'Op dezelfde kaart. Schaakmat, en daaronder: jij begint. Ja. Zo doen we dat.',
      { weerzien: 'Hij is begonnen aan de nieuwe partij. Met een heel grote letter weer.' }],
    eindraar: ['blij', 'Een half jaar erbij voor één slechte zet. Dat is goedkoper dan een vliegticket.',
      { weerzien: 'Mijn rare zet bleek briljant. Ik win nu nog sneller. Verschrikkelijk.' }],
    eindzondag: ['verdrietig',
      'Elke zondag, om twee uur. Ik zet de stukken nog weleens klaar. Aan twee kanten. Dan drink ik mijn koffie en ruim ik op.',
      { weerzien: 'Mijn kleindochter van acht kwam binnen toen het bord klaarstond. Ze ging zitten. Op zijn plek. Ze wist het niet.' }],
    eindfin2: ['neutraal',
      'Je hebt gelijk. Ik weet niet hoe zijn stem klinkt, maar wel dat hij zich zorgen maakt om die hond. Is dat niet genoeg?',
      { weerzien: 'De hond van mijn Fin is dood. Hij schreef het onder de zet. Ik heb een kaart gestuurd zonder zet. De eerste ooit.' }],
  }),

  gesprek('breier',
    { over: 'hobby', titel: 'Een man die breit', leeftijd: ['volwassen',
      'jong'], aard: ['nuchter', 'grappig', 'vriendelijk'], als: { plek: ['trein', 'hal', 'perron'], heeft: 'tas' } }, {
    begin: ['neutraal',
      'Er zitten breinaalden in mijn tas. Ik zeg het maar vast. Ja, ik brei. En ja, ik ben ook degene van de motor.', {
     'Wat wordt het?': 'wat', 'Hoe ben je begonnen?': 'begonnen', 'Welke motor?': 'motor' }],
    motor: ['blij',
      'Zwarte, thuis in de schuur. Vandaag met de trein, want je kunt niet breien op een motor. Geprobeerd. In stilstand hoor.', {
     'Wat ben je aan het maken?': 'wat', 'Weten je motorvrienden dit?': 'club' }],
    begonnen: ['neutraal', 'Gestopt met roken. De verpleegkundige zei: doe iets met je handen. Zij dacht aan een stressbal, denk ik.', {
     'En ben je van het roken af?': 'roken', 'En nu brei je overal.': 'club' }],
    roken: ['blij', 'Vier jaar. In die vier jaar heb ik zestien truien gemaakt, dus reken maar uit wat ik anders had gerookt.', {
     'Aan wie geef je die allemaal?': 'wat', 'Leer het mij.': 'leren' }],
    wat: ['neutraal',
      'Een mutsje. Heel klein. Voor de couveuseafdeling, daar kunnen ze die altijd gebruiken. Het past nu op een mandarijn.', {
     'Dat is wel heel lief.': 'klein', 'Hoeveel heb je er al?': 'klein', 'Is dat niet priegelwerk?': 'leren' }],
    club: ['blij', 'Eerst lachten ze. Toen werd het november en kreeg Ruud als eerste een col. Nu heb ik een wachtlijst.', {
     'Een motorclub in handgebreide cols.': ['eindclub', 'Ze rijden er niet harder door. Wel rechter op.'],
      'Vragen ze ook om kleuren?': 'eindclub' }],
    klein: ['neutraal',
      'Mijn dochter lag daar ook. Dertig weken. Er was een mutsje bij van iemand die ik niet kende. Geel. We hebben het nog.', {
     'En nu brei jij voor een ander.': 'eindgeel', 'Hoe is het nu met haar?': 'dochter' }],
    dochter: ['blij', 'Die is negen en die heeft gisteren mijn helm beplakt met stickers van eenhoorns. Dus goed.', {
     'Rij je ermee rond?': 'eindhoorn', 'Mooi. Echt mooi.': 'eindgeel' }],
    leren: ['neutraal', 'Insteken, omslaan, doorhalen, af laten glijden. Dat is het. De rest is vloeken als je een steek laat vallen.', {
     'Vloeken kan ik al.': 'eindvloek', 'Doe nog eens voor?': 'eindleer' }],
    eindclub: ['blij',
      'Ruud wilde donkerpaars met een kabelpatroon. Twee meter lang is hij, met een stem als een kiepwagen. Paars staat hem.',
      { weerzien: 'Ruud heeft zijn col verloren. Drama. Hij heeft er echt slecht van geslapen.' }],
    eindgeel: ['neutraal', 'Zo gaat het rond. Ik weet nooit bij wie ze terechtkomen en dat is ook goed.',
      { weerzien: 'Weer twintig mutsjes ingeleverd. Ze hadden een doos klaargezet met mijn naam erop.' }],
    eindhoorn: ['blij', "Natuurlijk. Bij een stoplicht stak iemand zijn duim op. Een grote kerel met net zo'n helm. We zijn overal.",
      { weerzien: 'Er zit nu ook glitter op mijn helm. Dat gaat er dus nooit meer af, zegt het pakje.' }],
    eindleer: ['blij',
      'Hier, twee pennen, een restje rood. Nee, houden. Als het een lap wordt, heb je een lap. Iedereen begint met een lap.',
      { weerzien: 'En? Is het een lap geworden? Een scheve zeker. Zo hoort dat.' }],
    eindvloek: ['blij', 'Mooi. Dan leer ik je de rest per brief. … Nee? Dan alleen dit: een gat is geen fout, dat is een knoopsgat.',
      { weerzien: 'Heb je al iets laten vallen en gevloekt? Goed zo. Dan ben je begonnen.' }],
  }),

  gesprek('kind-telt-treinen', { over: 'treinen', titel: 'Een kind dat treinen telt', leeftijd: ['kind'], als: { plek: ['perron'] } }, {
    begin: ['blij', 'Honderdzeventien! Jij telt niet mee, jij bent geen trein.', {
     'Honderdzeventien wat?': 'tellen', 'Weet je dat zeker?': 'zeker', 'Hoe weet je dat ik geen trein ben?': 'zeker' }],
    zeker: ['verbaasd',
      'Ja, want je hebt schoenen aan. Treinen hebben wielen, en als een trein schoenen had, dan had hij er heel veel nodig.', {
     'Hoeveel dan?': 'schoenen', 'Wat ben je aan het tellen?': 'tellen' }],
    schoenen: ['neutraal', 'Een heleboel. En dan moet zijn moeder al die veters doen. En dan komen ze nooit weg.', {
     'Daarom hebben ze dus wielen.': 'eindschoen', 'Heb jij veters?': 'veters' }],
    veters: ['blij', 'Klittenband. Dat is sneller. Papa heeft veters, en die gaan los, en dan moet hij hinkelen, en dat is grappig.', {
     'Waar is je papa nu?': 'papa', 'En hoeveel treinen heb je gezien?': 'tellen' }],
    tellen: ['blij', 'Alle treinen die ik ooit gezien heb. In mijn hele leven.',
      'Maar die van toen ik een baby was weet ik niet meer, dus die heeft oma geschat.', {
     'Op hoeveel schatte ze die?': 'oma', 'Welke was de mooiste?': 'mooiste' }],
    oma: ['neutraal', 'Op negen. Maar oma slaapt altijd in de trein, dus het kunnen er ook tien zijn.', {
     'Dan mis je er misschien één.': 'mist', 'Welke was de mooiste?': 'mooiste' }],
    mist: ['verdrietig', 'O. Dan klopt het hele getal niet.', {
     'Een beetje geheim mag wel.': 'eindgeheim', 'Zeg dan: ongeveer honderdzeventien.': 'eindongeveer' }],
    mooiste: ['blij', 'Een gele. En ook nog een gele. En één met graffiti van een kikker, maar dat mocht niet, zei mama.',
      'Maar hij was wel heel goed gelukt.', { 'Kun jij ook kikkers tekenen?': 'kikker', 'Wat ga je doen bij tweehonderd?': 'honderd' }],
    kikker: ['neutraal', 'Ja, maar op papier. En ze lijken op een aardappel, zegt mijn zus. Maar wel een aardappel die kwaakt.', {
     'Dat is het beste soort aardappel.': 'eindkikker2',
      'Teken hem de volgende keer op een trein. Op papier dan.': ['eindkikker', 'Op een trein mag niet. Dat weet ik. Dat is graffiti.'] }],
    papa: ['neutraal', 'Dáár. Hij doet alsof hij ook telt, maar hij kijkt op zijn telefoon. Ik heb hem al twee keer gecontroleerd.', {
     'Laat hem een getal zeggen.': 'eindpapa', 'Jij bent een strenge baas.': 'eindbaas' }],
    honderd: ['blij', 'Dan krijg ik een pet. Een echte. En dan ben ik conducteur, maar alleen op zaterdag, want ik heb ook zwemles.', {
     'Dan wil ik bij jou in de trein.': 'eindpet',
      'Zwemles gaat voor.': ['eindpet', 'Ja, want ik zit in badje twee. In badje drie kun je je niet afmelden.'] }],
    eindschoen: ['blij', 'Ja! Dat ga ik tegen de juf zeggen. Doei, niet-trein!',
      { weerzien: 'Hoi niet-trein! De juf zei dat een duizendpoot ook geen veters heeft. Dus.' }],
    eindgeheim: ['neutraal', 'Oké. Dan is er één geheime trein. Niet aan oma vertellen, dan gaat ze het weer proberen.',
      { weerzien: 'Weet je nog van de geheime trein? Ik heb het aan niemand gezegd. Alleen aan de hond.' }],
    eindongeveer: ['boos', 'Ongeveer is geen getal! Dat zei ik ook tegen de tandarts, toen hij zei dat het ongeveer geen pijn deed.',
      { weerzien: 'Hoi! Ik ben nu bij honderdnegenenvijftig. Niet ongeveer. Echt.' }],
    eindkikker: ['blij', 'Ik ga een trein tekenen vól met aardappels. En jij zit bij het raam.',
      { weerzien: 'Ik heb de tekening gemaakt! Jij bent die ene met haar.' }],
    eindpapa: ['blij', 'PAPA! HOEVEEL? … Hij zei twaalf. Twaalf! Ik moet echt alles zelf doen.',
      { weerzien: 'Papa mag nu alleen nog de rode treinen tellen. Die zijn er bijna niet. Dat kan hij aan.' }],
    eindpet: ['blij', 'Dan mag je gratis. Maar je moet wel gewoon inchecken, want anders krijg je ruzie met mij.',
      { weerzien: 'Ik heb hem! Nee, nog niet de pet. Wel mijn A-diploma. De pet komt daarna.' }],
    eindbaas: ['blij', 'Dat zegt mama ook. Later word ik baas van de treinen en dan mag papa bij mij op kantoor. Hij krijgt een raam.',
      { weerzien: 'Papa heeft nu ook een schriftje! Hij had gisteren één trein. Hij vergat hem op te schrijven.' }],
    eindkikker2: ['blij', 'Kwaak. Zo doet hij. Kwaaaak. … Die mevrouw keek om! Ze dacht dat het echt was!',
      { weerzien: 'KWAAK! Ha, je schrok. Ik kan nu ook een meerkoet, maar die is wel harder.' }],
  }),

  gesprek('geluidenvanger',
    { over: 'hobby', titel: 'Iemand die geluiden verzamelt', leeftijd: ['jong', 'volwassen'], aard: ['dromerig', 'verlegen'] }, {
    begin: ['neutraal/luisteren', 'Wil je even heel stil zijn? Tien tellen. … Dank je. Ik neem op.', {
     'Wat neem je op?': 'op', 'Mag dat zomaar?': 'mag', 'Sorry, dat was mijn schoen.': 'tas' }],
    tas: ['blij', 'Geeft niet. Eigenlijk was het een mooie schuif. Een droge, met een piepje erin. Ik laat hem staan.', {
     'Waar verzamel je dit voor?': 'op',
      'Mijn schoen is beroemd.': ['op', 'Bij wie? Bij mij, vanaf nu. Tussen een roltrap en een kuchende hond.'] }],
    mag: ['neutraal', 'Geen gesprekken, daar let ik op. Als iemand iets zegt, gooi ik het weg. Mij gaat het om wat eronder zit.', {
     'En wat zit daaronder?': 'op', 'Wat heb je allemaal al?': 'lijst' }],
    op: ['neutraal', 'Plekken. Hoe een ruimte klinkt als er niks bijzonders gebeurt. Niemand bewaart dat, en ineens is het weg.', {
     'Weg? Hoe bedoel je?': 'weg', 'Wat is je mooiste?': 'lijst' }],
    weg: ['verdrietig', 'De keuken van mijn ouderlijk huis. De klok, de koelkast, iemand op de trap.',
      "Er zijn duizend foto's van, maar geen seconde geluid.", {
     'Kun je het nog horen in je hoofd?': 'hoofd',
      'Daarom ben je begonnen.': ['hoofd', 'Daarom, ja. Te laat, eigenlijk. Je begint altijd te laat.'] }],
    lijst: ['blij', "Een leeg zwembad om zeven uur 's ochtends. Een kerk waar iemand stoelen rechtzet.",
      'En een veld met schapen in de mist, dat klinkt als een vergadering.', {
     'Laat iets horen?': 'horen', 'Wat ontbreekt er nog?': 'ontbreekt' }],
    hoofd: ['neutraal', 'De koelkast nog. Die sloeg af met een soort zucht.',
      'Laatst stond ik in een kringloopwinkel en toen hoorde ik hem. Precies die zucht.', {
     'Heb je hem gekocht?': 'eindkoel', 'Heb je het opgenomen?': 'eindzucht' }],
    horen: ['neutraal', 'Hier. Eerst denk je: niks. En dan ga je dingen horen. Wacht maar.', {
     'Is dat… sneeuw?': 'eindsneeuw', 'Ik hoor alleen mezelf.': 'eindzelf' }],
    ontbreekt: ['neutraal', 'Een stad op het moment dat de stroom uitvalt. Dat schijnt te klinken alsof iedereen tegelijk inademt.', {
     'Dan moet je er net bij zijn.': 'eindstroom',
      'Ik hoop voor je dat het gebeurt. Ergens anders.': ['eindstroom', 'Bij een ander station. Ik ben niet onredelijk.'] }],
    eindkoel: ['blij', 'Allebei. Vijftien euro. Hij doet het nauwelijks, er staat alleen boter in. Maar hij zucht.',
      { weerzien: 'Mijn broer kwam eten en ineens stond hij stil in de keuken. Hij had de koelkast gehoord.' }],
    eindsneeuw: ['verbaasd', 'Ja! Vallende sneeuw op een jas. Jij bent de eerste die het meteen hoort. Wie ben jij?',
      { weerzien: 'Jij bent van de sneeuw. Ik heb iets nieuws voor je: ijs dat smelt in een dakgoot. Volgende keer.' }],
    eindzelf: ['neutraal', 'Dat is ook goed. Dat hoort er altijd bij. In een echt stille kamer hoor je je eigen bloed.',
      { weerzien: 'Heb je nog geluisterd, naar niks? Het wordt steeds drukker, hè, als je oplet.' }],
    eindstroom: ['blij', 'Ja, liever ergens anders. Oké. Nog tien tellen stil, doe je mee? … Mooi was die.',
      { weerzien: 'Ik heb onze tien tellen teruggeluisterd. Je ademt heel rustig, wist je dat?' }],
    eindzucht: ['verdrietig', 'Opgenomen, ja. En toen zette ik het thuis op, en mijn zus begon meteen te huilen. Ze zei: ik ruik soep.',
      { weerzien: 'We luisteren hem nu elk jaar, mijn zus en ik. Op zijn verjaardag. Eén zucht van een koelkast, en dan een borrel.' }],
  }),

  gesprek('stoomtrein',
    { over: 'treinen', titel: 'Vrijwilliger bij de stoomtrein', leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['uitbundig', 'vriendelijk'] }, {
    begin: ['blij', 'Ruik je dat ik gewassen ben? Want mijn vriendin zegt: kolen. Nog steeds. Na twee douches.', {
     'Een beetje rook, misschien.': 'rook', 'Werk je met kolen?': 'stoom', 'Ik ruik zeep.': 'rook' }],
    rook: ['blij', 'Heerlijk toch? Er zouden kaarsen van moeten zijn. Ik ben vrijwilliger bij een stoomtrein, elk vrij weekend.', {
     'Wat doe je daar precies?': 'stoom', 'Wat vindt je vriendin ervan?': 'vriendin' }],
    stoom: ['neutraal',
      "Leerling-stoker. Dan sta je om vijf uur 's ochtends een vuur te maken in een ding zo groot als een huis. En dan maar wachten.", {
     'Uren? Voordat je kunt rijden?': 'uren', 'Waarom doe je dat jezelf aan?': 'waarom' }],
    uren: ['neutraal', "Ja, je kunt zo'n ketel niet haasten. Als je hem te snel opstookt, gaat het metaal werken.",
      'Dus je wacht, en je bakt een ei op de schop.', { 'Op de schop?!': 'ei', 'Dat wachten lijkt me het mooiste.': 'waarom' }],
    ei: ['blij',
      'Schoongemaakte schop, klontje boter, even in de vuurkist. Zes tellen. Het lekkerste ei van je leven, met een beetje grond.', {
     'Ik wil nu een ei.': 'eindei', 'En je vriendin?': 'vriendin' }],
    vriendin: ['neutraal', 'Die zei: het is die trein of ik. Grapje hoor. Dacht ik. Nou ja, ik weet het eigenlijk niet helemaal zeker.', {
     'Neem haar eens mee.': 'mee', 'Vraag het haar gewoon.': 'eindvraag' }],
    mee: ['verbaasd', "Om vijf uur 's ochtends? Ze is al boos als ik om negen uur de gordijnen opendoe.", {
     'Bak een ei voor haar.': 'eindmee', 'Dan pas om twaalf uur, met kaartje.': ['eindmee', 'Twaalf uur is wel zonde van de stoom.'] }],
    waarom: ['neutraal', 'Omdat het ding leeft. Het zucht, het lekt, het heeft humeur.',
      'En dan geeft hij stoom en dan staat er een vent van tachtig te huilen op het perron.', {
     'Waarom huilt hij?': 'huilt', 'Dat snap ik wel.': 'huilt' }],
    huilt: ['neutraal', 'Zijn vader was stoker. Hij had het geluid al zestig jaar niet gehoord. Ik heb hem de fluit laten doen.', {
     'Dat vergeet hij nooit meer.': 'eindfluit', 'Dan weet je waarom je opstaat.': 'eindstoker' }],
    eindei: ['blij', 'Kom een keer langs in het seizoen. Vraag naar de smerigste van het stel, dan word je naar mij gewezen.',
      { weerzien: 'Jij wilde een ei! Ik ben het niet vergeten. Ik heb alleen mijn schop nu niet bij me.' }],
    eindvraag: ['neutraal', 'Ja. Vanavond. Eerst nog een keer douchen, en dan vraag ik het.',
      { weerzien: 'Ik heb het gevraagd. Ze bedoelde niet de trein, ze bedoelde de zwarte handdoeken. Nu heb ik eigen handdoeken.' }],
    eindmee: ['blij', 'Goed plan. En dan draag ik een schone pet. Die heb ik speciaal voor zoiets bewaard.',
      { weerzien: 'Ze is mee geweest. Ze mocht scheppen. Nu wil zíj om vijf uur op en ik kan nooit meer uitslapen.' }],
    eindfluit: ['blij', 'Hij hield hem veel te lang in. Heel het dorp wakker. Niemand heeft er iets van gezegd.',
      { weerzien: 'Die man van de fluit is vrijwilliger geworden. Tachtig! Hij poetst het koper en niemand mag eraan komen.' }],
    eindstoker: ['neutraal',
      'Ja. En weet je wat gek is, ik heb mijn eigen vader nooit gevraagd wat hij hoorde, op zijn werk. In de fabriek.',
      { weerzien: 'Ik ben met mijn vader naar zijn oude fabriek geweest. Er zitten nu appartementen in. Hij hoorde het nog, zei hij.' }],
  }),

  gesprek('gamende-oma', { over: 'hobby', titel: 'Oma speelt online', leeftijd: ['oud'] }, {
    begin: ['boos', 'Zeven dagen verbannen! Zeven! Voor één woord!', { 'Waarvan verbannen?': 'waarvan', 'Welk woord?': 'woord' }],
    woord: ['neutraal', 'Dat zeg ik niet in het openbaar. Ik ben drieëntachtig, ik heb een naam hoog te houden. Bij de bridgeclub althans.',
      { 'Waar zei je het dan wel?': 'waar', 'Nu wil ik het weten.': 'waarvan' }],
    waarvan: ['blij', 'Een spelletje. Op de computer, met een koptelefoon.',
      'Je bouwt een kasteel met zijn vijven en dan komen er ridders. Mijn kleinzoon heeft het erop gezet.', {
     'En ben je goed?': 'goed', 'Wie zijn die andere vier?': 'vier' }],
    goed: ['blij', 'Verdediging. Ik heb vier kinderen grootgebracht in een portiekwoning. Er komt niemand langs mij.', {
     'Wie zijn je teamgenoten?': 'vier', 'Wat vindt je kleinzoon?': 'klein' }],
    vier: ['blij',
      'Een jongen uit Polen, twee zusjes uit Brabant en iemand die zich Sloopkogel noemt. Die moet altijd om negen uur naar bed.', {
     'Weten ze hoe oud je bent?': 'weten', 'Schattig, Sloopkogel.': 'kogel' }],
    klein: ['neutraal', 'Die speelde eerst mee. Maar hij is gestopt, hij heeft nu een vriendin.',
      'En ik zat daar, met een half kasteel. Ik dacht: ik maak het wel af.', {
     'En toen bleef je hangen.': 'vier', 'Mis je hem erbij?': 'eindmis' }],
    weten: ['blij', 'Welnee. Ze denken dat ik van de rechtbank ben, omdat ik steeds zeg: orde!',
      'Ik laat het zo. Je mag op internet wel een beetje jonger zijn.', {
     'En dat ene woord?': 'waarom', 'Vertel het ze ooit.': 'eindooit' }],
    kogel: ['verdrietig', 'Ja. Tot hij een keer zei dat hij niet naar school durfde.',
      'Zomaar, tussen twee ridders in. Iedereen werd stil. Ik zei: leg je zwaard eens neer.', {
     'Wat heb je hem gezegd?': 'zwaard', 'En dat verbannen?': 'waarom' }],
    waarom: ['boos', 'Er was er een van een ander team die Sloopkogel een baby noemde.',
      'En toen zei ik dus dat woord. In het Fries. Ze hebben het laten vertalen.', {
     'Terecht!': 'eindterecht', 'In het Fries klinkt alles erger.': 'eindfries' }],
    zwaard: ['neutraal', 'Dat ik vroeger ook niet durfde, en dat ik dan een knikker in mijn zak hield.',
      'Een week later zei hij: ik had een knikker. Meer niet.', { 'En het hielp.': 'eindknikker', 'Jij bent goud waard.': 'eindgoud' }],
    eindmis: ['neutraal', 'Op zondag. Maar dan zit hij hier naast me, met die vriendin, en dan mogen zij kijken.',
      'Ik geef uitleg. Zij snapt het sneller dan hij.',
      { weerzien: 'De vriendin van mijn kleinzoon speelt nu mee. Zij doet de aanval. Hij haalt de koffie.' }],
    eindooit: ['neutraal',
      'Als ik honderd word. Dan nodig ik ze uit. Dan staat er een Pool op de stoep met een taart en dan zegt hij: jij? Heerlijk.',
      { weerzien: 'De Pool komt naar Nederland! Hij wil het hele team zien. Ik moet nu ofwel honderd worden, ofwel iets verzinnen.' }],
    eindterecht: ['blij', 'Dat vond de rest ook. Ze staken alle vier hun vlag omhoog. Zeven dagen! Ik ga in die tijd de ramen zemen.',
      { weerzien: 'Ik ben er weer op! Ze hadden mijn toren bewaakt, zeven dagen lang. Om de beurt. Tot negen uur.' }],
    eindfries: ['blij', 'Daarom gebruik ik het ook. Mijn moeder kon er een paard mee laten omdraaien.',
      { weerzien: 'Nieuw woord geleerd, in het Pools. Van die jongen. Ik mag het pas gebruiken als het echt nodig is, zei hij.' }],
    eindknikker: ['neutraal', 'Hij heeft nu een zakje vol. Hij deelt ze uit, op school. Nou, dan zit je daar toch even voor je scherm.',
      { weerzien: 'Sloopkogel mag nu tot half tien. Hij is elf geworden. We hebben een vuurwerk afgestoken, op het kasteel.' }],
    eindgoud: ['blij', 'In dat spel wel. Achttienhonderd goudstukken. Ik mag er alleen geen brood van kopen.',
      { weerzien: 'Tweeduizend goud! En nog steeds zelf de vuilnis buiten zetten. Het is me wat.' }],
    waar: ['blij', 'Om kwart voor negen, in mijn eigen woonkamer! Met mijn koptelefoon op!',
      'Mijn buurvrouw stond in de keuken. Die heeft het ook gehoord.', {
     'Schrok ze?': 'buurvrouw', 'Wat had je op die koptelefoon?': 'waarvan' }],
    buurvrouw: ['blij', 'Ze liet het suikerpotje vallen. Ze kende mij alleen van de kerk en de tuinclub.',
      'Sindsdien komt ze vaker. Ze vraagt of ik het nog eens wil zeggen.', {
     'En, doe je dat?': 'eindsuiker', 'Waar was je eigenlijk mee bezig?': 'waarvan' }],
    eindsuiker: ['blij', 'Alleen op zondag. Na de koffie. Eén keer, en dan gaan we weer over tot de geraniums.',
      { weerzien: 'Mijn buurvrouw heeft het nu zelf gezegd. Het woord. Tegen een merel. We hebben er een likeurtje op genomen.' }],
  }),
];
