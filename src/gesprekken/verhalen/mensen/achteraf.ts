import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die hun werk al achter zich hebben, maar er nog elke dag naar kijken. */
export default [
  gesprek('schoonmaakster',
    { over: 'werk', titel: 'Wat er in de trein blijft liggen', leeftijd: ['volwassen',
      'oud'], aard: ['vriendelijk', 'nuchter', 'grappig'] }, {
    begin: ['blij', 'Jij legt je bekertje netjes in de bak. Dat zie ik. Ik ben schoonmaakster geweest, op de treinen, dus dat zie ik.', {
     'Wat laten mensen allemaal liggen?': 'liggen', 'Was dat zwaar werk?': 'zwaar', 'Dat hoort toch zo?': 'hoort' }],
    hoort: ['blij', 'Hoort, ja. Er hoort zoveel, lieverd. Ik heb een keer een complete bruidstaart van een klaptafeltje gekrabd.', {
     'Nee! En de bruid?': 'taart', 'Wat vond je nog meer?': 'liggen' }],
    liggen: ['blij', "Paraplu's, honderden. Een kunstbeen, dat was in de zomer. En een brief. Niet eens dicht, gewoon open op de bank.", {
     'Iemand is weggelopen zonder zijn been?': 'been', 'Wat stond er in die brief?': 'brief' }],
    zwaar: ['neutraal', 'Je hebt een paar minuten per rijtuig. Bukken, vegen, bukken. Maar we zongen wel. Vier vrouwen, vijf talen.', {
     'Vijf talen met zijn vieren?': 'talen', 'Merkten reizigers jullie op?': 'opmerken' }],
    taart: ['neutraal',
      'Geen bruid te zien. Alleen dat poppetje van bovenop, het mannetje. Dat had ze laten zitten en haar eigen poppetje was weg.', {
     'Dat is een heel verhaal in één trein.': ['mannetje', 'Hè? En ik kwam er pas bij toen het al voorbij was. Zoals altijd.'],
      'Wat heb je met hem gedaan?': 'mannetje' }],
    been: ['blij', 'Een reserve, bleek later! Hij kwam het zelf ophalen, op het andere. Hij zei: ik dacht al, wat is die tas licht.', {
     'Dat verzin je niet.': 'eindbeen',
      'Hield je wel contact?': ['eindbeen', 'Ja hoor. Je houdt niet iemands been vast en zegt dan: doei.'] }],
    brief: ['neutraal', 'Lieve Karel, stond er, ik kom toch. Meer heb ik niet gelezen. Nou ja. Ook de achterkant. Daar stond een tijd.', {
     'Dus ze is gegaan.': 'karel',
      'Of ze durfde niet en liet hem liggen.': ['karel', 'Dat mag niet. Zoiets schrijf je niet voor een zitting.'] }],
    talen: ['blij', 'Turks, Twents, Portugees, Papiaments en schoonmaak. Schoonmaak is met je handen. Dat verstaat iedereen.', {
     'Zie je ze nog?': 'eindvier',
      'Wat is schoon in het Twents?': ['eindvier', 'Dat zeggen ze me elke keer anders. Volgens mij houden ze me voor de gek.'] }],
    opmerken: ['neutraal',
      'De meesten tillen hun voeten op zonder te kijken. Eén meneer stond altijd op en gaf me een hand. Elke donderdag.', {
     'Zo wil ik ook zijn.': 'eindzo', 'Wat was dat voor man?': 'eindhand' }],
    mannetje: ['blij', 'Hij staat op mijn vensterbank. Tussen de geraniums. Ik zeg elke morgen: jij komt er wel overheen.', {
     'En? Gaat het al beter met hem?': 'eindpop', 'Zoek een vrouwtje voor hem.': 'eindvrouwtje' }],
    karel: ['neutraal', 'Ik heb gebeden dat ze is gegaan. Mijn dochter zegt: mam, het was misschien wel de loodgieter.',
      'Maar je schrijft een loodgieter niet lieve.', {
     'Dat hangt van de loodgieter af.': ['eindkarel', 'Nou! Bij ons heet hij: waar blijft die man.'],
      'Ze is gegaan. Ik weet het zeker.': 'eindzeker' }],
    eindbeen: ['blij', 'Met Kerst stuurt hij een kaart. Er staat altijd op: het gaat nog goed, op één been na.',
      { weerzien: 'Er is weer een kaart van de meneer met het been. Hij gaat leren schaatsen. Ik zeg niks.' }],
    eindvier: ['blij', 'Elke eerste vrijdag eten we samen. En wie het laatst komt, moet vegen. Zo zijn wij.',
      { weerzien: 'Ik was laatst zelf te laat op onze vrijdag. Heb ik staan vegen, ze gingen ervoor zítten.' }],
    eindhand: ['neutraal', 'Weet ik niet. Ik heb het nooit gevraagd en hij heeft nooit iets verteld. Maar ik herken die hand nog.',
      { weerzien: 'Kijk, jij hebt weer niks laten liggen. Kom, een hand.' }],
    eindpop: ['blij', 'Mijn kleinzoon heeft een ridder naast hem gezet. Ze kunnen het goed vinden, geloof ik.',
      { weerzien: 'Het mannetje en de ridder hebben nu ook een paard. Het wordt daar gezellig druk.' }],
    eindkarel: ['blij', 'Zo mag ik het horen. Goede reis, en kijk even achter je als je uitstapt. Dat is alles wat ik vraag.',
      { weerzien: 'Heb je achter je gekeken, toen? Goed zo. Karel zou trots zijn.' }],
    eindvrouwtje: ['blij', 'Goed idee! Er zit er een op mijn sleutelhanger, met een hoed. Die kan ik eraf halen. Voor de liefde.',
      { weerzien:
        'Mannetje van de taart en vrouwtje van de sleutelhanger. Ze staan op de vensterbank. Heel stijve mensen, maar gelukkig.' }],
    eindzo: ['blij', 'Dan ben je er al half. Doe het morgen met de volgende die je ziet, met een dweil. Je hoeft geen donderdag te hebben.',
      { weerzien: 'Er is er eentje bij gekomen. Een meisje, een jaar of twaalf. Ze stond op, en gaf me een hand. Heel serieus.' }],
    eindzeker: ['blij', 'Zeker? Nou, dan geloof ik het. Ik geloof het liever samen met iemand, dat gaat beter.',
      { weerzien: 'Ik zag een foto van een trouwerij, bij de fotograaf in de etalage. Lieve Karel, dacht ik. Het klopt niet. Maar toch.' }],
  }),

  gesprek('tunnelbouwer',
    { over: 'werk', titel: 'De gepensioneerde tunnelbouwer', leeftijd: ['oud'], aard: ['nuchter', 'kortaf', 'dromerig'] }, {
    begin: ['neutraal/kijken', 'Iedereen kijkt altijd naar bruggen. Niemand zegt ooit: goh, wat een mooie tunnel.', {
     'Omdat je er niks van ziet?': 'ziet', 'Heb jij tunnels gebouwd?': 'gebouwd', 'Bruggen zijn ook mooier.': 'bruggen' }],
    bruggen: ['boos', 'Een brug is een tunnel die aandacht wil.', {
     'Dat heb je vaker gezegd.': 'gebouwd', 'Wat is er zo mooi aan een tunnel?': 'ziet' }],
    ziet: ['neutraal', 'Juist. Als wij ons werk goed doen, weet je niet dat we er zijn geweest. Geen druppel, geen hobbel, geen geluid.', {
     'Hoe hou je al dat water buiten?': 'water', 'Heb je er zelf in gewerkt?': 'gebouwd' }],
    gebouwd: ['neutraal',
      'Vijfendertig jaar. Voorman, eerst op de pomp en later op het beton. Een mens went aan natte sokken, maar je vrouw niet.', {
     'Wat was het moeilijkste?': 'water', 'Ging er weleens iets mis?': 'mis' }],
    water: ['neutraal', 'Nederland is een spons met huizen erop. Je graaft een gat en het wil een zwembad worden.',
      'Dus maak je eerst wanden, dan een vloer, en al die tijd pomp je.',
      'Zwaar beton, want een lege tunnel wil drijven. Net als een boot.', {
     'Een tunnel die gaat drijven?': 'drijven', "Sliep je dan wel 's nachts?": 'mis' }],
    drijven: ['blij',
      'Zeker! Mijn kleindochter wilde het niet geloven. Toen heb ik een broodtrommel in bad geduwd. Los, en hij schoot omhoog.', {
     'En geloofde ze je toen?': 'kleindochter', 'Proefje onthouden.': 'eindtrommel' }],
    mis: ['neutraal', 'Op een zondag belde de pomp. Ja, die konden bellen. Ik stond in mijn trouwpak, want mijn broer trouwde.', {
     'Je bent toch niet gegaan?': 'pomp', 'En de bruiloft?': ['pak', 'Die ging gewoon door. Met één getuige minder.'] }],
    pak: ['blij', "Lieslaarzen eroverheen. Om vier uur was ik terug, voor de taart. Op alle foto's zie je bij mij een streep, tot hier.", {
     'Dat is een eremedaille.': 'eindstreep', 'Wat zei je broer?': 'broer' }],
    kleindochter: ['blij', 'Ze zei: dus jij hebt je hele leven dingen onder water geduwd. Ja, zei ik. Zo kun je het ook zien.', {
     'Wil zij ook tunnels gaan bouwen?': 'eindklein', 'Slim kind.': 'eindkind' }],
    eindtrommel: ['neutraal', 'Doe het deksel er goed op. Anders krijg je een kelder, en dat is een ander vak.',
      { weerzien: 'Heb je het geprobeerd met die trommel? Ik zie aan je gezicht van niet. Jammer.' }],
    eindstreep: ['neutraal',
      "Niks. Hij wees naar mijn stropdas, die was droog gebleven. Goed, ik ga weer kijken. Jij ook eens doen, naar zo'n wand.",
      { weerzien: 'Ik heb die trouwfoto opgezocht. De streep zat hoger dan ik dacht.' }],
    eindklein: ['blij',
      'Ze wil bruggen bouwen. Bruggen! Ik heb er een nacht van wakker gelegen en toen heb ik een rekenliniaal voor haar gekocht.',
      { weerzien: 'Mijn kleindochter bouwde een brug van spaghetti. Hij hield negen kilo. Ik geef het toe: mooi ding.' }],
    eindkind: ['blij', 'Slim, ja. Van haar oma. Ik was in dat huis altijd de enige die dacht dat onder de grond een goed plan was.',
      { weerzien:
        'Ze heeft een brug gemaakt van spaghetti. Hij hield een heel telefoonboek. Ik heb er zelf een onder gelegd. Een tunneltje.' }],
    pomp: ['blij', 'Natuurlijk ben ik gegaan! Een pomp belt niet voor de gezelligheid.',
      'En mijn schoonzusje, die dat nog net niet was, zei: ga dan, ze hebben je nodig.', {
     'Die snapte het meteen.': 'zusje', 'In je trouwpak?': 'pak' }],
    zusje: ['neutraal', 'Haar vader zat bij de brandweer. Zij was opgegroeid met een stoel die leeg bleef.',
      'Ze had mijn taart al apart gezet voor ik de deur uit was.', { 'Een heel stuk taart?': 'eindstoel', 'En hoe kwam je terug?': 'pak' }],
    eindstoel: ['neutraal',
      'Met een roosje. En een briefje: droog bewaren. Vijfendertig jaar later zegt ze dat nog steeds tegen me, bij het afscheid.',
      { weerzien: 'Droog bewaren, zei mijn schoonzus gisteren weer. Ik zei: het regent. Zij zei: daarom juist.' }],
    broer: ['blij', 'Mijn broer? Die zei: je stinkt. En toen drukte hij me zo hard tegen zich aan dat hij de rest van de dag ook stonk.', {
     'Dus er waren twee strepen.': 'eindtwee', 'Zei de fotograaf er iets van?': 'eindstreep' }],
    eindtwee: ['blij', 'Twee! En aan het eind van de avond, na het dansen, een stuk of dertig. De stomerij heeft nog gebeld.',
      { weerzien: 'Mijn broer is veertig jaar getrouwd. Hij wilde dat ik weer in mijn lieslaarzen kwam. Dus ik heb gedanst in rubber.' }],
  }),

  gesprek('eerste-date',
    { over: 'ontmoeting', titel: 'Op weg naar een eerste date', leeftijd: ['jong',
      'volwassen'], aard: ['verlegen', 'grappig', 'vriendelijk'] }, {
    begin: ['verbaasd', 'Sorry, rare vraag. Zit er iets tussen mijn tanden? Eerlijk zeggen.', {
     'Nee, helemaal schoon.': 'schoon', 'Heb je een belangrijke afspraak?': 'date', 'Eh, peterselie?': 'peterselie' }],
    peterselie: ['verbaasd', 'Ik heb geen peterselie gegeten! Waar komt die dan vandaan?', {
     'Grapje. Er zit niks.': 'schoon', 'Je bent wel erg gespannen.': 'date' }],
    schoon: ['blij', 'Oké. Goed. Ik heb drie keer gepoetst en daarna uit zenuwen een broodje gegeten.', {
     'Waarvoor moet je zo netjes zijn?': 'date', 'Date?': 'ja' }],
    date: ['blij', 'Een eerste date. We hebben alleen nog maar berichten gestuurd. Zes weken. Vooral over soep.', {
     'Zes weken over soep?': 'soep', 'Waar ben je het bangst voor?': 'stilte', 'Wat gaan jullie doen?': 'plan' }],
    soep: ['blij', 'Het begon met de vraag of een gehaktbal in de soep moet drijven of zinken. En dat werd steeds persoonlijker.', {
     'Drijven, natuurlijk.': 'stilte', 'Zinken. Dan heb je iets om naar uit te kijken.': 'zinken' }],
    zinken: ['verbaasd', 'Dat is letterlijk wat ze antwoordde. Letterlijk. Daarom zit ik nu hier met schone tanden.', {
     'Dan zit het wel goed, denk ik.': 'eindsoep', 'Ik ben het niet, hoor.': 'eindniet' }],
    stilte: ['verdrietig', 'Stilte. Dat ik niks weet te zeggen en dan over mijn printer begin. Dat doe ik namelijk. Bij stilte.', {
     'Wat is er met je printer?': 'printer', 'Stilte kan ook fijn zijn.': 'fijn' }],
    printer: ['boos', 'Hij print alleen als niemand kijkt. Ik druk op de knop, ga koffie zetten, en dan hoor ik hem.', {
     'Dat is best een goed verhaal.': 'eindprinter', 'Begin nooit over je printer.': 'eindgeen' }],
    fijn: ['neutraal', 'Met mijn opa was dat zo. Uren vissen, geen woord. Bij hem voelde stilte als een deken.', {
     'Vertel dat aan je date.': 'eindopa', 'Misschien voelt het straks weer zo.': ['eindopa', 'Zou mooi zijn. Zonder hengels dan.'] }],
    plan: ['neutraal', 'Wandelen. Dan hoef je elkaar niet de hele tijd aan te kijken. En er lopen honden. Honden zijn gespreksstof.', {
     'En als er geen honden zijn?': 'stilte', 'Neem anders een eigen hond mee.': 'hond' }],
    hond: ['blij', 'Mijn buurvrouw heeft een teckel. Ik heb het gevraagd. Ze zei: Hij heeft al plannen.', {
     'Die teckel heeft het drukker dan ik.': ['eindhond', 'Ja. En hij hoeft er niet eens zijn tanden voor te poetsen.'],
      'Dan moet je het zelf doen.': 'eindhond' }],
    eindsoep: ['blij', 'Oké. Ik ga gewoon. En als het niks is, dan eten we soep. En als het wel iets is ook.',
      { weerzien: 'O, hoi! Ze bestelde soep. Met een bal. Hij zonk. We keken er allebei naar.' }],
    eindprinter: ['blij', 'Vind je? Dan is dat mijn noodplan. Printer op het tweede uur.',
      { weerzien: 'Ik begon al na vier minuten over de printer. Zij heeft er ook zo een!' }],
    eindgeen: ['verdrietig', 'Nooit. Oké. Ik schrijf het op mijn hand. Geen printer.',
      { weerzien: 'Ze zag mijn hand. Ze vroeg: Wat betekent geen printer? Toen moest ik alles uitleggen.' }],
    eindopa: ['blij', 'Ja. Dat is wie ik ben, eigenlijk. Dank je. Jij bent goed in vreemden.',
      { weerzien: 'Ik heb over mijn opa verteld. Zij was toen even stil. Een goede stilte, met een deken.' }],
    eindhond: ['blij', 'Het moet zonder teckel. Prima. Veel mensen hebben het zonder teckel gered.',
      { weerzien: 'Er was geen hond te zien, het hele park niet. We hebben er zelf maar een nagedaan.' }],
    eindniet: ['blij', 'Jammer! Of nee. Gelukkig. Dan heb ik vast geoefend met iemand die niets van me hoeft. En ik leef nog.',
      { weerzien: 'Weet je nog, de generale? De echte ging bijna net zo goed. Zij stelde alleen meer vragen over soep.' }],
    ja: ['verbaasd', 'Zie je het? Staat het op mijn gezicht? Ik had een neutraal gezicht geoefend! Voor de spiegel! Een kwartier!', {
     'Laat dat neutrale eens zien.': 'neutraal', 'Je straalt een beetje.': 'date' }],
    neutraal: ['blij', '… Zo. Nu. Dit is het. … Je lacht. Waarom lach je? Mijn huisgenoot dacht ook al dat ik kiespijn had.', {
     'Doe het maar gewoon zonder.': 'eindzonder', 'Met wie heb je eigenlijk afgesproken?': 'date' }],
    eindzonder: ['blij', 'Zonder gezicht. Of nee, met het gewone. Dat heb ik gelukkig bij me. Oké. Oké! Ik ga!',
      { weerzien:
        'Ik was zo zenuwachtig dat ik tóch dat neutrale gezicht deed. Ze vroeg of ik een aspirientje wilde. Zo kwamen we aan de praat.' }],
  }),

  gesprek('na-de-date', { over: 'ontmoeting', titel: 'Hoe het verder ging na de date', als: { na: 'eerste-date' } }, {
    begin: ['blij', 'We hebben elkaar daarna nog drie keer gezien. Maar nu heb ik een nieuw probleem.', {
     'Wat voor probleem?': 'ouders', 'Drie keer! Wat deden jullie?': 'drie' }],
    drie: ['blij', 'Een keer markt, een keer museum, een keer drie uur in een wasserette omdat haar machine kapot was.', {
     'De wasserette klinkt als de beste.': 'was', 'En het probleem?': 'ouders' }],
    was: ['blij', 'Was hij ook. Er bleef één sok over. Niet van haar, niet van mij. Die hangt nu bij mij aan de muur.', {
     'Je hebt een vreemde sok ingelijst?': 'eindsok', 'En wat is dan het probleem?': 'ouders' }],
    ouders: ['verdrietig', 'Ik ben uitgenodigd bij haar ouders. Voor soep. Haar vader maakt hem zelf en vraagt daarna wat je proeft.', {
     'Zeg gewoon dat het lekker is.': 'lekker', 'Oefenen. Proef alles deze week met je ogen dicht.': 'oefen' }],
    lekker: ['neutraal', 'Dat zei haar vorige vriend ook. Daar hebben ze het nog steeds over. Lekker, zei hij. Lékker.', {
     'Wees eerlijk als je het niet weet.': 'eerlijk', 'Zeg selderij. Er zit altijd selderij in.': 'eindselderij' }],
    oefen: ['blij', 'Gisteren geblinddoekt aan het kruidenrek. Ik heb kaneel in mijn oog. Maar ik herken nu tijm.', {
     'Tijm is een goed begin.': 'eindselderij', 'Misschien moet je gewoon jezelf zijn.': 'eerlijk' }],
    eerlijk: ['neutraal', 'Dus: Meneer, ik proef vooral dat u er lang mee bezig bent geweest?', {
     'Dat is perfect. Niet meer aan komen.': 'eindzin',
      'Laat dat meneer weg.': ['eindzin', 'Zonder meneer. Dan klinkt het minder als een brief van de gemeente.'] }],
    eindsok: ['blij', 'Het is het begin van iets. Dat hangen mensen op. Sommigen een foto, ik een sok.',
      { weerzien: 'De eigenaar van de sok is nog steeds niet gevonden. Wij zijn wel nog samen.' }],
    eindselderij: ['blij', 'Ik schrijf het op mijn andere hand. Ik heb binnenkort meer handen nodig.',
      { weerzien: 'Het was pastinaak. Maar haar vader vond selderij een nette fout.' }],
    eindzin: ['blij', 'Ik ga hem oefenen in de spiegel. Als het goed gaat, eet jij een keer mee.',
      { weerzien: 'Haar vader heeft me de juslepel laten vasthouden. Dat schijnt heel wat te zijn.' }],
  }),
];
