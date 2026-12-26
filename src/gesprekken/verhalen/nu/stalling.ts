import { gesprek } from "@/lib/gesprek/schrijf";

/** Mensen die je tussen de fietsen tegenkomt. */
export default [
  gesprek('fiets-kwijt',
    { over: 'dagelijks', titel: 'Welke van die duizend is de mijne', leeftijd: ['jong', 'volwassen'], als: { gebeurt: 'fietsKwijt' } }, {
    begin: ['verdrietig/kijken', 'Als je een blauwe fiets ziet die een beetje beledigd kijkt: dat is de mijne.', {
     'Waar heb je hem neergezet?': 'waar', 'Hoe kijkt een fiets beledigd?': 'beledigd', 'Hoelang zoek je al?': 'lang' }],
    waar: ['neutraal', 'Naast een rode. Ik dacht nog: dat onthoud ik makkelijk. En toen is die rode weggegaan.', {
     'Kies de volgende keer een paal.': 'paal', 'Zullen we samen zoeken?': 'samen' }],
    beledigd: ['neutraal', 'Zijn lamp hangt scheef, daardoor kijkt hij naar de grond. En ik ben vanmorgen niet aardig geweest.', {
     'Wat heb je gedaan?': 'gedaan',
      'Dan verstopt hij zich nu.': ['samen', 'Dat denk ik dus ook. Help je me? Jij hebt een onschuldig gezicht.'] }],
    lang: ['blij',
      'Lang genoeg om de anderen bij naam te kennen. Dat is Zadeltas. Dat is Kinderzitje. En die daar heet Nooitmeeropgehaald.', {
     'Zielig, die laatste.': 'nooit', 'Zullen we samen zoeken?': 'samen' }],
    gedaan: ['verdrietig', 'Gezegd dat ik een elektrische ga kopen. Hardop. Terwijl ik op hem zat.', {
     'Dat zeg je niet waar hij bij is.': 'eindsorry', 'En, ga je het doen?': 'eindelek' }],
    paal: ['blij', 'Dat zei mijn moeder ook altijd. Dus vorige week koos ik een paal. Weet je hoeveel palen hier staan?', {
     'Allemaal dezelfde.': 'eindpaal', 'Maak dan een foto.': 'foto' }],
    foto: ['blij', 'Heb ik! Kijk. … Ja. Een heel scherpe foto van mijn eigen zadel. En verder niks.', {
     'Het is wel een mooi zadel.': 'eindzadel', 'Dan zoeken we een zadel.': 'samen' }],
    samen: ['blij', 'Echt? Jij links, ik rechts. En als je hem ziet, roep je: beledigd! Dan weet ik genoeg.', {
     'BELEDIGD!': 'eindgroen', 'En als hij echt weg is?': 'eindweg' }],
    nooit: ['neutraal', 'Er groeit gras in zijn mandje. Iemand heeft hem hier neergezet en dacht: tot zo.', {
     'Misschien komt diegene nog.': 'eindtotzo', 'Geef hem anders wat lucht.': 'eindlucht' }],
    eindsorry: ['neutraal', 'Nee. Sorry, blauwe! Ik meende het niet! … Nu kijkt er een meneer. Die heeft ook een blauwe jas.',
      { weerzien: 'Gevonden, die keer! Vlak naast de ingang. Ik heb op de terugweg de hele tijd hardop leuke dingen gezegd.' }],
    eindelek: ['neutraal', 'Nee joh. … Ja. Misschien. Praat wat zachter, straks staat hij hierachter.',
      { weerzien: 'Ik heb hem gekocht, die elektrische. Ik durf de blauwe niet aan te kijken.' }],
    eindpaal: ['blij', 'Ja! Een heel bos! Ik ben bij één paal gaan staan en ik dacht: jij bent het. Maar dat dacht ik bij de volgende ook.',
      { weerzien: 'Ik heb nu een sjaal om mijn paal gebonden. Nou ja, had. Hij is weg. De sjaal. De paal ook, eigenlijk.' }],
    eindzadel: ['blij', 'Hè? Dank je. Dat zegt nooit iemand. Weet je, ik zoek nu met een heel ander gevoel verder.',
      { weerzien: 'Ik fiets weer! Met dat mooie zadel. Als hij te lang stil moet staan, klopt er nu af en toe iemand op.' }],
    eindgroen: ['verbaasd', 'Waar? WAAR? … Dat is een groene. Maar hij kijkt inderdaad heel beledigd. Je hebt er oog voor.',
      { weerzien: 'Hij stond gewoon vooraan. De hele tijd. Alsof hij op míj had staan wachten, met zijn lamp naar de grond.' }],
    eindweg: ['verdrietig', 'Dan was ons laatste gesprek dus over een andere fiets. Dat mag niet. Ik ga nog één rondje.',
      { weerzien: 'Hij is terecht! Iemand had hem verzet. Ik heb een nieuwe bel voor hem gekocht. Om het goed te maken.' }],
    eindtotzo: ['neutraal', 'Laten we dat denken. Dan heeft diegene zo meteen een fiets én een tuintje.',
      { weerzien: 'Nooitmeeropgehaald is weg! Er lag alleen nog een beetje aarde. Ik kreeg er kippenvel van.' }],
    eindlucht: ['blij', 'Ja, waarom niet. Ik kan de mijne toch niet vinden. Dan is er vandaag tenminste één fiets blij.',
      { weerzien: 'Ik heb die ene met het gras opgepompt. Drie dagen later was hij opgehaald. Toeval, zeggen ze. Nou.' }],
  }),

  gesprek('fiets-van-riet',
    { over: 'ontmoeting', titel: 'Een damesfiets die te laag staat', leeftijd: ['oud'], als: { plek: ['stalling'] } }, {
    begin: ['neutraal', 'Hij staat te laag voor mij. Dat weet ik. Ik zet hem niet hoger.', {
     'Waarom niet?': 'waarom', 'Van wie is die fiets?': 'vanwie', 'Doet dat geen pijn aan je knieën?': 'knie' }],
    waarom: ['neutraal', 'Dan wordt het mijn fiets. En het is die van Riet. Ze stelde haar zadel zelf af, elk voorjaar, op een haar na.', {
     'Is Riet er niet meer?': 'weg', 'Riet wist wat ze wilde.': 'riet' }],
    vanwie: ['blij', 'Van mijn vrouw. Vijf versnellingen, waarvan ze er één gebruikte. En een bel als een kerkklok.', {
     'Mag ik die bel horen?': 'bel', 'En nu rijd jij erop.': 'weg' }],
    knie: ['neutraal', 'Links op de brug, rechts bij het afstappen. Maar zonder fiets doen ze ook zeer. Dan liever met.', {
     'Waarom zet je hem niet hoger?': 'waarom', 'Van wie is hij?': 'vanwie' }],
    weg: ['verdrietig', 'Sinds maart. De fiets stond in de schuur en ik miste het geluid.',
      'Zij kwam altijd bellend het pad op. Ook als ik gewoon thuis was.', {
     'En toen ben jij gaan fietsen?': 'schuur', 'Dat is een stil pad geworden.': 'pad' }],
    riet: ['blij', 'Op straat ook. Zij ging linksaf en ik zag maar. Zesenveertig jaar heb ik naar haar jaspanden gekeken.', {
     'En wat zie je nu?': 'voorop', 'Is ze er niet meer?': 'weg' }],
    bel: ['blij', 'TRING. … Drie mensen en een hond. Dat is een goede. Riet zei altijd: een bel is geen vraag.', {
     'Nog een keer?': 'eindbel', 'Wat een vrouw.': 'riet' }],
    schuur: ['neutraal', 'Op een ochtend dacht ik: ik zet hem even buiten, dan krijgt hij zon. En toen zat ik erop. Tot aan de rivier.', {
     'Met je knieën tegen het stuur.': 'eindstuur', 'Wat heb je daar gedaan?': 'eindrivier' }],
    voorop: ['neutraal', 'De weg. Er is zo veel weg, als er niemand voor je fietst. Daar moet ik nog aan wennen.', {
     'Waar ga je nu heen?': 'eindheen', 'Je mag best eens linksaf.': 'eindlinks' }],
    eindbel: ['blij', 'TRING! … Kijk, die mevrouw lacht. Daar heb je hem voor. Dag! Ik heb wind mee.',
      { weerzien: 'TRING. Dat is voor jou. Zo weet je alvast wie eraan komt.' }],
    eindstuur: ['blij', 'Als een circusbeer. Er riep een jongen: succes! Dat vond ik heel gepast.',
      { weerzien: 'Ik ben een haarbreedte omhoog gegaan met dat zadel. Eén. Ik heb het eerst hardop gevraagd.' }],
    eindrivier: ['neutraal',
      'Op de bel gedrukt. Lang. Er kwam een eend kijken. En toen heb ik de boterhammen opgegeten, die van haar het laatst.',
      { weerzien: 'Ik ga nu elke woensdag naar die rivier. De eend heeft een vriendin meegenomen.' }],
    eindheen: ['blij',
      'Naar de markt. Zij kocht altijd drie peren en gaf er een aan de eerste die ze tegenkwam. Dus ja. Wacht maar even, straks.',
      { weerzien: 'Hier. Een peer. Je bent de eerste vandaag. Niks zeggen, gewoon opeten.' }],
    eindlinks: ['verbaasd', 'Zomaar? Zonder dat zij… Links. Goed. Vandaag links. Dan hoor ik haar wel lachen.',
      { weerzien: 'Ik ben linksaf gegaan. Het liep dood. Bij een bakker! Zij moet dat hebben geweten.' }],
    pad: ['neutraal',
      'Heel stil. De buurman heeft het ook gemerkt. Die is nu zelf gaan bellen als hij thuiskomt. Hij doet het heel slecht. Te kort.', {
     'Wat lief.': 'buurman', 'En toen heb jij die fiets gepakt?': 'schuur' }],
    buurman: ['neutraal',
      'We hebben het er niet over. Ik steek mijn hand op achter het raam, en hij kijkt naar de grond. Zo doen mannen dat hier.', {
     'Bel eens terug.': 'eindbuur', 'En nu rijd je zelf.': 'schuur' }],
    eindbuur: ['blij', 'Terugbellen. … Ja. Met die van haar. Dan schrikt hij zich een ongeluk, en dan weten we het allebei.',
      { weerzien:
        'Ik heb teruggebeld. TRING. De buurman liet zijn boodschappen vallen. Toen belde hij weer. Zo ging het een kwartier.' }],
  }),
];
