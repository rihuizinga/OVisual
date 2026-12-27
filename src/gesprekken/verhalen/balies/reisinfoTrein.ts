import { gesprek } from '@/lib/gesprek/schrijf';

/** Reisinformatie: vragen over de trein. Tijd, spoor en vertraging komen alleen uit de echte gegevens. */
export default [
  gesprek('info-welk-spoor',
    { over: 'ov', rol: 'reisinfo', titel: 'Welk spoor moet ik hebben?', als: { plek: ['hal'], bij: 'reisinfobalie', trein: true } }, {
    begin: ['blij/kijken', 'Zeg het maar. Welke trein zoek je?', {
     'De eerstvolgende.': 'eerst', 'Eentje met een vrije stoel.': 'stoel', 'Ik weet het eigenlijk nog niet.': 'weetniet' }],
    eerst: ['neutraal', 'Even kijken, hoor.', 'De eerste op mijn scherm gaat naar {bestemming}. Spoor {spoor}, verwacht om {vertrek}.', {
     'Die moet ik hebben.': 'ja', 'Nee, ik moet een andere kant op.': 'anders', 'Kun je dat nog eens zeggen?': 'nogeens' }],
    stoel: ['neutraal', 'Ik kan veel zien, maar niet of er iemand zijn tas op een stoel heeft gezet.',
      'Loop op het perron een stukje door. De meeste mensen blijven bij de trap staan.', {
     'En welke gaat er het eerst?': 'eerst', 'Dus gewoon doorlopen.': 'doorlopen' }],
    weetniet: ['verbaasd', 'O, dat hoor ik niet vaak. Bijna iedereen die hier staat, moest er al zijn.', {
     'Welke trein gaat er als eerste?': 'eerst', 'Waar zou jij heen gaan?': 'tip' }],
    nogeens: ['blij', 'Tuurlijk. Rustig aan dan.', '{bestemming}. Spoor {spoor}. Om {vertrek}.', {
     'Nu heb ik hem.': 'ja', 'Dan is het toch niet de mijne.': 'anders' }],
    ja: ['blij', 'Mooi. Inchecken, door de poortjes en dan naar beneden.',
      'Kijk daar nog één keer op het bord. Een spoor kan op het laatst veranderen.', {
     'Hoe laat is het nu?': 'tijd', 'Doe ik. Dank je wel!': 'eindgoed' }],
    anders: ['neutraal', 'Dan zoek je op het bord je eindpunt op. Het spoor staat er altijd bij.',
      'Staat jouw station er niet tussen? Dan is het een tussenstop. Je reisplanner weet welke trein er stopt.', {
     'Dat zoek ik even op.': 'eindzoek', 'Waarom weet jij dat niet uit je hoofd?': 'hoofd' }],
    tijd: ['neutraal', 'Op mijn klok {tijd}.',
      'Of je het haalt, zeg ik niet meer. Ik zei een keer "makkelijk" en toen zag ik diegene rennen.', {
     'Dan loop ik rustig door.': 'eindgoed', 'Dan ga ik nu rennen.': 'eindren' }],
    doorlopen: ['blij', 'Ja. Het is het best bewaarde geheim van het station, en ik vertel het de hele dag door.', {
     'Dan is het geen geheim meer.': ['eindgeheim', 'Daar heb je een punt.'], 'Ik zeg het tegen niemand.': 'eindgeheim' }],
    tip: ['blij', 'De eerste trein die komt, tot een station waar je nog nooit bent uitgestapt. Een broodje eten, en weer terug.', {
     'Dat ga ik een keer doen.': 'eindbroodje', 'En als er geen broodjes zijn?': ['eindbroodje', 'Dan is het avontuur meteen begonnen.'] }],
    hoofd: ['blij',
      'Vroeger probeerde ik dat. Toen kwam er een nieuwe dienstregeling en zat mijn hoofd vol met treinen die niet meer reden.', {
     'Dan is een scherm beter.': 'eindzoek', 'Rijden ze daar nog steeds?': 'eindhoofd' }],
    eindgoed: ['blij/zwaaien', 'Goede reis. En hou je aan de rechterkant op de roltrap, dan krijg je geen gezucht achter je.',
      { weerzien: 'Daar ben je weer! Goed aangekomen, zo te zien. En nu weer weg?' }],
    eindzoek: ['neutraal', 'Kom je er niet uit, dan kom je terug. Dan zoeken we samen, twee paar ogen zien meer.',
      { weerzien: 'En, gevonden? Of zoeken we vandaag samen?' }],
    eindren: ['verbaasd', 'Nee, niet ren… O. Weg.',
      { weerzien: 'Heb je hem gehaald, laatst? Ik heb nog een kwartier naar de trap staan kijken.' }],
    eindgeheim: ['blij', 'Goed zo. Achteraan op het perron staan straks jij en ik. En die ene collega aan wie ik het ook verteld heb.',
      { weerzien: 'Heb je achteraan gestaan? En? Plek zat, hè?' }],
    eindbroodje: ['blij', 'Dan heb je in elk geval iets om over te vertellen. Zelfs een dichte bakker is een verhaal.',
      { weerzien: 'En, waar ben je uitgestapt? Ik wil alles weten van het broodje.' }],
    eindhoofd: ['blij', 'Elke nacht, precies op tijd. Het zijn de enige treinen waar ik nooit een klacht over krijg.',
      { weerzien: 'Vannacht reed er in mijn hoofd eentje door een weiland. Hij stopte ook nog.' }],
  }),

  gesprek('info-weet-het-niet',
    { over: 'ov', rol: 'reisinfo', titel: 'Als het scherm leeg blijft', als: { plek: ['hal'], bij: 'reisinfobalie', trein: false } }, {
    begin: ['neutraal/kijken', 'Je komt voor een trein, zie ik. Ik zeg het maar eerlijk: mijn scherm geeft nu niks door.', {
     'Dus je weet niet wanneer hij gaat?': 'eerlijk', 'Kun je een gokje doen?': 'gok', 'Is er iets kapot?': 'kapot' }],
    eerlijk: ['neutraal', 'Nee. En dan zeg ik ook niks, want een verkeerde tijd is erger dan geen tijd.', {
     'Wat kan ik dan doen?': 'zelf', 'Fijn dat je het gewoon zegt.': 'gewoon' }],
    gok: ['verbaasd', 'Op een gok van mij ga jij straks naar beneden. En als die fout is, sta je daar boos te zijn.', {
     'Ik word niet snel boos.': 'boos', 'Oké, geen gokje. Wat dan wel?': 'zelf' }],
    kapot: ['neutraal', 'Dat zie ik hier niet. Het kan aan mijn scherm liggen, of er is even geen trein om te laten zien.', {
     'Waar kan ik zelf kijken?': 'zelf', 'Heb je er al een tik op gegeven?': 'tik' }],
    zelf: ['blij', 'Kijk op de borden in de hal en in je reisplanner. Zeggen die hetzelfde, dan zit je goed.', {
     'En als die ook niks zeggen?': 'ookniks', 'Dat ga ik doen.': 'eindkijken' }],
    gewoon: ['blij', 'Dat heb ik moeten leren. In het begin zei ik altijd iets. Alles beter dan stilte, dacht ik.', {
     'En toen ging het mis?': 'mis', 'Stilte is ook een antwoord.': 'eindstil' }],
    boos: ['neutraal', 'Dat zeggen ze allemaal, met zo’n rustig gezicht als dat van jou.', {
     'Oké. Waar moet ik kijken?': 'zelf', 'Wat was de ergste keer?': 'mis' }],
    tik: ['blij', 'Eén. Met beleid. Toen ging de printer ernaast aan.', {
     'Kwam daar iets uit?': 'eindprinter', 'Dan kijk ik zelf wel op het bord.': 'eindkijken' }],
    mis: ['neutraal', 'Ik stuurde een hele schoolklas de verkeerde kant op. Ze zwaaiden nog naar me vanaf de roltrap.', {
     'Kwamen ze terug?': 'eindklas', 'Au.': ['eindklas', 'Ja. Dat voelde ik tot in mijn schoenen.'] }],
    ookniks: ['neutraal', 'Dan luister je naar de omroep, en kom je terug. Ik ga nergens heen.', {
     'Dat is een geruststelling.': ['eindstil', 'Vind ik ook. En het is lekker stil zo.'], 'Tot zo dan maar.': 'eindkijken' }],
    eindkijken: ['blij', 'Goed plan. En als jij iets ziet wat ik niet zie, mag je het me komen vertellen.',
      { weerzien: 'Had het bord een antwoord? Mooi. Eén van ons twee moet het weten.' }],
    eindstil: ['blij', 'Zo is het. En deze stilte heb ik zelf gemaakt, dus daar sta ik achter.',
      { weerzien: 'Jij was die van de stilte. Fijn. Zeg eens iets.' }],
    eindprinter: ['verbaasd', 'Een blad met één streep erop. Ik heb het bewaard. Misschien was het een spoor.',
      { weerzien: 'De printer heeft weer een streep gemaakt. Langer, deze keer. We wachten af.' }],
    eindklas: ['blij', 'Na een tijdje, ja. Met ijsjes. De juf zei: beste omweg van het hele schoolreisje. Maar ik gok nooit meer.',
      { weerzien: 'Jij wilde laatst een gokje van me. Het antwoord is nog steeds nee.' }],
  }),

  gesprek('info-vertraging',
    { over: 'vertraging', rol: 'reisinfo', titel: 'Hoeveel later wordt het?', als: { plek: ['hal'], bij: 'reisinfobalie',
      trein: true, vertraging: true } }, {
    begin: ['neutraal/kijken', 'Ik zag je al van het bord naar mij kijken en weer terug. Je trein is laat, hè?', {
     'Hoeveel later wordt het?': 'hoeveel', 'Waarom is dat nou weer?': 'waarom', 'Ik heb straks een afspraak.': 'afspraak' }],
    hoeveel: ['neutraal', 'Ik lees je voor wat er staat. {bestemming}, spoor {spoor}, plus {minuten}.',
      'Dat getal telt in minuten, en het kan nog schuiven. Beide kanten op.', {
     'Ook de goede kant op?': 'goedekant', 'En mijn overstap?': 'overstap' }],
    waarom: ['neutraal', 'Er staat bij: {oorzaak}.', 'Wat niet op mijn scherm staat, weet ik ook niet. Ik ga er geen verhaal bij maken.', {
     'Dat waardeer ik.': 'verhaal', 'En om hoeveel gaat het?': 'hoeveel' }],
    afspraak: ['neutraal', 'Dan zou ik nu bellen, niet straks. Wie vroeg belt, is netjes. Wie laat belt, is te laat.', {
     'Wat moet ik dan zeggen?': 'zeggen', 'Eerst weten hoeveel het is.': 'hoeveel' }],
    goedekant: ['blij', 'Ja, dat gebeurt. Blijf dus een beetje in de buurt. Hij wacht niet op jou, ook al was hij zelf te laat.', {
     'Dat zou wel eerlijk zijn.': 'eindeerlijk', 'Dan ga ik vast naar beneden.': 'eindperron' }],
    overstap: ['neutraal', 'Daar durf ik niks over te beloven. Je reisplanner rekent met de vertraging mee, die weet het beter.', {
     'En als ik hem mis?': 'mis', 'Ik kijk meteen.': 'eindperron' }],
    zeggen: ['blij', '"Mijn trein is later, ik ook, begin maar vast met de koffie." Werkt altijd. Koffie maakt mensen mild.', {
     'Die schrijf ik op.': 'eindkoffie', 'En als het een sollicitatie is?': 'sollicitatie' }],
    verhaal: ['neutraal',
      'Mensen willen graag dat het iets spannends is. Maar meestal is het gewoon één ding dat hapert, en daarachter een rij.', {
     'Net als bij de bakker.': 'eindrij', 'En mijn overstap?': 'overstap' }],
    mis: ['blij', 'Dan neem je de volgende, en ben je iemand met een goed excuus. Dat is ook wat waard.', {
     'Zo had ik het nog niet bekeken.': 'eindkoffie', 'Ik was liever op tijd.': 'eindeerlijk' }],
    sollicitatie: ['blij', 'Dan zeg je hetzelfde, maar zonder die koffie. En dan weten ze meteen dat jij belt als er iets is.', {
     'Dat is eigenlijk een pluspunt.': 'eindkoffie', 'Ik ga bellen!': 'eindperron' }],
    eindeerlijk: ['neutraal', 'Helemaal mee eens. Ik geef het door. Aan wie, dat zoek ik nog uit.',
      { weerzien: 'Jij vond dat de trein eerlijk moest zijn. Ik heb het doorgegeven. Aan een collega. Die knikte.' }],
    eindperron: ['blij', 'Doe dat. En ga even zitten als het kan. Staand duurt wachten twee keer zo lang.',
      { weerzien: 'Ben je er nog gekomen, met die late trein? Gelukkig maar.' }],
    eindkoffie: ['blij', 'Sterkte. En echt waar: over een week weet niemand dit meer. Behalve jij en ik.',
      { weerzien: 'En, hoe liep het af met die vertraging? Zie je wel, je leeft nog.' }],
    eindrij: ['blij', 'Precies als bij de bakker. Eén iemand die alle broodjes wil proeven, en de hele straat staat stil.',
      { weerzien: 'Ik moest bij de bakker aan jou denken. Er stond iemand te proeven.' }],
  }),

  gesprek('info-trein-gemist',
    { over: 'ov', rol: 'reisinfo', titel: 'Net de trein gemist', als: { station: ['DT'], plek: ['hal'], bij: 'reisinfobalie' } }, {
    begin: ['neutraal/kijken', 'Oei. Dat gezicht ken ik. Je zag alleen nog de achterlichten.', {
     'De deuren gingen dicht voor mijn neus.': 'neus', 'Nee hoor, ik kijk altijd zo.': 'altijd', 'Wanneer gaat de volgende?': 'volgende' }],
    neus: ['verdrietig', 'Dat is de ergste. Eén minuut te laat is veel erger dan tien. Bij tien heb je tenminste niet gerend.', {
     'En iedereen binnen keek.': 'keken', 'Wat nu?': 'volgende' }],
    altijd: ['blij', 'O! Sorry. Het is een mooi gezicht, hoor. Het heeft alleen iets van een dichte deur.', {
     'Nou ja, ik miste er net een. Iedereen keek.': 'keken', 'Kan ik ook iets vragen?': 'volgende' }],
    volgende: ['neutraal', 'Mijn scherm zegt: {vertrek}, spoor {spoor}, richting {bestemming}.',
      'Kijk altijd even op het bord of dat jouw kant op is. En anders heeft je reisplanner hem zo.', {
     'En tot die tijd?': 'totdan', 'Ik ga niet meer rennen.': 'rennen' }],
    keken: ['neutraal', 'Ze keken omdat ze het zelf ook weleens hebben gehad. Dat is medelijden, geen leedvermaak. Meestal.', {
     'Er lachte er één.': 'lachte', 'Dan voel ik me al beter.': 'totdan' }],
    totdan: ['blij', 'Even naar buiten, of beneden op een bankje. Ik zou iets doen waar je anders nooit aan toekomt.', {
     'Zoals wat?': 'zoals', 'Niks doen, dus.': 'eindniks' }],
    rennen: ['blij', 'Dat zegt iedereen. En dan hoor ik de week erna weer schoenen op de trap.', {
     'Deze keer meen ik het.': 'eindmeen', 'Misschien nog één keertje.': ['eindmeen', 'Ha! Daar heb je het al.'] }],
    lachte: ['blij', 'Die staat morgen zelf voor een dichte deur. Dan kijk ik even deze kant op en denk ik aan jou.', {
     'Zwaai dan namens mij.': 'eindzwaai', 'Zo gemeen ben ik niet.': 'eindniks' }],
    zoals: ['neutraal', 'Omhoog kijken, bijvoorbeeld. Er zit een hele stad boven je hoofd. Bijna niemand heeft hem ooit gezien.', {
     'Ik kijk meteen.': 'eindkijk', 'Ik bel mijn moeder wel.': 'eindmoeder' }],
    eindniks: ['blij', 'Het moeilijkste wat er is. Als het lukt, kom je me vertellen hoe het moet.',
      { weerzien: 'En, is het gelukt, dat niks doen? Ik begin er elke avond mee en dan ga ik toch de was opvouwen.' }],
    eindmeen: ['blij', 'Ik luister wel of ik je hoor.', { weerzien: 'Ik hoorde geen geren. Jij bent het dus echt. Knap hoor.' }],
    eindzwaai: ['blij/zwaaien', 'Zo? Of iets kleiner? Klein is gemener. Ik oefen nog even.',
      { weerzien: 'Er stond er vanmorgen eentje voor een dichte deur. Ik heb gezwaaid. Klein.' }],
    eindkijk: ['blij', 'Zie je die stippen? Van dichtbij is het niks, en van beneden zijn het straten. Neem de tijd. Die heb je nu.',
      { weerzien: 'Nog straten gevonden, daarboven? Ik zoek al jaren die van mij.' }],
    eindmoeder: ['blij', 'Beter plan dan het mijne. Doe haar de groeten van de balie.',
      { weerzien: 'Hoe was het met je moeder? En, deed je de groeten?' }],
  }),
];
