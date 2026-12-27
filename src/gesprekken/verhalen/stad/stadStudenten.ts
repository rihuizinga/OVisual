import { gesprek } from '@/lib/gesprek/schrijf';

/** Studenten in de stad: over hun kamer, hun studie en wat er misging. */
export default [
  gesprek('student-robotarm', { over: 'studie', titel: 'De robot die van tafel sprong', leeftijd: ['jong'], als: { plek: ['stad'] } }, {
    begin: ['verdrietig', 'Mijn robot is vanochtend van tafel gesprongen. Uit zichzelf.', {
     'Gesprongen?': 'spring', 'Is hij stuk?': 'stuk', 'Wat moest hij eigenlijk doen?': 'doen' }],
    spring: ['neutraal', 'Hij moest een kopje oppakken. Hij keek naar het kopje, naar de rand, en koos de rand.', {
     'Dat klinkt als een keuze.': 'keuze', 'En het kopje?': 'kopje' }],
    stuk: ['neutraal', 'Eén arm. Hij heeft er nog een, maar daar zwaait hij alleen mee.', {
     'Dan kan hij gedag zeggen.': 'eindzwaai', 'Wanneer moet hij af zijn?': 'af' }],
    doen: ['blij', 'Thee brengen. We zijn met zes mensen een halfjaar bezig om niet zelf op te hoeven staan.', {
     'Dat is veel moeite.': 'moeite', 'En toen sprong hij.': 'spring' }],
    keuze: ['blij', 'Dat zei mijn begeleider ook. "Het is geen fout, het is een karakter." Daar krijg ik geen punten voor.', {
     'Wanneer moet je hem laten zien?': 'af', 'Geef hem een naam.': 'eindnaam' }],
    kopje: ['blij', 'Dat staat er nog. Zonder een schrammetje. Het lacht ons uit, met zijn oortje.', {
     'Laat het kopje dan maar robot zijn.': 'eindkopje', 'Gemeen kopje.': ['eindkopje', 'Het heeft wel karakter.'] }],
    af: ['verbaasd', 'Morgen. Voor een zaal. Ik oefen nu een zin waarin springen de bedoeling was.', {
     'Laat eens horen?': 'eindzin', 'Zeg dat het een sportrobot is.': ['eindzin', 'O! Die is beter dan de mijne. Mag ik die hebben?'] }],
    moeite: ['blij', 'Lui zijn is topsport. Dat zeg ik altijd tegen mijn moeder. Die zet intussen thee.', {
     'Zij is sneller dan de robot.': 'eindnaam', 'Neem haar mee naar de zaal.': 'eindzin' }],
    eindzwaai: ['blij', 'Als het misgaat, zwaait hij en gaan we van het podium. Dat is nu het plan.',
      { weerzien: 'Hij heeft gezwaaid. De hele zaal zwaaide terug. We hebben een acht!' }],
    eindnaam: ['blij', 'Ze heet voortaan Ria. Naar mijn moeder. Die springt ook nergens voor.',
      { weerzien: 'Ria bracht vandaag thee! Naar het raam. Maar toch: thee!' }],
    eindkopje: ['blij', 'Misschien moeten we dat inleveren. Het heeft als enige gedaan wat er gevraagd werd.',
      { weerzien: 'Het kopje staat nu op een plank. Met een lintje.' }],
    eindzin: ['blij', '"Onze robot kent zijn grenzen, en gaat er dan overheen." Zeg eerlijk.',
      { weerzien: 'Ze klapten al na de eerste zin. Toen sprong hij weer. Toen klapten ze harder.' }],
  }),

  gesprek('student-hospiteren', { over: 'dagelijks', titel: 'Kennismaken voor een kamer', leeftijd: ['jong'], als: { plek: ['stad'] } }, {
    begin: ['neutraal', 'Ik kom net van een huis waar ze een kamer vrij hadden. Twintig mensen, tien minuten, één chipje.', {
     'En hoe ging het?': 'ging', 'Een chipje?': 'chip', 'Wat vroegen ze?': 'vroeg' }],
    ging: ['neutraal', 'Ze vroegen wat voor groente ik ben. Ik zei: ui. Er viel een stilte.', {
     'Ui is goed. Veel lagen.': 'lagen', 'Waarom ui?': 'waarom' }],
    chip: ['verbaasd', 'Er was één schaal. Iedereen keek ernaar en niemand durfde. Toen heb ik het gedaan.', {
     'Dat was moedig.': 'moed', 'En kraakte het?': 'kraak' }],
    vroeg: ['blij', 'Of ik kan koken, of ik kan slapen met muziek, en of ik kan slapen met kóken.', {
     'En kun je dat?': 'kook', 'Alles tegelijk, zeker.': ['kook', 'Zo klonk het wel.'] }],
    lagen: ['blij', 'Dat had ik moeten zeggen! Ik zei: omdat mensen soms huilen als ik er ben.', {
     'O nee.': ['eindui', 'Ja. Er werd gekucht.'], 'Dat is heel eerlijk.': 'eindui' }],
    waarom: ['neutraal', 'Het was het eerste dat ik zag. Op hun aanrecht. Naast een afwas uit een andere tijd.', {
     'Was die erg?': 'afwas', 'Dan had je ook vork kunnen zeggen.': ['afwas', 'Die lag onder de afwas.'] }],
    moed: ['blij', 'Dat dacht ik ook, tot iemand zei: dat was de test. Ik weet nog steeds niet of ik geslaagd ben.', {
     'Je bent geslaagd.': 'eindchip', 'Vast niet.': ['eindchip', 'Nou. Het was in elk geval paprika. Dat neemt niemand me af.'] }],
    kraak: ['blij', 'Dat hele huis hoorde het. Ik heb hem daarna in mijn wang gehouden tot het tijd was om te gaan.', {
     'Arme jij.': 'eindchip', 'Maar je durfde het wel.': 'moed' }],
    kook: ['neutraal', 'Ik kan rijst. En ik kan zeggen dat ik geen rijst had willen maken.', {
     'Dan zou ik je nemen.': 'eindrijst', 'Bied aan om af te wassen.': 'afwas' }],
    afwas: ['verbaasd', 'Er stond een pan met een briefje erop: "Niet openmaken. Leeft." Met een datum.', {
     'En daar wil je wonen?': 'eindpan', 'Welke datum?': ['eindpan', 'Van nog voor de vorige bewoner. En tóch wil ik daar wonen.'] }],
    eindui: ['blij', 'Als ze bellen, neem ik op met: hallo, met Ui. Dan maak ik er wat van.',
      { weerzien: 'Ze belden! En ze zeiden: hoi Ui. Ik krijg de kamer!' }],
    eindchip: ['blij', 'Ik hoor het vanavond. Tot die tijd eet ik niks dat lawaai maakt.',
      { weerzien: 'Ik woon er! De chip was geen test. Er was er gewoon maar één.' }],
    eindrijst: ['blij', 'Kun jij dat tegen ze zeggen? Ik geef je het adres. En een portie rijst.',
      { weerzien: 'Ik mocht komen koken. Rijst. Ze vroegen of het zo hoorde. Ik zei ja.' }],
    eindpan: ['blij', 'Heel graag. Je moet weten: het is een kamer met een raam. Voor een raam doe ik alles.',
      { weerzien: 'Ik heb hem open gemaakt, die pan. We hebben nu een extra huisgenoot.' }],
  }),

  gesprek('student-was-naar-huis',
    { over: 'dagelijks', titel: 'Met de was naar je ouders', leeftijd: ['jong'], als: { plek: ['stad'], heeft: 'tas' } }, {
    begin: ['blij', 'Zeg niks. Ja, er zit was in deze tas. Ja, ik ben volwassen. En ja, die gaat naar mijn moeder.', {
     'Ik zeg niks.': 'niks', 'Heb je zelf geen machine?': 'machine', 'Wat vindt zij ervan?': 'vindt' }],
    niks: ['neutraal', 'Je kijkt wel. Zo kijkt de buurvrouw ook altijd. Heel begripvol, met een kleine zucht.', {
     'Ik zuchtte van bewondering.': 'trots', 'Hoeveel weken is dat?': 'weken' }],
    machine: ['blij', 'Met zijn negenen één. Er hangt een lijst, en op die lijst staat al jaren dezelfde: Joost.', {
     'Wie is Joost?': 'joost', 'Wat vindt je moeder daarvan?': 'vindt' }],
    vindt: ['blij', 'Ze zegt dat het te veel is. En dan is ze heel teleurgesteld als ik niks bij me heb.', {
     'Dan doe je het voor haar.': 'trots', 'Doe je ook iets terug?': 'terug' }],
    trots: ['blij', 'Zo leg ik het voortaan uit. Ik geef haar iets te doen, en zij geeft mij lasagne.', {
     'Een eerlijke ruil.': 'eindlasagne', 'Doe je ook iets voor haar?': 'terug' }],
    weken: ['blij', 'Drie. Vier, als je de sokken meetelt. De sokken wonen onderin. Die hebben een eigen bestuur.', {
     'Dan ruik ik dat dus.': 'eindsok', 'En wat krijgt je moeder ervoor?': 'terug' }],
    joost: ['neutraal', 'Niemand weet het. Hij is hier nooit gezien. Maar op dinsdag draait er een was.', {
     'Joost bestaat dus.': 'eindjoost',
      'Je hebt dat niet uitgezocht?': ['eindjoost',
        'We zijn één keer opgebleven. Om vier uur ging de machine aan. We zijn weer naar bed gegaan.'] }],
    terug: ['neutraal', 'Ik repareer haar telefoon. Dat is meestal: hem weer aanzetten. Ze noemt me nu "de technische dienst".', {
     'Dan sta je quitte.': 'eindlasagne', 'En je vader?': ['eindsok', 'Die vraagt of ik ook sokken kan repareren.'] }],
    eindlasagne: ['blij', 'Precies. En op zondagavond ruik ik naar lavendel en gesmolten kaas. Ik klaag niet.',
      { weerzien: 'Schoon! Alles! Ze heeft zelfs mijn washandje gestreken. Wie doet dat?' }],
    eindsok: ['blij', 'Ik blijf een beetje uit de wind staan, goed? Dag! En sorry.',
      { weerzien: 'Ik ben er weer. Schoon. De sokken zijn nog in gesprek.' }],
    eindjoost: ['blij', 'Dus als je ooit een Joost ontmoet: vraag of ik dinsdag mag.',
      { weerzien: 'Er lag een briefje op de wasmachine. "Dinsdag mag. J." Ik heb er niet van geslapen.' }],
  }),

  gesprek('student-tentamen-buiten',
    { over: 'studie', titel: 'Vijf vellen vol en één vraag', leeftijd: ['jong'], als: { plek: ['stad'] } }, {
    begin: ['verbaasd', 'Het is voorbij. Ik heb vijf vellen volgeschreven en ik weet niet meer hoe ik heet.', {
     'Ging het goed?': 'goed', 'Waar ging het over?': 'over', 'Ga zitten, eet iets.': 'eet' }],
    goed: ['neutraal', 'Vraag drie. Ik zeg alleen maar: vraag drie.', { 'Was die lastig?': 'lastig', 'Ik vraag niet verder.': 'eet' }],
    over: ['blij', 'Over water dat door een buis gaat. Eén buis. Twaalf weken lang.', {
     'Is dat zo moeilijk?': 'buis', 'Gaat het er aan het eind weer uit?': ['buis', 'Dat was dus vraag drie.'] }],
    eet: ['blij', 'Ik heb een banaan in mijn jas. Al sinds de eerste bladzijde. Hij heeft alles met me meegemaakt.', {
     'Dan is hij nu bruin.': 'banaan', 'Was hij toegestaan?': ['banaan', 'Niemand heeft er iets van gezegd. Ze keken wel.'] }],
    lastig: ['neutraal', 'Ik heb er een antwoord bij bedacht, en toen een vraag die daarbij paste. Die heb ik er ook bij gezet.', {
     'Zou dat mogen?': 'eindvraag', 'Zou dat punten geven?': 'eindvraag' }],
    buis: ['blij', 'Je denkt: nee. En dan zegt iemand: en nu een bocht. En dan zit je daar, op een zaterdag.', {
     'Een bocht maakt alles erger.': 'bocht', 'Ik kijk nooit meer gewoon naar een kraan.': 'eindkraan' }],
    banaan: ['neutraal', 'Bruin, plat, en toch heel dapper. Net als ik.', {
     'Eet hem op, je hebt het verdiend.': 'eindbanaan', 'Zijn jullie samen geslaagd?': ['eindbanaan', 'Daar gaan we niet op wachten.'] }],
    bocht: ['verbaasd', 'Dank je! Eindelijk iemand die het begrijpt. Mijn oma zei: neem dan een rechte buis.', {
     'Je oma heeft gelijk.': 'eindkraan', 'Zou dat het goede antwoord zijn?': 'eindvraag' }],
    eindvraag: ['blij', 'Mijn huisgenoot denkt van wel. Die studeert geschiedenis. Ik klamp me eraan vast.',
      { weerzien: 'Een zes! Voor vraag drie stond er: "mooi gevonden". Meer niet. Een zes!' }],
    eindkraan: ['blij', 'Dat gun ik je. Al kan ik zelf niet meer douchen zonder een formule.',
      { weerzien: 'De kraan lekt thuis. Iedereen kijkt naar mij. Ik ben heel langzaam de kamer uit gelopen.' }],
    eindbanaan: ['blij', 'Kom maar, kerel. … Hij smaakt naar opluchting.',
      { weerzien: 'Voor het volgende neem ik een appel. Bananen voelen te veel.' }],
  }),

  gesprek('student-kookt-voor-negen',
    { over: 'dagelijks', titel: 'Koken voor negen huisgenoten', leeftijd: ['jong'], als: { plek: ['stad'] } }, {
    begin: ['verbaasd', 'Snel. Hoeveel pasta eten negen mensen? Ik heb één pan en een halfuur.', {
     'Heel veel.': 'veel', 'Eén pan is te weinig.': 'pan', 'Wat komt erbij?': 'saus' }],
    veel: ['neutraal', 'Vorige keer had ik "heel veel" gedaan. We hebben het vijf dagen gegeten. Ook in soep. Ook in een taart.', {
     'In een taart?': 'taart', 'En wat komt er nu bij?': 'saus' }],
    pan: ['neutraal', 'Er waren er drie. Eén is nu een plantenbak, en één is mee naar een festival en nooit teruggekomen.', {
     'Kook in rondes.': 'rondes', 'Vraag de plant om de pan.': 'plant' }],
    saus: ['blij', 'Tomaat. En alles wat op moet. Dat is deze week: een halve paprika en een blokje kaas zonder naam.', {
     'Kaas zonder naam?': 'kaas', 'En dat in één pan?': 'rondes' }],
    taart: ['blij', 'Er zaten kaarsjes op. Het was iemands verjaardag. Die heeft gehuild, en ik heb niet gevraagd waarom.', {
     'Van geluk.': 'eindtaart', 'Doe dit keer iets anders.': ['rondes', 'Iets anders. Wacht. Ik heb het.'] }],
    rondes: ['blij', 'Drie keer drie! Wie het eerst komt, eet het eerst, en doet de afwas. Dan komt er dus niemand.', {
     'Dan heb je alles zelf.': 'eindalles', 'Zeg niks over de afwas.': 'eindafwas' }],
    plant: ['neutraal', 'Dat is de basilicum. Die heeft net besloten om te leven. Dat kan ik hem niet aandoen.', {
     'Doe hem dan in de saus.': 'eindplant', 'Goed, laat hem daar.': ['rondes', 'Dan blijft het bij die ene pan.'] }],
    kaas: ['blij', 'Er zat een sticker op, maar daar heeft iemand een snor op getekend. We noemen hem meneer.', {
     'Meneer gaat in de saus.': ['eindplant', 'Dat wordt een mooi afscheid. En de basilicum erbij, als eregast.'],
      'Ruik er eerst aan.': 'eindafwas' }],
    eindtaart: ['blij', 'Dat houd ik ook vol. Hij is wel twee weken later verhuisd.',
      { weerzien: 'Ik kook vandaag rijst. Er komen geen kaarsjes op. Dat heb ik moeten beloven.' }],
    eindalles: ['blij', 'Negen porties, en ik? Dat is geen ramp. Dat is donderdag tot en met zondag.',
      { weerzien: 'Ze kwamen toch! Alle negen. Met bestek in de hand, al op de overloop.' }],
    eindafwas: ['blij', 'Goed idee. Eerst voeren, dan vertellen. Zo doet mijn moeder het ook.',
      { weerzien: 'Ze trapten er weer in. Vier borden waren al leeg toen ik "afwas" zei.' }],
    eindplant: ['blij', 'Dan wordt het tomaat met karakter. Als je iets hoort vanavond, is het applaus. Hoop ik.',
      { weerzien: 'Het was applaus. Eentje dan. Maar wel lang.' }],
  }),

  gesprek('student-spaghettibrug', { over: 'studie', titel: 'Een brug van spaghetti', leeftijd: ['jong'], als: { plek: ['stad'] } }, {
    begin: ['blij', 'Raad eens wat er nu op mijn bureau staat. Een brug. Van spaghetti.', {
     'Gekookt?': 'gekookt', 'Kun je eroverheen?': 'over', 'Moest dat?': 'moest' }],
    gekookt: ['verbaasd', 'Rauw natuurlijk! Al heeft er één groepje dat wel geprobeerd. Dat was een heel zachte brug.', {
     'Lekker, dat wel.': 'zacht', 'En die van jou?': 'over' }],
    over: ['neutraal', 'Een hamster wel. Een cavia is al een risico.', {
     'Ga je dat proberen?': ['proef', 'Eerst iets zonder vacht.'], 'Hoe weet je dat?': 'proef' }],
    moest: ['neutraal', 'Voor een vak. Je hangt er gewichten aan tot hij breekt. Het gaat dus om iets moois, en dan kapot.', {
     'Dat is wreed.': 'wreed', 'Dat is leuk!': 'proef' }],
    zacht: ['blij', 'Ze haalden hem met een vork van tafel. Ze kregen wel een punt voor de geur.', {
     'Eén punt!': 'eindgeur', 'Wat zei de docent?': 'eindgeur' }],
    proef: ['blij', 'Vannacht hing er al een pak suiker aan. Hij kraakte, en ik kraakte mee.', {
     'En toen hield hij het?': 'suiker', 'Dan ben je er dus voor opgebleven.': ['suiker', 'Ja, met een zaklamp en een dekentje.'] }],
    wreed: ['neutraal', 'Ja. Je geeft hem een naam, je plakt hem drie nachten lang, en dan zegt iemand: hang er een emmer aan.', {
     'Welke naam?': 'naam', 'Plak er stiekem ijzer in.': 'ijzer' }],
    suiker: ['blij', 'Tot half vier. Toen niesde mijn buurman. Door de muur heen. Eén sliert is geknapt.', {
     'Eén maar?': 'eindsliert', 'Die buurman moet eruit.': ['eindsliert', 'Hij is verkouden. Hij kan er ook niks aan doen.'] }],
    naam: ['blij', 'Willem. Die andere brug heet ook naar iemand, dus dat leek me passend.', {
     'Sterkte, Willem.': 'eindwillem', 'En als hij breekt?': ['eindwillem', 'Dan eten we Willem. Met tomatensaus. Dat had hij gewild.'] }],
    ijzer: ['verbaasd', 'Dat heeft iemand gedaan! Ze kwamen erachter omdat hij niet brak. Bij geen enkel gewicht. Ook niet bij de docent.',
      {
     'Die ging eraan hangen?': 'eindijzer',
      'Dat is wel een goede brug.': ['eindijzer', 'Dat vond de docent ook. Die is eraan gaan hangen.'] }],
    eindgeur: ['blij', 'Hij schreef op het blad: "al dente graag". Dat hangt nu bij ze op de wc.',
      { weerzien: 'Het zachte groepje doet nu iets met kaas. Ik zou het in de gaten houden.' }],
    eindsliert: ['blij', 'Eén sliert is nog te lijmen. Een buurman niet. Ik heb hem wel neusspray gegeven.',
      { weerzien: 'Hij hield het! Ruim over de grens. En toen niesde de docent.' }],
    eindwillem: ['blij', 'Morgen is het zover. Denk even aan hem, rond een uur of elf.',
      { weerzien: 'Willem hield langer dan iedereen dacht. Het was heel mooi. Het was ook heel hard.' }],
    eindijzer: ['blij', 'Met zijn volle gewicht, en zijn benen van de grond. Hij was zo onder de indruk dat hij het eerst niet erg vond.',
      { weerzien: 'Er is nu een regel bij: "alleen dingen die je kunt koken". Dat komt door dat ijzer.' }],
  }),

  gesprek('student-bibliotheek',
    { over: 'studie', titel: 'In slaap gevallen tussen de boeken', leeftijd: ['jong'], als: { plek: ['stad'] } }, {
    begin: ['neutraal', 'Zie je iets op mijn wang? Wees eerlijk.', {
     'Er staat een letter op.': 'letter', 'Een vouw.': 'vouw', 'Nee hoor.': 'nee' }],
    letter: ['verbaasd', 'Welke? Ik ben in slaap gevallen op mijn boek. In een zaal vol mensen.', {
     'Een K, denk ik.': 'k', 'Snurkte je?': 'snurk' }],
    vouw: ['neutraal', 'Dat is bladzijde zesenveertig. Verder ben ik niet gekomen. Dan sta ik er in elk geval in.', {
     'Er staat ook een K.': 'k', 'Was het zo saai?': 'saai' }],
    nee: ['blij', 'Je bent lief, maar je kijkt er nu al drie tellen naar.', {
     'Goed. Er staat iets.': 'letter', 'Ik keek naar je haar.': 'haar' }],
    k: ['blij', 'Dan is het de K van kansrekening. Daar heb ik er vandaag weinig van.', {
     'De kans dat je slaagt?': 'kans', 'Ik zou het laten zitten.': 'eindk' }],
    snurk: ['neutraal', 'Mijn vriendin zegt van niet. Maar ze zei het met haar jas al aan.', {
     'Dan snurkte je.': 'eindsnurk', 'Die vriendin is trouw.': ['eindsnurk', 'Dat is ze. Ze kwam ook gewoon weer terug.'] }],
    saai: ['blij', 'Nee, warm. Het is daar zo warm, en iedereen fluistert. Dat is geen studeren, dat is een slaapliedje.', {
     'Neem een stoel bij de deur.': 'einddeur', 'Dan leer je in je slaap.': 'kans' }],
    haar: ['blij', 'Wat is er met mijn haar?', {
     'Het wijst allemaal naar links.': ['einddeur', 'Dan lag ik met mijn hoofd naar de uitgang. Dat verklaart veel.'],
      'Niks. Het is creatief.': 'eindsnurk' }],
    kans: ['blij', 'Dat heb ik uitgerekend. Het klopte niet, dus nu weet ik het nog precies.', {
     'Klein, dus.': 'eindk', 'Dat is ook een antwoord.': 'eindk' }],
    eindk: ['blij', 'Ik laat hem erop. Voor het tentamen. Je mag geen boek mee, maar over een wang staat niks.',
      { weerzien: 'Ik had een zeven! De K was eraf, maar ik voelde hem nog.' }],
    eindsnurk: ['blij', 'Ik ga terug, met opgeheven hoofd. En met een kussen. Voor het hoofd.',
      { weerzien: 'Vandaag sliep er iemand anders. Ik heb een jas over hem heen gelegd. Zo hoort dat.' }],
    einddeur: ['blij', 'Goed. De deur dus. Daar komt koude lucht, en mensen die op tijd naar huis gaan.',
      { weerzien: 'Bij de deur is het wél gelukt. Bladzijde zevenenveertig! Een heel nieuwe wereld.' }],
  }),
];
