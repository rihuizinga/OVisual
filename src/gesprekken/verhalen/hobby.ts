import { gesprek } from '@/lib/gesprek/schrijf';

/** Liefhebbers, verzamelaars en mensen die ergens te ver in zijn gegaan. */
export default [
  gesprek('vogelaar', { over: 'hobby', titel: 'De vogelaar', leeftijd: ['volwassen', 'oud'], aard: ['dromerig', 'verlegen', 'nuchter'] }, {
    begin: ['neutraal/kijken', 'Sst. Niet omkijken. Of nou ja, wel, maar langzaam.', {
     'Waar kijken we naar?': 'kauw', 'Waarom fluisteren we?': 'fluister', 'Heb je een verrekijker bij je?': 'kijker' }],
    fluister: ['neutraal', 'Gewoonte. Mijn vrouw fluistert inmiddels ook. Wij zijn het stilste huis van de straat.', {
     'En wat zie je nu?': 'kauw', 'Gaat zij mee vogels kijken?': 'vrouw' }],
    kijker: ['neutraal', 'Altijd. Ook naar bruiloften. Je hebt geen idee wat er boven een bruiloft overvliegt.', {
     'Zoals?': 'ijsvogel', 'Vindt je vrouw dat goed?': 'vrouw' }],
    kauw: ['blij', 'Een kauw. Zwart, met een grijs nekje. Ze blijven als paar bij elkaar, vaak hun hele leven.',
      'Waar er een zit, is de ander niet ver.', { 'Ik zag alleen een kraai.': 'kraai', 'Wat is de mooiste die je ooit zag?': 'ijsvogel' }],
    kraai: ['neutraal',
      'Dat zegt bijna iedereen. Een kraai is groter en helemaal zwart. Een kauw heeft van die lichte ogen, alsof hij iets van je weet.', {
     'Nu ga ik ze overal zien.': 'eindkauw', 'Wat weet hij van mij dan?': 'eindkauw' }],
    vrouw: ['neutraal', 'Zij telt liever mensen die naar vogels kijken. Ze heeft er een schriftje van. Ik sta er vierhonderd keer in.', {
     'Dat is ook een soort liefde.': 'eindschrift', 'Staat er ook bij wat je deed?': 'eindschrift' }],
    ijsvogel: ['neutraal', 'Een ijsvogel. Zes jaar op gewacht, met thermoskan en al. En toen kwam hij toen ik mijn veter strikte.', {
     'Heb je hem gemist?': 'veter', 'Zes jaar!': 'veter' }],
    veter: ['blij', 'Een blauwe streep, onder mijn arm door. Eén seconde. Er was niemand bij, dus ik heb het maar tegen een koe gezegd.', {
     'Wat vond die ervan?': 'eindkoe', 'Zes jaar voor één seconde. Was het dat waard?': 'eindwaard' }],
    eindkauw: ['blij', 'Goed zo. Let op die ogen. En kijk of zijn vrouw in de buurt is.',
      { weerzien: 'Heb je nog kauwen gezien? Met zijn tweeën zeker. Ik zei het toch.' }],
    eindschrift: ['blij', 'Op bladzijde twaalf staat: stond een uur in de regen naar een plastic zak te kijken. Dat klopt helaas.',
      { weerzien: 'Mijn vrouw heeft jou ook in het schrift gezet. Onder: heeft geluisterd. Dat is een kleine lijst.' }],
    eindkoe: ['neutraal', 'Ze kauwde door. Maar rustig, vond ik. Met respect.',
      { weerzien: 'Ik kwam die koe weer tegen, bij dezelfde sloot. We hebben samen nog een kwartier gewacht.' }],
    eindwaard: ['blij', 'Ik ga morgen weer. Dat is mijn antwoord. En nu ben ik die kauw kwijt, dank je wel.',
      { weerzien: 'Weer niks gezien, van de week. Prachtige ochtend was het.' }],
  }),

  gesprek('schaker',
    { over: 'hobby', titel: 'Schaken tegen een onbekende', leeftijd: ['oud', 'volwassen'], aard: ['kortaf', 'nuchter', 'dromerig'] }, {
    begin: ['neutraal', 'Paard naar f3 of toch de loper. Wat zou jij doen?', {
     'Paard.': 'paard', 'Loper.': 'loper', 'Ik kan niet schaken.': 'kanniet' }],
    paard: ['neutraal', 'Hm. Dat zegt hij ook altijd. Mijn tegenstander.', { 'Wie is dat?': 'post', 'Dan heeft hij gelijk.': 'post' }],
    loper: ['verbaasd', 'Waarom?', { 'Zomaar. Gevoel.': 'gevoel', 'Die staat er ook maar te staan.': 'gevoel' }],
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
     'Ga je hem afmaken?': 'afmaken', 'Kun je nog remise aanbieden?': 'afmaken' }],
    vader: ['neutraal', 'Op zondag, na de kerk. Hij liet me altijd winnen, tot ik het doorhad. Toen won ik echt, en dat vond hij pas leuk.',
      { 'Dat is een goede vader.': 'eindvader', 'En nu mis je die zondagen.': 'eindvader' }],
    ontmoet: ['neutraal', 'Nee. Ik weet dat hij een hond heeft en een slechte knie. Verder alleen dat hij te vroeg met zijn dame speelt.', {
     'Dan weet je eigenlijk best veel.': 'eindfin', 'Ga er eens heen.': 'eindfin' }],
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
  }),

  gesprek('breier', {
    over: 'hobby', titel: 'Een man die breit', leeftijd: ['volwassen', 'jong'], aard: ['nuchter', 'grappig', 'vriendelijk'],
    als: { plek: ['trein', 'hal', 'perron'] },
  }, {
    begin: ['neutraal/zitten', 'Je mag best kijken. Iedereen kijkt. Ja, ik brei. Ja, ik ben ook degene van de motor.', {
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
     'Een motorclub in handgebreide cols.': 'eindclub', 'Vragen ze ook om kleuren?': 'eindclub' }],
    klein: ['neutraal',
      'Mijn dochter lag daar ook. Dertig weken. Er was een mutsje bij van iemand die ik niet kende. Geel. We hebben het nog.', {
     'En nu brei jij voor een ander.': 'eindgeel', 'Hoe is het nu met haar?': 'dochter' }],
    dochter: ['blij', 'Die is negen en die heeft gisteren mijn helm beplakt met stickers van eenhoorns. Dus goed.', {
     'Rij je ermee rond?': 'eindhoorn', 'Mooi. Echt mooi.': 'eindgeel' }],
    leren: ['neutraal', 'Insteken, omslaan, doorhalen, af laten glijden. Dat is het. De rest is vloeken als je een steek laat vallen.', {
     'Vloeken kan ik al.': 'eindleer', 'Doe nog eens voor?': 'eindleer' }],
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
  }),

  gesprek('kind-telt-treinen', { over: 'treinen', titel: 'Een kind dat treinen telt', leeftijd: ['kind'] }, {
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
     'Dat is het beste soort aardappel.': 'eindkikker', 'Teken hem de volgende keer op een trein. Op papier dan.': 'eindkikker' }],
    papa: ['neutraal', 'Dáár. Hij doet alsof hij ook telt, maar hij kijkt op zijn telefoon. Ik heb hem al twee keer gecontroleerd.', {
     'Laat hem een getal zeggen.': 'eindpapa', 'Jij bent een strenge baas.': 'eindpapa' }],
    honderd: ['blij', 'Dan krijg ik een pet. Een echte. En dan ben ik conducteur, maar alleen op zaterdag, want ik heb ook zwemles.', {
     'Dan wil ik bij jou in de trein.': 'eindpet', 'Zwemles gaat voor.': 'eindpet' }],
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
  }),

  gesprek('geluidenvanger',
    { over: 'hobby', titel: 'Iemand die geluiden verzamelt', leeftijd: ['jong', 'volwassen'], aard: ['dromerig', 'verlegen'] }, {
    begin: ['neutraal/luisteren', 'Wil je even niet met je tas schuiven? Tien tellen. … Dank je. Ik neem op.', {
     'Wat neem je op?': 'op', 'Mag dat zomaar?': 'mag', 'Sorry van mijn tas.': 'tas' }],
    tas: ['blij', 'Geeft niet. Eigenlijk was het een mooie schuif. Leer op steen. Ik laat hem erin.', {
     'Waar verzamel je dit voor?': 'op', 'Mijn tas is beroemd.': 'op' }],
    mag: ['neutraal', 'Geen gesprekken, daar let ik op. Als iemand iets zegt, gooi ik het weg. Mij gaat het om wat eronder zit.', {
     'En wat zit daaronder?': 'op', 'Wat heb je allemaal al?': 'lijst' }],
    op: ['neutraal', 'Plekken. Hoe een ruimte klinkt als er niks bijzonders gebeurt. Niemand bewaart dat, en ineens is het weg.', {
     'Weg? Hoe bedoel je?': 'weg', 'Wat is je mooiste?': 'lijst' }],
    weg: ['verdrietig', 'De keuken van mijn ouderlijk huis. De klok, de koelkast, iemand op de trap.',
      "Er zijn duizend foto's van, maar geen seconde geluid.", {
     'Kun je het nog horen in je hoofd?': 'hoofd', 'Daarom ben je begonnen.': 'hoofd' }],
    lijst: ['blij', "Een leeg zwembad om zeven uur 's ochtends. Een kerk waar iemand stoelen rechtzet.",
      'En een veld met schapen in de mist, dat klinkt als een vergadering.', {
     'Laat iets horen?': 'horen', 'Wat ontbreekt er nog?': 'ontbreekt' }],
    hoofd: ['neutraal', 'De koelkast nog. Die sloeg af met een soort zucht.',
      'Laatst stond ik in een kringloopwinkel en toen hoorde ik hem. Precies die zucht.', {
     'Heb je hem gekocht?': 'eindkoel', 'Heb je het opgenomen?': 'eindkoel' }],
    horen: ['neutraal', 'Hier. Eerst denk je: niks. En dan ga je dingen horen. Wacht maar.', {
     'Is dat… sneeuw?': 'eindsneeuw', 'Ik hoor alleen mezelf.': 'eindzelf' }],
    ontbreekt: ['neutraal', 'Een stad op het moment dat de stroom uitvalt. Dat schijnt te klinken alsof iedereen tegelijk inademt.', {
     'Dan moet je er net bij zijn.': 'eindstroom', 'Ik hoop voor je dat het gebeurt. Ergens anders.': 'eindstroom' }],
    eindkoel: ['blij', 'Allebei. Vijftien euro. Hij doet het nauwelijks, er staat alleen boter in. Maar hij zucht.',
      { weerzien: 'Mijn broer kwam eten en ineens stond hij stil in de keuken. Hij had de koelkast gehoord.' }],
    eindsneeuw: ['verbaasd', 'Ja! Vallende sneeuw op een jas. Jij bent de eerste die het meteen hoort. Wie ben jij?',
      { weerzien: 'Jij bent van de sneeuw. Ik heb iets nieuws voor je: ijs dat smelt in een dakgoot. Volgende keer.' }],
    eindzelf: ['neutraal', 'Dat is ook goed. Dat hoort er altijd bij. In een echt stille kamer hoor je je eigen bloed.',
      { weerzien: 'Heb je nog geluisterd, naar niks? Het wordt steeds drukker, hè, als je oplet.' }],
    eindstroom: ['blij', 'Ja, liever ergens anders. Oké. Nog tien tellen stil, doe je mee? … Mooi was die.',
      { weerzien: 'Ik heb onze tien tellen teruggeluisterd. Je ademt heel rustig, wist je dat?' }],
  }),

  gesprek('volkstuin', {
    over: 'hobby', titel: 'De reuzenpompoen', leeftijd: ['oud', 'volwassen'], aard: ['uitbundig', 'nuchter', 'kortaf'],
    als: { maand: [8, 11] },
  }, {
    begin: ['boos', 'Drieënzestig kilo. En dan zegt de jury: hij is niet rond.', {
     'Drieënzestig kilo wat?': 'pompoen', 'Wie zegt dat hij rond moet zijn?': 'jury', 'Gecondoleerd.': 'pompoen' }],
    pompoen: ['neutraal',
      'Mijn pompoen! Van april tot vorige week, elke dag. Ik heb een parasol voor hem gekocht. Ik heb er zelf nooit een gehad.', {
     'En die jury dan?': 'jury', 'Wat doe je dan, elke dag?': 'dag' }],
    jury: ['boos',
      'Gerrit. De jury is Gerrit. Gerrit van tuin negen, die zelf een courgette had ingestuurd en die courgette heeft gewonnen.', {
     'Dat kan niet eerlijk zijn.': 'gerrit', 'Hoe was die courgette?': 'courgette' }],
    dag: ['blij', 'Water geven, luizen eraf, omdraaien, praten. Lach maar. Mijn man praat ook tegen de auto, en die groeit niet eens.', {
     'Waar praat je dan over?': 'praten', 'En dan wint Gerrit.': 'jury' }],
    praten: ['neutraal', 'Over de dag. Wie er gebeld heeft. Hij onderbreekt je nooit. Je zou versteld staan hoe je daarvan opknapt.', {
     'En nu is hij van de tuin af.': 'leeg', 'Misschien moest Gerrit dat ook eens doen.': 'gerrit' }],
    courgette: ['neutraal', '… Recht. Glanzend. Ik wil er niet over praten.', {
     'Hij was mooi, hè.': 'eindcour', 'Volgend jaar pak je hem terug.': 'eindterug' }],
    gerrit: ['neutraal',
      'Het punt is: Gerrit is alleen sinds vorig jaar. En hij is er elke dag. Hij heeft ook mijn bonen water gegeven toen ik weg was.', {
     'Dan gun je het hem ergens wel.': 'eindgun', 'Maar niet rond is niet rond.': 'eindterug' }],
    leeg: ['verdrietig', 'Ja. Er zit nu een ronde kale plek. Ik liep er vanmorgen heen met mijn gieter, helemaal uit gewoonte.', {
     'Wat gebeurt er met de pompoen?': 'eindsoep', 'Wat komt er op die plek?': 'eindterug' }],
    eindcour: ['boos', 'Ja. Hij was mooi. En als jij dat ooit aan Gerrit vertelt, dan weet ik je te vinden.',
      { weerzien: 'Gerrit weet het. Van de courgette. Jij hebt toch niks gezegd, hè?' }],
    eindterug: ['blij', 'Volgend jaar. Ik heb al zaad besteld. Van een soort die zo rond is dat hij wegrolt.',
      { weerzien: 'De nieuwe zaadjes liggen al op de vensterbank. Ze horen alles. Ik hou het nog even beschaafd.' }],
    eindgun: ['neutraal', 'Een beetje. Maar dat zeg ik hem pas in het voorjaar. Laat hem de winter maar even stralen.',
      { weerzien: 'Gerrit heeft de prijs aan mijn schuurtje gehangen. Hij zei: hier komt meer zon. Rare man.' }],
    eindsoep: ['blij', 'Soep. Voor het hele complex. Honderdtwintig kommen, en Gerrit moet roeren.',
      { weerzien: 'De soep is op. Gerrit heeft vier uur geroerd. Hij kon zijn arm niet meer optillen. Prachtige dag.' }],
  }),

  gesprek('stoomtrein', {
    over: 'treinen', titel: 'Vrijwilliger bij de stoomtrein', leeftijd: ['jong', 'volwassen', 'oud'], aard: ['uitbundig', 'vriendelijk'],
  }, {
    begin: ['blij', 'Ruik je dat ik gewassen ben? Want mijn vriendin zegt: kolen. Nog steeds. Na twee douches.', {
     'Een beetje rook, misschien.': 'rook', 'Werk je met kolen?': 'stoom', 'Ik ruik zeep.': 'rook' }],
    rook: ['blij', 'Heerlijk toch? Er zouden kaarsen van moeten zijn. Ik ben vrijwilliger bij een stoomtrein, elk vrij weekend.', {
     'Wat doe je daar precies?': 'stoom', 'Wat vindt je vriendin ervan?': 'vriendin' }],
    stoom: ['neutraal',
      "Leerling-stoker. Dan sta je om vijf uur 's ochtends een vuur te maken in een ding van tachtig ton, want water koken duurt uren.", {
     'Uren? Voordat je kunt rijden?': 'uren', 'Waarom doe je dat jezelf aan?': 'waarom' }],
    uren: ['neutraal', "Ja, je kunt zo'n ketel niet haasten. Als je hem te snel opstookt, gaat het metaal werken.",
      'Dus je wacht, en je bakt een ei op de schop.', { 'Op de schop?!': 'ei', 'Dat wachten lijkt me het mooiste.': 'waarom' }],
    ei: ['blij',
      'Schoongemaakte schop, klontje boter, even in de vuurkist. Zes tellen. Het lekkerste ei van je leven, met een beetje grond.', {
     'Ik wil nu een ei.': 'eindei', 'En je vriendin?': 'vriendin' }],
    vriendin: ['neutraal', 'Die zei: het is die trein of ik. Grapje hoor. Dacht ik. Nou ja, ik weet het eigenlijk niet helemaal zeker.', {
     'Neem haar eens mee.': 'mee', 'Vraag het haar gewoon.': 'eindvraag' }],
    mee: ['verbaasd', "Om vijf uur 's ochtends? Ze is al boos als ik om negen uur de gordijnen opendoe.", {
     'Bak een ei voor haar.': 'eindmee', 'Dan pas om twaalf uur, met kaartje.': 'eindmee' }],
    waarom: ['neutraal', 'Omdat het ding leeft. Het zucht, het lekt, het heeft humeur.',
      'En dan geeft hij stoom en dan staat er een vent van tachtig te huilen op het perron.', {
     'Waarom huilt hij?': 'huilt', 'Dat snap ik wel.': 'huilt' }],
    huilt: ['neutraal', 'Zijn vader was stoker. Hij had het geluid al zestig jaar niet gehoord. Ik heb hem de fluit laten doen.', {
     'Dat vergeet hij nooit meer.': 'eindfluit', 'Dan weet je waarom je opstaat.': 'eindfluit' }],
    eindei: ['blij', 'Kom een keer langs in het seizoen. Vraag naar de smerigste van het stel, dan word je naar mij gewezen.',
      { weerzien: 'Jij wilde een ei! Ik ben het niet vergeten. Ik heb alleen mijn schop nu niet bij me.' }],
    eindvraag: ['neutraal', 'Ja. Vanavond. Eerst nog een keer douchen, en dan vraag ik het.',
      { weerzien: 'Ik heb het gevraagd. Ze bedoelde niet de trein, ze bedoelde de zwarte handdoeken. Nu heb ik eigen handdoeken.' }],
    eindmee: ['blij', 'Goed plan. En dan draag ik een schone pet. Die heb ik speciaal voor zoiets bewaard.',
      { weerzien: 'Ze is mee geweest. Ze mocht scheppen. Nu wil zíj om vijf uur op en ik kan nooit meer uitslapen.' }],
    eindfluit: ['blij', 'Hij hield hem veel te lang in. Heel het dorp wakker. Niemand heeft er iets van gezegd.',
      { weerzien: 'Die man van de fluit is vrijwilliger geworden. Tachtig! Hij poetst het koper en niemand mag eraan komen.' }],
  }),

  gesprek('sterrenkijker', {
    over: 'hobby', titel: 'Naar de sterren', leeftijd: ['jong', 'volwassen', 'oud'], aard: ['dromerig', 'uitbundig', 'nuchter'],
    als: { uur: [19, 2] },
  }, {
    begin: ['neutraal/kijken', 'Zou het daar ook zo laat zijn? Bij die ene ster, bedoel ik.', {
     'Welke ster?': 'welke', 'Tijd is overal anders, toch?': 'tijd', 'Ik zie vooral lampen.': 'lampen' }],
    lampen: ['verdrietig',
      'Ja. Dat is het hele probleem. Nederland is een van de meest verlichte landen van de wereld. We hebben de nacht zowat uitgezet.', {
     'Waar is het dan nog echt donker?': 'donker', 'Welke ster bedoelde je?': 'welke' }],
    welke: ['neutraal',
      'Hij zit achter het dak, maar ik weet dat hij er is. Een ster die niet staat te flonkeren is trouwens meestal een planeet.', {
     'Handig trucje. Hoe komt dat?': 'planeet', 'Hoe weet je dat allemaal?': 'telescoop' }],
    tijd: ['blij', 'O, ik hou van zulke antwoorden. Het licht dat je ziet is soms ouder dan de treinen, de tafels en je achternaam.', {
     'Dan kijk je dus naar vroeger.': 'telescoop', 'Daar word ik een beetje duizelig van.': 'duizelig' }],
    donker: ['blij',
      'Op de Wadden, op de Veluwe een beetje, en in de Lauwersmeer. Daar zie je op een goede nacht de Melkweg. Je mond valt ervan open.', {
     'Ben je er geweest?': 'lauwers', 'Dat wil ik ook zien.': 'eindveld' }],
    planeet: ['neutraal',
      'Een ster is een puntje, daar wiebelt de lucht mee. Een planeet is een heel klein schijfje. Die laat zich niet zo gek maken.', {
     'Ik wil een planeet zijn.': 'eindplaneet', 'Heb je er een door een telescoop gezien?': 'telescoop' }],
    telescoop: ['blij',
      'Van mijn eerste loon gekocht. Ik richtte hem op Saturnus en er zat gewoon een ring om! Ik wist het, en toch heb ik gegild.', {
     'Wie heeft je gehoord?': 'buren', 'Wat voelde je?': 'duizelig' }],
    buren: ['blij', 'De hele galerij. Binnen een kwartier stonden er elf mensen in pyjama in de rij. Mevrouw Aydin had thee gezet.', {
     'Dat had ik willen meemaken.': 'eindbuur', 'Doe je dat nog steeds?': 'eindbuur' }],
    duizelig: ['neutraal',
      'Sommigen worden er bang van, van hoe klein je bent. Ik word er rustig van. Mijn belastingaangifte is op die schaal echt te doen.', {
     'Zo ga ik het ook bekijken.': 'eindplaneet', 'Ik word er toch liever niet te vaak aan herinnerd.': 'eindbang' }],
    lauwers: ['neutraal', 'Met mijn zoon van vijftien. Die zegt normaal alleen: hm. Hij lag in het gras en zei: goh. Goh!', {
     'Dat is van hem een toespraak.': 'eindveld', 'Was het de reis waard?': 'eindveld' }],
    eindveld: ['blij',
      'Neem een deken mee en wacht twintig minuten. Zo lang hebben je ogen nodig. Daarna komt de rest vanzelf naar buiten.',
      { weerzien: 'Al in het donker geweest? Twintig minuten wachten, hè. De meesten houden het er vijf vol.' }],
    eindplaneet: ['blij', 'Niet flonkeren, gewoon schijnen. Mooi voornemen. Fijne avond nog.',
      { weerzien: 'Hé, planeet! Je flonkert nog steeds niet. Goed zo.' }],
    eindbuur: ['blij', 'Elke heldere vrijdag. Jupiter is favoriet.',
      'Meneer Vos neemt altijd een kruk mee, voor de kinderen, en gaat er dan zelf op zitten.',
      { weerzien: 'Vrijdag was het helder! Negentien mensen in pyjama. We hebben nu een thermoskanrooster.' }],
    eindbang: ['neutraal',
      'Dan kijk je lekker naar de lampen. Die zijn dichtbij, en iemand heeft ze voor je aangedaan. Dat is ook wat waard.',
      { weerzien: 'Ik moest aan je denken bij een straatlantaarn. Dat bedoel ik aardig.' }],
  }),
];
