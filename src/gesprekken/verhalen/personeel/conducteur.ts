import { gesprek } from '@/lib/gesprek/schrijf';

/** De conducteur: op het perron voor vertrek, en onderweg in de trein. */
export default [
  gesprek('fluitje', { over: 'treinen', rol: 'conducteur', titel: 'Wat het fluitje betekent', als: { plek: ['perron'] } }, {
    begin: ['neutraal/fluiten', 'Zeg eens eerlijk. Wat doe jij als je dit fluitje hoort?', {
     'Rennen.': 'rennen', 'Stilstaan, natuurlijk.': 'stil',
      'Schrikken.': ['rennen', 'Ja, en daarna? Daarna ga je rennen. Iedereen gaat rennen.'] }],
    stil: ['verbaasd', 'Dan ben je de eerste. Echt waar. Ik zou je een lintje geven als ik er een had.', {
     'Wat doet de rest dan?': 'rennen', 'Wat betekent het precies?': 'betekent' }],
    rennen: ['blij', 'Zie je! Je hoort een fluit en je benen zeggen: nog net. Terwijl ik bedoel: níét meer.', {
     'Dus het is geen startschot?': 'betekent', 'En als ik het toch haal?': 'toch' }],
    betekent: ['neutraal',
      'Voor mij betekent het: we gaan zo dicht en weg, niet meer instappen. Dan zit er nog heel even tussen, en die tijd heb ik nodig.', {
     'Waarvoor?': 'kijken', 'Dat wist ik dus echt niet.': 'echt' }],
    toch: ['boos', 'Dan sta jij blij te hijgen en ik heb mijn hart in mijn keel. Ik zie een arm en een deur, jij ziet een trein.', {
     'Zo had ik het nooit bekeken.': 'kijken', 'Is het weleens misgegaan?': 'mis' }],
    kijken: ['neutraal/kijken', 'Kijken. Hele perron langs. Kinderwagens, jassen, een hond die nog buiten staat terwijl het baasje al zit.',
      { 'Is dat gebeurd, van die hond?': 'hond', 'Best een verantwoording.': 'mis' }],
    mis: ['neutraal', 'Een jas ertussen, één keer. Niemand gewond, jas wel. Maar ik voel hem nog als ik mijn ogen dichtdoe.', {
     'Daarom fluit je zo hard.': 'eindhard', 'Wat deed de eigenaar?': 'eindjas' }],
    hond: ['blij',
      'Een teckel. Zat keurig te wachten, alsof hij een andere trein moest hebben. Ik heb het fluitje uit mijn mond laten vallen.', {
     'En kwam het goed?': 'eindhond', 'Misschien moest hij ook een andere.': 'eindander' }],
    eindhard: ['neutraal', 'Ja. Mensen vinden het soms bot. Het is het tegenovergestelde.',
      { weerzien: 'Kijk, je staat stil! Ik heb nog niet eens gefloten. Goed zo.' }],
    eindjas: ['blij',
      'Die vroeg of ik een kwitantie had voor een mouw. Ik heb hem een kop koffie gegeven, daar had ik wél een bonnetje van.',
      { weerzien: 'Die meneer van de mouw heeft een korte jas gekocht. Hij liet het zien, op het perron. Hij draaide zelfs een rondje.' }],
    eindhond: ['blij', 'Tuurlijk. Baasje eruit, hond erin, baasje erin. Twee minuten te laat en een hele coupé die klapte.',
      { weerzien: 'De teckel was er weer. Hij stapte als eerste in. Hij leert sneller dan de meeste mensen.' }],
    eindander: ['blij', 'Dan spijt het me. Dan heeft hij door mij zijn afspraak gemist.',
      { weerzien: 'Ik heb het aan de teckel gevraagd, of hij verkeerd zat. Hij wilde er niks over kwijt.' }],
    echt: ['blij',
      "Bijna niemand! Mijn eigen moeder niet eens. Die dacht dat ik floot omdat ik er zin in had. Ze vond het zo'n vrolijk beroep.", {
     'Heb je het haar uitgelegd?': 'moeder', 'Waar heb je die tijd dan voor nodig?': 'kijken' }],
    moeder: ['blij',
      'Ja. En toen zei ze: o, dan heb ik jarenlang voor niks gerend. Ze is vierenzeventig. Ze heeft nog nooit een trein gemist.', {
     'Dan is ze hartstikke fit.': 'eindfit', 'Is er weleens iets misgegaan?': 'mis' }],
    eindfit: ['blij', 'Door mij! Door dat fluitje! Ik heb haar er een gegeven, voor haar verjaardag. Mijn vader is er minder blij mee.',
      { weerzien:
        'Mijn moeder fluit nu voor het eten. Mijn vader blijft altijd zitten. Hij zegt: het betekent dat ik níét meer mag instappen.' }],
  }),

  gesprek('eindpunt-slapers',
    { over: 'treinen', rol: 'conducteur', titel: 'Wie er blijft liggen op het eindpunt',
      als: { speler: 'zit', plek: ['trein'], uur: [18, 3] } }, {
    begin: ['neutraal', 'Jij zit nog rechtop. Mooi. Dan hoef ik jou straks niet wakker te maken.', {
     'Moet je dat vaak doen?': 'vaak', 'Ik was er bijna.': 'bijna' }],
    vaak: ['neutraal', 'Elke avond wel. Op het eindpunt loop ik de hele trein door, en er blijft altijd iemand over.', {
     'Hoe doe je dat, wakker maken?': 'hoe', 'Worden ze weleens boos?': 'boos' }],
    hoe: ['blij',
      'Niet aanraken. Ik ga een stukje verderop zitten en ritsel met iets. Een krant werkte het best, maar wie heeft er nog een krant.', {
     'En als ritselen niet helpt?': 'naam', 'Waarom zo voorzichtig?': 'zacht' }],
    boos: ['neutraal', 'Zelden. Ze kijken me aan alsof ik in hun slaapkamer sta. Dat is ook een beetje zo, op dat moment.', {
     'Wat zeg je dan?': 'naam', 'Wie herinner je je nog?': 'zacht' }],
    naam: ['blij', 'Dan zeg ik: we zijn er. Niet: eindpunt. We zijn er, dat zei mijn vader ook altijd, na de vakantie.', {
     'Dan word je wel fijn wakker.': 'eindvader', 'En die niet hoeven te zijn waar ze zijn?': 'zacht' }],
    zacht: ['verdrietig', 'Er was een vrouw die nergens naartoe moest. Ze had een kaartje gekocht omdat het in de trein warm was.', {
     'Wat heb je gedaan?': 'gedaan', 'Dat is heftig.': 'heftig' }],
    gedaan: ['neutraal', 'Gebeld, met de opvang. En tot die er waren heb ik naast haar gezeten. Ze wilde alles weten van seinen.', {
     'Heb je haar nog gezien?': 'eindseinen', 'Dat hoort niet eens bij je werk.': 'eindwerk' }],
    eindvader: ['blij', 'Hij droeg me dan naar binnen, en ik deed of ik nog sliep. Dat doen ze in de trein ook, trouwens. Ik zie het heus.',
      { weerzien: 'Gisteren deed er iemand alsof. Ogen dicht, mondhoek omhoog. Ik zei: we zijn er, en ik kan je niet dragen.' }],
    eindseinen: ['blij', 'Een half jaar later. Ze stapte in, met een tas vol boodschappen, en ze zei: groen, hè. En dat klopte.',
      { weerzien:
        'Zij van de seinen heeft nu een kamer aan het spoor. Bewust. Ze zwaait, en ik knipper terug met de lampen. Nou ja, bijna.' }],
    eindwerk: ['neutraal',
      'Nee. Maar als ik doorloop, moet ik daar de hele terugweg aan denken. Zo ben ik er sneller vanaf, zeg ik altijd.',
      { weerzien: 'Jij zei dat het niet bij mijn werk hoorde. Ik heb het nagekeken. Er staat: zorg voor de reiziger. Dus.' }],
    bijna: ['blij', 'Dat zag ik. Je hoofd ging al een beetje scheef. Bij de meesten begint het met de onderlip.', {
     'Was mijn onderlip al weg?': 'lip', 'En als ik echt was gaan slapen?': 'hoe' }],
    lip: ['blij', 'Op een haar na. Er was eens een man die sliep met zijn mond open en zijn kaartje erin.',
      'Klaar voor controle. Zo keurig heb ik het nooit meer gezien.', {
     'Wat zei je tegen hem?': 'naam', 'Worden ze weleens boos?': 'boos' }],
    heftig: ['neutraal', 'Zij vond van niet. Ze zei: het is hier netjes, en er komt af en toe een station langs.',
      'Zo had ik mijn eigen trein nog nooit bekeken.', { 'En jij, wat deed je?': 'gedaan', 'Wilde ze praten?': 'praat' }],
    praat: ['neutraal', 'Over haar tuin. Die had ze al lang niet meer. Maar ze wist nog precies waar alles stond.',
      'We hebben hem helemaal afgelopen, van hek tot schuur.', { 'En daarna?': 'gedaan', 'Wat stond er bij het hek?': 'eindhek' }],
    eindhek: ['neutraal', 'Stokrozen. Donkerrood. Er staan er nu twee bij mij achter. Ik weet niet of ze dat weet. Ik hoop het een beetje.',
      { weerzien:
        'De stokrozen zijn uitgekomen, die donkerrode. Ik heb zaadjes in een zakje gedaan. Dat zit in mijn jas. Voor als ik haar zie.' }],
  }),

  gesprek('eerste-week-conducteur',
    { over: 'werk', rol: 'conducteur', leeftijd: ['jong'], titel: 'Pas een week conducteur', als: { plek: ['trein', 'perron'] } }, {
    begin: ['verbaasd', 'Vraag alsjeblieft iets makkelijks. Ik doe dit pas een week.', {
     'Hoe laat is het?': 'makkelijk', 'Hoe bevalt het?': 'bevalt', 'Wat is de moeilijkste vraag tot nu toe?': 'moeilijk' }],
    makkelijk: ['blij', 'Het is {tijd}! Die wist ik!', 'Dank je. Eerlijk, dank je. Dat had ik nodig na die mevrouw van net.', {
     'Wat vroeg die dan?': 'moeilijk', 'Hoe gaat het verder?': 'bevalt' }],
    bevalt: ['blij',
      "Ik loop de hele dag en ik praat de hele dag, en 's avonds zeg ik thuis niks meer. Mijn moeder dacht dat ik ruzie had.", {
     'Wat is het leukste?': 'omroep', 'En het engste?': 'moeilijk' }],
    moeilijk: ['verbaasd',
      'Of ik wist waarom ze zich zo voelde. Ze keek naar buiten en ze vroeg het gewoon. Mij. Ik heb een cursus gehad over deuren.', {
     'Wat zei je?': 'antwoord', 'Dat had ik ook niet geweten.': 'antwoord', 'En buiten zulke vragen?': 'omroep' }],
    omroep: ['blij', 'Omroepen. De eerste keer zei ik: dames en heren, dit is mijn moeder.',
      'Ik bedoelde: dit is mijn eerste keer. En toen was ik het kwijt.', {
     'En je moeder?': 'moeder', 'Hoe reageerde de trein?': 'eindlach' }],
    antwoord: ['neutraal', 'Ik zei: ik weet het niet, mevrouw, maar ik kom over tien minuten weer langs.',
      'En toen ik kwam, had ze een mandarijn voor me bewaard.', {
     'Dat was het goede antwoord.': 'eindmandarijn', 'Heeft ze nog iets gezegd?': 'eindgezegd' }],
    moeder: ['blij', 'Die zat erin! Echt! Achteraan, met een vriendin en een thermoskan. Ze is opgestaan en heeft gezwaaid naar iedereen.',
      { 'Zou ik ook doen, als moeder.': 'eindtrots', 'Ik zou onder een bank kruipen.': 'eindbank' }],
    eindlach: ['blij', 'Ze zeiden dag tegen haar. Een hele coupé. Dag mam. Ik moest op de trap gaan zitten.',
      { weerzien: 'Weet je nog, dag mam? Er is een vaste reiziger die dat nu elke ochtend zegt. Tegen mij.' }],
    eindmandarijn: ['neutraal', 'Denk je? Er stond niks over in het boek. Ik heb alle hoofdstukken nagekeken, die avond.',
      { weerzien: 'Ik doe het nu drie maanden. Ik zeg nog steeds vaak dat ik het niet weet. En dan kom ik terug.' }],
    eindgezegd: ['neutraal',
      'Bij het uitstappen. Ze zei: het zakt alweer. En ik zei: fijne dag nog. En ik meende het zo hard dat het gek klonk.',
      { weerzien: 'Die mevrouw van de mandarijn zat er weer. Ze vroeg of ík me goed voelde. Dat vond ik een goeie ruil.' }],
    eindtrots: ['blij',
      'Ze heeft een foto van mij in uniform laten afdrukken op een kussen. Een groot kussen. Mijn vader leunt op mijn pet.',
      { weerzien: 'Mijn moeder reist nu elke zaterdag mee. Ze zegt dat het toeval is. Met een thermoskan voor twee.' }],
    eindbank: ['blij', 'Kon niet! Ik moest nog kaartjes controleren. Ook die van haar. En ze kon hem niet vinden!',
      { weerzien: 'Mijn moeder had haar kaartje wél, trouwens. In de thermostas. Ze heeft me twintig minuten laten zweten.' }],
  }),

  gesprek('slechte-dag-conducteur',
    { over: 'werk', rol: 'conducteur', leeftijd: ['volwassen', 'oud'], titel: 'Een conducteur na een rotdag', als: { uur: [15, 1] } }, {
    begin: ['neutraal', 'Als je een klacht hebt: rechts achteraan aansluiten. Grapje. Een beetje.', {
     'Lange dag?': 'lang', 'Ik wilde alleen dag zeggen.': 'dag' }],
    dag: ['verbaasd', 'Dag? Zomaar? … Dag. Sorry. Ik stond al schrap.', { 'Waarvoor?': 'schrap', "Zo'n dag dus.": 'lang' }],
    lang: ['neutraal', 'Tien uur op pad. Vanmiddag stond er iemand zo dicht op me te schreeuwen dat mijn pet scheef stond.', {
     'Waarover?': 'schrap', 'Gaat het wel?': 'gaat' }],
    schrap: ['boos', 'Over iets waar ik niks aan kon doen. Dat is het meestal. Ik heb de rails niet gelegd en het weer niet besteld.', {
     "Wat doe je op zo'n moment?": 'doen', 'Dat zou ik niet kunnen.': 'gaat' }],
    gaat: ['verdrietig',
      'Jawel. Maar het gaat mee naar huis, hè. Dan sta ik aardappels te schillen en dan geef ik hem alsnog antwoord. Hardop.', {
     'Wat zeg je dan tegen hem?': 'aardappel', 'Heb je iemand om het mee te delen?': 'maat' }],
    doen: ['neutraal',
      'Zachter praten. Hoe harder hij, hoe zachter ik. Op het laatst moest hij zijn hoofd bij me houden om me te verstaan.', {
     'Slim.': 'eindzacht', 'En dan ging het beter?': 'sorry' }],
    aardappel: ['blij', 'Hele goeie dingen! Scherp, kort, waardig. Mijn man zegt: jammer dat die aardappel er niks mee kan.', {
     'Bewaar ze voor de volgende.': 'eindpieper', 'Wat had je willen horen?': 'sorry' }],
    maat: ['neutraal', 'Mijn collega.',
      'We hebben een afspraak: als een van ons belt en zegt "wat eten jullie vanavond", dan moet de ander gewoon lang praten.', {
     'Mooie afspraak.': 'eindeten', 'Heb je al gebeld?': 'eindbel' }],
    sorry: ['neutraal',
      'Hij kwam terug. Drie haltes later. Hij zei niks, hij stak zijn hand uit. Zijn dochter lag in het ziekenhuis en hij was te laat.', {
     'Dan snap je het ineens.': 'eindsnap', 'Maar toch.': 'eindtoch' }],
    eindzacht: ['neutraal', 'Van mijn oma. Zij fluisterde als ze echt boos was. Dan zat het hele dorp rechtop.',
      { weerzien: 'Rustige dienst vandaag. Ik heb met niemand hoeven fluisteren.' }],
    eindpieper: ['blij', 'Ik ga ze opschrijven. Voor op de koelkast, boven het schilmesje.',
      { weerzien: 'We eten tegenwoordig vaker rijst. Mijn man vond het te gezellig worden met die aardappels.' }],
    eindeten: ['neutraal',
      'Vorige week praatte zij twintig minuten over een lasagne. Ze had helemaal geen lasagne. Ik was haar zo dankbaar.',
      { weerzien: 'Nu was ik aan de beurt. Ik heb een kwartier over andijvie gepraat. Ze lachte op het eind.' }],
    eindbel: ['blij', 'Nee. Ik heb jou nu, dus dat scheelt haar weer een lasagne. Dank je dat je dag zei.',
      { weerzien: 'Hé, dag! Zomaar dag. Kijk, vandaag kan ik het gewoon terugzeggen.' }],
    eindsnap: ['neutraal', 'Ja. Dan smelt het. Vervelend is dat, want je was net zo lekker kwaad.',
      { weerzien:
        "Ik zag die man weer. Met zijn dochter, met zo'n muts op. Hij wees mij aan. Ik weet niet wat hij zei, maar zij zwaaide." }],
    eindtoch: ['neutraal',
      "Maar toch. Goed dat je dat zegt. Je mag iets begrijpen en het tóch niet pikken. Dat zeg ik nu ook tegen de nieuwe collega's.",
      { weerzien: 'Maar toch. Die van jou. Ik heb hem al drie keer gebruikt. Hij past overal achter.' }],
  }),
];
