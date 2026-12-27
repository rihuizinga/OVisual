import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die de kat van Delft vandaag zagen. Waar ze zat, klopt met haar plek van die dag. */
export default [
  gesprek('kat-kijkt-streng',
    { over: 'delft', titel: 'De kat die iedereen kent', leeftijd: ['volwassen', 'oud'], als: { plek: ['stad'], kat: true } }, {
    begin: ['blij', 'Heb jij de kat al gezien vandaag?', 'Ik wel. Ze keek naar me alsof ik nog iets moest inleveren.', {
     'Welke kat?': 'welke', 'Waar zat ze?': 'waar', 'Moest je dat ook?': 'inleveren' }],
    welke: ['verbaasd', 'Dé kat! Van iedereen, en van niemand. Ze heeft zeven namen, en ze luistert naar geen ervan.', {
     'Welke namen?': 'namen', 'En waar is ze nu?': 'waar' }],
    waar: ['blij', 'Ze zat vandaag {kat}.', 'Heel stil, met haar poten netjes naast elkaar. Alsof ze op een foto wachtte.', {
     'Dan ga ik daar kijken.': 'eindkijk', 'Kun je haar aaien?': 'aaien' }],
    inleveren: ['neutraal', 'Dat dacht ik wel. Ik heb al mijn zakken nagekeken. Ik had een bonnetje, en dat heb ik haar laten zien.', {
     'En was dat goed?': 'bon', 'Waar was dat?': 'waar' }],
    namen: ['blij', 'Mies, Burgemeester, Tante Truus… De kinderen zeggen Soep. Vraag niet waarom, dat weten zij ook niet meer.', {
     'Soep past het best.': 'aaien', 'Burgemeester, natuurlijk.': 'burg' }],
    aaien: ['neutraal', 'Eén keer. Dan is het op. Je krijgt één aai per dag, en als je niet oplet, heeft iemand anders hem al gehad.', {
     'Dan ben ik er snel bij.': 'eindkijk', 'Heb jij hem vandaag gehad?': 'eindaai' }],
    bon: ['blij', 'Ze legde haar poot erop. Dat is zo goed als een stempel. Ik liep daarna heel anders.', {
     'Bewaar dat bonnetje.': 'eindbon', 'Zij regelt het hier.': 'burg' }],
    burg: ['blij', 'Precies! Ze loopt elke dag haar ronde. Overal even kijken, nergens iets zeggen. Zo hoort besturen.', {
     'Ik zou op haar stemmen.': 'eindstem', 'Waar begint die ronde?': 'eindkijk' }],
    eindkijk: ['blij', 'Probeer het {kat}.', 'Rustig aan komen lopen, en niet staren. Dat doet zij al.',
      { weerzien: 'En, heb je haar gezien? Ze zit elke dag ergens anders. Je moet opletten, met haar.' }],
    eindaai: ['blij', 'Ja. Vanochtend, om tien voor negen. Het spijt me. Of nee, eigenlijk helemaal niet.',
      { weerzien: 'Vandaag was ik te laat. Er stond een meneer te glimmen met zijn hand nog in de lucht.' }],
    eindbon: ['blij', 'Hij hangt al in een lijstje. "Goedgekeurd," heb ik eronder geschreven. Voor mijn moeder.',
      { weerzien: 'Ik had weer een bonnetje bij me. Ze keek er niet eens naar. Ik moet blijkbaar meer kopen.' }],
    eindstem: ['blij', 'Ze doet niet mee. Ik heb het gevraagd. Ze ging met haar rug naar me toe zitten, en dat is ook een standpunt.',
      { weerzien: 'Er hing een briefje bij ons in de straat: "Stem Soep." Ik weet van niks.' }],
  }),

  gesprek('kat-volgt-mij',
    { over: 'grappig', titel: 'Achtervolgd door een kat', leeftijd: ['jong', 'volwassen'], als: { plek: ['stad'], kat: true } }, {
    begin: ['verbaasd', 'Ruik ik naar vis? Eerlijk zeggen.', 'De kat van Delft liep net een hele straat achter me aan.', {
     'Een beetje.': 'beetje', 'Welke straat?': 'plek', 'Misschien vindt ze je leuk.': 'leuk' }],
    beetje: ['verdrietig', 'Ik wist het. Het is die ene boterham. Van dinsdag. Die ligt nog ergens op mijn kamer, en hij heeft gewonnen.', {
     'Dan ruikt ze goed.': 'leuk', 'Ga hem zoeken.': 'zoek' }],
    plek: ['blij', 'Het begon {kat}.', 'Ik keek om, zij keek weg. Ik liep, zij liep. Net een film, alleen dan met een staart.', {
     'En toen keek je weer om?': 'om', 'Dat noem je schaduwen.': 'film' }],
    leuk: ['blij', 'Mij? Ze vindt niemand leuk. Dat is juist het mooie aan haar. Mensen zijn voor haar een soort meubels.', {
     'Dan ben jij een fijne stoel.': 'stoel', 'Maar ze liep wel met je mee.': 'plek' }],
    zoek: ['neutraal',
      'Mijn huisgenoot zegt: niet zoeken, dan schrikt hij. Wij hebben nu een afspraak met die boterham. Hij links, wij rechts.', {
     'En als de kat op bezoek komt?': 'eindkat', 'Doe een raam open.': 'eindraam' }],
    om: ['blij', `Toen zat ze daar, met één poot omhoog, zich te wassen. "Ik? Ik was hier de hele dag al." Zo'n gezicht.`, {
     'Ze is goed.': 'film', 'En nu ben je haar kwijt?': 'eindkwijt' }],
    film: ['blij', 'Ik ben de slechterik, denk ik. Die met de vis. Aan het eind blijkt de kat de baas van alles.', {
     'Dat is ze ook.': 'eindkwijt', 'Wie speelt de boterham?': 'eindkat' }],
    stoel: ['blij', 'Dat is het aardigste wat iemand deze week tegen me heeft gezegd. Ik had een heel slechte week.', {
     'Zachte zitting, ook.': 'eindstoel',
      'Hoezo slecht?': ['eindstoel', 'Mijn wasmachine, mijn tentamen, mijn boterham. In die volgorde.'] }],
    eindkat: ['blij', 'Dan heeft ze eindelijk een zaak die haar waardig is. Ik leg de sleutel onder de mat.',
      { weerzien: 'Ze is geweest! De boterham is weg, en onze kamer ruikt naar respect.' }],
    eindraam: ['blij', 'Hij zit in het raam. Nu ja, op de vensterbank. Hij heeft een beetje uitzicht nodig, zegt mijn huisgenoot.',
      { weerzien: 'Er kwam een meeuw voor de boterham. Hij keek, en hij ging weer. Zo erg is het.' }],
    eindkwijt: ['blij', 'Kijk maar niet achter je. Ze is er niet.', 'Of ze is er wel, en dan is ze gewoon heel goed.',
      { weerzien: 'Zit ze achter me? Nee? Dan wil ze dat je dat zegt.' }],
    eindstoel: ['blij', 'Dank je. Ik ga nu heel stil in het gras zitten. Kijken of er iemand op me springt.',
      { weerzien: 'Ze sprong! Op mijn knie! Vier tellen! Ik heb nog dezelfde broek aan.' }],
  }),

  gesprek('kat-op-de-vensterbank',
    { over: 'dagelijks', titel: 'Ze komt altijd om vier uur', leeftijd: ['oud'], als: { plek: ['stad'], kat: true } }, {
    begin: ['neutraal', 'Als je die kat ziet, zeg dan dat de vis klaarstaat.', 'Ze komt altijd om vier uur, en gisteren kwam ze niet.', {
     'Is ze van jou?': 'jou', 'Was je ongerust?': 'ongerust', 'Ik zal het zeggen.': 'zeg' }],
    jou: ['blij',
      'Van mij? Nee hoor. Ze eet bij mij, ze slaapt bij mij, en ik heb een mandje voor haar gekocht. Verder kennen we elkaar niet.', {
     'Dat klinkt als van jou.': 'bakker', 'Heeft ze meer adressen?': ['bakker', 'Daar vraag je me wat.'] }],
    ongerust: ['verdrietig',
      'Een beetje. Ik heb drie keer de deur opengedaan. De buren dachten dat ik bezoek kreeg. Toen kwamen ze maar zelf.', {
     'Dat was toch ook fijn?': 'buren', 'Is ze vandaag gezien?': 'gezien' }],
    zeg: ['blij', 'Dank je. Praat maar gewoon, ze verstaat alles. Ze doet er alleen niks mee. Daar moet je tegen kunnen.', {
     'Dat herken ik van thuis.': 'buren', 'Waar vind ik haar?': 'gezien' }],
    bakker: ['blij', 'Ik ben er pas achter. De bakker denkt dat ze van hem is, en de kapper ook.',
      'Zij heeft drie avondmaaltijden. En ik maar opscheppen.', { 'Slimme kat.': 'slim', 'Voelde je je bedrogen?': 'bedrogen' }],
    buren: ['blij', 'Met een fles limonade. We zaten de hele avond op de uitkijk. Ze zou eens moeten weten wat ze heeft aangericht.', {
     'Dat weet ze best.': 'slim', 'Doe dat vaker.': 'eindburen' }],
    gezien: ['blij', 'Ja, een jongen zag haar {kat}.', 'Ze zat er breeduit, zei hij. Dus ze is niet zielig. Ze is uithuizig.', {
     'Ik breng de boodschap over.': 'eindvis', 'Ben je opgelucht?': 'eindburen' }],
    slim: ['neutraal', 'Ze is nooit naar school geweest, en ze heeft drie huizen. Ik ken mensen die het andersom hebben gedaan.', {
     'Bied haar een vierde maaltijd.': 'eindslim', 'Eet je vis vanavond zelf.': 'eindvis' }],
    bedrogen: ['blij', 'Eén avond. Toen dacht ik: ze kan overal eten. En dan komt ze toch om vier uur bij mij. Ik ben haar voorgerecht.', {
     'Het belangrijkste gerecht.': 'eindslim', 'Of het toetje.': ['eindslim', 'Het toetje! Nog beter.'] }],
    eindburen: ['blij', 'Een klein beetje. Ik zet vanavond voor de zekerheid vier glazen neer. En één schoteltje.',
      { weerzien: 'Ze kwam om vier uur, precies. De buren kwamen om vijf over vier. Ik heb het drukker dan ooit.' }],
    eindvis: ['blij', 'Zeg erbij dat het zalm is. Dat had ik er eerst niet bij willen zeggen, maar het gaat nu om het geheel.',
      { weerzien: 'Heb je het gezegd, van de zalm? Ze was er om kwart voor vier! Ze was nog nooit te vroeg.' }],
    eindslim: ['blij', 'Weet je, zo vertel ik het voortaan. En dan laat ik de zalm even vallen, in de zin.',
      { weerzien: 'De bakker en ik hebben haar samen zien eten. Bij de kapper. We hebben elkaar een hand gegeven.' }],
  }),
];
