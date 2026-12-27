import { gesprek } from '@/lib/gesprek/schrijf';

/** Muzikanten op straat in Delft. Twee gesprekken passen bij elk instrument en twee alleen bij een gitaar. */
export default [
  gesprek('muzikant-juist-deze-hoek',
    { over: 'muziek', titel: 'Waarom een muzikant hier staat', rol: 'muzikant', als: { plek: ['stad'] } }, {
    begin: ['blij', 'Goed dat je even stopt.',
      'Hier komt iedereen langs. Mensen met een trein lopen snel, en mensen zonder trein lopen mooi.', {
     'Hoe loop ik?': 'loop', 'Waarom juist hier?': 'hier', 'Speel je altijd zelf bedachte muziek?': 'zelf' }],
    loop: ['verbaasd', 'Jij? Jij liep in driekwart. Eén, twee, drie. Ik ben meteen een beetje met je mee gaan spelen.', {
     'Dat heb ik gemerkt!': 'mee', 'Ik heb een steentje in mijn schoen.': 'steen' }],
    hier: ['neutraal', 'De muren geven het geluid terug. Aan de overkant is het gewoon weg. Dan speel je voor een gat.', {
     'Dan speelt de muur mee.': 'muur', 'En de mensen?': 'mee' }],
    zelf: ['blij', 'Van mezelf, of zo oud dat niemand meer weet van wie. Die laatste zijn het fijnst. Er komt nooit iemand klagen.', {
     'Waar gaan jouw stukken over?': 'stukken', 'Speel er eens een voor de kat.': 'kat' }],
    mee: ['blij', 'Iedereen doet mee. Ze weten het alleen niet. Een koffer op wielen is een prima trommel, en een hak op steen ook.', {
     'En een huilend kind?': 'kind', 'Dan ben ik je bassist.': 'eindbas' }],
    steen: ['blij', 'Haal hem er dan pas uit als het liedje af is. Alsjeblieft. Ik zit er net lekker in.', {
     'Goed, nog één rondje.': 'eindbas', 'Au.': 'eindsteen' }],
    muur: ['blij', 'Beter dan mijn vorige band. Hij is op tijd, hij is altijd nuchter, en hij speelt nooit een solo.', {
     'Dat klinkt als een goede muur.': ['eindmuur', 'De beste.'], 'Wat ging er mis met die band?': 'eindmuur' }],
    stukken: ['neutraal', 'Eén gaat over een sok. Eén over de zee. Maar de mensen klappen altijd voor de sok, dus wat weet ik ervan.', {
     'Een droevige sok?': ['eindsok', 'Hij is zijn andere kwijt. Meer zeg ik niet.'], 'Ik wil de zee horen.': 'eindsok' }],
    kat: ['blij', 'Die van hier? Die zat er laatst bij. Ze bleef het hele stuk. En bij de laatste noot gaapte ze.', {
     'Dat is haar applaus.': 'eindkat', 'Een harde recensie.': ['eindkat', 'Kort, maar duidelijk.'] }],
    kind: ['neutraal', 'Dat zingt meestal in de goede toon. Vraag niet hoe. Ik pas me gewoon aan, dat is minder werk.', {
     'Zo klinkt het als een duo.': 'eindkind', 'En de ouders?': ['eindkind', 'Die geven extra. Uit schaamte. Hoeft niet, hoor.'] }],
    eindbas: ['blij', 'Aangenomen! Je komt elke dag langs, je loopt recht en je krijgt niks. Zo is het in de muziek.',
      { weerzien: 'Mijn bassist! Je was te laat, maar je loopt goed vandaag. Driekwart, weer.' }],
    eindsteen: ['blij', 'Mooi geschreeuwd. Dat hou ik erin, op het eind. Dank je wel, en sterkte met die voet.',
      { weerzien: 'Zonder steentje loop je vlakker. Ik zeg niet dat je er een nieuw in moet doen. Maar ik denk het wel.' }],
    eindmuur: ['blij', 'Ze gingen trouwen. Met elkaar. Dat was de drummer en alles wat ik had. Nou, de muur en ik, wij redden ons.',
      { weerzien: 'De muur en ik hebben iets nieuws. Hij doet het tweede couplet. Luister maar goed.' }],
    eindsok: ['blij', 'Dan speel ik ze achter elkaar. Als je goed luistert, hoor je dat die sok in de zee ligt. Dat is het geheim.',
      { weerzien: 'Er vroeg iemand om het liedje van de sok! Ik ben beroemd, vanaf de enkel.' }],
    eindkind: ['blij', 'Laatst riep er een "nog eens!", precies bij het stukje waar ik me verspeelde. Dat is nu mijn beste stukje.',
      { weerzien: 'Er was vandaag een baby die floot. Of het was de wind. Ik heb in elk geval bedankt.' }],
    eindkat: ['blij', 'Sindsdien speel ik het iets korter. Je moet naar je publiek luisteren, zeker als het nagels heeft.',
      { weerzien: 'Ze is weer geweest. Eerste rij, midden. Ze heeft niet gegaapt! Ik sliep er niet van.' }],
  }),

  gesprek('muzikant-mooiste-muntje',
    { over: 'muziek', titel: 'Het mooiste muntje van allemaal', rol: 'muzikant', als: { plek: ['stad'] } }, {
    begin: ['blij', 'Even uitblazen.', 'Raad eens wat er vandaag allemaal bij mij is ingegooid. Het zijn niet alleen muntjes.', {
     'Een knoop?': 'knoop', 'Een snoepje?': 'snoep', 'Wat was het mooiste?': 'mooi' }],
    knoop: ['neutraal',
      'Ja, natuurlijk een knoop. Ik heb er nu genoeg voor een jas. Ik moet alleen nog iemand vinden die er een jas in gooit.', {
     'Ik houd de mijne aan.': 'jas', 'Zitten er mooie bij?': 'mooi' }],
    snoep: ['verbaasd', 'Drie! En één was al geproefd. Dat meisje dacht er heel lang over na, en toen gunde ze hem mij toch.', {
     'Dat is echte liefde.': 'mooi', 'Heb je hem opgegeten?': 'op' }],
    mooi: ['blij', 'Een muntje van chocola. Van een jongetje. Hij zei: "Niet uitgeven, dan smelt hij." Zo wijs ben ik zelf nooit geweest.',
      { 'Heb je hem nog?': 'heb', 'En van een groot mens?': 'groot' }],
    jas: ['blij', 'Verstandig. Vorige week deed iemand zijn sjaal af. Ik kreeg het er warmer van dan van die hele sjaal.', {
     'Heb je hem gehouden?': 'sjaal', 'Wat gooi ik er dan in?': 'luister' }],
    op: ['neutraal', 'Dat zeg ik niet. Laat ik het zo zeggen: hij is niet verspild, en hij smaakte naar aardbei.', {
     'Dapper.': ['eindsnoep', 'Dat is mijn werk.'], 'En wat zei ze?': 'eindsnoep' }],
    heb: ['blij', 'In mijn borstzak. Het wordt elke dag iets minder rond. Ik speel nu altijd een beetje in de schaduw.', {
     'Voor een muntje!': 'eindchoco', 'Straks heb je een vlek.': ['eindchoco', 'Een bruine, ja. Die mag.'] }],
    groot: ['verdrietig',
      'Een mevrouw. Ze gooide niks. Ze bleef staan, het hele stuk, en ze zei: dit speelde mijn man ook. Toen liep ze door.', {
     'En toen?': ['eindman', 'Niks. Dat was het. Het was meer dan genoeg.'], 'Speel je het nog weleens?': 'eindman' }],
    sjaal: ['blij', 'Die lag de volgende dag bij hem op de stoep, met een strikje. Hij woont hier om de hoek. Nu groeten we elkaar.', {
     'Zo maak je vrienden.': 'eindsjaal', 'En toen had je het weer koud.': ['eindsjaal', 'Dat valt mee.'] }],
    luister: ['blij', 'Je hebt er al iets in gegooid. Je bent blijven staan. Dat rinkelt niet, maar ik hoor het wel.', {
     'Dan blijf ik nog even.': ['eindman', 'Fijn. Dan speel ik iets waar ik zelf ook stil van word.'],
      'Wat zou je nu het liefst krijgen?': ['eindsjaal', 'Een kop thee. En iemand die hem vasthoudt.'] }],
    eindsnoep: ['blij', 'Ze vroeg: "Lekker?" Ik zei ja. En zij zei: "Dat weet ik, want ik had hem al." Daar kun je niet tegenop.',
      { weerzien: 'Ze was er weer. Met haar vriendinnetje. Ik heb nu een halve zak, en ze zijn allemaal nat.' }],
    eindchoco: ['blij', 'Er zijn dingen die je bewaart, en dan maar kijken wat ervan overblijft. Zo, ik ga weer. Voor jou, deze.',
      { weerzien: 'Hij is gesmolten. Er staat nu een rondje op mijn hart. Ik was dat overhemd nooit meer.' }],
    eindman: ['blij', 'Ik speel het nu elke dag om dezelfde tijd. Voor het geval dat. Dat vertel ik verder aan niemand.',
      { weerzien: 'Ze stond er weer, gisteren. Ze had een stoeltje bij zich. We zeiden niks, en het was heel gezellig.' }],
    eindsjaal: ['blij', 'Je moest eens weten hoe warm je van een zwaai kunt worden. Nou, tot horens!',
      { weerzien: 'Hij zwaaide net weer, die van de sjaal. Met een nieuwe sjaal. Een heel lelijke. Fantastisch.' }],
  }),

  gesprek('gitarist-eelt',
    { over: 'muziek', titel: 'Vingers als oude schoenen', rol: 'muzikant', als: { plek: ['stad'], heeft: 'gitaar' } }, {
    begin: ['blij', 'Voel eens aan deze vinger.', 'Gewoon doen. Dat is geen vinger meer. Dat is de zool van een schoen.', {
     'Au, wat hard!': 'hard', 'Komt dat van het spelen?': 'spelen', 'Liever niet.': 'liever' }],
    hard: ['blij', 'Hè? Vier van zulke. Ik kan er een ei mee pellen, en een hete pan mee vasthouden. Alleen breien gaat niet meer.', {
     'Doet het nog pijn?': 'pijn', 'Brei jij?': 'brei' }],
    spelen: ['blij', 'Van de snaren. Eerst krijg je blaren, dan zeg je dat je stopt, en dan is het ineens weg. Zo is het met alles.', {
     'Hoe lang duurde dat?': 'pijn', 'Wilde jij echt stoppen?': 'stop' }],
    liever: ['neutraal', 'Snap ik. Mijn moeder houdt ook alleen mijn andere hand vast. Die is nog van vroeger, zegt ze.', {
     'Lief.': 'moeder', 'Doet die niks dan?': 'rechts' }],
    pijn: ['neutraal',
      'Een week of zes. En elke keer als ik vakantie heb gehad, begin ik weer van voren af aan. Dus ik ga niet meer op vakantie.', {
     'Neem de gitaar mee.': 'eindzee', 'Zes weken blaren!': 'stop' }],
    brei: ['verbaasd', 'Ik bréíde. Eén mouw. Hij is nu voor mijn gitaar, in de winter. Hij had toch maar één arm.', {
     'Dan komt hij goed uit.': ['eindmouw', 'Dat zei mijn moeder ook.'], 'En die blijft warm?': 'eindmouw' }],
    stop: ['verdrietig', 'Ik had hem al te koop gezet. Toen kwam er een jongen kijken, en die vroeg of ik iets kon laten horen.', {
     'En toen?': 'verkoop', 'Nooit doen.': ['verkoop', 'Dat weet ik nu ook.'] }],
    moeder: ['blij', 'Ze zit elke zondag op de bank en dan zegt ze: speel dat ene nog eens. Het is altijd een ander ene.', {
     'En jij raadt welk?': ['eindene', 'Nooit. En altijd.'], 'Speel je het nu ook?': 'eindene' }],
    rechts: ['blij',
      'Die tokkelt. Dat is de hand die het applaus krijgt. En die linkse staat achter, met zijn schoenzolen, en doet het werk.', {
     'Arme linkerhand.': 'eindlinks', 'Net als bij ons thuis.': ['eindlinks', 'Aha. En welke hand ben jij?'] }],
    verkoop: ['blij', 'Ik speelde, en na één liedje zei hij: "U moet hem niet verkopen. U moet hem stemmen."', {
     'Slim jong.': 'eindstem', 'Auw.': ['eindstem', 'Dat was ook het geluid dat ik maakte, volgens hem.'] }],
    eindzee: ['blij', 'Zand in de klankkast. Ik heb het geprobeerd. Een jaar lang klonk ik naar strand. Al was dat eigenlijk best mooi.',
      { weerzien: 'Hoor je dat geritsel? Er zit nog steeds een schelpje in. Dat doet nu altijd mee.' }],
    eindmouw: ['blij', 'Warmer dan ik. Hij heeft een boord, en een knoopje. Ik sta er in de vrieskou naast, jaloers.',
      { weerzien: 'Mijn moeder heeft de tweede mouw gebreid. Nu wil hij er twee, en hij kan er maar één aan.' }],
    eindene: ['blij', 'Het maakt niet uit welk. Als ik begin, zegt ze altijd: "Ja. Die." Loop jij nog even door op de maat?',
      { weerzien: 'Zondag zei ze: "Speel eens iets wat ik niet ken." Ik heb hetzelfde gespeeld. "Mooi," zei ze.' }],
    eindlinks: ['blij', 'Vanavond krijgt hij een zalfje, de linkse. En dan zeg ik dat hij het goed heeft gedaan.',
      { weerzien: 'Mijn linkerhand vroeg naar je. Je was aardig voor hem, zei hij. Hij krijgt dat niet vaak.' }],
    eindstem: ['blij', 'Hij had gelijk. Nou, sindsdien stem ik, en ik heb nooit meer aan stoppen gedacht. Bijna nooit.',
      { weerzien: 'Die jongen stond hier laatst te luisteren. Hij stak zijn duim op. Ik was de hele dag groot.' }],
  }),

  gesprek('gitarist-koude-handen',
    { over: 'weer', titel: 'Spelen met wanten aan', rol: 'muzikant', als: { plek: ['stad'], heeft: 'gitaar', weer: ['koud'] } }, {
    begin: ['neutraal', 'Brr.', 'Niet lachen. Dit liedje hoort snel, maar mijn vingers spelen het vandaag heel deftig.', {
     'Het klinkt mooi zo.': 'mooi', 'Doe wanten aan.': 'want', 'Waarom ben je niet binnen?': 'binnen' }],
    mooi: ['blij', 'Meen je dat? Dan noem ik het de winterversie. Eigenlijk is het gewoon bevroren.', {
     'Hoe klinkt de zomerversie?': 'zomer', 'Hou hem erin.': ['zomer', "Zolang het vriest, blijft hij er vanzelf in. Maar 's zomers…"] }],
    want: ['verbaasd', 'Heb ik geprobeerd! Dan raak je zes snaren tegelijk. Het klonk als een la vol lepels. Er kwam wel iemand dansen.', {
     'Op lepels?': 'dans', 'Knip de vingers eraf.': 'knip' }],
    binnen: ['neutraal', 'Binnen luistert niemand. Daar hebben ze al muziek, uit het plafond. En die heeft nooit koude handen.', {
     'Ik luister liever naar jou.': 'thee', 'Je bent ook gewoon koppig.': 'koppig' }],
    zomer: ['blij', 'Twee keer zo snel. En met zweet. In de zomer glij ik van de snaren af, en nu kleef ik eraan vast.', {
     'Wanneer gaat het goed?': 'eindweek', 'Dan is dit beter.': 'thee' }],
    dans: ['blij',
      'Een meneer, een deftige, met een tas. Hij zette hem neer, hij deed zes passen, en hij liep door. Zonder iets te zeggen.', {
     'En jij?': 'einddans', 'Dan was het dus goed.': ['einddans', 'Heel goed. Er zat iets deftigs in die lepels.'] }],
    knip: ['neutraal', 'Van mijn wanten, bedoel je. Zeg dat er even bij, met die kou krijg ik het anders benauwd.', {
     'De wanten! De wanten!': 'eindknip', 'Het hangt ervan af.': ['eindknip', 'Laten we het op de wanten houden.'] }],
    koppig: ['blij', 'Dat zei mijn leraar ook. "Je hebt geen talent, maar je gaat ook niet weg." Dat hangt boven mijn bed.', {
     'Dat is een compliment.': ['eindleraar', 'Ja, hè? Dat heb ik pas na jaren begrepen.'], 'Weet hij dat je hier staat?': 'eindleraar' }],
    thee: ['blij', 'Dat verwarmt al. Er is hier een mevrouw op een bovenhuis, die laat bij vorst een mandje zakken. Met een thermosfles.', {
     'Aan een touw?': 'eindthee', 'Dan moet je blijven.': ['eindthee', 'Ik ben ook niet gek.'] }],
    eindweek: ['blij', 'In september. Eén week. Dan ben ik niet te houden. Zet het in je agenda.',
      { weerzien: 'Is het al september? Nee, hè. Ik voel het. Ik voel eigenlijk niks.' }],
    einddans: ['blij', 'Ik speel nu elke dag even lepels, om vijf uur. Je weet nooit.',
      { weerzien: 'Hij kwam terug! Zonder tas, dit keer. Acht passen!' }],
    eindknip: ['blij', 'Goed idee. Dan heb ik straks tien kleine mutsjes over. Voor elke vinger een, voor onderweg.',
      { weerzien: 'Kijk, handschoenen zonder toppen. En de toppen heb ik aan een merel gegeven. Hij keek raar.' }],
    eindleraar: ['blij', 'Hij gooide er vorige week iets in. Een briefje. "Nog steeds niet weg, zie ik. Goed zo."',
      { weerzien: 'Mijn oude leraar heeft gezegd dat het vooruitgaat. Na eenentwintig jaar! Ik moest gaan zitten.' }],
    eindthee: ['blij', 'Ze doet het raam open, ze roept "pas op je hoofd", en dan komt de zon naar beneden. In een fles.',
      { weerzien: 'Vandaag zat er ook een koekje in de mand. Ik heb een extra couplet gedaan. Naar boven gericht.' }],
  }),
];
