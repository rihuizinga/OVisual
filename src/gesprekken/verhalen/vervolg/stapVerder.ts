import { gesprek } from "@/lib/gesprek/schrijf";

/** Mensen die een stap verder zijn dan de vorige keer. */
export default [
  gesprek('katten-weggeven', { over: 'ontmoeting', titel: 'Vijf keer bezoek op de bank', als: { na: 'te-veel-mensen/eindkat' } }, {
    begin: ['neutraal', 'Alleen moeten er vijf weg. En dat betekent dat er vijf keer iemand bij mij op de bank komt. Met een gezicht.', {
     'Heb je dat geoefend?': 'geoefend', 'Hoe ging de eerste?': 'eerste', 'Hou ze dan alle vijf.': 'hou' }],
    geoefend: ['neutraal', 'Op de kat. Ik vroeg of ze koffie wilde. Ze liep de kamer uit. Dat gaf niet veel vertrouwen.', {
     'En toen kwam er een mens.': 'eerste', 'Wat ga je ze vragen?': 'lijst' }],
    lijst: ['blij', 'Of ze een vensterbank hebben. Of ze vaak thuis zijn. En of ze hard praten. Die laatste is voor mij.', {
     'Is er al iemand geslaagd?': 'eerste', 'Zou ik slagen?': 'eindslaag' }],
    hou: ['neutraal', 'Dan hoef ik nooit meer de deur uit. En dat is precies waarom het niet mag. Van mezelf.', {
     'Dapper.': ['eerste', 'Vind ik ook. Dus ik deed open, en daar stond de eerste.'], 'Eén mag er toch wel blijven?': 'blijf' }],
    eerste: ['verbaasd', 'Een man met natte schoenen. Hij bleef op de mat staan en keek naar de grond. En ik dacht: o. Jij ook.', {
     'Keek hij naar jouw schoenen?': 'schoenen', 'En toen stonden jullie daar.': 'stil' }],
    schoenen: ['blij',
      'Hij zei: dat zijn wandelschoenen. Ik zei: ja, maar ik wandel niet. En toen waren we ineens al een halve minuut bezig.', {
     'Welke kat koos hij?': 'koos', 'Een halve minuut! Een record.': 'eindrecord' }],
    stil: ['neutraal', 'Tot er een kitten in zijn mouw klom. Dan hoef je ook niet meer te praten. Dan ben je een boom.', {
     'En die heeft hij gekozen?': 'koos', 'Een boom op bezoek. Ideaal.': 'eindboom' }],
    koos: ['neutraal', 'De bangste. Die zat onder de kast. Hij ging op zijn buik liggen en zei tegen hem: daar lig ik ook het liefst.', {
     'Goedgekeurd.': 'eindgoed', 'Komt hij nog eens langs?': 'eindlangs' }],
    blijf: ['blij', 'Eentje. Met één wit sokje. Die zat gisteren in mijn tas toen ik weg wilde. Dat noem ik solliciteren.', {
     'Aangenomen, dus.': 'eindsok', 'Hoe heet hij?': 'eindheet' }],
    eindslaag: ['blij', 'Jij praat precies goed. Een beetje zacht aan de randen. Ja. Jij krijgt een kat. Of nee, je hoeft niet.',
      { weerzien: 'Je kunt nog steeds een kat krijgen, hoor. Theoretisch. Er is er geen een meer. Maar je was geslaagd.' }],
    eindrecord: ['blij', 'Ik had er na afloop buikspierpijn van. Van het rechtop zitten, denk ik. Maar wel fijne.',
      { weerzien: 'Alle vijf hebben een huis. Vijf keer bezoek! En nu is het stil. Bijna een beetje te. Zeg dat maar niet door.' }],
    eindboom: ['blij', 'Hij heeft een kwartier zo gestaan. Ik ook. Het was het gezelligste bos waar ik ooit ben geweest.',
      { weerzien: 'De boom stuurde een bericht: zit weer in mijn mouw. Verder niks. Ik wist genoeg.' }],
    eindgoed: ['neutraal', 'Hij kreeg een stempel. Nou ja, een knikje. Van mij is dat ongeveer hetzelfde.',
      { weerzien: 'De bangste ligt nu bij hem op de vensterbank, voor iedereen te kijk. Dat kan dus. Daar denk ik weleens aan.' }],
    eindlangs: ['verbaasd',
      'Voor de kat, zei hij. Om te laten zien hoe hij groeit. Donderdag. Ik heb koffie gekocht. Ik drink geen koffie.',
      { weerzien: 'Het is nu elke donderdag. De kat groeit allang niet meer. We zeggen er niks van.' }],
    eindsok: ['blij', 'Met een vast contract. En hij mag mee in de tas. Dan zijn we met zijn tweeën als het druk is.',
      { weerzien: 'Sst. Niet schrikken. Mijn tas snurkt. Hij wilde per se mee.' }],
    eindheet: ['neutraal', 'Mevrouw Jansen. Hij is een jongetje. Daar ben ik deze keer wél meteen achter gekomen. Maar het is nu traditie.',
      { weerzien: 'Mevrouw Jansen en meneer Pietersen liggen samen op mijn trui. Ik heb die trui maar losgelaten.' }],
  }),

  gesprek('pudding-wordt-oud',
    { over: 'ontmoeting', kenmerk: 'geleidehond', titel: 'Een geleidehond gaat met pensioen', als: { na: 'hond-aan-het-werk' } }, {
    begin: ['neutraal', 'Ik moet je iets vertellen over Pudding. Kom maar aan zijn kant staan, dan heeft hij ook iemand.', {
     'Is hij ziek?': 'ziek', 'Vertel maar.': 'vertel',
      'Dag, Pudding.': ['vertel', 'Kijk, daar gaat zijn staart. Dat maakt het er niet makkelijker op.'] }],
    ziek: ['neutraal', 'Nee, nee. Oud. Hij doet de trap in twee keren. En boven doet hij of hij even iets moet nakijken.', {
     'Dat doe ik ook weleens.': ['vertel', 'Ik ook! Dan staan we daar samen iets na te kijken. Maar goed.'],
      'En wat betekent dat?': 'vertel' }],
    vertel: ['verdrietig', 'Hij gaat met pensioen. En dan komt er een nieuwe, die ik nog niet ken. En iedereen vraagt of ik er zin in heb.',
      { 'Waar gaat Pudding dan heen?': 'heen', 'Dat is veel tegelijk.': 'veel' }],
    heen: ['neutraal',
      'Daar heb ik nachten over gelegen. En toen belde dat meisje. Ze zei: hij is bij ons begonnen, mag hij bij ons ook oud worden?', {
     'Dan is de cirkel rond.': 'cirkel', 'Wat heb je gezegd?': 'zei' }],
    veel: ['boos', 'Mijn broer zei: je krijgt gewoon een andere hond. Gewoon! Alsof je een paraplu inruilt.', {
     'Weet hij wat Pudding voor je is?': 'broer', 'Waar gaat Pudding heen?': 'heen' }],
    broer: ['neutraal', 'Nu wel. Ik heb hem een blokje om laten lopen met zijn ogen dicht. Met Pudding. Aan het eind zei hij alleen: o.', {
     'Dat was het goede woord.': 'eindo', 'En hoe deed Pudding het?': 'eindstoep' }],
    cirkel: ['neutraal', 'Mooi rond. Alleen sta ik dan aan de andere kant ervan, zonder hem. Daar moet ik nog een plek voor vinden.', {
     'Je mag hem vast opzoeken.': 'eindzoek', 'Jouw stem vergeet hij niet.': 'eindstem' }],
    zei: ['neutraal', 'Ja, natuurlijk. En toen heb ik de telefoon op het aanrecht gelegd en ben ik met hem buiten gaan staan.', {
     'Hij wist het al.': 'eindwist', 'Wie schrijft er dan die berichten?': 'eindbericht' }],
    eindo: ['blij', 'Het was een heel lange o. Hij heeft Pudding daarna een halve worst gegeven, en mij een hand op mijn schouder.',
      { weerzien: 'Mijn broer heeft een foto van Pudding op zijn telefoon gezet. Hij doet alsof het voor mij is.' }],
    eindstoep: ['blij', 'Keurig. Alleen bij de slager is hij even gaan zitten. Dat is ook werkervaring.',
      { weerzien: 'Pudding doet nog twee straten per dag. Eén voor mij, zeggen we. En één voor de slager.' }],
    eindzoek: ['blij', 'Elke maand, hebben ze gezegd. Dan ben ik bezoek. Met schoenen die hij kan stelen.',
      { weerzien: 'Ik ben bij hem geweest. Hij kwam niet aanlopen, hij kwam aanrennen. Dat had ik hem in jaren niet horen doen.' }],
    eindstem: ['neutraal', 'Dat moet dan maar. Dan zeg ik het nog één keer hard, bij hun voordeur. Je weet wel. Als een idioot.',
      { weerzien: 'Ik stond in hun gang en ik zei: Pudding, vooruit. En hij ging zó naast me staan. Hij had zijn tuig niet eens om.' }],
    eindwist: ['neutraal', 'Hij leunde tegen mijn been. Heel zwaar. Dat doet hij anders alleen bij onweer.',
      { weerzien:
        'De nieuwe heet Bliksem. Hij loopt als een klok. Ik zeg soms nog Pudding. Hij draait dan toch zijn kop, uit beleefdheid.' }],
    eindbericht: ['blij', 'Zij! We draaien het om. Zij gaat mij schrijven, als Pudding. Ze wilde weten of hij spelfouten maakt.',
      { weerzien: 'Ik heb een bericht van Pudding. Hij schrijft dat hij op de bank mag. Met drie uitroeptekens. En een pootje.' }],
  }),

  gesprek('drie-maanden-dienst',
    { over: 'treinen', rol: 'conducteur', leeftijd: ['jong'], titel: 'Van een week naar drie maanden',
      als: { na: 'eerste-week-conducteur' } }, {
    begin: ['blij', 'Vraag me vandaag maar iets moeilijks. Kom op. Ik kan het hebben.', {
     'Hoe gaat het echt?': 'echt', 'Heb je nog iets raars omgeroepen?': 'raar', 'Ben je niet meer de nieuwste?': 'nieuwste' }],
    echt: ['neutraal', "Goed. Moe. Goed moe. Ik weet nu wie er 's ochtends nog niet aangesproken wil worden. Dan knik ik alleen.", {
     'En wat blijft moeilijk?': 'moeilijk',
      'Je klinkt als een oude rot.': ['nieuwste', 'Sinds gisteren ook echt! Toen kwam er iemand die nóg nieuwer is.'] }],
    raar: ['blij', 'Vorige week. Het moest zijn: denk aan uw eigendommen. Ik zei: denk aan uw eigen dromen. Het werd doodstil.', {
     'Dat is veel beter!': 'droom', 'Zei er iemand iets?': 'droom' }],
    nieuwste: ['blij',
      'Nee! Er liep gisteren iemand met mij mee. Ze hield haar lijstje zo stevig vast dat het kreukte. En toen zag ik mezelf.', {
     'Wat heb je tegen haar gezegd?': 'gezegd', 'En wat vroeg zij aan jou?': 'moeilijk' }],
    droom: ['neutraal',
      'Bij het uitstappen zei een man: ik ga haar bellen. Meer niet. Ik weet niet wie. Ik weet niet eens of het een goed idee was.', {
     'Laten we zeggen van wel.': 'eindwel', 'Roep je het nog eens om?': 'eindnog' }],
    moeilijk: ['verdrietig',
      'Dat verhalen midden in een zin ophouden. Iemand vertelt je alles, en dan is het zijn station. Deuren open. Dag.', {
     'Jij kent dus alleen maar beginnen.': 'eindbegin', 'Denk je nog weleens aan iemand?': 'einddenk' }],
    gezegd: ['neutraal', 'Iedereen hier wil gewoon naar huis. En je mag zeggen dat je het niet weet, als je daarna maar terugkomt.', {
     'Van wie heb je dat geleerd?': 'eindleer', 'En durfde ze toen?': 'einddurf' }],
    eindwel: ['blij', 'Ja. Ze nam op en ze zei: eindelijk. Zo is het gegaan. Dat besluit ik nu, en dan is het zo.',
      { weerzien:
        'Die man van de dromen stapte weer in! Hij zwaaide. Naast hem zat iemand te lachen. Meer weet ik niet. Meer hoeft niet.' }],
    eindnog: ['blij', 'Mag niet. … Maar een verspreking is geen overtreding. En ik verspreek me ontzettend makkelijk.',
      { weerzien: 'Ik heb me weer versproken. Ik zei: let bij het uitstappen op elkaar. Niemand heeft geklaagd.' }],
    eindbegin: ['verbaasd', '… Alleen beginnen. Dat maakt het eigenlijk best een vrolijk beroep, als je het zo ziet.',
      { weerzien: 'Ik heb er een heel verhaal gehoord! Met een eind! Hij zat in de goede trein, maar dan twee keer zo lang.' }],
    einddenk: ['neutraal',
      'Er was een jongen die zijn eigen moeder ging ontmoeten. Voor het eerst. Hij had bloemen en hij wist niet hoe je die vasthoudt.',
      { weerzien: 'Er lagen bloemblaadjes in mijn trein. Ik dacht meteen: hij is op de terugweg. En hij heeft ze gegeven.' }],
    eindleer: ['blij', 'Van een mevrouw met een mandarijn. In mijn eerste week. Dat staat in geen enkel boek, maar het is het halve vak.',
      { weerzien: 'Ik heb altijd een mandarijn in mijn tas nu. Voor als er iemand is die het even niet weet. Meestal ben ik dat zelf.' }],
    einddurf: ['blij',
      'Ze ging alleen de volgende coupé in. Na vijf minuten kwam ze terug, met vuurrode oren. Ze zei: ik wist drie dingen!',
      { weerzien: 'Die nieuwe weet inmiddels meer dan ik. Ze vroeg gisteren of ík hulp nodig had. Ik zei: ik kom er zo op terug.' }],
  }),

  gesprek('examen-in-de-kraam', { over: 'studie', titel: 'De dag van het wiskunde-examen', als: { na: 'wiskunde-op-zestig/eindzes' } }, {
    begin: ['neutraal', 'En vandaag is het echte examen. Voel eens aan mijn jas. Nee, de binnenzak.', {
     'Een rekenmachine?': 'papier',
      'Het ruikt naar vis.': ['papier', 'Dat gaat er niet meer uit. Dat zit in mijn handtekening. Maar voel nou.'],
      'Ben je er klaar voor?': 'klaar' }],
    papier: ['neutraal', 'Mijn rapport van toen. Rekenen: onvoldoende. Ik dacht: jij gaat mee. Jij mag toekijken.', {
     'Wat zou je vader ervan zeggen?': 'vader', 'En Jaïr, is die er ook?': 'jair' }],
    klaar: ['blij', 'Ik heb vannacht van een driehoek gedroomd. Hij vroeg hoe laat het was. Dus ja. Of nee.', {
     'Wat doe je als je vastloopt?': 'vast', 'Adem in, adem uit.': ['jair', 'Dat zei Jaïr ook. Maar dan met een vloek ertussen.'] }],
    vast: ['neutraal',
      'Dan doe ik mijn ogen dicht en sta ik in de kraam. Zes klanten, allemaal haast. En dan zegt x vanzelf wat hij hebben wil.', {
     'Een pond x, alstublieft.': 'eindpond', 'Dat is een heel goede methode.': 'eindmethode' }],
    vader: ['neutraal', 'Ik heb vanmorgen zijn schort omgehad, bij het ontbijt. Eventjes maar. Mijn vrouw deed of ze de krant las.', {
     'Stond het je goed?': 'eindschort', 'Hij had gevraagd wat het kostte.': 'eindkost' }],
    jair: ['blij', 'Drie rijen voor me. Hij zei dat ik hem niet mocht aankijken, want dan gaat hij lachen. Dus ik kijk naar zijn nek.', {
     'En als hij het haalt en jij niet?': 'eindharing', 'Geen briefjes doorgeven, hè.': 'eindbrief' }],
    eindpond: ['blij', 'Mag het iets meer zijn? Haha! Daar ga ik de hele zaal door grinniken. Dag! Duim maar!',
      { weerzien: 'Gehaald! Bij vraag acht heb ik gevraagd of het iets meer mocht zijn. Dat mocht. Het waren er twee.' }],
    eindmethode: ['neutraal', 'Veertig jaar op geoefend. Alleen noemde niemand het toen wiskunde. Ze noemden het vlug een beetje.',
      { weerzien: 'Een zes komma vier! Ik heb het hele examen in de kraam gestaan. De surveillant vroeg of het wel ging.' }],
    eindschort: ['blij', 'Ruim. Maar het hing goed. Mijn vrouw zei vanachter de krant: neem hem mee. Hij zit opgevouwen in mijn jas.',
      { weerzien: 'Geslaagd. Mijn vrouw heeft dat schort gestreken. Voor de diploma-uitreiking. Ik denk dat ik het ook echt omdoe.' }],
    eindkost: ['neutraal', 'En dan had hij het betaald, zonder iets te zeggen. En er een week over gemopperd tegen de kabeljauw.',
      { weerzien: 'Ik heb het gehaald. Het oude rapport ligt nu onderop. En ik heb hardop gezegd wat het kostte, in de lege kraam.' }],
    eindharing: ['blij',
      'Dan is er haring. Als ik het haal en hij niet, ook. En als we het allebei halen, dan is er taart én een probleem.',
      { weerzien: 'Allebei gehaald! Er was taart, er was haring, en Jaïr heeft ze samen op één vork gedaan. Die jongen kan alles.' }],
    eindbrief: ['blij',
      'Zou ik nooit doen. En ik zou ook niet weten in welke richting het moest. Volgens mij kan hij ze beter van mij niet krijgen.',
      { weerzien: 'Gehaald, zonder briefjes! Jaïr heeft er na afloop een gegeven. Er stond: goed gedaan, opa. Ik ben zijn opa niet.' }],
  }),

  gesprek('brief-aan-de-tandenfee', { over: 'grappig', titel: 'Een tand die ingeslikt is', als: { na: 'losse-tand/eindslot' } }, {
    begin: ['blij', 'En toen heb ik een brief geschreven. Aan de tandenfee. Want ik heb geen tand en wel recht op twee euro.', {
     'Wat stond erin?': 'brief', 'Heb je antwoord gekregen?': 'antwoord', 'Misschien komt hij er nog uit.': 'eruit' }],
    eruit: ['verbaasd', 'Dat zei papa ook. Ik ga NIET kijken. Opa zei: ik wel, maar dat was een grapje. Denk ik.', {
     'Dan is een brief beter.': 'brief',
      'Opa is wel heel lief.': ['antwoord', 'Ja, en een beetje vies. Maar het hoefde niet meer, want er kwam post!'] }],
    brief: ['blij', 'Beste fee. Mijn tand zit in mij. Hij is wel los. Dat telt. Groetjes. En een tekening van mijn buik, met een pijl.', {
     'Een duidelijke pijl?': 'pijl', 'En kwam er antwoord?': 'antwoord' }],
    antwoord: ['neutraal', 'Onder mijn kussen! Er stond: akkoord. En er lag twee euro. Maar het was wel mama haar handschrift.', {
     'Misschien schrijft de fee net zo.': 'fee', 'Oei. En toen?': 'oei' }],
    pijl: ['blij', 'Met rood. En erbij: hier ongeveer. De juf zei dat het een heel mooi aquarium was.', {
     'Dat is het eigenlijk ook.': 'eindaqua', 'En, kwam er antwoord?': 'antwoord' }],
    fee: ['neutraal', 'Of de fee had geen pen. En toen heeft mama het voor haar opgeschreven, midden in de nacht, op de gang.', {
     'Zo zal het gegaan zijn.': 'eindgang', 'Dan is mama haar assistent.': 'eindassistent' }],
    oei: ['neutraal', 'Ik zei: wat schrijft die fee mooi. En toen werd mama helemaal rood. Dus ik heb verder niks gevraagd.', {
     'Dat was lief van je.': 'eindlief', 'En die twee euro?': 'eindeuro' }],
    eindaqua: ['blij', 'Met één tand en een appel erin! En vanavond komt er spaghetti bij. Dat worden planten. Doei!',
      { weerzien: 'Er zit nu ook een erwt in mijn aquarium. Per ongeluk, door mijn neus. Nee hoor. Ja hoor.' }],
    eindgang: ['blij',
      'Op haar sokken. Want de fee kan niet tegen lawaai. Ik heb nu een pen onder mijn kussen gelegd, voor de volgende keer.',
      { weerzien: "De pen is weg! Dus zij heeft hem! Mama heeft precies zo'n pen in haar tas. Die heeft ze zeker geleend." }],
    eindassistent: ['verbaasd', 'Mijn mama? Bij de féé? … Dan mag ik dat aan niemand vertellen. Ook niet aan Milan. Ook niet aan mama.',
      { weerzien: 'Ik heb het aan niemand gezegd, van je weet wel. Mama vroeg waarom ik steeds knipoogde.' }],
    eindlief: ['neutraal', 'Ja. Soms moet je grote mensen gewoon even laten.',
      { weerzien: 'Er is er weer een los! Deze ga ik niet inslikken. Dan hoeft mama niet zo laat op.' }],
    eindeuro: ['blij',
      'Bij het slot! Ik heb al zes euro. Alleen heb ik nu ook besloten dat het een dróp-slot wordt. Eentje dat je kunt opeten.',
      { weerzien: 'Ik heb het slot gekocht. Een echt. En toen was de sleutel kwijt en zat mijn zus erin. Dat was de beste dag.' }],
  }),
];
