import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen met iets wat je aan ze ziet, en die het liefst over iets anders praten. */
export default [
  gesprek('typen-op-je-telefoon', { over: 'ontmoeting', kenmerk: 'gebaren', titel: 'Praten via een schermpje' }, {
    begin: ['neutraal/telefoon', 'Ik ben doof. Ik typ, jij kijkt mee op mijn scherm. En jij praat rustig, met je gezicht naar mij. Deal?', {
     'Deal.': 'deal', 'Praat ik zo goed?': 'goed', 'Wat typ je snel.': 'snel' }],
    deal: ['blij', 'Mooi. Dan mag je nu iets doms zeggen over het weer. Dat doen horende mensen altijd eerst.', {
     'Mooi weertje, hè.': 'weer', 'Ik sla hem over.': 'over' }],
    goed: ['blij', 'Prima. Je hebt duidelijke lippen. Mijn baas heeft een snor. Drie jaar lang dacht ik dat hij Bob heette.', {
     'Hoe heet hij dan?': 'bob', 'Wat doe je voor werk?': 'werk' }],
    snel: ['blij', 'Ik ben ook sneller dan jij praat. Test maar. Zeg iets en ik heb al geantwoord voor je klaar bent.', {
     'Wat doe je voor…': 'werk', 'Ik geloof je.': 'over' }],
    weer: ['neutraal', 'Tien punten. Precies op schema. Nu zijn we klaar met het verplichte deel. Vraag maar iets wat je echt wilt weten.',
      { 'Wat voor werk doe je?': 'werk', 'Waar moet je om lachen?': 'bob' }],
    over: ['blij', 'Jij gaat het ver schoppen. Dan sla ik ook iets over: hoe het komt, en of ik muziek mis. Volgende.', {
     'Wat voor werk doe je?': 'werk', 'Waar word jij boos van?': 'boos' }],
    bob: ['blij', 'Rob. Hij heette Rob. En hij luisterde al die tijd gewoon naar Bob. Hij dacht dat het een soort compliment was.', {
     'Heb je het hem ooit gezegd?': 'eindton', 'Wat doe je daar?': 'werk' }],
    werk: ['neutraal', 'Ik maak taarten. Bruidstaarten, vijf hoog.',
      'In die keuken staat een machine zo hard te brullen dat iedereen gebaart. Ze leerden het binnen een maand.', {
     'Dus daar ben jij de baas.': 'baas', 'Is er ooit een omgevallen?': 'val' }],
    boos: ['boos', 'Laat maar, niet belangrijk. Dat zeggen ze.',
      'Dan lacht iedereen aan tafel en ik vraag waarom en dan is het: laat maar. Dat bepaal ik zelf wel.', {
     'Dat ga ik nooit meer zeggen.': 'eindlaat', 'En wat was er dan te lachen?': 'val' }],
    baas: ['blij', 'In de keuken kletsen we dwars door de zaal heen. Met deeg aan onze handen.',
      'En in de pauze gaan zij weer praten. En dan zeg ik: hé. Handen.', {
     'En doen ze dat dan?': 'eindhanden', 'Leer mij er een.': 'eindtaart' }],
    val: ['verbaasd',
      'Eén keer. Vijf lagen. Iedereen hoorde het aankomen, behalve ik. Ik zag alleen veertig gezichten tegelijk zo doen: O.', {
     'Wat heb je gedaan?': 'eindval', 'Doe dat gezicht nog eens.': 'eindgezicht' }],
    eindton: ['blij', 'Op zijn afscheid. Op de taart stond: DAG BOB. Hij moest zo huilen dat zijn snor eraf ging. Bij wijze van spreken.',
      { weerzien: 'Ha, duidelijke lippen! De nieuwe baas heeft een baard. Ik noem hem voorlopig ook maar Bob.' }],
    eindlaat: ['neutraal', 'Goed. En als je het toch zegt, heb ik een taartschep. Fijne dag. Jij mag het schermpje wel vaker lezen.',
      { weerzien: 'Jij! Hier, lees. Heb jij nog laat maar gezegd? Eerlijk. Ik zie het aan je mond.' }],
    eindhanden: ['blij',
      'Meteen. Schuldig, met hun mond vol. Je kunt namelijk prima gebaren met een volle mond. Dat vind ik ons grootste voordeel.',
      { weerzien: 'Er is een nieuwe jongen in de keuken. Hij kan al drie woorden: suiker, heet en sorry. Vooral sorry.' }],
    eindtaart: ['blij', 'Hier. Zo, en dan zo. Dat is: lekker. Nu kun je bij elke dove familie blijven eten.',
      { weerzien: 'Doe hem nog eens, dat gebaar. … Bijna. Nu zei je iets over een schep. Maar wel met goede bedoelingen.' }],
    eindval: ['neutraal',
      'Vier lagen gered, de onderste opgegeten en gezegd dat het modern was. De bruid vond hem prachtig. Horende mensen geloven alles.',
      { weerzien: 'Vandaag zeven lagen gebouwd. Hij staat nog. Ik kijk naar gezichten, en iedereen doet normaal.' }],
    eindgezicht: ['blij', 'O. … Nu jij. … Ha! Jij kan acteren. Je hebt er het gezicht voor.',
      { weerzien: 'O! … Dat is nu ons gezicht. Van jou en mij. Zo zeg ik je voortaan gedag.' }],
  }),

  gesprek('hond-aan-het-werk', { over: 'ov', kenmerk: 'geleidehond', titel: 'Een blindengeleidehond en zijn baas' }, {
    begin: ['neutraal', 'Je twijfelt. Ik hoor je schoenen. Je wilt mijn hond aaien en je weet dat het niet mag.', {
     'Betrapt.': 'betrapt', 'Hoe heet hij?': 'naam', 'Hoe hoor je dat?': 'hoor' }],
    betrapt: ['blij', 'Hij ook. Hij kijkt nu vast naar je met die ogen. Niet intrappen.',
      'Zolang dat tuig om zit, is hij aan het werk. Dan ben jij afleiding.', {
     'En als het tuig af gaat?': 'af', 'Hoe heet deze collega?': 'naam' }],
    hoor: ['neutraal', 'Je stopte, deed een halve pas, en je jas bewoog. Dat is een arm die uit wil. Mensen denken dat ze stil zijn.', {
     'Indrukwekkend.': 'naam', 'Je bent dus nooit alleen.': 'alleen' }],
    naam: ['blij', 'Pudding. Ja. Dat krijg je als een gezin hem grootbrengt. Zij mochten kiezen, en de jongste was vier.', {
     'Een gezin?': 'gezin', 'Pudding! Zit hij daarmee?': 'zit' }],
    gezin: ['neutraal', 'Als pup heeft hij een hele tijd bij gewone mensen gewoond. Die leerden hem alles.',
      'Trappen, markten, de tram. En toen moesten ze hem weggeven.', { 'Dat moet vreselijk zijn.': 'geven', 'Ken je dat gezin?': 'geven' }],
    zit: ['blij',
      'Hij niet. Ik wel. Sta je op een druk kruispunt keurig in pak: PUDDING, VOORUIT. Er is geen waardige manier om dat te roepen.', {
     'Probeer het eens zacht.': 'eindzacht', 'Vertrouw je hem blind?': 'vertrouw' }],
    af: ['blij', 'Dan is hij een idioot. Echt waar. Rent rondjes, steelt sokken, valt van de bank.',
      "En 's ochtends gaat het tuig om en dan is hij hoogleraar.", {
     'Dat ken ik van mijn werk.': 'eindprof', 'En jullie samen?': 'vertrouw' }],
    alleen: ['neutraal',
      'Eerst wel. Met een stok liepen mensen om me heen. Met hem lopen ze naar me toe. Ik ken nu mijn halve straat. Via Pudding.', {
     'Zien ze jou dan ook?': 'eindook', 'Wie heeft hem zo gemaakt?': 'gezin' }],
    vertrouw: ['neutraal', 'Ja, maar dat ging niet in één dag. De eerste week trok hij me weg bij een stoep.',
      'Ik werd kwaad. Er stond een steiger. Niemand had het gezegd.', { 'Hij wist het.': 'eindwist', 'Heb je sorry gezegd?': 'eindsorry' }],
    geven: ['verdrietig', 'Dat kleine meisje schreef hem een brief. Ik moest hem laten voorlezen.',
      'Lieve Pudding, je mag nu bij een meneer die jou harder nodig heeft dan ik.', { 'Oef.': 'brief', 'Vier jaar oud?': 'brief' }],
    brief: ['neutraal', 'Ik stuur haar elke maand een bericht. Als Pudding.',
      'Heel onbenullig: vandaag drie duiven gezien. Ze is nu negen. Ze weet het vast. Ze zegt niks.', {
     'Blijf dat doen.': 'eindduif', 'En schrijft ze terug?': 'eindschrijft' }],
    eindzacht: ['neutraal', '… pudding, vooruit. … Hij kijkt me nu aan, hè? Ik voel het. Hij schaamt zich voor me.',
      { weerzien: 'Weer die schoenen! Jij was degene met de twijfel. Pudding kwispelt, dat voel ik door de beugel heen.' }],
    eindprof: ['blij', 'Dan weet je precies hoe het zit. Goed. De professor en ik gaan verder. Pudding, vooruit. Zie je? Belachelijk.',
      { weerzien: 'De professor heeft gisteren een hele camembert gestolen. Met doos. We praten er thuis niet over.' }],
    eindook: ['neutraal', 'Dat duurt wat langer. Maar jij zei net: jou. En niet: hem. Dus het kan snel gaan.',
      { weerzien: 'Ha, jij bent het. Jij praatte tegen mij en niet tegen de hond. Zulke stemmen onthoud ik.' }],
    eindwist: ['neutraal',
      'Hij wist het. En hij wilde er geen discussie over. Sindsdien ben ik degene die twijfelt en hij degene die gelijk heeft.',
      { weerzien:
        'Hij heeft me laatst om een plas geleid. Keurig. En ik dacht: het is droog, waarom doe je dat? Mijn vrouw had natte voeten.' }],
    eindsorry: ['blij', 'Met een heel stuk leverworst. En ik heb het nog gemeend ook. Hij nam het aan zoals een heer dat doet.',
      { weerzien: 'Pudding heeft zijn eerste grijze haren. Mijn zus zei het. Ik voelde er niks van. Grijs aait precies hetzelfde.' }],
    eindduif: ['neutraal', 'Vandaag wordt het: iemand ontmoet die mij niet heeft geaaid. Heel knap. Dat ben jij.',
      { weerzien: 'Je hebt in een bericht gestaan! Aan het meisje. Ze wilde weten of je aardige schoenen had. Ik zei: ja.' }],
    eindschrijft: ['blij',
      'Altijd dezelfde dag nog. Ze ondertekent met een pootje. En vorige maand vroeg ze ineens: en hoe gaat het met de meneer?',
      { weerzien:
        'Ze is langs geweest, met haar ouders. Pudding mocht zijn tuig af. Er is een lamp gesneuveld. Beste middag van het jaar.' }],
  }),

  gesprek('keuken-op-hoogte',
    { over: 'dagelijks', kenmerk: 'rolstoel', titel: 'Een eigen huis met een lage keuken', als: { heeft: 'tas' } }, {
    begin: ['blij', 'Raad eens wat hierin zit. In deze tas. Als je het goed raadt, mag je het dragen.', {
     'Boeken.': 'zwaar', 'Een kat.': 'kat', 'Bakstenen.': 'zwaar' }],
    kat: ['blij', 'Bijna! Nee, helemaal niet. Maar ik wil er wel een. Ik wóón daar nu namelijk. Zelf. Ik mag een kat als ik een kat wil.', {
     'Je bent net verhuisd?': 'huis', 'Wat zit er nou in?': 'zwaar' }],
    zwaar: ['blij',
      'Een gietijzeren pan. Vier kilo. Ik ben net verhuisd en ik heb nu een keuken waar ik bij kan. Bij alles! Zelfs bij de afzuigkap!', {
     'Dat is een mijlpaal.': 'huis', 'Wat ga je koken?': 'koken' }],
    huis: ['neutraal',
      'Mijn eerste eigen huis. Achtendertig vierkante meter. Ik heb er de hele avond rondgereden met het licht aan. Kamer. Gang. Kamer.', {
     'En, wat deed je als eerste?': 'koken', 'Mis je iets van thuis?': 'thuis' }],
    koken: ['verdrietig', 'Dat is het probleem. Ik kan het niet.',
      'Jarenlang zei ik: ik zou graag koken, maar ja, het aanrecht. En nu hangt het aanrecht goed.', {
     'En nu heb je geen smoes meer.': 'smoes', 'Wat ging er mis?': 'mis' }],
    thuis: ['neutraal', 'Mijn moeder die roept of ik een trui aan heb. Nu roept ze dat via een luidspreker.',
      'Mijn broer heeft hem opgehangen. Ik kan niet bij het knopje.', { 'Dat is opzet.': 'eindknop', 'Kan zij je leren koken?': 'koken' }],
    smoes: ['blij', 'Precies! Ik ben ontmaskerd door een keukenkastje.',
      'De installateur zei trots: zo mevrouw, nu kunt u alles zelf. Ik keek alsof hij een vonnis voorlas.', {
     'Begin met een ei.': 'eindei', 'Wat wilde je maken?': 'mis' }],
    mis: ['blij', 'Risotto. Voor zes vrienden. Je moet roeren, zeiden ze. Ze zeiden niet hoe lang.',
      'Na een halfuur kon ik de lepel loslaten en hij bleef staan.', { 'Wat aten jullie toen?': 'eindpizza', 'Dus nu deze pan.': 'pan' }],
    pan: ['neutraal', 'Van mijn oma geweest. Zij kookte alles hierin, bonen, appels, een keer een schoen, voor een grap.',
      'Ze zei: deze pan kan het al, jij hoeft hem alleen warm te maken.', {
     'Daar kun je op vertrouwen.': 'eindoma', 'Een schoen?': 'eindschoen' }],
    eindknop: ['blij',
      'Hij noemt het liefde. Ik noem het een plek voor mijn grijpstok. Vanavond gaat hij uit. Het knopje, niet mijn broer.',
      { weerzien: 'De luidspreker is uit! En na drie dagen belde ik mijn moeder. Of ik een trui aan moest.' }],
    eindei: ['neutraal', 'Eén ei. Ja. Niet meteen zes man. Alleen ik, een ei, en een pan van vier kilo. Dat moet lukken.',
      { weerzien: 'Het ei is gelukt! Eentje. Van de twaalf. Maar ik heb hem een foto gegund.' }],
    eindpizza: ['blij',
      'Pizza. Op de grond, om de risotto heen. We hebben hem een naam gegeven. Hij staat nu op het balkon, hij is waterdicht.',
      { weerzien: 'Er zit een merel in de risotto te broeden. Ik zweer het. Alles komt goed.' }],
    eindoma: ['neutraal',
      'Dat dacht ik ook. En als het misgaat, dan geef ik de pan de schuld. Zij kan niks terugzeggen. Alleen heel zwaar zijn.',
      { weerzien: 'Kom eten. Nee, echt. Ik kan nu drie dingen. Alle drie zijn stamppot.' }],
    eindschoen: ['blij', 'Van mijn opa. Hij kwam altijd te laat aan tafel.',
      'Eén keer lag die schoen op zijn bord, met peterselie. Hij was nooit meer te laat.',
      { weerzien: 'Mijn broer was te laat voor het eten. Ik heb zijn schoen gebakken. Ik ben nu officieel de kleindochter van.' }],
  }),

  gesprek('english-only', { over: 'bestemmingen', kenmerk: 'toerist', titel: 'Een Engelse bezoeker zoekt een brug' }, {
    begin: ['verbaasd', "Hello, sorry, do you speak English? I think I am in love with a bridge and I can't find it back.", {
     'Yes. What bridge?': 'bridge', 'In love?': 'love',
      'A little bit.': ['bridge', 'A little bit is perfect. I speak English a little bit too fast anyway.'] }],
    bridge: ['blij', 'Small. White. It goes over water. I know, I know. You are going to tell me there are two of those.', {
     'There are more than two.': 'more', 'What happened on it?': 'love' }],
    love: ['neutraal', 'Well. I stopped to eat a cheese sandwich.',
      'The light came through, a lady cycled past singing, and I thought: oh. I could live here.', {
     'Because of a sandwich?': 'sandwich', 'And then?': 'lost' }],
    more: ['blij', "That's what the man at my hotel said! He laughed for a whole minute. Then he drew me a map with forty crosses.", {
     'And you walked all of them?': 'lost', 'What was so special?': 'love' }],
    sandwich: ['blij', "Don't laugh. At home I eat lunch in a car.",
      'Here somebody put a bench next to the water, just like that, for nobody in particular.', {
     'The bench was for you.': 'bench', 'What do you do at home?': 'home' }],
    lost: ['neutraal', 'I walked for three days. I found eleven bridges, two cats, and a man who repairs clocks. Not my bridge.', {
     'Tell me about the clock man.': 'clock', "Maybe it doesn't matter.": 'bench' }],
    home: ['neutraal', 'I answer phones for an insurance company. People call me on the worst day of their year.',
      'So I came here to hear nothing. And you have so much of it!', {
     'Of nothing? We do.': 'nothing', 'Then stay on that bench.': 'bench' }],
    clock: ['blij', 'He asked what time it was in my town, and then he set one clock to it.',
      'Just one, in the corner. He said: now you can visit yourself.', { 'That is beautiful.': 'endclock', 'And the bridge?': 'bench' }],
    bench: ['neutraal', 'You think I should stop looking? Maybe. Maybe the bridge was only the place where I finally sat down.', {
     'Sit down on another one.': 'endsit', 'No! Keep looking!': 'endlook' }],
    nothing: ['blij', "It's your best product. You should put it in a tin. With a little windmill on it.", {
     'We would sell out.': 'endtin', 'Take some home.': 'endhome' }],
    endclock: ['neutraal', 'I know. I had to pretend I was looking at a cuckoo. Thank you for listening. You have a good face for it.',
      { weerzien: 'Hello again! I called the clock man. My time is still there, in the corner. He says it runs a bit behind. So do I.' }],
    endsit: ['blij', 'With another cheese sandwich. As an experiment. Okay. How do you say thank you? Dank oe wel?',
      { weerzien: 'Dank u wel! You hear that? I practised. Bridge number twelve was also good. Different light. Better cheese.' }],
    endlook: ['blij', 'Yes! See, that is what my sister said. Well, my sister said I was mad, but with the same energy.',
      { weerzien: 'I FOUND IT! It was behind my hotel. BEHIND MY HOTEL. The man laughed for two minutes this time.' }],
    endtin: ['blij', "Do not open near children. Ha! Goodbye, bridge person. If you see her, tell her I'm coming.",
      { weerzien: 'You! I told my colleagues about the tin of nothing. We put an empty one on my desk. People hold it, between calls.' }],
    endhome: ['neutraal', 'I will try. Five minutes a day, no radio, sandwich outside the car. That is my souvenir.',
      { weerzien:
        "I'm back! And I kept my promise. Lunch outside, every day. Somebody from accounting joined me. We say nothing. It's lovely." }],
  }),
];
