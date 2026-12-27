import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die je al kent: gezin, dieren en buren, een tijd later. */
export default [
  gesprek('opa-past-op', { over: 'dagelijks', titel: "Opa's eerste oppasdag", als: { na: 'bijna-opa' } }, {
    begin: ['verbaasd', 'Ruik jij het ook? Eerlijk zeggen. Ik ruik het al sinds vanmorgen en ik weet niet meer of ik het ben.', {
     'Zure melk?': 'melk', 'Ik ruik niks.': 'niks', 'Heb je opgepast?': 'gepast' }],
    melk: ['blij', 'Schouder. Het is altijd de schouder. Ik heb een heel nieuw overhemd geofferd op mijn eerste oppasdag!', {
     'Hoe ging het?': 'gepast', 'Dat hoort erbij.': 'gepast' }],
    niks: ['blij', 'Dan is het ingetrokken. Dan ben ik nu zo iemand. Ik ruik naar baby en ik weet het zelf niet meer!', {
     'Vertel, hoe was het?': 'gepast',
      'Er zijn slechtere geuren.': ['gepast', 'Dat zei mijn vrouw ook, maar die ging er wel bij staan met een theedoek.'] }],
    gepast: ['blij', 'Acht uur alleen! Mijn dochter had een lijst gemaakt. Drie kantjes. Punt één: rustig blijven. Dat was al meteen mis.',
      { 'Wat ging er mis?': 'luier', 'En waren er mooie stukken?': 'slapen' }],
    luier: ['verbaasd', 'Die dingen hebben een voor- en een achterkant! Dat zegt niemand!',
      'Bij mij vroeger zaten er spelden in, dan wist je tenminste waar je prikte!', {
     'En hoe liep dat af?': 'lek', 'Deed je dat vroeger zelf?': 'vroeger' }],
    lek: ['blij', 'Alles moest in bad. De kleine, ik, de beer en een kussen dat er niks mee te maken had.', {
     'Dan was het gezellig.': 'eindbad', 'Heb je het je dochter verteld?': 'eindlijst' }],
    vroeger: ['neutraal',
      'Nee. Eerlijk is eerlijk. Ik kwam thuis en dan lag ze al in bed, schoon en wel. Ik heb er drie gehad en ik weet er niks van.', {
     'Nu krijg je een tweede kans.': 'kans', 'Spijt?': 'kans' }],
    slapen: ['neutraal',
      'Op mijn borst in slaap gevallen. Twee uur. Ik moest naar de wc, ik had honger en mijn been sliep. Ik heb me niet bewogen.', {
     'Waar dacht je aan?': 'kans', 'De mooiste twee uur.': 'eindbeen' }],
    kans: ['verdrietig', 'Ik heb mijn dochter gebeld en gezegd dat het me speet, van vroeger.',
      'Zij zei: pap, zit je met de baby? Leg hem dan niet op de telefoon.', {
     'Zei ze nog meer?': 'eindmeer', 'Praktisch, die dochter.': 'eindlijst' }],
    eindbad: ['blij', 'Heel gezellig! Alleen het kussen, dat komt nooit meer goed.',
      { weerzien: 'Kijk! Droog overhemd! Ik heb er nu altijd eentje bij me in een zakje. En een voor jou, als het nodig is.' }],
    eindlijst: ['blij', 'Er is nu een vierde kantje bij gekomen. Alleen voor mij. Punt één: het etiket zit áchter, pap.',
      { weerzien: 'Ik mag nu zonder lijst! Ze zei: je kunt het, pap. Ik heb de lijst toch meegenomen. Als talisman.' }],
    eindbeen: ['neutraal', 'Ja. Dat been is een dag later pas weer wakker geworden. En het heeft nergens spijt van.',
      { weerzien: 'Slapen op de borst mag niet meer, te groot nu. Er wordt nu op mij gestáán.' }],
    eindmeer: ['neutraal', 'Toen ze thuiskwam. Ze keek naar ons en ze zei: dus zo zag dat eruit. Alsof ze zichzelf zag liggen.',
      { weerzien: 'Ik doe nu elke donderdag. Mijn dochter blijft soms gewoon thuis als ik kom. Drie generaties, en één slaapt er.' }],
  }),

  gesprek('stage-zware-dag', { over: 'studie', titel: 'De moeilijkste dag bij de dierenarts', als: { na: 'eerste-stagedag' } }, {
    begin: ['neutraal', "O, hoi. Even niet over cavia's, goed?", { 'Goed. Waarover dan?': 'waarover', 'Is er iets gebeurd?': 'gebeurd' }],
    waarover: ['neutraal', 'Geen idee. Het weer. Nee, laat maar, dan ga ik er toch over praten. Er was een hond.', {
     'Vertel maar.': 'gebeurd', 'Je hoeft niet.': 'hoeft' }],
    hoeft: ['neutraal', 'Dat zei de assistente ook. Je hoeft er niet bij te blijven. Maar ik wilde het. Denk ik.', {
     'Waarom?': 'bleef', 'Bij wat?': 'gebeurd' }],
    gebeurd: ['verdrietig',
      'Een oude hond. Veertien. Hij kwam binnen aan de riem en hij ging er niet meer mee naar buiten. En ik was erbij.', {
     'Dat is niet niks.': 'bleef', 'Hoe was zijn baasje?': 'baasje' }],
    baasje: ['neutraal',
      'Een man met heel grote schoenen. Hij zei de hele tijd dat het maar een hond was. En toen vroeg hij of hij de riem mocht houden.', {
     'En jij?': 'bleef', 'Maar een hond.': 'riem' }],
    riem: ['verdrietig', 'Ja. Hij rolde hem op, heel strak, en deed hem in zijn jaszak. En toen klopte hij erop. Zo. Alsof hij erin zat.', {
     'Wat heb jij gedaan?': 'bleef', 'Dat vergeet je nooit meer.': 'eindzak' }],
    bleef: ['neutraal',
      'Ik ben op de grond gaan zitten. Dat is het enige wat ik kan. Met mijn hand achter zijn oor. Het oor werd zwaarder.', {
     'Dan was je er precies goed.': 'goed', 'Heb je gehuild?': 'huil' }],
    huil: ['neutraal', 'In de voorraadkast. Tussen de blikken. Prinses kwam erbij zitten. Die bijt normaal iedereen.', {
     'Prinses snapt het.': 'eindprinses', 'Wil je ermee doorgaan?': 'goed' }],
    goed: ['neutraal', 'Mijn broertje vroeg of ik nu wil stoppen. En ik dacht: nee. Juist niet. Iemand moet daar zitten, en ik kan het.', {
     'Dan ben je er een.': 'eindeen', 'Ook op de dagen erna?': 'eindkat' }],
    eindzak: ['neutraal', 'Nee. En dat hoeft ook niet. Dank je dat je niet over het weer begon.',
      { weerzien: 'De man met de grote schoenen was er. Hij had een puppy in zijn jas. In dezelfde zak.' }],
    eindprinses: ['blij', 'Ze heeft daarna weer gebeten, hoor. Tien minuten later. Maar zachter.',
      { weerzien: "Hoi! Ja, je mag weer over cavia's. Er is er net een geboren van zo groot. Met wenkbrauwen!" }],
    eindeen: ['blij', 'Een echte, bedoel je? … Dat zei mijn begeleider ook, maar die moet dat zeggen. Jij niet.',
      { weerzien: 'Ik mag blijven! Na de stage! Op zaterdag, betaald. Ik heb een kluisje met mijn naam erop.' }],
    eindkat: ['neutraal', "Morgen komt er een kat om nagels te knippen. Alleen nagels. Ik heb nog nooit zo'n zin gehad in nagels.",
      { weerzien: 'De kat van de nagels heeft gewonnen. Kijk, drie krassen. Ik was zo blij met een gewone dag.' }],
  }),

  gesprek('zes-reizen-verder',
    { over: 'reisadvies', titel: 'Ze reist nu zelf, en neemt iemand mee', als: { na: 'voor-het-eerst-alleen' } }, {
    begin: ['blij', 'Daar bent u! Kijk eens wat ik kan.', 'Zonder te zoeken. Kaartje, zo uit de zijzak. Hup.', {
     'Zo vlot!': 'vlot', 'Waar gaat het heen?': 'heen' }],
    vlot: ['blij', 'Geoefend in de gang. Albert is er nu ook mee bezig, maar die is er niet zo goed in. Hij pakt steeds zijn bril.', {
     'De man die piep zei?': 'albert', 'En waar gaat u heen?': 'heen' }],
    heen: ['neutraal',
      'Naar zee. Ik heb nog nooit zelf gekozen. Mijn man hield van bossen. Dus wij waren eenenvijftig jaar lang in het bos.', {
     'En u hield van de zee?': 'zee', 'Gaat u alleen?': 'albert' }],
    zee: ['blij', 'Dat weet ik dus niet! Ik ga het uitproberen. Misschien vind ik er niks aan en dan was het al die tijd goed, in dat bos.',
      { 'En als het geweldig is?': 'geweldig', 'Wat neemt u mee?': 'tas' }],
    albert: ['neutraal', 'Albert en Mia, van hiernaast. Mia durft niet.',
      'Ze zegt dat ze last heeft van haar heup, maar ik ken die heup. Dat is dezelfde als die van mij was.', {
     'Neem haar mee.': 'mia', 'U was ook bang.': 'bang' }],
    geweldig: ['verdrietig',
      'Dan ga ik een beetje boos op hem worden. En dan meteen niet meer. Zo gaat dat steeds, met iemand die er niet is.', {
     'Dat mag best, boos.': 'eindboos', 'Vertel het hem, daar.': 'eindstrand' }],
    tas: ['neutraal', 'Twee broodjes. Ik smeer er nog altijd twee. Eerst vond ik dat erg. Nu eet ik ze gewoon allebei op.', {
     'Goed zo.': 'eindbrood', 'En Mia, van hiernaast?': 'mia' }],
    mia: ['blij', 'Ik sta morgen om negen uur bij haar in de deuropening. En dan zeg ik piep. En dan moet ze er wel doorheen.', {
     'Zo is het bij u ook begonnen.': 'eindpiep', 'En de overstap?': 'eindoverstap' }],
    eindboos: ['neutraal', 'Fijn dat u dat zegt. Mijn zus zei dat je over de doden niks dan goeds. Maar hij was heel koppig met dat bos.',
      { weerzien: 'Ik ben boos geweest, aan zee. Hardop. De wind nam het zo mee. Daarna heb ik een visje genomen.' }],
    eindstrand: ['neutraal',
      'Zal ik doen. Met de schoenen uit. Dat had hij nooit gedaan, die kreeg zand in zijn sokken als hij naar een foto keek.',
      { weerzien: 'De zee was koud en luid en ik ging er niet meer weg. Ik heb een schelp voor hem in het mapje gedaan.' }],
    eindbrood: ['blij', 'Kaas en kaas. De tweede is altijd het lekkerst. Daar zit een hele oude gewoonte in.',
      { weerzien: 'Er zat een meneer naast me op het bankje met zijn eigen broodje. We hebben geruild. Ei. Heel lang geen ei gehad.' }],
    eindpiep: ['blij', 'Precies zo. En nu sta ik aan de goede kant van de deur. Dat had ik u toen niet geloofd.',
      { weerzien: 'Mia is geweest! Tot aan de zee, met die heup. Op de terugweg heeft zij een ander gewezen waar het perron was.' }],
    eindoverstap: ['blij', 'Die heb ik onderstreept. Voor haar. En erbij gezet: anders de volgende. Met uw groeten.',
      { weerzien: 'Wij hebben de overstap gemist, Mia en ik. Expres! Er was een bankje in de zon. Anders de volgende, zei ze.' }],
    bang: ['neutraal', 'Ja, u hebt me gezien, toen. Met dat lijstje. Weet u wat ik heb gedaan?',
      'Ik heb dat lijstje aan Mia gegeven. Met alle onderstrepingen.', { 'Wat deed ze ermee?': 'lijst', 'En gaat u nu samen?': 'mia' }],
    lijst: ['blij', 'Ze heeft het gelezen met haar jas aan. En toen zei ze: jij was dus ook niet zo flink.',
      'Zo lief heeft ze in jaren niet tegen me gedaan.', {
     'Dan is ze bijna zover.': 'mia', 'U hoeft ook niet flink te zijn.': 'eindflink' }],
    eindflink: ['neutraal', 'Nee, hè. Je kunt ook gewoon gaan met trillende knieën. De trein merkt daar niks van.',
      { weerzien:
        'Mia is meegegaan! Tot de eerste halte. Toen wilde ze eruit. We hebben daar koffie gedronken en we zijn trots teruggereden.' }],
  }),

  gesprek('koos-luistert', { over: 'dagelijks', titel: 'Koos was een dag weg', als: { na: 'hond-uit-asiel/eindkoos' } }, {
    begin: ['blij', 'Als ik zeg: Koos, zit! Dan staat hij. Maar hij stáát heel mooi. Hij is nu even bij de buurvrouw.', {
     'Hij doet het goed.': 'goed', 'Luistert hij al?': 'luistert' }],
    goed: ['neutraal', 'Nu wel. Vorige week was hij weg. Een hele dag. Er ging een vuurpijl af en hij trok zo uit zijn tuig.', {
     'O nee.': 'weg', 'Hoe heb je hem gevonden?': 'zoeken' }],
    luistert: ['neutraal',
      'Op één ding. Dat ontdekte ik vorige week, toen hij weg was. Een hele dag weg. Ik ben nog nooit zo misselijk geweest.', {
     'Weg?': 'weg', 'Waar luisterde hij naar?': 'ding' }],
    weg: ['verdrietig', 'Ik heb zijn naam geroepen tot ik geen stem meer had. Door het hele park.',
      'Weet je nog, dat jij zei: Koos, dat roept lekker? Je had gelijk. Acht uur lang.', {
     'Hielp er iemand?': 'zoeken', 'En toen?': 'ding' }],
    zoeken: ['blij', 'Iedereen! Mensen die ik alleen ken van zakjes en knikken.',
      'Er liep een vrouw op pantoffels mee tot aan de snelweg. Ik weet niet eens hoe ze heet.', {
     'Zij heeft hem gevonden?': 'pantoffel', 'Wat gaf de doorslag?': 'ding' }],
    pantoffel: ['neutraal',
      'Haar hond. Een klein kreng, normaal hebben ze ruzie. Dat stond ineens bij een schuurtje te piepen. En in dat schuurtje lag Koos.', {
     'Vijanden in nood.': 'eindkreng', 'Wat deed hij toen hij je zag?': 'eindpoot' }],
    ding: ['blij', 'De riem. Ik was hees en ik ging op de grond zitten en ik liet dat haakje klikken.',
      'Klik. En daar kwam hij, achter een kruiwagen vandaan.', {
     'Dat geluid is: samen naar huis.': 'eindklik', 'Heb je hem op zijn kop gegeven?': 'eindpoot' }],
    eindkreng: ['blij', 'Ze doen nu weer of ze elkaar haten. Voor de buurt. Maar ze plassen op dezelfde paal.',
      { weerzien: 'De vrouw van de pantoffels heet Ans. We lopen nu samen. Op schoenen. De honden doen of ze er niet bij horen.' }],
    eindpoot: ['neutraal', 'Hij legde zijn poot op mijn schoen. En ik legde mijn hand erop.',
      'En daar hebben we een tijdje zo gezeten, met zijn tweeën, in de modder.',
      { weerzien: 'Hij slaapt nu tegen de voordeur. Ik eigenlijk ook, bijna. We houden elkaar binnen.' }],
    eindklik: ['neutraal', '… Ja. Dat is het ook. Goh. Klik. En dan gaat dat oor omhoog. Het luie!',
      { weerzien:
        'Klik! Hij komt er nog steeds meteen op af. Mijn vriend heeft hetzelfde haakje aan zijn sleutels. Dat geeft verwarring in huis.' }],
  }),

  gesprek('eerste-stapje', { over: 'dagelijks', titel: 'Ze loopt', als: { na: 'verse-vader' } }, {
    begin: ['blij', 'Ze loopt! Nee, nu niet, nu slaapt ze, thuis. Maar ze loopt! Drie stappen! Ik heb ze geteld!', {
     'Naar jou toe?': 'toe', 'Vertel, waar?': 'waar', 'Je praat weer gewoon hard.': 'hard' }],
    hard: ['blij', 'Ja! Ze slaapt door een drilboor heen! Het was maar een fase, zeiden ze, en ik geloofde het niet, en het was een fase!',
      { 'En die drie stappen?': 'waar', 'Je slaapt weer.': 'slaap' }],
    waar: ['blij',
      'In de wasserette. Van de droger naar een mevrouw met een mand. Een wildvreemde mevrouw! Ik stond aan de andere kant met een sok.', {
     'Au. Niet naar jou.': 'toe', 'Wat zei die mevrouw?': 'mevrouw' }],
    toe: ['verdrietig', 'Dat is het hem dus. Niet naar mij. Ik stond daar met open armen en zij liep de andere kant op.', {
     'Omdat ze weet dat jij er bent.': 'blijft', 'Hoe voelde dat?': 'voelde' }],
    mevrouw: ['neutraal', 'Die zei: gefeliciteerd, nu begint het. En ik vroeg: wat?',
      'En toen keek ze naar mijn dochter, die alweer onderweg was naar de uitgang.', {
     'Rennen dus.': 'eindrennen', 'En wat dacht jij?': 'voelde' }],
    slaap: ['neutraal',
      'Vier uur achter elkaar. Ik word nu zelf wakker om te kijken waarom het stil is. Dan sta ik bij haar bed en dan is alles goed.', {
     'Nog steeds bang?': 'voelde', 'Dat went.': 'eindwen' }],
    voelde: ['neutraal', 'Trots tot hier, en daarboven een klein steentje.',
      'Weet je nog dat ik zei dat ik de hele dag een beetje bang was? Dat is nu dat steentje.', {
     'Dat steentje hoort erbij.': 'blijft', 'Wat doe je ermee?': 'eindsteen' }],
    blijft: ['neutraal', 'Je bedoelt: ze durft weg te lopen omdat ik blijf staan. Dat ik een soort perron ben.', {
     'Precies dat.': 'eindperron', 'Een perron met een sok.': 'eindsok' }],
    eindrennen: ['blij', 'Zes minuten later. Ik heb nu geen conditie nodig, ik heb een kind. Ssst. Hoor je? Nee. Niks. Fase.',
      { weerzien: 'Ze rent. Ik ren. Dag! Volgende keer staan we stil, over een jaar of tien!' }],
    eindwen: ['neutraal', 'Dat hoop ik niet, eigenlijk. Het zijn mijn beste vijf minuten van de nacht. Alleen koud aan de voeten.',
      { weerzien: 'Er liggen nu sloffen bij haar bed. Voor mij. Mijn vriendin heeft ze daar neergezet, en verder niks gezegd.' }],
    eindsteen: ['neutraal', 'In mijn zak houden. Dan voel ik af en toe of hij er nog zit. En dan ga ik weer door.',
      { weerzien: 'Ze gaf me een steentje, laatst. Een echt. Uit de zandbak. Ik heb het bij het andere gestopt.' }],
    eindperron: ['blij', 'Dat ga ik onthouden. Ik ben een perron. Een beetje tochtig, maar ze weet waar ik sta.',
      { weerzien: 'Hoi! Het perron spreekt. Ze loopt nu de hele kamer rond en komt altijd weer bij mij uit. Op de minuut.' }],
    eindsok: ['blij', 'Haar sok. Ze liep dus op één sok en één blote voet haar leven in. Ik heb die andere bewaard.',
      { weerzien:
        'Die sok zit nu in mijn portemonnee. Ik trok hem er bij de kassa per ongeluk uit. Ik moest het hele verhaal vertellen.' }],
  }),
];
