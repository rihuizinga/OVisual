import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die je al kent: liefde, vriendschap en wat daar later van kwam. */
export default [
  gesprek('goudvis-verhuist', { over: 'dagelijks', titel: 'Bertus gaat verhuizen', als: { na: 'goudvis/eindpasta' } }, {
    begin: ['verbaasd',
      'Voel eens aan mijn jas. Leeg! Bertus is thuisgebleven. Voor het eerst in twee jaar ga ik zonder vis naar haar toe.', {
     'Waarom zonder?': 'zonder', 'Wie past er op hem?': 'oppas' }],
    zonder: ['neutraal',
      'Ze vroeg het. In het schriftje. Bertus mag dit keer wel thuisblijven, stond er. En ik heb die zin zeker twintig keer gelezen.', {
     'Dan gaat het dus om jou.': 'jou', 'Wat denk jij dat het betekent?': 'betekent' }],
    oppas: ['blij',
      'Mijn buurvrouw. Ik heb een handleiding gemaakt van vier kantjes. Ze zei: het is een vis. Ik zei: dat dacht ik ook, vroeger.', {
     'Waarom ging hij niet mee?': 'zonder', 'Neem je nu iets anders mee?': 'mee' }],
    jou: ['blij', 'Denk je? Ik heb me gisteren geschoren en vanmorgen weer. Er was niks. Ik heb lucht geschoren.', {
     'Neem je iets mee?': 'mee', 'Ben je bang?': 'bang' }],
    betekent: ['neutraal', 'Of het is fijn, of ze heeft een nieuw kleed. Bertus morst nogal. Ik wil niet te vroeg juichen.', {
     'Kan het allebei?': 'bang', 'Wat neem je mee?': 'mee' }],
    mee: ['blij',
      'Bloemen is te veel. Wijn is te netjes. Ik zit nu te denken aan de grote pan, voor de pasta. Zij heeft alleen maar kleine.', {
     'Bloemen. Echt.': 'eindbloem', 'De pan! En laat hem daar staan.': 'eindpan' }],
    bang: ['neutraal', 'Ja. De vorige keer ging het stuk omdat we nooit iets zeiden.',
      'We dachten allebei dat de ander het wel zag. Nu zeiden we het via een vis.', {
     'Dan zeg je het nu zelf.': 'eindzelf', 'Neem het schriftje mee.': 'eindschrift' }],
    eindzelf: ['neutraal', 'Zonder vis ertussen. Goed. Als ik blijf steken, hap ik wel. Dat heb ik vaak genoeg gezien.',
      { weerzien: 'Ik heb het gezegd, hoor. Zonder vis. Ik hapte twee keer. Ze moest zo lachen dat ze ook wat zei.' }],
    eindschrift: ['blij', 'En dan schrijven we aan dezelfde tafel. Zij een zin, ik een zin. Ja. Dat durf ik.',
      { weerzien: 'We hebben de hele avond zitten schrijven. Aan één tafel. Er is bijna niks gezegd en alles is besproken.' }],
    eindbloem: ['blij', "Fresia's. Die had ze ook in haar haar, toen. Goed. Ik loop nu, voordat ik iets slims bedenk.",
      { weerzien: "Er staat een vaas met fresia's naast de kom. Bertus kijkt ernaar. Of hij slaapt. Dat zie je niet." }],
    eindpan: ['blij', 'Mijn eigen pan! Dan moet ik terugkomen om hem op te halen. Jij bent sluw. Dat had ik niet achter je gezocht.',
      { weerzien: 'Mijn pan staat er nog. Ik heb hem nu al vier keer laten staan. Zij zegt er ook niks van.' }],
  }),

  gesprek('goudvis-twee-kommen', { over: 'dagelijks', titel: 'Bertus woont weer op één adres', als: { na: 'goudvis-verhuist' } }, {
    begin: ['blij', 'Ik kom je iets vertellen. Het schriftje is vol. De laatste bladzijde. En we hebben geen nieuw gekocht.', {
     'O nee, ruzie?': 'ruzie', 'Dan wonen jullie samen!': 'samen', 'En Bertus?': 'bertus' }],
    ruzie: ['blij', 'Nee! Kijk eens naar mijn gezicht. Zie ik eruit als ruzie?', {
     'Jullie wonen samen.': 'samen', 'Vertel het dan!': 'samen' }],
    samen: ['blij', 'Sinds zaterdag. Ik kwam met een bestelbusje en Bertus zat voorin, met de gordel om. In een emmer. Ik reed dertig.', {
     'Hoe was de eerste avond?': 'avond', 'Wat stond er op die laatste bladzijde?': 'laatste' }],
    bertus: ['neutraal',
      'Die zwemt nu maar in één richting. De hele week al. Vroeger zwom hij heen en weer. Ik zoek er niks achter. Zij wel.', {
     'Ik ook.': 'eindrichting', 'Hoe is de verhuizing gegaan?': 'samen' }],
    avond: ['neutraal',
      'We wisten niet wat we moesten doen! Normaal keek je naar de vis en dan ging er iemand weg. En nu ging er niemand weg.', {
     'Ongemakkelijk?': 'ongemak', 'En toen?': 'ongemak' }],
    ongemak: ['blij', 'Tot half tien. Toen zei zij: moet jij niet naar huis? En ik zei: nee.',
      'En ze zei: o ja. Dat hebben we nog drie keer gedaan, zo leuk was het.', {
     'Doe dat elk jaar, op die dag.': 'eindjaar', 'En nu, bang dat het weer misgaat?': 'weer' }],
    laatste: ['neutraal', 'Haar handschrift. Bertus heeft het naar zijn zin. En dan een streep, en daaronder: ik ook.',
      'Met een heel dun pennetje, alsof ze het niet hardop wilde schrijven.', {
     'Inlijsten.': 'eindlijst', 'En jij hebt eronder gezet?': 'eindonder' }],
    weer: ['neutraal',
      'Een beetje. Maar we hebben nu een regel. Als er iets is, dan zeg je het hardop, bij de kom. Met Bertus als getuige.', {
     'Goede getuige.': 'eindgetuige', 'Al gebruikt?': 'eindgebruikt' }],
    eindrichting: ['blij', 'Jullie zijn allebei hopeloos. Naar de keuken, zwemt hij. Hij zwemt naar het eten.',
      { weerzien: 'Hij zwemt weer twee kanten op, Bertus. We hebben de kom omgedraaid. Zij vond het geen gezicht, een vis van opzij.' }],
    eindjaar: ['blij', 'Moet jij niet naar huis. Nee. O ja. Dat wordt ons lied. Dag, en bedankt voor toen, met die pasta.',
      { weerzien: 'Gisteren zei ze het weer. Moet jij niet naar huis? Ik stond net de afwas te doen. Mooier wordt het niet.' }],
    eindlijst: ['neutraal', 'Hangt al. Boven de kom. Dus Bertus kan het nalezen, als hij twijfelt.',
      { weerzien: 'Het schriftje hangt er nog. Er kwam een loodgieter, die las het en zei niks. Hij deed wel heel zachtjes met de deur.' }],
    eindonder: ['neutraal', 'Niks. Er was geen plek meer. Dus ik heb het gezegd.',
      { weerzien: 'Er is nu een nieuw schriftje. Voor de boodschappen. Maar er sluipt af en toe iets tussen de uien en het brood.' }],
    eindgetuige: ['blij', 'De beste. Hij heeft ons op ons ergst gezien en hij is nooit weggezwommen. Al kon hij ook nergens heen.',
      { weerzien: 'Alles goed bij ons drieën! Zeg je hem nog dag? Hij is thuis. Zeg het maar tegen mijn jas, voor de vorm.' }],
    eindgebruikt: ['blij', 'Eén keer. Over de dop van de tandpasta. Bertus heeft zich van stem onthouden.',
      { weerzien: 'De tandpasta is opgelost. We hebben er allebei een. Het badkamerkastje kan niet meer dicht.' }],
  }),

  gesprek('naar-finland', { over: 'vakantie', titel: 'De schaker gaat echt naar Finland', als: { na: 'schaker/eindfin' } }, {
    begin: ['blij', 'Mijn koffer staat klaar in de gang. Je tilt hem niet op. Er gaat één broek mee. De rest is wol.', {
     'Voor de Fin?': 'fin', 'Je gaat dus echt!': 'echt' }],
    fin: ['neutraal',
      'Hij schreef: neem wol mee. Verder niks. Dus ik weet niet of hij het koud heeft of dat hij breit. Ik heb voor allebei iets.', {
     'Je had het kunnen vragen.': 'vragen', 'Wanneer vertrek je?': 'echt' }],
    echt: ['blij', 'Trein, boot, trein. Vliegen doe ik niet, dan ben je er voordat je weet dat je gaat.',
      'Al die jaren schaken we. Drie dagen reizen vind ik dan netjes.', {
     'Heb je een bord bij je?': 'bord', 'Ben je zenuwachtig?': 'zenuw' }],
    vragen: ['neutraal',
      'Dat kost een kaart heen en een kaart terug. Dan is het zomer. Soms moet je gewoon met wol op een boot gaan zitten.', {
     'Zo is het maar net.': 'zenuw', 'Neem je een schaakbord mee?': 'bord' }],
    bord: ['neutraal', 'Mijn vader zijn bord. Er mist een pion, daar gebruiken we een dop voor.',
      'Al sinds 1961. Ik heb nog getwijfeld of ik een echte zou kopen.', {
     'Nee! De dop hoort erbij.': 'einddop', 'Wat als hij het gek vindt?': 'zenuw' }],
    zenuw: ['neutraal', 'Jazeker. Op papier zijn we vrienden. Maar op papier kun je niet zien of iemand met open mond eet.', {
     'Eet jij met open mond?': 'mond', 'Wat is het ergste wat er kan gebeuren?': 'ergst' }],
    mond: ['blij', 'Ik weet het niet! Dat zegt niemand tegen je als je alleen woont. Ik eet voortaan wel even naar het raam toe.', {
     'Dan ziet hij je van opzij.': 'eindopzij', 'En als het tegenvalt?': 'ergst' }],
    ergst: ['verdrietig',
      'Dat het na één middag op is. Dat we alles al gezegd hadden, op die kaarten. Honderd keer paard en loper en groeten.', {
     'Dan heb je nog altijd die partij.': 'eindpartij', 'Stilte kan ook goed zijn.': 'eindstil' }],
    einddop: ['blij',
      'Dat vind ik nou ook. Dan mag hij de dop. Als gast. Nee, ík ben de gast. Zie je, het begint al ingewikkeld te worden.',
      { weerzien: 'Hij hield die dop heel lang in zijn hand. En toen haalde hij zijn eigen bord. Daar was een toren van kurk.' }],
    eindopzij: ['blij', 'Van opzij ben ik op mijn best. Dat zei mijn moeder. Dag! Let jij op mijn brievenbus? Bij wijze van spreken.',
      { weerzien: 'We aten soep. We slurpten allebei. Drie dagen zorgen voor niks.' }],
    eindpartij: ['neutraal', 'Hij staat verloren, de sufferd. Ik laat hem nog even leven. Je gaat niet op bezoek met een mat in je zak.',
      { weerzien: 'Hij heeft gewonnen, in zijn eigen keuken. Ik had echt mijn best gedaan. Hij heeft gefloten.' }],
    eindstil: ['neutraal', 'Dat hoop ik. Hij schrijft ook nooit een woord te veel. Ik oefen al de hele ochtend. Alleen kwam jij langs.',
      { weerzien: 'We hebben vijf uur gezwegen, op een steiger. Toen zei hij iets. Hij zei: vis. En er was inderdaad een vis.' }],
  }),

  gesprek('terug-uit-finland', { over: 'ontmoeting', titel: 'Wat er met de wol gebeurde', als: { na: 'naar-finland' } }, {
    begin: ['blij', 'Ik heb sokken aan waar je van schrikt. Je ziet ze niet, mijn broek valt eroverheen. Maar ik weet het.', {
     'Wat voor sokken?': 'sokken', 'Staat er iets op?': 'rendier',
      'Is dat de wol?': ['sokken', 'Je hebt het onthouden! Ja, dat is de wol.'] }],
    sokken: ['blij', "Hij breit dus! Een man van twee meter, houthakkershemd, handen als kolenschoppen. En dan zo'n fijn steekje.", {
     'En schaken?': 'schaken', 'Waar praatten jullie over?': 'praten' }],
    schaken: ['neutraal',
      'Eén partij. In vier dagen. We zijn vergeten verder te spelen. Het bord bleef op tafel staan en we aten eromheen.', {
     'Dat is een goed teken.': 'praten', 'Wie stond er voor?': 'voor' }],
    voor: ['blij', 'Ik. Hij zei: laat staan, dan moet je terugkomen. Het staat er nu nog. Zijn vrouw stoft om de paarden heen.', {
     'Zijn vrouw?': 'vrouw', 'Dus je gaat terug.': 'eindterug' }],
    praten: ['neutraal', 'In het Engels, zo goed en zo kwaad. Over zijn knie. Over mijn vader.',
      'Hij zei: jouw vader speelt met jou mee, ik zie het aan je loper.', {
     'Dat moet je geraakt hebben.': 'loper', 'En de knie?': 'knie' }],
    vrouw: ['blij',
      'Ja! Ze stond nooit op de kaarten. Ik vroeg: waarom heb je dat niet geschreven? Hij zei: jij vroeg alleen naar mijn zetten.', {
     'Daar had hij gelijk in.': 'eindvraag', 'En wat vond zij van jou?': 'eindwol' }],
    loper: ['verdrietig',
      'Ik moest naar buiten. En hij kwam me achterna met een jas. Niet de mijne. Hij hing hem om me heen en ging weer naar binnen.', {
     'Zo doe je dat dus.': 'eindjas', 'Heb je hem bedankt?': 'eindzet' }],
    knie: ['neutraal',
      'Die is gemaakt. Hij loopt weer als een jonge eland. Zijn woorden. Ik heb geen eland gezien, dus ik kon het niet nakijken.', {
     'Ga je er nog een keer heen?': 'eindterug', 'Mis je de kaarten niet?': 'eindzet' }],
    eindterug: ['blij', 'In mei. Met meer wol. Hij wil een trui voor me maken, en die past niet op een kaart.',
      { weerzien:
        'De trui is er. Er staat een loper op. Hij heeft er drie maanden over gedaan en één mouw is langer. Ik doe hem niet meer uit.' }],
    eindvraag: ['neutraal',
      'Al die jaren. En ik had het nooit gevraagd. Sindsdien vraag ik het aan iedereen. Heb jij iemand die nooit op de kaart staat?',
      { weerzien: 'Ik stuur mijn kaarten nu aan hen allebei. Zij schrijft terug. Ze schaakt beter dan hij, blijkt nu.' }],
    eindwol: ['blij', 'Te dun, zei ze. Ze heeft me een bord pap gegeven waar ik nu nog op teer.',
      { weerzien: 'Ik ben drie kilo aangekomen in vier dagen. De dokter vroeg wat er was gebeurd. Ik zei: Finland.' }],
    eindjas: ['neutraal', 'Zo doe je dat. Zonder handleiding. Ik hoop dat ik het ook een keer kan, bij iemand.',
      { weerzien: 'Er stond laatst een jongen te rillen bij de bushalte. Ik heb mijn jas gegeven. Ik heb nu geen jas. Maar goed.' }],
    eindzet: ['blij',
      'Op een kaart. Er stond geen zet op, alleen: dank je. In het Nederlands. Ik zag hem gewoon zitten, met dat woordenboek.',
      { weerzien: 'Hij schreef terug. Eén woord: sokken? Ik heb hem een foto van mijn voeten gestuurd. Die hangt nu bij hen in de gang.' }],
    rendier: ['blij',
      'Rendieren, dacht ik! Maar hij zei: nee, dat is mijn buurman met een ladder. En als je goed kijkt, zit daar inderdaad zijn pet.', {
     'Hij breit zijn buren?': 'buren', 'Een buurman met een gewei.': 'buren2' }],
    buren: ['blij',
      'De hele straat! Er wonen vier mensen in de straat. Dus hij heeft precies genoeg sokken gebreid en nu begint hij aan de honden.', {
     'Waar hadden jullie het over?': 'praten', 'Hebben jullie ook geschaakt?': 'schaken' }],
    buren2: ['neutraal',
      'Ze hebben er samen over vergaderd, die twee. Aan de keukentafel, met een vergrootglas. Het blijft een ladder. Dat staat nu vast.', {
     'Waar praatte jij met hem over?': 'praten', 'En was er nog tijd om te schaken?': 'schaken' }],
  }),

  gesprek('vouwfiets-garage', { over: 'dagelijks', titel: 'Zaterdagen in de garage met zijn zoon', als: { na: 'vouwfiets/eindleer' } }, {
    begin: ['neutraal', 'Dertien komma twee. Niet ik. Hij.', { 'Je zoon?': 'zoon', 'Baal je?': 'baal' }],
    baal: ['boos', 'Natuurlijk baal ik. Ik heb hem alles geleerd. Behalve hoe je langzamer bent dan je vader.', {
     'Je bent ook trots.': 'zoon', 'Doen jullie het nog elke zaterdag?': 'zaterdag' }],
    zoon: ['neutraal',
      'Hm. Er zit iets in die jongen. Hij kijkt niet meer naar de klem. Hij kijkt naar mij, en dan is het ding ineens dicht.', {
     'Dat zijn de zaterdagen.': 'zaterdag', 'Praten jullie ook?': 'praat' }],
    zaterdag: ['neutraal',
      'Elke week, om tien uur. Hij is er altijd om vijf voor. Zijn moeder zegt dat hij voor niemand anders op tijd komt.', {
     'Wat doen jullie na het klokken?': 'daarna', 'Dat zegt genoeg.': 'praat' }],
    praat: ['neutraal',
      'Over de ketting. En vorige week, met zijn rug naar me toe, zei hij: ik ga samenwonen, pa. En ik zei: geef de olie eens.', {
     'Dat was alles?': 'olie', 'Au.': 'au' }],
    daarna: ['blij', "Tosti's. Op het deksel van de werkbank, met het strijkijzer van mijn vrouw. Ze weet het niet. Ze ruikt het wel.", {
     'Laat je nooit pakken.': 'eindtosti', 'Is er nog iets gebeurd?': 'praat' }],
    olie: ['verdrietig', 'Hij gaf de olie. En ik stond daar en ik dacht: zeg iets, man. Maar mijn mond zat dicht als een zadelklem.', {
     'Je kunt het nog zeggen.': 'zeggen', 'Hij weet het heus.': 'weet' }],
    zeggen: ['neutraal', 'Wat dan? Gefeliciteerd? Dat zeg je tegen iemand met een diploma.', {
     'Vraag of er plek is voor twee fietsen.': 'eindplek', 'Zeg dat je hem gaat missen.': 'eindmis' }],
    weet: ['neutraal', 'Dat zei ik ook altijd over mijn vader. Hij weet het heus. Hij is dood, en ik weet nog steeds niet of hij het wist.',
      { 'Zeg het dan zaterdag.': 'eindmis', 'Geef hem iets van je vader.': 'eindvader' }],
    eindtosti: ['blij', 'We hebben een ventilator en een smoes. De smoes is van hem. Hij is beter in smoezen dan ik.',
      { weerzien: 'Ze heeft ons betrapt. Ze stond in de deur met haar armen over elkaar. En toen vroeg ze: is er nog ham?' }],
    eindplek: ['neutraal', 'Hm. Dat is geen gek zinnetje. Dat kan ik zeggen zonder dat mijn stem raar doet.',
      { weerzien: 'Er is plek voor twee fietsen. Hij had al een haak voor de mijne opgehangen. Vóórdat ik het vroeg.' }],
    eindmis: ['neutraal', 'Pff. Hardop? … Goed. Zaterdag. Als hij met zijn rug naar me toe staat. Zo doen wij dat.',
      { weerzien: 'Ik heb het gezegd. Hij zei: ik kom toch elke zaterdag, pa. En toen gaf ík de olie.' }],
    eindvader: ['neutraal', 'Zijn schroevendraaier. Met dat houten handvat. Ja. Die hoort in een keukenla bij jonge mensen.',
      { weerzien: 'Hij heeft er een plank mee opgehangen. Scheef. Hij stuurde een foto. Ik heb gezegd: mooi. En dat was hij ook.' }],
    au: ['verdrietig', 'Ja. Au. Dat zei hij trouwens nooit, au.',
      'Hij heeft een keer een duim tussen de klem gehad en geen kik gegeven. Dat heeft hij van mij.', {
     'Dat is niet iets om door te geven.': 'kik', 'En wat gebeurde er toen, met die olie?': 'olie' }],
    kik: ['neutraal', 'Nee. Dat zei zijn moeder toen ook, met een pleister in haar hand.',
      'Die plakte ze op zijn duim en daarna plakte ze er een op mijn mond.', {
     'Haal die pleister er nu maar af.': 'zeggen', 'Hij weet het vast wel.': 'weet' }],
  }),
];
