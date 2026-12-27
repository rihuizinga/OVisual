import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die het liefst buiten zijn: bij vogels, bonen of sterren. */
export default [
  gesprek('vogelaar',
    { over: 'hobby', titel: 'De vogelaar', leeftijd: ['volwassen',
      'oud'], aard: ['dromerig', 'verlegen', 'nuchter'], als: { plek: ['perron', 'buiten'] } }, {
    begin: ['neutraal/kijken', 'Sst. Niet omkijken. Of nou ja, wel, maar langzaam.', {
     'Waar kijken we naar?': 'kauw', 'Waarom fluisteren we?': 'fluister', 'Heb je een verrekijker bij je?': 'kijker' }],
    fluister: ['neutraal', 'Gewoonte. Mijn vrouw fluistert inmiddels ook. Wij zijn het stilste huis van de straat.', {
     'En wat zie je nu?': 'kauw', 'Gaat zij mee vogels kijken?': 'vrouw' }],
    kijker: ['neutraal', 'Altijd. Ook naar bruiloften. Je hebt geen idee wat er boven een bruiloft overvliegt.', {
     'Zoals?': 'ijsvogel', 'Vindt je vrouw dat goed?': 'vrouw' }],
    kauw: ['blij',
      'Een kauw. Zwart, met een grijs nekje. Deze komt altijd met zijn vrouw. Ik denk tenminste dat het zijn vrouw is, ze loopt voorop.', {
     'Ik zag alleen een kraai.': 'kraai', 'Wat is de mooiste die je ooit zag?': 'ijsvogel' }],
    kraai: ['neutraal', 'Dat zegt bijna iedereen. Ik zie het aan de ogen. Een kauw kijkt je aan alsof hij iets van je weet.', {
     'Nu ga ik ze overal zien.': 'eindkauw',
      'Wat weet hij van mij dan?': ['eindkauw', 'Dat je je brood niet opeet. Dat onthoudt hij jaren.'] }],
    vrouw: ['neutraal', 'Zij telt liever mensen die naar vogels kijken. Ze heeft er een schriftje van. Ik sta er vierhonderd keer in.', {
     'Dat is ook een soort liefde.': 'eindschrift2', 'Staat er ook bij wat je deed?': 'eindschrift' }],
    ijsvogel: ['neutraal', 'Een ijsvogel. Zes jaar op gewacht, met thermoskan en al. En toen kwam hij toen ik mijn veter strikte.', {
     'Heb je hem gemist?': 'veter', 'Zes jaar!': ['veter', 'Zes jaar, twee thermoskannen en een klapstoel. Die stoel is ook weg.'] }],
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
    eindschrift2: ['blij', 'Liefde. … Weet je dat ik haar nooit heb gevraagd of zij ook eens mee wil. Vierhonderd keer dus niet.',
      { weerzien: 'Ze ging mee! Ze keek drie uur naar mij, door de verrekijker. Ze zei: zeldzaam exemplaar.' }],
  }),

  gesprek('volkstuin',
    { over: 'hobby', titel: 'De reuzenpompoen', leeftijd: ['oud',
      'volwassen'], aard: ['uitbundig', 'nuchter', 'kortaf'], als: { maand: [8, 11] } }, {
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

  gesprek('sterrenkijker',
    { over: 'hobby', titel: 'Naar de sterren', leeftijd: ['jong',
      'volwassen', 'oud'], aard: ['dromerig', 'uitbundig', 'nuchter'], als: { uur: [19, 2], plek: ['perron', 'buiten'] } }, {
    begin: ['neutraal/kijken', 'Zou het daar ook zo laat zijn? Bij die ene ster, bedoel ik.', {
     'Welke ster?': 'welke', 'Tijd is overal anders, toch?': 'tijd', 'Ik zie vooral lampen.': 'lampen' }],
    lampen: ['verdrietig', 'Ja. Dat is het hele probleem. Bij mij voor de deur staat er ook een. We hebben de nacht zowat uitgezet.', {
     'Waar is het dan nog echt donker?': 'donker', 'Welke ster bedoelde je?': 'welke' }],
    welke: ['neutraal',
      'Hij zit achter het dak, maar ik weet dat hij er is. Hij flonkert niet, en dan is het een planeet, zei mijn opa altijd.', {
     'Handig trucje. Hoe komt dat?': 'planeet', 'Hoe weet je dat allemaal?': 'telescoop' }],
    tijd: ['blij', 'O, ik hou van zulke antwoorden. Dat licht is al zo lang onderweg. Dan kijk ik en denk ik: sorry dat ik nu pas opendoe.',
      { 'Dan kijk je dus naar vroeger.': 'telescoop', 'Daar word ik een beetje duizelig van.': 'duizelig' }],
    donker: ['blij',
      'Ik ben een keer met een tent gaan rijden tot er geen lantaarnpaal meer kwam. Toen zag ik de Melkweg. Mijn mond viel ervan open.', {
     'Was je daar alleen?': 'lauwers', 'Dat wil ik ook zien.': 'eindveld' }],
    planeet: ['neutraal',
      'Een ster staat te wiebelen, zei opa, en een planeet niet. Die laat zich niet zo gek maken. Zo wilde hij zelf ook zijn.', {
     'Ik wil een planeet zijn.': 'eindplaneet', 'Heb je er een door een telescoop gezien?': 'telescoop' }],
    telescoop: ['blij',
      'Van mijn eerste loon gekocht. Ik richtte hem op Saturnus en er zat gewoon een ring om! Ik wist het, en toch heb ik gegild.', {
     'Wie heeft je gehoord?': 'buren', 'Wat voelde je?': 'duizelig' }],
    buren: ['blij', 'De hele galerij. Binnen een kwartier stonden er negen mensen in pyjama in de rij. Mevrouw Aydin had thee gezet.', {
     'Dat had ik willen meemaken.': ['eindbuur', 'Volgende keer ook in pyjama komen. Dat is inmiddels een beetje de regel.'],
      'Doe je dat nog steeds?': 'eindbuur' }],
    duizelig: ['neutraal',
      'Sommigen worden er bang van, van hoe klein je bent. Ik word er rustig van. Mijn belastingaangifte is op die schaal echt te doen.', {
     'Zo ga ik het ook bekijken.': 'eindplaneet', 'Ik word er toch liever niet te vaak aan herinnerd.': 'eindbang' }],
    lauwers: ['neutraal', 'Met mijn zoon van vijftien. Die zegt normaal alleen: hm. Hij lag in het gras en zei: goh. Goh!', {
     'Dat is van hem een toespraak.': ['eindveld', 'Zijn vrouw heeft het opgeschreven, met de datum erbij. Moet je ook gaan, echt.'],
      'Was het de reis waard?': 'eindreis' }],
    eindveld: ['blij', 'Neem een deken mee en heb geduld. Eerst zie je niks. En dan komt de rest vanzelf naar buiten.',
      { weerzien: 'Al in het donker geweest? Lang wachten, hè. Mijn zoon hield het vol tot de koek op was.' }],
    eindplaneet: ['blij', 'Niet flonkeren, gewoon schijnen. Mooi voornemen. Fijne avond nog.',
      { weerzien: 'Hé, planeet! Je flonkert nog steeds niet. Goed zo.' }],
    eindbuur: ['blij', 'Elke heldere vrijdag. Jupiter is favoriet.',
      'Meneer Vos neemt altijd een kruk mee, voor de kinderen, en gaat er dan zelf op zitten.',
      { weerzien: 'Vrijdag was het helder! Negentien mensen in pyjama. We hebben nu een thermoskanrooster.' }],
    eindbang: ['neutraal',
      'Dan kijk je lekker naar de lampen. Die zijn dichtbij, en iemand heeft ze voor je aangedaan. Dat is ook wat waard.',
      { weerzien: 'Ik moest aan je denken bij een straatlantaarn. Dat bedoel ik aardig.' }],
    eindreis: ['blij', 'Drie uur rijden, nat gras, een thermoskan die lekt. Ja. Ik zou het morgen weer doen, en hij ook, dat zei die goh.',
      { weerzien: 'We gaan elk jaar nu! Hij heeft een eigen stoel gekocht. Hij zegt inmiddels: goh, kijk.' }],
  }),

  gesprek('wadlopen',
    { over: 'bestemmingen', titel: 'Lopend naar een eiland', leeftijd: ['volwassen',
      'jong', 'oud'], aard: ['nuchter', 'vriendelijk', 'kortaf'] }, {
    begin: ['neutraal', 'Heb jij schoenen waar je afstand van kunt doen? Zonder verdriet?', {
     'Oude gympen, ja.': 'gympen', 'Hoezo?': 'wad', 'Ik hecht me aan alles.': 'hecht' }],
    hecht: ['neutraal', 'Dan niet doen. Het wad neemt altijd iets. Meestal de linker.', { 'Het wad?': 'wad', 'Alleen de linker?': 'slik' }],
    gympen: ['blij', 'Hoog model? Veters goed strak? Dan ben je er klaar voor.', {
     'Waarvoor?': 'wad',
      'Klinkt als een geheim genootschap.': ['wad',
        'Met modder. Wij groeten elkaar aan de kuiten. Je kunt zo van de kust naar een eiland lopen.'] }],
    wad: ['neutraal',
      'Wadlopen. Als het eb is, loop ik met een groep van de dijk naar een eiland. Over de bodem van de zee. Doe het nooit zonder gids.', {
     'Waarom met een gids?': 'gids', 'Hoe voelt dat, over de zeebodem?': 'slik' }],
    gids: ['neutraal', 'Omdat je het water niet altijd ziet komen.',
      'Mijn eerste keer kwam het achter ons langs, heel stil. Ik keek alleen maar naar voren.', {
     'Ben jij gids?': 'jijgids', 'Oké. Met gids.': 'slik' }],
    slik: ['neutraal', 'Eerst is het pudding, tot je knieën. En dan ineens hard zand, met ribbels, en in de verte ligt een streep.',
      'Dat is dan je bestemming, een streep.', { 'En hoelang loop je?': 'lang', 'Wordt het nog wat, met die streep?': 'streep' }],
    lang: ['neutraal', 'Een uur of vier. In het midden sta je op een plek waar vanavond een vis zwemt.',
      'Dan wordt iedereen altijd stil. Zelfs de groepen van kantoor.', { 'Dat wil ik meemaken.': 'eindmee', 'Zelfs kantoren?': 'kantoor' }],
    jijgids: ['neutraal',
      'Twintig jaar. Ik kijk naar de lucht, naar de vogels, en naar de langzaamste van de groep. In die volgorde. Vooral die laatste.', {
     'En als die niet meer kan?': 'kantoor', 'Ik zou de langzaamste zijn.': 'eindlang' }],
    kantoor: ['blij',
      'Er was een directeur bij, die zat vast tot hier. Hij riep zijn afdeling. En de stagiaire zei: heeft u al een ticket aangemaakt?', {
     'Die stagiaire gaat het ver schoppen.': 'eindstagiaire', 'En kwam hij los?': 'eindstag' }],
    eindmee: ['neutraal', 'Mooi. Neem droge sokken mee, en iets te eten, en laat je haast aan de dijk staan. Die past er niet bij.',
      { weerzien: 'Heb je je oude gympen nog? Ze worden er niet nieuwer op. Het wad ligt er nog.' }],
    eindlang: ['blij',
      'Dan loop je bij mij vooraan. De langzaamste hoort vooraan, dan komt iedereen aan. Dat geldt trouwens niet alleen daar.',
      { weerzien: 'Jij was toch de langzaamste? Ik hou nog steeds een plek voor je vrij. Vooraan.' }],
    eindstag: ['blij', 'Na een kwartier, zonder broekspijp. En weet je wat? Hij heeft haar later aangenomen. Zegt genoeg over het wad.',
      { weerzien: 'Het seizoen loopt goed. Zes schoenen verloren deze maand. Alle zes links.' }],
    eindstagiaire: ['blij', 'Dat is ze al. Ze loopt nu in het weekend mee als hulpgids. En directeuren laat ze altijd voorop.',
      { weerzien: 'De stagiaire had laatst een wethouder bij zich. Hij zakte weg als ieder ander. Dat vond ze fijn om te zien.' }],
    streep: ['neutraal', 'Heel lang niet. Je loopt en je loopt en die streep doet niks.',
      'Mensen gaan dan zingen. Of ze vertellen dingen die ze thuis nooit zeggen.', {
     'Wat voor dingen?': 'biecht', 'En wanneer groeit hij dan?': 'lang' }],
    biecht: ['neutraal', 'Een man zei halverwege tegen zijn zoon: ik was ook bang voor je moeder, in het begin.',
      'Iedereen liep gewoon door. Er was nergens een deur om dicht te doen.', {
     'En de zoon?': 'eindzoon', "Gaan er ook weleens collega's mee?": 'kantoor' }],
    eindzoon: ['blij', 'Die gaf hem een arm bij de volgende geul. Verder niks. Maar ze liepen de rest van de weg in dezelfde pas.',
      { weerzien: 'Die vader en die zoon hebben weer geboekt. Ze willen in het midden lopen, zeiden ze. Daar praat je het best.' }],
  }),
];
