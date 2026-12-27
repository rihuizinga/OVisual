import { gesprek } from '@/lib/gesprek/schrijf';

/** Gemeente: de grote dingen. Verhuizen, trouwen, een baby. Niemand hoeft een naam of adres te noemen. */
export default [
  gesprek('gemeente-verhuizen',
    { over: 'dagelijks', rol: 'gemeente', titel: 'Een verhuizing doorgeven', als: { plek: ['hal'], bij: 'gemeentebalie' } }, {
    begin: ['blij/kijken', 'Er zit plakband op je mouw. Dus of je hebt iets ingepakt, of je gaat verhuizen.', {
     'We gaan verhuizen!': 'verhuizen', 'O, dat plakband zit er al een week.': 'plakband', 'Ik vind het vooral veel.': 'veel' }],
    verhuizen: ['blij', 'Spannend! Groter, kleiner, of gewoon ergens anders? Meer hoef je me niet te vertellen.', {
     'Kleiner, met een balkon.': 'balkon', 'Voor het eerst samen.': 'samen', 'Hoe geef ik het door?': 'doorgeven' }],
    plakband: ['neutraal', 'Laat maar zitten. Je hebt het nog nodig. Aan het eind is er altijd één doos te veel en één rol te weinig.', {
     'Heb je nog meer tips?': 'tips', 'Moet ik hier iets invullen?': 'doorgeven' }],
    veel: ['neutraal', 'Dat is het ook. Je doet je hele leven in dozen, en dan moet je nog bedenken waar de dweil is.', {
     'De dweil is al weg.': 'tips', 'En het afscheid valt tegen.': 'afscheid' }],
    balkon: ['blij', 'Dan ben je gered. Alles wat niet meer past, zet je op het balkon, en dat noem je tuinieren.', {
     'Ik wil er tomaten.': 'eindtomaat', 'Afscheid nemen van de tuin is wel gek.': 'afscheid' }],
    samen: ['blij', 'O, leuk! Dan heb je straks twee blikopeners en geen enkele schaar. Dat is bij iedereen zo.', {
     'We hebben nu al drie wokpannen.': 'wok', 'Hoe geven we het door?': 'doorgeven' }],
    doorgeven: ['neutraal',
      'Bij de gemeente waar je naartoe gaat. Hoe en wanneer, lees je op hun site. Hier bij ons in het spel zwaai ik je uit.', {
     'Dat is ook een dienst.': 'eindzwaai', 'En wat vergeet iedereen?': 'tips' }],
    tips: ['neutraal', 'Eén doos met "eerst open". Lakens, koffie, toiletpapier, een schroevendraaier. De rest kan wachten.', {
     'En de lader van mijn telefoon.': ['eindeerst', 'Ja! Schrijf op. Boven de koffie.'],
      'Bij ons staat overal "eerst open" op.': ['eindeerst', 'Dan heb je dus gewoon een huis vol dozen.'] }],
    afscheid: ['neutraal',
      'Loop aan het eind alle kamers nog even door. Leeg. Het galmt, en dan is het ineens geen huis meer, maar een doos.', {
     'Dat ga ik doen.': 'eindgalm', 'Nu moet ik slikken.': ['eindgalm', 'Dat mag hier. Neem de tijd.'] }],
    wok: ['verbaasd', 'Drie! Dan moet er iemand een gesprek aangaan. En niemand wil zijn eigen wok opgeven.', {
     'De mijne is de beste.': ['eindwok', 'Dat zegt de ander vast ook.'],
      'We hangen ze aan de muur.': ['eindwok', 'O, dat is slim. Dan heet het kunst.'] }],
    eindtomaat: ['blij', 'Zon, water en elke dag even tegen ze praten. Gewoon over het weer. Ze zijn niet kieskeurig.',
      { weerzien: 'Hoe staan de tomaten erbij? Praat je nog met ze?' }],
    eindzwaai: ['blij/zwaaien', 'Dag! Dag! Goed op de spiegel passen! Zo. Dat was hem, officieel.',
      { weerzien: 'Je bent er nog! Of ben je weer terug? Ik had je zo mooi uitgezwaaid.' }],
    eindeerst: ['blij', 'Zo gaat het. En dan slaap je de eerste nacht toch onder een gordijn. Dat wordt later het beste verhaal.',
      { weerzien: 'Alles uitgepakt? Nee, natuurlijk niet. Die laatste doos hoort bij het huis.' }],
    eindgalm: ['neutraal', 'Zing even iets in de lege kamer. Klinkt nergens zo mooi. En dan doe je de deur dicht.',
      { weerzien: 'Heb je nog gezongen, in je oude huis? Goed zo. Welk lied?' }],
    eindwok: ['blij', 'Als jullie dit overleven, overleven jullie alles. Kom me over een jaar vertellen welke er nog is.',
      { weerzien: 'Hoeveel wokpannen zijn er nog? Eén? En wonen jullie nog samen? Gelukkig.' }],
  }),

  gesprek('gemeente-trouwen',
    { over: 'dagelijks', rol: 'gemeente', titel: 'Wij willen trouwen', als: { plek: ['hal'], bij: 'gemeentebalie' } }, {
    begin: ['blij', 'Trouwen! Dat hoor ik liever dan parkeren. Wie heeft wie gevraagd?', {
     'Ik, op een perron.': 'perron', 'We vroegen het tegelijk.': 'tegelijk', 'Nog niemand. Ik wil eerst weten hoe het moet.': 'geheim' }],
    perron: ['blij', 'Op een perron! En reed er net een trein langs? Zeg dat er een trein langsreed.', {
     'Ja. Er kwam geen woord over.': 'watte', 'Nee, het was juist heel stil.': 'stil' }],
    tegelijk: ['verbaasd', 'Kan dat? Dan heeft er ook niemand ja gezegd. Jullie hebben allebei alleen een vraag gesteld.', {
     'O jee. Daar heb je gelijk in.': 'ja', 'We zeiden allebei: "Wat zeg jij nou?"': ['ja', 'Dat is romantischer dan je denkt.'] }],
    geheim: ['blij', 'Dan heb ik je niet gezien en jij mij niet. Heb je al een plan, of alleen klamme handen?', {
     'Klamme handen.': 'klam', 'Een plan met een taart.': 'taart' }],
    watte: ['blij', 'En toen moest je het nog een keer doen. Harder. Met het hele perron erbij.', {
     'Iemand begon te klappen.': 'eindklap', 'En hoe regelen we het nu?': 'regelen' }],
    stil: ['neutraal', 'Nog mooier. Dan hoor je iemand denken. Duurde het lang?', {
     'Eeuwen.': 'eindeeuw', 'Ik was nog niet uitgepraat.': ['eindeeuw', 'En toch door blijven praten. Dapper.'] }],
    ja: ['blij', 'Doe het voor de zekerheid nog eens. Om de beurt. En dan komt dat van het regelen vanzelf.', {
     'Hoe gaat dat, dat regelen?': 'regelen', 'Vanavond, bij de afwas.': 'eindafwas' }],
    klam: ['neutraal', 'Prima teken. Wie droge handen heeft, vraagt of je de vuilnis buiten wilt zetten.', {
     'En als ik de woorden vergeet?': 'woorden', 'Dan ben ik er klaar voor.': 'eindmoed' }],
    taart: ['neutraal', 'Mag ik iets zeggen? Stop de ring er niet ín. Ik heb hier iemand gehad met een ring en een gebroken kies.', {
     'Dat was precies mijn plan.': 'woorden', 'Getrouwd en al?': 'eindkies' }],
    regelen: ['neutraal',
      'Eerst een datum prikken, dan de papieren. Welke papieren, dat leest iedereen na bij de echte gemeente. Samen, op de bank.', {
     'En dan een zaal.': 'eindzaal', 'Is er ook iets kleins?': 'eindklein' }],
    woorden: ['blij', 'Je hebt er maar een paar nodig. "Wil jij" is al genoeg. De rest ziet diegene wel aan je.', {
     'Dat stelt me gerust.': 'eindmoed', 'Ik ga stotteren.': ['eindmoed', 'Des te beter. Dan duurt het lekker lang.'] }],
    eindklap: ['blij', 'Er is altijd één iemand die begint. Die moet je eigenlijk ook uitnodigen.',
      { weerzien: 'Weten jullie al wie er begon met klappen? Ik zou een briefje ophangen.' }],
    eindeeuw: ['blij', 'En toen? Nee, niet vertellen. Je zit hier, dus ik weet het al.',
      { weerzien: 'Nog steeds ja? Mooi. Ik vraag het even, dat hoort bij mijn vak.' }],
    eindafwas: ['blij', 'Mooier kan niet. Schuim tot aan je ellebogen, dan loopt er in elk geval niemand weg.',
      { weerzien: 'En, wie zei er ja bij de afwas? En wie heeft hem afgemaakt?' }],
    eindkies: ['blij', 'Ja hoor. Met een dikke wang op alle foto’s. Ze zeggen dat ze het zo weer zouden doen, maar dan met een vla.',
      { weerzien: 'Geen ring in het eten, hè? Beloofd? Ook niet in een kroket.' }],
    eindzaal: ['neutraal',
      'En een lijst met gasten. Begin bij wie je belt als er iets leuks is. Dan is de lijst ineens heel kort en heel goed.',
      { weerzien: 'Hoe gaat het met de gastenlijst? Staat die ene oom er nog op?' }],
    eindklein: ['blij', 'Twee mensen en iemand die het opschrijft. De rest is slingers. Al ben ik wel van de slingers.',
      { weerzien: 'Is het klein gebleven? Of kwam er toch een tante met een plan?' }],
    eindmoed: ['blij', 'Ga. Nu. Nou ja, eerst handen wassen. En kom me vertellen hoe het afliep.',
      { weerzien: 'Je bent terug! Zeg niks. Ik kijk naar je gezicht. Oooh. Gefeliciteerd, of een dikke knuffel?' }],
  }),

  gesprek('gemeente-geboorte',
    { over: 'dagelijks', rol: 'gemeente', titel: 'Een baby aangeven', als: { plek: ['hal'], bij: 'gemeentebalie' } }, {
    begin: ['blij', 'Kijk eens wie er niet geslapen heeft. Gefeliciteerd! Of zit ik er nu heel erg naast?', {
     'Klopt. Gisteren geboren.': 'gisteren', 'Je zit ernaast. Ik ben gewoon moe.': 'moe',
      'Ik word tante. Of oom. In elk geval iets.': 'iets' }],
    gisteren: ['blij', 'Gisteren! En jij zit hier al rechtop. Hoe gaat het thuis?', {
     'Iedereen huilt om de beurt.': 'huilen', 'Heel stil. We kijken alleen maar.': 'kijken',
      'Wat moet ik doen om het aan te geven?': 'aangeven' }],
    moe: ['verbaasd', 'Oei. Dat is me één keer eerder overkomen. Toen kreeg ik een heel lange stilte terug.', {
     'Je mag raden waarom ik moe ben.': 'raden', 'Ik voel me er wel goed bij.': ['raden', 'Dat is het belangrijkste.'] }],
    iets: ['blij', 'Iets is het beste wat er is. Je mag knuffelen, en als het gaat ruiken, geef je hem terug.', {
     'Wat neem ik mee op bezoek?': 'bezoek', 'Ik ben nu al zenuwachtig.': ['kijken', 'Dat gaat over zodra je ernaast zit.'] }],
    huilen: ['blij', 'Mooi verdeeld. Zolang jullie niet allemaal tegelijk gaan, gaat het uitstekend.', {
     'Gisteravond gingen we tegelijk.': 'eindkoor', 'Ik moet het nog aangeven, toch?': 'aangeven' }],
    kijken: ['neutraal', 'Dat herken ik. Je zit naar zo’n heel klein oor te staren en ineens is het donker buiten.', {
     'Zo klein. En alles zit eraan.': 'eindoor', 'Hoe ging dat bij jou?': 'eigen' }],
    aangeven: ['neutraal', 'In het echt doe je dat bij de gemeente waar je kindje geboren is.',
      'Kijk daar snel op de site. Aan mij hoef je geen naam te vertellen.', {
     'Hij is wel heel mooi.': 'mooi', 'We zijn er nog niet uit.': 'eruit' }],
    raden: ['blij', 'Nee, ik raad vandaag niks meer. Ik heb één beurt per dag en die is op.', {
     'Het was een film. Van vier uur.': 'eindfilm', 'De buren hebben een trompet.': ['eindfilm', 'En ze oefenen zeker maar één liedje?'] }],
    bezoek: ['neutraal', 'Eten. Geen knuffelbeer, daar hebben ze er al negen van. Een pan soep, en dan na een half uur weer weg.', {
     'Een half uur maar?': ['eindsoep', 'Een half uur is precies genoeg.'], 'Soep kan ik.': 'eindsoep' }],
    eigen: ['blij', 'Ik liep met de wagen naar buiten en ik was zo trots. Bij de bakker zei iemand: er zit niks in. Ze lag nog thuis.', {
     'Nee!': 'eindwagen', 'Dit verhaal ga ik nodig hebben.': ['eindwagen', 'Bewaar het voor als je zelf iets doms hebt gedaan.'] }],
    mooi: ['blij', 'Hou hem nog even voor jullie zelf. Dat is het laatste geheim dat je met zijn allen hebt.', {
     'Dat vind ik een mooie gedachte.': 'eindoor', 'Oma weet het al.': 'eindoma' }],
    eruit: ['neutraal', 'Roep hem dan eens hard, van onder aan de trap. Dat ga je namelijk nog jaren doen.', {
     'O. Dan valt er eentje af.': 'eindroep', 'De buren kijken nu al.': ['eindroep', 'Laat ze. Ze mogen meestemmen.'] }],
    eindkoor: ['blij', 'Een koor! Schrijf het op. Later vertel je dat, en dan geloven ze je niet.',
      { weerzien: 'Hoe klinkt het koor thuis? Al een beetje gelijk?' }],
    eindoor: ['blij', 'Ga maar gauw terug, er moet weer gekeken worden. En slaap als het slaapt. Dat zegt iedereen, en niemand doet het.',
      { weerzien: 'Je hebt geslapen! Of je hebt een andere trui aan. Een van de twee.' }],
    eindfilm: ['neutraal', 'Dat is ook een soort bevalling. Ga vroeg naar bed vanavond. Van mij mag je nu al.',
      { weerzien: 'Uitgerust? Ik vraag alleen of je uitgerust bent. Verder vraag ik niks meer.' }],
    eindsoep: ['blij', 'Ze zullen zeggen: blijf nog even. Niet doen. En neem de pan pas volgende week weer mee, dan mag je nog eens.',
      { weerzien: 'Heb je je pan al terug? Nee? Slim. Dan moet je er nog een keer heen.' }],
    eindwagen: ['blij', 'Ze sliep. Niemand had ons gemist. Die baby is nu drieëntwintig en ze vertelt het op elk feest.',
      { weerzien: 'Heb jij alles bij je? Ook wat erin hoort? Ik vraag het uit ervaring.' }],
    eindoma: ['blij', 'Dan weet de straat het ook. Oma’s zijn sneller dan wij, en die hebben geen balie nodig.',
      { weerzien: 'Weet iedereen het nu? Via oma zeker. Ik had het hier binnen een dag al gehoord.' }],
    eindroep: ['blij', 'Eén voor binnen, één voor buiten, en dan kiezen. De buren wennen eraan. Die moeten wel.',
      { weerzien: 'En, zijn jullie eruit? Niet zeggen! Roep hem maar een keer, onder aan de trap.' }],
  }),
];
