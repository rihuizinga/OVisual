import { gesprek } from '@/lib/gesprek/schrijf';

/** Werk dat je meestal alleen aan het hesje ziet: schoonmaak en spoor. */
export default [
  gesprek('kauwgom', { over: 'werk', rol: 'schoonmaak', titel: 'De schoonmaker en de kauwgom' }, {
    begin: ['neutraal', 'Til je linkervoet eens op? … Nee. De andere. … Ook niet. Dank je, jij bent schoon.', {
     'Zoek je iets?': 'zoek', 'Waar was je bang voor?': 'zoek',
      'Je maakt me nerveus.': ['zoek', 'Hoeft niet. Je bent goedgekeurd, van onderen.'] }],
    zoek: ['neutraal', 'Kauwgom. Ik volg een spoor, al vanaf de trap. Eén schoen, elke tweede stap. Hij wordt steeds kleiner.', {
     'Een detective dus.': 'spoor', 'Haat je het?': 'haat' }],
    spoor: ['blij', 'Je leest alles, op een vloer. Hier heeft iemand staan wachten, kijk, zonnebloempitten. Lang gewacht. Een hele zak.', {
     'En kwam er iemand?': 'pitten', 'Wat zie je nog meer?': 'haat' }],
    pitten: ['blij', 'Ja! Kijk, hier houden de pitten op, en er liggen er twee een meter verderop. Samen gegeten.', {
     'Dat weet je niet zeker.': 'eindzeker', 'Jij maakt er iets moois van.': 'eindmooi' }],
    haat: ['neutraal', 'Nee. Haten kost tijd. Ik ben hier drie uur en dan nog een kantoor en dan moet mijn zoon naar judo.', {
     'Dat is een lange dag.': 'zoon', 'Wat vind je er wél leuk aan?': 'stil' }],
    stil: ['blij', 'Het eerste half uur. Als er nog niemand is en de vloer is nat. Dan loop ik in de lucht, want alles spiegelt.', {
     'Dat wil ik ook weleens zien.': 'eindspiegel', 'En dan komt de eerste schoen.': 'eerste' }],
    eerste: ['blij', 'Altijd dezelfde man. Hij ziet dat het nat is en dan blijft hij op de mat staan wachten.',
      'Vier minuten, met zijn handen op zijn rug.', { 'Die verdient een medaille.': 'eindmedaille', 'Praten jullie?': 'eindpraat' }],
    zoon: ['neutraal',
      'Zijn juf vroeg wat ik doe. En hij zei: mijn vader zorgt dat niemand uitglijdt. Zo had ik het zelf nog nooit gezegd.', {
     'Dat is precies wat je doet.': 'eindglij', 'Hoe oud is hij?': 'eindjudo' }],
    eindzeker: ['neutraal', 'Nee. Maar ik veeg het op, dus ik mag kiezen hoe het afliep.',
      { weerzien: 'Vandaag vond ik een half lijstje. Er stond: melk, moed, uien. Ik heb het niet weggegooid.' }],
    eindmooi: ['blij', 'Iemand moet het doen. En nu ga ik die ene schoen zoeken. Wens me sterkte.',
      { weerzien: 'Ik heb hem gevonden, de schoen! Hij was van mijn chef. Ik heb niks gezegd. Ik heb gewezen.' }],
    eindspiegel: ['neutraal', 'Kom dan een keer heel vroeg. En blijf op de mat.',
      { weerzien: 'Je was er niet, vanmorgen. De lamp stond op zijn kop in de vloer. Heel stil. Ik heb voor jou gekeken.' }],
    eindmedaille: ['blij', 'Ik heb hem een eigen mat gegeven. Een kleine. Hij dacht dat het een grap was, tot hij erop stond.',
      { weerzien: "De man van de mat had een kopje koffie neergezet. Op de mat. Voor mij. Vier minuten lang waren we collega's." }],
    eindpraat: ['neutraal', "Nee. Hij knikt. Dan knik ik. En dan mag hij. Zo'n afspraak maak je niet, die groeit.",
      { weerzien: 'Hij zei iets, de man van de mat! Hij zei: ik ga met pensioen. En toen knikten we heel lang.' }],
    eindglij: ['neutraal', 'Ja, hè. Sindsdien staat het ook zo in mijn hoofd. Ik zeg geen vloeren meer. Ik zeg: benen.',
      { weerzien: 'Nog steeds niemand uitgegleden. Klop dat even af, daar, op dat hout. Niet op die paal, die is net gedaan.' }],
    eindjudo: ['blij', 'Acht. Witte band. Hij valt nu heel goed, en dat is dan weer jammer voor mijn vak.',
      { weerzien: 'Gele band! Hij heeft me in de keuken gevloerd. Op mijn eigen schone vloer. Hij zei: zie je, papa, je gleed niet.' }],
  }),

  gesprek('werk-in-de-nacht', { over: 'treinen', rol: 'spoor', titel: 'Aan het spoor werken als iedereen slaapt' }, {
    begin: ['neutraal', 'Vraag het maar. Iedereen vraagt of het gevaarlijk is.', {
     'Is het gevaarlijk?': 'gevaar', 'Ik wilde vragen of je het koud hebt.': 'koud', 'Wat doe je precies?': 'wat' }],
    gevaar: ['neutraal', 'Niet als je doet wat je afgesproken hebt. Er is er altijd een die alleen maar oplet.',
      'Die doet niks anders. Die mag ook niet helpen tillen.', {
     'Ook niet eventjes?': 'even', 'Dat lijkt me een zware baan.': 'opletten' }],
    koud: ['blij', 'Eindelijk een normaal mens. Ja. Mijn rug is warm, mijn tenen zijn van iemand anders.', {
     'Helpt er iets tegen?': 'soep', 'Wat doe je dan, daar buiten?': 'wat' }],
    wat: ['neutraal',
      'Alles wat overdag niet kan, want dan rijden ze. Dus we wachten op de laatste trein, en dan is het van ons. Een paar uur.', {
     'En dan moet het af.': 'af', 'Hoe is het daar, zo laat?': 'nacht' }],
    even: ['boos', 'Juist dan niet. Eventjes is het gevaarlijkste woord dat we hebben. Er hangt bij ons een potje. Wie het zegt, betaalt.',
      { 'Hoeveel zit erin?': 'eindpot', 'Ik zeg het dus twintig keer per dag.': 'eindeven' }],
    opletten: ['neutraal',
      'De zwaarste. Je staat stil en je kijkt, en als het goed gaat, is er niks gebeurd. En dan moet je blij zijn met niks.', {
     'Heb jij dat gedaan?': 'eindniks', "Hoe is zo'n nacht dan?": 'nacht' }],
    nacht: ['blij', 'Je hoort alles. Een uil, een koelkast bij iemand thuis.',
      'En één keer een vos, die liep gewoon tussen de rails naar huis. Alsof hij had ingecheckt.', {
     'Prachtig.': 'eindvos', 'En dan word je weer moe.': 'soep' }],
    soep: ['blij', 'Gebakken eieren, om drie uur. Op een brandertje, met zijn zessen.',
      'Je kent iemand pas als je hem om drie uur een ei hebt zien bakken.', {
     'Waar praten jullie over?': 'eindsoep', 'Dat is een vriendschap.': 'eindzes' }],
    af: ['neutraal', 'Er is geen straks. De eerste trein komt gewoon.',
      'En dan sta je ernaast, vies en doodmoe, en hij rijdt over jouw werk. En hij hobbelt niet.', {
     'En dan ga je slapen.': 'eindslaap', 'Weten de mensen erin dat?': 'eindweten' }],
    eindpot: ['blij', 'Genoeg voor een barbecue. Vorig jaar twee. We zijn geen snelle leerlingen.',
      { weerzien: 'De barbecue was top. Iemand zei: ik ga even brood halen. Volgend jaar doen we het dus weer.' }],
    eindeven: ['blij', 'Dan ben je bij ons blut voor het eind van de maand. Let er maar op. Je hoort het nu overal.',
      { weerzien: 'En? Hoe vaak heb je eventjes gezegd, sinds de vorige keer? Zie je. Het zit overal.' }],
    eindniks: ['neutraal',
      'Elke derde week. Dan kom ik thuis en vraagt mijn vriendin: en? En dan zeg ik: niks. En dan zegt zij: heel goed.',
      { weerzien: 'Niks gebeurd, sinds de vorige keer. Mooier nieuws heb ik niet.' }],
    eindvos: ['neutraal', 'We hebben allemaal ons gereedschap stilgehouden. Niemand had dat gezegd. Tien man, muisstil, voor een vos.',
      { weerzien: 'De vos had er twee bij zich. Kleintjes. We stonden er weer bij als een stel tantes.' }],
    eindsoep: ['neutraal', 'Over niks. Kinderen, een schutting, of een hond spijt kan hebben. Om drie uur is alles even belangrijk.',
      { weerzien: 'We zijn eruit: een hond kan spijt hebben. Vier tegen twee. Het heeft drie nachten geduurd.' }],
    eindzes: ['neutraal',
      "Een van ons ging trouwen. Hij wilde eieren, om drie uur 's nachts. Zijn schoonfamilie begreep er niks van. Wij wel.",
      { weerzien: 'Er is een nieuwe bij ons. Hij nam yoghurt mee. Om drie uur! We hebben hem heel rustig uitgelegd hoe het zit.' }],
    eindslaap: ['neutraal', 'Om acht uur, met de gordijnen dicht. En dan gaat naast mij iemand een muurtje boren. Altijd.',
      { weerzien:
        "De buurman boort niet meer. Ik heb hem een gebakken ei gebracht. Om acht uur 's ochtends. Hij durfde geen nee te zeggen." }],
    eindweten: ['blij', 'Nee, en dat is prima. Alleen: als jij nu ergens zit en je koffie staat stil in de beker, dan was dat dus iemand.',
      { weerzien: 'Stond je koffie stil, de laatste keer? Graag gedaan. Doe ik namens zijn zessen.' }],
  }),

  gesprek('wissel-en-ijs', { over: 'storing', rol: 'spoor', titel: 'Een wissel in de vrieskou', als: { weer: ['sneeuw', 'koud'] } }, {
    begin: ['neutraal', 'Mooi weertje, zeggen de mensen. Ik hoor alleen maar: wissel, wissel, wissel.', {
     'Wat is er dan met een wissel?': 'wissel', 'Ik vind het ook gewoon mooi.': 'mooi' }],
    mooi: ['blij', 'Is het ook. Zondag ga ik met de slee. Vandaag ben ik ertegen. Een mens moet zijn meningen kunnen scheiden.', {
     'Waarom ertegen?': 'wissel', 'Je hebt een slee?': 'slee' }],
    wissel: ['neutraal',
      'Dat stuk rails moet heen en weer kunnen. En daar zit een spleet. Valt daar een klont ijs in, dan kan hij niet meer dicht.', {
     'Eén klont?': 'klont', 'Daar is toch verwarming voor?': 'warm' }],
    warm: ['blij', 'Zeker! Er zit verwarming op, gas of stroom.',
      'Maar dan komt er een trein langs met een halve ijsberg onder zijn buik. En die laat precies daar los.', {
     'Natuurlijk precies daar.': 'klont', 'En dan?': 'bezem' }],
    klont: ['neutraal',
      'Zo groot als een pak melk is genoeg. Er staan dan duizend mensen stil voor iets wat bij jou thuis in het glas gaat.', {
     'Kun je dat uitleggen aan die duizend?': 'uitleg', 'Hoe krijg je hem eruit?': 'bezem' }],
    bezem: ['blij', 'Met een bezem. Echt. Miljoenen aan techniek, en aan het eind sta ik daar met een bezem van een tientje.', {
     'Dat stelt me gerust.': 'eindbezem', 'Moet je er dan snel bij zijn?': 'uitleg' }],
    uitleg: ['neutraal',
      "Mijn schoonzus zat een keer in zo'n trein. Ze belde: weet jij wat er is? En ik zei: ja, ik sta er met mijn knieën in.", {
     'Wat zei ze?': 'eindschoon', 'Dan heb je het gauw gefikst.': 'eindknie' }],
    slee: ['blij', 'Van hout, met ijzers eronder. Die heb ik gewaxt. Ik ben de enige vader op die heuvel met kennis van glijdend staal.', {
     'En, win je?': 'eindslee', 'En morgen weer de wissels.': 'uitleg' }],
    eindbezem: ['blij', 'Mij ook. Een bezem heeft geen storing. Hij heeft hooguit een splinter.',
      { weerzien: 'De bezem is vernieuwd. Alleen de steel nog, en vorig jaar alleen het andere stuk. Dus het is nog dezelfde.' }],
    eindschoon: ['blij', 'Ze riep door de hele coupé: MIJN ZWAGER IS ERMEE BEZIG. Er schijnt geklapt te zijn. Voor mij, door dubbel glas.',
      { weerzien: 'Mijn schoonzus vertelt het nu op elke verjaardag. De klont is inmiddels zo groot als een koelkast.' }],
    eindknie: ['neutraal', 'Elf minuten. En weet je wat ik kreeg toen ze voorbijreden? Eén kind dat zwaaide. Daar doe je het dan voor, hè.',
      { weerzien: 'Koud genoeg voor je? Als je straks in de trein zit en je ziet iemand met een bezem: zwaaien.' }],
    eindslee: ['neutraal',
      'Vorige week van een meisje van zes verloren. Op een vuilniszak. Ik heb die zak bekeken. Daar zit niks bijzonders aan.',
      { weerzien: 'Ik heb nu zelf ook een vuilniszak. Verloren. Het lag dus niet aan de zak.' }],
  }),
];
