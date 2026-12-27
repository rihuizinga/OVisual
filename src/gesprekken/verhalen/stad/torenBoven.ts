import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen boven op de toren van de Nieuwe Kerk. Ze zijn net zo buiten adem als jij. */
export default [
  gesprek('toren-nooit-meer-naar-beneden', { over: 'delft', titel: 'Boven, en nu nooit meer weg', als: { plek: ['toren'] } }, {
    begin: ['verbaasd', 'Ben jij… ook…', 'Wacht. Even. Lucht. Zo. Ben jij ook helemaal naar boven komen lopen?', {
     'Ja… hoor…': 'ook', 'Nee, gevlogen.': 'vlieg', 'Gaat het wel?': 'gaat' }],
    ook: ['blij', 'Geef me een hand.', 'Wij zijn nu familie. Onderweg heb ik iemand mijn testament gegeven. Een heel aardige meneer.', {
     'Wat stond erin?': 'erf', 'Kijk dan, het uitzicht!': 'zicht' }],
    vlieg: ['blij', "Dat zou ik ook zeggen, met zo'n hoofd. Je hebt dezelfde kleur als dat dak daar.", {
     'Welk dak?': 'zicht', 'Jij ook.': ['ook', 'Dat weet ik. Ik voel mijn oren kloppen.'] }],
    gaat: ['neutraal', 'Bijna. Mijn benen zijn er nog niet, die komen zo. Die zijn halverwege even gaan zitten.', {
     'We wachten op ze.': 'benen', 'Kijk intussen rond.': 'zicht' }],
    erf: ['blij', 'Mijn fiets, mijn plant en mijn schuld bij de buurman. Nu leef ik nog, en moet ik hem zoeken om alles terug te vragen.', {
     'Ook die schuld?': 'eindschuld', 'Hij loopt vast sneller.': ['eindschuld', 'Iedereen loopt sneller dan ik.'] }],
    zicht: ['blij', 'Alles is zo klein! Daar beneden loopt iemand over de Markt, en die weet niet dat ik hem met één duim kan bedekken.', {
     'Dat doe ik ook altijd.': 'duim', 'Zie je je huis?': 'huis' }],
    benen: ['blij',
      'Hoor je dat gebonk? Dat zijn ze niet, dat is mijn hart. Ze zeggen dat naar beneden makkelijker is. Wie zegt dat eigenlijk?', {
     'Mensen die beneden zijn.': 'eindblijf', 'Je knieën niet.': ['eindblijf', 'Mijn knieën houden zich overal buiten.'] }],
    duim: ['blij', "Kijk, weg. En weer terug. Weg. En terug. Zo'n hele stad, en er is er niet één die iets merkt.", {
     'Nu weet ik wie dat doet.': 'eindduim', 'Straks doet iemand het bij jou.': ['eindduim', 'Zeg dat niet!'] }],
    huis: ['neutraal', 'Ja! Die met het raam open. Dat raam had ik dicht moeten doen. En daar ga ik nu helemaal voor naar beneden.', {
     'Of je kijkt of het regent.': ['eindraam', 'Dat is een goede. Dan blijf ik nog even.'], 'Het staat hem goed.': 'eindraam' }],
    eindschuld: ['blij', 'Die mag hij houden, uit dankbaarheid. Ik blijf nog even. Ik heb hiervoor betaald met mijn knieën.',
      { weerzien: 'Die meneer kwam mijn plant water geven! Hij had het opgeschreven, zei hij.' }],
    eindblijf: ['blij', 'Dan blijf ik boven. Ik heb twee boterhammen en een jas. Zeg thuis maar dat ik van ze houd.',
      { weerzien: 'Ik ben weer beneden geweest, hoor. Ze hadden mijn plek al aan een duif gegeven.' }],
    eindduim: ['blij', '… Ik voelde net iets. Jij ook? Alsof het even donker werd. Laten we maar aardig zijn voor iedereen.',
      { weerzien: 'Beneden kijk ik nu altijd even omhoog. Dan zwaai ik. Voor de zekerheid.' }],
    eindraam: ['blij', 'Je hebt gelijk. Het wappert zo mooi, dat gordijn. Alsof het huis naar me zwaait.',
      { weerzien: 'Er was een mus naar binnen gegaan. Die kon er niet meer uit. We hebben samen gegeten.' }],
  }),

  gesprek('toren-wind-en-muts', { over: 'delft', titel: 'De muts die vooruit is gegaan', als: { plek: ['toren'] } }, {
    begin: ['verdrietig', 'Als je beneden een muts ziet:', 'die is van mij. Een groene. Hij wilde niet wachten.', {
     'Weggewaaid?': 'waai', 'Waar ging hij heen?': 'heen', 'Houd je hoofd warm.': 'hoofd' }],
    waai: ['blij', 'Eén windvlaag. Hij zat, hij zweefde, hij groette. Ik heb hem in jaren niet zo blij gezien.', {
     'Hij was vrij.': 'vrij', 'Ren erachteraan.': 'ren' }],
    heen: ['neutraal',
      'Naar de Markt. Of het stadhuis. Op het laatst was hij een stip, en toen was hij een duif, en toen wist ik het niet meer.', {
     'Dan was het een duif.': 'duif', 'Zo heb je iets te zoeken.': 'ren' }],
    hoofd: ['blij', 'Ik houd nu mijn handen op mijn oren. Alleen kan ik dan niks horen, en niks aanwijzen. Wat zei je?', {
     'Niks.': 'niks', 'LEUK UITZICHT!': ['niks', 'GOED FRUIT? JA!'] }],
    vrij: ['neutraal', 'Na vier winters in dezelfde jaszak. Ik gun het hem ook wel. Al had hij best even gedag kunnen zeggen.', {
     'Hij wuifde toch?': ['eindwuif', 'Nu je het zegt.'], 'Misschien schrijft hij.': 'eindwuif' }],
    ren: ['verbaasd', 'Al die treden? Weet je wat ik net tegen mezelf gezegd heb? "Nu ga je even heel lang nergens heen."', {
     'De muts wacht wel.': 'eindwacht', 'Neem mijn sjaal zolang.': 'eindsjaal' }],
    duif: ['blij', 'Een duif met een muts. Zou je dat zien, van hier? Die is dan nu de baas van het plein. Dat kan niet anders.', {
     'Lang leve de duif.': 'eindduif', 'Hij had het vast koud.': ['eindduif', 'Heel koud. Hij keek al zo, vanochtend.'] }],
    niks: ['blij', 'Dat dacht ik al! Nou, het waait hier ook erg. Maar moet je zien hoe ver je kijkt. Je ziet bijna volgende week.', {
     'En, hoe wordt het?': 'eindweer', 'Daar ligt je muts!': ['eindwacht', 'Waar? … O. Dat is een boom. Een mooie, dat wel.'] }],
    eindwuif: ['blij', 'Zoiets als: "Ik ben even weg." Dan breng ik hem straks geen verwijten, alleen een lekker warm hoofd.',
      { weerzien: 'Ik heb hem gevonden! Hij zat op een fietsbel. Hij deed alsof hij me niet kende.' }],
    eindwacht: ['blij', 'Ja. We zien elkaar beneden. Daar komt uiteindelijk alles terecht. Heel rustgevend, als je erover nadenkt.',
      { weerzien: 'Iemand had hem op een paaltje gezet. Dat paaltje stond er zo goed mee dat ik even heb getwijfeld.' }],
    eindsjaal: ['blij', 'Wat lief! Nee, houd hem om. Straks vliegt hij ook, en dan sta jij hier met je handen op je hals.',
      { weerzien: 'Ik heb een muts met een touwtje nu. Net als toen ik vijf was. Ik snap mijn moeder steeds beter.' }],
    eindduif: ['blij', 'Dan is het goed. Dan zeg ik straks "goedemiddag" tegen elke duif, tot er een terug knikt.',
      { weerzien: 'Er knikte er een! Zonder muts, maar toch. Ik denk dat het een neef was.' }],
    eindweer: ['blij', 'Lichtbewolkt, en ergens in de verte een verjaardag. Neem een cadeau mee, voor de zekerheid.',
      { weerzien: 'En, was er een verjaardag? Zie je wel. Ik heb het van boven gezien.' }],
  }),
];
