import { gesprek } from '@/lib/gesprek/schrijf';

/** De conducteur komt langs voor de kaartjes, en alles is in orde. */
export default [
  gesprek('controle-ingecheckt',
    { over: 'ov', rol: 'conducteur', titel: 'Kaartje in orde', als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole',
      ingecheckt: true } }, {
    begin: ['blij/kijken', 'Mag ik je kaartje even zien? Hou maar tegen het apparaat. Daar, waar het lampje zit.', {
     'Alsjeblieft.': 'piep', 'Ik weet zeker dat ik ingecheckt ben. Denk ik.': 'zeker', 'Hoeveel heb je er al gehad vandaag?': 'hoeveel' }],
    piep: ['blij', 'Piep! Helemaal goed. Ik vind dat nog steeds een fijn geluid.', {
     'Ik ook. Ik schrik er alleen van.': 'schrik', 'En hoe klinkt het als het fout is?': 'fout' }],
    zeker: ['blij', 'Dat "denk ik" hoor ik bij iedereen. Mensen die alles goed deden, kijken het schuldigst.', {
     'Wat zegt je apparaat?': 'piep', 'Hoe kijken de anderen dan?': 'anderen' }],
    hoeveel: ['neutraal', 'Na de eerste coupé stop ik met tellen. Ik onthoud wel de gezichten, en wie er boterhammen bij zich had.', {
     'Wat zat erop?': 'boterham', 'Hier is die van mij. Mijn kaartje, bedoel ik.': 'piep' }],
    schrik: ['neutraal', 'Dat doet iedereen. Je hart klopt even, en dan mag je weer gewoon jezelf zijn.', {
     'Precies dat.': 'eindhart', 'Schrik jij er zelf nog van?': ['fout', 'Alleen van dat andere geluid.'] }],
    fout: ['neutraal', 'Lager. Een beetje teleurgesteld. Net een tante die zegt dat ze niet boos is.', {
     'Die tante heb ik ook.': 'eindtante', 'Dan liever de vrolijke.': 'eindhart' }],
    anderen: ['blij', 'Die kijken heel geïnteresseerd naar buiten. Ook in een tunnel.', {
     'Ha! Daar ga ik op letten.': 'eindraam', 'Ik keek net ook naar buiten.': ['eindraam', 'Dat zag ik. Ik dacht: spannend.'] }],
    boterham: ['blij', 'Hagelslag. In een trein! De helft lag op de grond. Het leek wel een spoor.', {
     'Dat is ook een spoor.': 'eindhagel', 'Heb je iets gezegd?': ['eindhagel', 'Alleen "eet smakelijk".'] }],
    eindhart: ['blij', 'Goede reis verder. Je hart mag weer rustig aan doen.',
      { weerzien: 'Daar ben ik weer, met mijn piep. Niet schrikken deze keer.' }],
    eindtante: ['blij', 'Doe haar de groeten. Zeg maar dat je kaartje klopte, dan is er één ding dat goed ging.',
      { weerzien: 'Hoe is het met die tante? Nog steeds niet boos?' }],
    eindraam: ['blij', 'Kijk gerust. Jij mag. Jij bent goedgekeurd.', { weerzien: 'Je kijkt me gewoon aan! Dan zit het vast weer goed.' }],
    eindhagel: ['blij', 'We hebben het gevolgd tot de volgende coupé. Daar hield het op. Er zat een hond.',
      { weerzien: 'Geen hagelslag vandaag. De hond was er wel. Die kijkt nu bij elke stop naar de deur.' }],
  }),

  gesprek('controle-overstap',
    { over: 'reisadvies', rol: 'conducteur', titel: 'Haal ik mijn overstap?', als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole',
      ingecheckt: true } }, {
    begin: ['blij', 'Dank je, die is goed. Je had al een vraag op je lippen toen ik nog bij de deur stond.', {
     'Haal ik mijn overstap?': 'overstap', 'Ik moet straks overstappen en ik ben er slecht in.': 'slecht',
      'Was dat zo duidelijk?': 'duidelijk' }],
    overstap: ['neutraal', 'Dat beloof ik niet, want ik weet het niet. Kijk in je reisplanner, die ziet jouw andere trein ook.', {
     'En als het krap wordt?': 'krap', 'Kun jij niet even bellen dat ze wachten?': 'bellen' }],
    slecht: ['blij', 'Niemand is er goed in. De meesten lopen gewoon achter iemand aan die er zeker uitziet.', {
     'Dat doe ik ook.': 'achteraan', 'Wat is de goede manier?': 'krap' }],
    duidelijk: ['blij', 'Je hebt de reisplanner open, je jas al aan en één voet in het gangpad.', {
     'Betrapt. Haal ik het?': 'overstap', 'Ik zit graag klaar.': 'klaar' }],
    krap: ['neutraal', 'Zoek het spoor nu alvast op. En ga pas bij de deur staan als we afremmen. Eerst stil, dan pas hollen.', {
     'Mag ik hollen?': 'hollen', 'En als ik hem mis?': 'mis' }],
    bellen: ['neutraal', 'Dat gaat niet zo makkelijk. Als ik voor jou laat wachten, staat er verderop iemand anders te zuchten.', {
     'Dat snap ik. En als ik hem mis?': 'mis', 'Dan word ik vandaag de zuchter.': 'eindzucht' }],
    achteraan: ['blij', 'Ik ken er een die zo op een bedrijfsuitje belandde. Ze hebben samen gekanood.', {
     'Dat meen je niet.': ['eindkano', 'Echt waar.'], 'Was het leuk?': 'eindkano' }],
    klaar: ['blij', 'Er is een heel volk van klaarzitters. Je herkent ze aan de rits. Dicht tot de kin.', {
     'En ik heb het warm!': 'eindrits', 'En haalt het klaarzitvolk zijn overstap?': 'overstap' }],
    hollen: ['neutraal', 'Snel lopen. Hollen op een perron is slecht voor je enkels, en voor mijn hart.', {
     'Snelwandelen dan.': 'eindwandel', 'Met zo’n gekke heupbeweging?': ['eindwandel', 'Zonder werkt het niet.'] }],
    mis: ['neutraal', 'Dan zoek je de volgende op. Het voelt als het einde van de wereld, en een thee later is het over.', {
     'Welke smaak?': 'eindthee', 'Dan neem ik er een koek bij.': ['eindthee', 'Zie je, je wordt er al beter in.'] }],
    eindzucht: ['blij', 'Zucht maar. Hoe dieper, hoe beter. Ik zucht vanavond op de bank wel een keertje mee.',
      { weerzien: 'En, gezucht of gehaald, de vorige keer?' }],
    eindkano: ['blij', 'Er is nog een foto van. Midden op het water, met de aktetas op schoot. Iedereen lachen.',
      { weerzien: 'Achter wie loop je vandaag aan? Kies iemand zonder peddel.' }],
    eindrits: ['blij', 'Doe hem dan nog maar even open. Je bent niet minder snel met een open rits.',
      { weerzien: 'Rits open, zie ik! Je bent gegroeid.' }],
    eindwandel: ['blij', 'Juist met de heupen. Iedereen gaat vanzelf voor je opzij.',
      { weerzien: 'Ik zag jou snelwandelen, laatst. Prachtig. Ik heb het aan mijn collega voorgedaan.' }],
    eindthee: ['neutraal', 'Gewone. Met zo’n papieren bekertje dat te heet is om vast te houden. Dan heb je ook wat te doen.',
      { weerzien: 'Overstap gehaald, of thee gedronken? Allebei telt.' }],
  }),

  gesprek('controle-babbel',
    { over: 'werk', rol: 'conducteur', titel: 'Even kletsen bij de controle', als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole',
      ingecheckt: true } }, {
    begin: ['blij', 'In orde. En ik blijf nog even bij je staan, als je het goed vindt. Jij keek niet weg.', {
     'Gezellig.': 'gezellig', 'Kijken mensen dan weg?': 'weg', 'Moet je niet door?': 'door' }],
    gezellig: ['blij', 'Mooi. Ik loop per dag kilometers en ik kom nergens. Dat moet je eens aan iemand uitleggen.', {
     'Want de trein rijdt ook.': 'kilometers', 'Wat zeg je dan thuis?': 'thuis' }],
    weg: ['neutraal', 'Ze houden hun telefoon omhoog zonder op te kijken. Soms zeg ik goedendag tegen een hoesje.', {
     'Zegt het hoesje iets terug?': 'hoesje', 'En dat vertel je thuis?': 'thuis' }],
    door: ['neutraal', 'Straks. Als ik nu doorloop, kom ik bij iemand die een ei zit te pellen. Dat wacht ik liever af.', {
     'Verstandig.': 'ei', 'In een volle coupé?': ['ei', 'Met zout. Uit een zakje.'] }],
    kilometers: ['blij', 'Ja! Als ik naar achteren loop, ga ik dan vooruit of achteruit? Ik lig er weleens wakker van.', {
     'Allebei.': 'eindallebei', 'En als je stilstaat?': 'eindstil' }],
    thuis: ['neutraal', 'Ze vragen: nog iets gebeurd? En dan zeg ik: nee. En dan vertel ik een half uur.', {
     'Wat vertel je dan over mij?': 'overmij', 'Zo gaat dat bij ons ook.': 'eindhalf' }],
    hoesje: ['blij', 'Eén keer. Er zat een stem in die telefoon. "Dat heb ik niet verstaan," zei hij.', {
     'Beleefder dan de meesten.': 'eindhoes', 'En wat deed jij?': ['eindhoes', 'Wat denk je?'] }],
    ei: ['neutraal', 'Ik zeg er niks van. Maar ik adem dan wel een coupé lang niet.', {
     'Hoe lang hou je dat vol?': 'adem', 'Ik heb een boterham met kaas.': 'eindkaas' }],
    overmij: ['blij', 'Dat er iemand terugkeek. En dat we het over van alles hadden, midden in een rijdende trein.', {
     'Daar kan ik mee leven.': 'eindhalf', 'Maak me iets langer dan ik ben.': 'eindlang' }],
    adem: ['blij', 'Tot aan de tussendeur. Eén keer sprak iemand me aan. Toen kwam er alleen een piepje uit.', {
     'Net je apparaat.': 'eindpiepje', 'O jee.': ['eindpiepje', 'Het viel nog mee.'] }],
    eindallebei: ['neutraal', 'Allebei. Dat moet ik even laten zakken. Ik denk dat ik vannacht slaap.',
      { weerzien: 'Allebei! Ik heb geslapen als een blok. Dat komt door jou.' }],
    eindstil: ['blij', 'Dan ga ik nog steeds keihard. Zie je? Ik sta hier gewoon te werken met mijn handen in mijn zakken.',
      { weerzien: 'Kijk, ik sta weer stil. Wat gaan we hard, hè?' }],
    eindhalf: ['blij', 'Goed. Dan ga ik weer. Er moet nog wat gebeuren, anders heb ik vanavond niks te vertellen.',
      { weerzien: 'Je kwam voor in mijn verhaal, laatst. Je deed het goed.' }],
    eindhoes: ['blij', 'Ik zei het nog eens. Duidelijker. De eigenaar keek eindelijk op en werd zo rood als een sein.',
      { weerzien: 'Goedendag! Ik zeg het tegen jou, hoor. Niet tegen je telefoon.' }],
    eindkaas: ['blij', 'Dan ben jij de held van deze coupé. Eet smakelijk.',
      { weerzien: 'Weer kaas? Zo ken ik je. Ik haal gewoon adem bij jou.' }],
    eindlang: ['blij', 'Een halve kop erbij. Afgesproken. En een hoed?',
      { weerzien: 'Hé, je bent kleiner dan ik thuis verteld heb. En waar is je hoed?' }],
    eindpiepje: ['blij', 'Ze hield meteen haar kaartje omhoog. Ze dacht dat het zo hoorde.',
      { weerzien: 'Piep. Grapje. Ik heb vandaag gewoon lucht.' }],
  }),

  gesprek('controle-apparaat', {
    over: 'ov', rol: 'conducteur', titel: 'Het apparaat heeft er geen zin in',
    als: { plek: ['trein'], rijdt: true, gebeurt: 'kaartcontrole', ingecheckt: true },
  }, {
    begin: ['neutraal/kijken', 'Hou hem nog eens tegen het lampje? Het ligt niet aan jou. Hij heeft er geen zin in.', {
     'Iets hoger misschien?': 'hoger', 'Zal ik erop blazen?': 'blazen', 'Ben ik nu fout?': 'fout' }],
    hoger: ['neutraal', 'Hoger. Lager. Iets naar links. We staan er nu bij alsof we samen een schilderij ophangen.', {
     'Hangt hij recht?': 'recht', 'Misschien moet hij opnieuw opstarten.': 'opstarten' }],
    blazen: ['blij', 'Dat heeft nog nooit geholpen, en toch doet iedereen het. Ga je gang.', {
     'Fffff.': 'fff', 'Doe jij het maar.': ['fff', 'Fffff.'] }],
    fout: ['neutraal', 'Nee hoor. Als het apparaat niet wil, is dat mijn probleem en niet dat van jou.', {
     'Zet hem eens uit en aan?': 'opstarten', 'Wat doe je als hij stuk is?': 'stuk' }],
    recht: ['blij', 'Een beetje scheef nog. Ho. Ja! Zie je dat? Groen!', {
     'We zijn een goed team.': 'eindteam', 'Laten we hem zo laten hangen.': 'eindschilderij' }],
    opstarten: ['neutraal', 'Kan. Maar dan speelt hij eerst een muziekje. En dan kijkt de hele coupé naar ons.', {
     'Laat maar horen.': 'eindmuziek', 'Dan liever nog een keer proberen.': 'samen' }],
    fff: ['verbaasd', 'Nou zeg. Groen. Dat ga ik aan niemand vertellen, want dan moet ik het de hele dag doen.', {
     'Goud waard, die adem.': 'eindblaas', 'Toeval.': ['eindblaas', 'Natuurlijk.'] }],
    stuk: ['neutraal', 'Dan kijk ik met mijn ogen. Die deden het vroeger ook, en die hoeven niet aan een snoertje.', {
     'Wat kunnen ogen nog meer?': 'ogen', 'Vroeger had je een tang, toch?': 'tang' }],
    samen: ['blij', 'Goed. Samen. Een, twee… Groen! Hij had gewoon wat spanning nodig.', {
     'Net een kleuter.': 'eindkleuter', 'We zijn goed samen.': 'eindteam' }],
    ogen: ['blij', 'Zien dat iemand een zware dag heeft. Daar heeft nog niemand een lampje voor gemaakt.', {
     'Laat dat maar zo.': 'eindogen', 'En hoe zie ik eruit?': ['eindogen', 'Even kijken, hoor.'] }],
    tang: ['neutraal', 'Een knipje in elk kaartje. Aan het eind van de dag had ik confetti in mijn zakken.', {
     'Dat klinkt feestelijk.': 'eindconfetti', 'Mis je dat?': ['eindconfetti', 'De tang niet. Die confetti wel.'] }],
    eindteam: ['blij', 'Zeker. Ik kom je halen als hij weer koppig is.',
      { weerzien: 'O gelukkig, jij bent het. Hou hem eens tegen het lampje. Zie je? Bij jou wel.' }],
    eindschilderij: ['blij', 'Twee bezoekers en geen entree. Het mooiste museum van dit rijtuig.',
      { weerzien: 'Hangt hij nog recht? Even hoger. Ja. Kunst.' }],
    eindmuziek: ['blij', 'Tuduliedoe. Zie je, daar in de hoek wipt al een voet mee. En hij doet het weer.',
      { weerzien: 'Sinds die keer neurie ik het hele weekend zijn muziekje. Tuduliedoe.' }],
    eindblaas: ['neutraal', 'We houden het op toeval. Maar blijf je toevallig nog lang zitten?',
      { weerzien: 'Hij is weer koppig. Zou je even…? Niemand kijkt.' }],
    eindkleuter: ['blij', 'Precies. En aan het eind van de dag wordt hij ook hangerig.',
      { weerzien: 'Hij heeft goed geslapen. Alles groen tot nu toe. We zeggen er niks van.' }],
    eindogen: ['neutraal', 'Jij ziet eruit als iemand die er wel komt. Goede reis.',
      { weerzien: 'Ik kijk even. Ja. Beter dan de vorige keer.' }],
    eindconfetti: ['blij', 'Het zat overal. In mijn sokken, in de wasmachine. Elke dag een klein feestje.',
      { weerzien: 'Ik vond er nog een. Rond, geel, in een oude jas. Ik heb hem laten zitten.' }],
  }),
];
