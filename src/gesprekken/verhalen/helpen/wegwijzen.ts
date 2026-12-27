import { gesprek } from '@/lib/gesprek/schrijf';

/** Toeristen die iets zoeken wat in Delft echt bestaat. Wijs je verkeerd, dan kom je ze later nog eens tegen. */
export default [
  gesprek('weg-scheve-kerk',
    { over: 'delft', titel: 'Welke kerk staat er scheef?', kenmerk: 'toerist', leeftijd: ['jong',
      'volwassen', 'oud'], als: { station: ['DT'], gebeurt: 'wegvraag' } }, {
    begin: ['blij', 'Pardon! Ik zoek de scheve kerk.', 'Er zijn er hier twee met een toren, en ik durf bij geen van beide te leunen.', {
     'Dat is de Oude Kerk.': 'oude', 'Dat is de Nieuwe Kerk.': 'nieuwe', 'Waarom die scheve?': 'waarom' }],
    waarom: ['blij', 'Mijn broer heeft een foto van de toren van Pisa. Die hangt al jaren boven zijn bank. Ik wil een scheve terug.', {
     'Dan zoek je de Oude Kerk.': 'oude', 'Dan zoek je de Nieuwe Kerk.': 'nieuwe', 'Hangt die foto recht?': 'recht' }],
    recht: ['verbaasd', 'Nee! Dat is het rare. De foto hangt scheef, en nu staat de toren recht. Niemand durft het hem te zeggen.', {
     'En jij zoekt de Oude Kerk.': 'oude', 'En jij zoekt de Nieuwe Kerk.': 'nieuwe' }],
    oude: ['blij', 'De Oude. Die met die vier kleine torentjes boven op de hoeken? Hij kijkt een beetje over de gracht.', {
     'Precies die.': 'goed', 'Of was het de Nieuwe?': 'twijfel' }],
    nieuwe: ['neutraal', 'De Nieuwe, op de Markt? Die is zo hoog, daar krijg ik kramp van. Maar hij lijkt mij zo recht.', {
     'Van dichtbij zie je het.': 'fout', 'O nee, het is de Oude.': ['goed', 'Gelukkig! Ik zag mijzelf al leunen tegen niets.'] }],
    twijfel: ['neutraal', 'Nu weet ik het niet meer. En jij ook niet, geloof ik. Zullen we allebei even heel diep nadenken?', {
     'De Oude. Zeker weten.': 'goed', 'De Nieuwe. Zeker weten.': 'fout', 'Ik weet het echt niet.': 'onbekend' }],
    goed: ['blij', 'De Oude Kerk dus. Ik ga eronder staan, en dan houd ik mijn hoofd schuin tot het klopt.', 'Dank u wel!',
      { weerzien: 'Hij staat zo scheef! Mijn broer heeft al drie keer gebeld. Hij wil zijn foto omhangen.' }],
    fout: ['blij', 'De Nieuwe Kerk dus! Ik ga hem meteen fotograferen, van heel dichtbij. Dank u!',
      { weerzien: 'U bent het! Van de scheve kerk! Daar wil ik het straks graag even over hebben.' }],
    onbekend: ['blij', 'Dat is eerlijk. Ik loop gewoon door tot er iets omvalt. Dank u wel!',
      { weerzien: 'Ik heb hem zelf gevonden! Het was de Oude Kerk. Nu weten we het allebei.' }],
  }),

  gesprek('weg-graf-van-de-prins', {
    over: 'delft', titel: 'Op zoek naar Willem van Oranje', kenmerk: 'toerist', leeftijd: ['oud'],
    als: { station: ['DT'], gebeurt: 'wegvraag' },
  }, {
    begin: ['blij', 'Dag! Mag ik iets vragen?', 'Ik zoek Willem van Oranje. Of nou ja, zijn graf. Ik ben een beetje laat, ik weet het.', {
     'Dat is in de Nieuwe Kerk.': 'nieuwe', 'Dat is in de Oude Kerk.': 'oude', 'Een paar eeuwen maar.': 'laat' }],
    laat: ['blij', 'Het verkeer zat tegen.',
      "Mijn kleindochter doet er een spreekbeurt over. En ik moet foto's sturen. Zij heeft het zo geregeld.", {
     'Zoek de Nieuwe Kerk.': 'nieuwe', 'Zoek de Oude Kerk.': 'oude', 'Wat wil ze weten?': 'spreek' }],
    spreek: ['blij', 'Of hij aardig was. Dat staat nergens, zegt ze. Alles staat er, met jaartallen en al. En dat niet.', {
     'Vraag het bij de Nieuwe Kerk.': 'nieuwe', 'Vraag het bij de Oude Kerk.': 'oude' }],
    nieuwe: ['neutraal', 'De Nieuwe Kerk. Dat is die hoge, aan de Markt? Tegenover het stadhuis?', {
     'Ja, die.': 'goed', 'Nee, die staat aan de gracht.': 'gracht' }],
    oude: ['neutraal', 'De Oude Kerk? Ik had iets anders in mijn boekje staan. Maar u woont hier vast, en dat boekje niet.', {
     'Vertrouw mij maar.': 'fout', 'Wat staat er in dat boekje?': 'boekje' }],
    gracht: ['verbaasd', 'Aan de gracht? Maar daar staat toch de Oude? Nu ben ik er zelf bijna in gelopen, in die gracht.', {
     'U hebt gelijk, de Markt.': 'goed', 'Nee hoor, gewoon de gracht.': 'fout' }],
    boekje: ['blij', 'Hier: "Nieuwe Kerk." Met een streep eronder, en een hartje. Dat laatste is van mijn kleindochter.', {
     'Dan heeft zij gelijk.': 'goed', 'Boekjes hebben het vaak mis.': 'fout', 'Ik weet het niet meer.': 'onbekend' }],
    goed: ['blij', 'De Nieuwe Kerk, aan de Markt. Ik maak daar een foto van zijn gezicht, en dan mag zij het zeggen. Dank u!',
      { weerzien: 'Ze heeft de foto bekeken. "Aardig, maar moe," zegt ze. Zo gaat het in de spreekbeurt.' }],
    fout: ['blij', 'Dan loop ik naar de Oude Kerk. Spannend! Ik stuur haar vast een berichtje dat ik er bijna ben.',
      { weerzien: 'Dag! Ik ken u nog. En mijn kleindochter kent u inmiddels ook. We spreken elkaar zo wel even.' }],
    onbekend: ['blij', 'Geeft niets, kind. Een boekje heeft ook zijn trots. Ik volg het hartje gewoon.',
      { weerzien: 'Het hartje had gelijk. Hij ligt in de Nieuwe Kerk, met een hondje aan zijn voeten.' }],
  }),

  gesprek('weg-weer-bij-verkeerde-kerk',
    { over: 'delft', titel: 'Terug van een kerk die recht stond', kenmerk: 'toerist', leeftijd: ['jong',
      'volwassen', 'oud'], als: { plek: ['stad', 'buiten'], na: 'weg-scheve-kerk/fout' } }, {
    begin: ['neutraal', 'Eén vraag.', 'Ik heb bij de Nieuwe Kerk een uur met mijn hoofd schuin gestaan. Wat had ik daar moeten zien?', {
     'Oei. Het was de Oude.': 'oei', 'Leunde je zelf niet?': 'leun', 'Stond hij niet scheef?': 'recht' }],
    oei: ['verbaasd', "De Oude! Dus ik heb dertig foto's van een heel rechte toren. Weet u hoe saai dat is, bij de zesde?", {
     'Houd de camera scheef.': 'scheef', 'Het spijt me.': 'spijt' }],
    leun: ['blij', 'Op het laatst wel. Er kwam iemand vragen of ik hulp nodig had. En daarna nog een, met een glas water.', {
     'Aardige mensen hier.': 'aardig', 'Dat komt door mij. Sorry.': 'spijt' }],
    recht: ['neutraal', 'Kaarsrecht. Ik heb er een ander bij gehaald, en die zag het ook niet. Nu staan we op elkaars foto.', {
     'Dan heb je een vriend.': 'aardig', 'Het was de Oude Kerk.': 'oei' }],
    scheef: ['blij', 'Maar… dat is vals spelen.', 'Dat is briljant! Mijn broer ziet het verschil toch nooit. Zijn bank staat ook scheef.', {
     'Dan klopt het weer.': 'eindvals', 'Ga toch ook nog even kijken.': 'eindoude' }],
    spijt: ['blij', 'Ach. Het was ook een mooie kerk. En ik heb nu een heel losse nek. Daar betaal ik thuis voor.', {
     'Zal ik nu goed wijzen?': 'eindoude', 'Dus eigenlijk… graag gedaan?': 'eindnek' }],
    aardig: ['blij', 'We gaan samen soep eten. Zij komt uit Groningen, en ze zoekt een molen. Die staat bij u vast ook ergens anders.', {
     'Dat zeg ik maar niet.': 'eindnek', 'Zoek eerst de Oude Kerk.': 'eindoude' }],
    eindvals: ['blij', 'Ik houd hem een beetje naar links. En u weet van niets. Zo heeft iedereen zijn scheve toren.',
      { weerzien: 'De foto hangt er. Hij hangt scheef, dus de toren staat weer recht. Ik geef het op.' }],
    eindoude: ['blij', 'De Oude Kerk, met de vier torentjes op de hoeken. Nu schrijf ik het op. Met uw gezicht erbij getekend.',
      { weerzien: 'Gevonden! Hij is prachtig scheef. Ik heb u vergeven, bij de tweede foto al.' }],
    eindnek: ['blij', 'Nou, graag gedaan dan. Maar de volgende keer vraag ik het aan een duif.',
      { weerzien: 'Ik vroeg het aan een duif. Die liep meteen de goede kant op. Ik zeg verder niks.' }],
  }),

  gesprek('weg-weer-prins-niet-thuis',
    { over: 'delft', titel: 'De prins lag er niet', kenmerk: 'toerist', leeftijd: ['oud'], als: { plek: ['stad',
      'buiten'], na: 'weg-graf-van-de-prins/fout' } }, {
    begin: ['neutraal', 'Daar bent u!', 'Ik was in de Oude Kerk. Willem niet. Ik heb het twee keer gevraagd, voor de zekerheid.', {
     'Hij ligt in de Nieuwe.': 'nieuwe', 'Wie lag er dan wel?': 'wie', 'Was uw kleindochter boos?': 'boos' }],
    nieuwe: ['neutraal', 'Dat zei die mevrouw daar ook. Heel vriendelijk. Ze zei: u bent al de derde. Stuurt u iedereen die kant op?', {
     'Nee, alleen u. Sorry.': 'sorry', 'Zo blijft het daar druk.': 'druk' }],
    wie: ['blij', 'Vermeer! Van dat meisje met die parel.',
      'Dus ik heb hem maar gefotografeerd. Zijn steen, dan. Je moet toch íets sturen.', {
     'En wat zei ze?': 'boos', 'Dat is een mooie ruil.': 'ruil' }],
    boos: ['blij', 'Ze stuurde: "Dit is een schilder." Met een punt erachter. Ze is negen. Die punten zijn niet mals.', {
     'Au. Sorry.': 'sorry', 'Laat haar over hem vertellen.': 'ruil' }],
    sorry: ['blij', 'Het is u vergeven. Ik heb een schilder gezien en een beetje gelopen. Dat moest toch, van de dokter.', {
     'Dan nu naar de Markt.': 'eindprins', 'Zal ik haar iets schrijven?': 'eindbrief' }],
    druk: ['verbaasd', 'Aha! Dus dat is het. U krijgt daar vast een kaarsje voor. Nou, ik vind het een sterk systeem.', {
     'Het was echt per ongeluk.': 'eindprins', 'Niet doorvertellen.': 'eindbrief' }],
    ruil: ['blij', 'Ze denkt erover na. Een prins heeft iedereen al gehad, in haar klas. Een schilder met elf kinderen nog niemand.', {
     'Dat wordt een tien.': 'eindtien', 'En Willem dan?': 'eindprins' }],
    eindprins: ['blij', 'Ik ga er nu heen. De Nieuwe Kerk, aan de Markt, die hoge. En ik vraag het onderweg aan niemand meer.',
      { weerzien: 'Hij was er! Heel rustig ook. Ik heb gezegd dat hij de groeten had van de Oude Kerk.' }],
    eindbrief: ['blij', 'Schrijf maar: "Beste Noor, het lag echt aan mij." Dat hang ik op de koelkast.',
      { weerzien: 'Het briefje hangt er. Mijn man heeft er nu ook een gemaakt. Zonder reden, zei hij, voor later.' }],
    eindtien: ['blij', 'Dat denk ik ook. En dan zeg ik: zie je wel, daarvoor liep ik verkeerd.',
      { weerzien: 'Een negen en een half! Het halfje ging eraf omdat ze niet wilde stoppen.' }],
  }),
];
