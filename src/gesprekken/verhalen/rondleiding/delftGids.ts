import { gesprek } from '@/lib/gesprek/schrijf';

const KOP = { over: 'delft', rol: 'gids', als: { station: ['DT'] } } as const;

/**
 * De stadsgids: het begin, en de eerste drie haltes. Alles over de stad is nagezocht; de bronnen staan in `docs/rondleiding.md`.
 * Is iets een legende of niet zeker, dan zegt de gids dat. De eindes heten altijd `verder` en `stoppen`.
 */
export default [
  gesprek('gids-begin', { ...KOP, titel: 'Mee met de stadsgids' }, {
    begin: ['blij', 'Welkom op de Markt! Ik ben stadsgids, en dit is mijn groepje. Zin in een wandeling langs acht eeuwen?', {
     'Wat gaan we zien?': 'zien', 'Hoe ver is het?': 'ver', 'Acht eeuwen? Zo oud?': 'oud' }],
    zien: ['neutraal', 'Een gracht, een moord, een scheve toren, een brand en een koninklijk graf. In die volgorde.', {
     'Een moord?': 'moord', 'Wie wijst de weg?': 'weg' }],
    ver: ['neutraal', 'Nog geen kilometer, en we eindigen weer hier op de Markt. Vijf keer staan we stil, en dan vertel ik.', {
     'En als ik je kwijtraak?': 'weg', 'Vijf keer? Waar dan?': 'zien' }],
    oud: ['neutraal', 'In 1246 kreeg Delft stadsrechten van graaf Willem de Tweede. En er woonden toen al langer mensen.', {
     'Wat heb je aan stadsrechten?': 'rechten', 'Waar beginnen we?': 'zien' }],
    rechten: ['neutraal', 'Dan maak je als stad je eigen regels, en heb je je eigen rechters. Dat telde.', {
     'Laat maar zien, die stad.': 'weg', 'En als ik halverwege moe ben?': 'moe' }],
    moord: ['verbaasd', 'De beroemdste van het land. Maar ik verklap nog niets. Eerst een gracht.', {
     'Wijs jij de weg?': 'weg', 'Kan ik tussendoor stoppen?': 'moe' }],
    moe: ['blij', 'Dan stop je. Zeg het tegen mij, en je bent weer vrij.', {
     'Afgesproken. We gaan!': 'verder', 'Dan kom ik liever later.': 'stoppen' }],
    weg: ['blij', 'Loop maar met ons mee. Op de straat zie je blauwe pijlen, en op je kaartje staat de route.', {
     'We gaan!': 'verder', 'Toch liever een andere keer.': 'stoppen' }],
    verder: ['blij', 'Mooi! Op naar de Oude Delft, de gracht waar het allemaal mee begon.'],
    stoppen: ['neutraal', 'Geen probleem. Ik sta hier, voor als je je bedenkt.'],
  }),

  gesprek('gids-oude-delft', { ...KOP, titel: 'De gracht die de stad haar naam gaf' }, {
    begin: ['neutraal', 'Dit is de Oude Delft. De oudste gracht, en eigenlijk ook het oudste woord van de stad.', {
     'Hoezo een woord?': 'woord', 'Hoe oud is hij?': 'oud', 'Waar was die gracht voor?': 'droog' }],
    woord: ['neutraal', 'Delven is een oud woord voor graven. Een delf is dus een gegraven water.',
      'De gracht was er eerst. De stad kreeg haar naam.', {
     'De stad heet dus Gegraven?': 'grap', 'Wie ging er graven?': 'droog' }],
    grap: ['blij', 'Zo ongeveer, ja. Welkom in Gegraven! Op een tegeltje klinkt Delft toch beter.', {
     'En waarom groeven ze?': 'droog', 'Wanneer was dat?': 'oud' }],
    oud: ['neutraal', 'Rond het jaar 1100, denken we. Een precieze datum heeft niemand opgeschreven.', {
     'Waarom begonnen ze te graven?': 'droog', 'En daarna kwam er een stad?': 'stad' }],
    droog: ['neutraal', 'Het was hier nat en drassig. Door de gracht liep het water weg, en werd het land droog genoeg.', {
     'Droog genoeg voor een stad?': 'stad', 'En nu is hij voor de mooi?': 'nu' }],
    stad: ['neutraal', 'Precies. Langs het water kwamen huizen, en boten brachten spullen tot voor de deur.',
      'Later volgde een tweede gracht, evenwijdig aan deze: de Nieuwe Delft.', {
     'Wie woonden er aan deze kant?': 'huizen', 'Slim bedacht. Wat is het volgende?': 'straks' }],
    nu: ['blij', 'Mooi is hij zeker. Maar er staat nog altijd water in, en dat moet ergens heen.', {
     'En die huizen erlangs?': 'huizen', 'Waar gaan we nu heen?': 'straks' }],
    huizen: ['neutraal', 'Dit werd een deftige gracht. Loop je verder, kijk dan omhoog: geen gevel is hetzelfde.', {
     'Ik kijk omhoog. Kom, verder.': 'verder', 'Tot hier vond ik het leuk.': 'stoppen' }],
    straks: ['neutraal', 'Een stukje verderop, langs ditzelfde water. Daar woonde een prins, en daar ging het mis.', {
     'Dat wil ik horen.': 'verder', 'Ik stop hier.': 'stoppen' }],
    verder: ['neutraal', 'Dan volgen we de gracht, naar het Prinsenhof.'],
    stoppen: ['blij', 'Goed. Dan weet je in elk geval waar de stad haar naam vandaan heeft. Fijne dag!'],
  }),

  gesprek('gids-prinsenhof', { ...KOP, titel: 'De moord in het Prinsenhof' }, {
    begin: ['neutraal', 'Het Prinsenhof. Hier werd op 10 juli 1584 Willem van Oranje doodgeschoten.', {
     'Wie was hij ook alweer?': 'willem', 'Wie deed dat?': 'dader', 'Woonde hij hier?': 'klooster' }],
    willem: ['neutraal', 'De leider van de opstand tegen de Spaanse koning. Veel mensen noemen hem de vader des vaderlands.', {
     'En waarom zat hij in Delft?': 'klooster', 'Wie wilde hem dood?': 'koning' }],
    klooster: ['neutraal', 'Ja. Het was eerst een klooster voor vrouwen, van Sint-Agatha, van rond 1400.',
      'Toen de prins er kwam wonen, werd het vanzelf het hof van de prins.', {
     'En toen kwam de moordenaar.': 'dader', 'Wie zou een prins kwaad doen?': 'koning' }],
    koning: ['neutraal', 'Filips de Tweede, de koning van Spanje. Hij beloofde een beloning aan wie het deed.', {
     'En wie nam dat aan?': 'dader', 'Kreeg iemand dat geld?': 'gepakt' }],
    dader: ['neutraal', 'Balthasar Gerards, een aanhanger van de koning. Hij kwam binnen met een smoes, en schoot.', {
     'Kwam hij weg?': 'gepakt', 'Kun je er nog iets van zien?': 'gaten' }],
    gepakt: ['neutraal', 'Nee. Hij rende naar de stadsmuur, maar daar grepen ze hem. Vier dagen later is hij op de Markt terechtgesteld.', {
     'Is er nog iets te zien?': 'gaten', 'Waar ligt de prins begraven?': 'graf' }],
    gaten: ['neutraal', 'Binnen, bij de trap, zitten twee gaten in de muur. Al eeuwen wijst men die aan als de kogelgaten.', {
     'Al eeuwen? Zijn ze echt?': 'echt', 'En de prins zelf?': 'graf' }],
    echt: ['neutraal', 'Dat weten we niet zeker. De trap ernaast is jonger dan de moord. Dus: een goed verhaal, met een vraagteken.', {
     'Eerlijk antwoord. Verder!': 'verder', 'Hier laat ik het bij.': 'stoppen' }],
    graf: ['neutraal', 'In Delft. Bij de laatste halte kom je hem weer tegen.', {
     'Dan loop ik door.': 'verder', 'Ik houd het hierbij.': 'stoppen' }],
    verder: ['blij', 'Draai je om en kijk omhoog. Zie je die toren? Daar gaan we heen. Heel ver is het niet.'],
    stoppen: ['neutraal', 'Dat snap ik, het is ook geen vrolijk verhaal. Dank je dat je meeliep.'],
  }),
];
