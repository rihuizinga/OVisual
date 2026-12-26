import { gesprek } from "@/lib/gesprek/schrijf";

/** Mensen achter de toonbank van de kiosk. */
export default [
  gesprek('krant-voor-een',
    { over: 'dagelijks', rol: 'kiosk', titel: 'De laatste krant in het rek', als: { plek: ['winkel', 'hal', 'perron'] } }, {
    begin: ['neutraal', 'Eén krant per dag bestel ik nog voor het rek. Eén. Raad eens wie hem koopt.', {
     'Een oude heer?': 'heer', 'Jijzelf.': 'zelf',
      'Niemand.': ['heer', 'Dat dacht de bestellijn ook. Die belde of het een vergissing was.'] }],
    heer: ['blij', 'Een jongen van een jaar of twintig, met een koptelefoon. Elke ochtend, gepast geld, nooit een woord.', {
     'En leest hij hem ook?': 'lezen', 'Dat kan toch?': 'kan' }],
    zelf: ['blij',
      'Een tijdje, ja. Ik had medelijden met het rek. En toen stond er ineens een jongen met een koptelefoon, met gepast geld.', {
     "Wat moet zo'n jongen met een krant?": 'lezen',
      'En toen was jij je krant kwijt.': ['lezen', 'Met plezier! Ik kwam nooit verder dan de voorkant.'] }],
    lezen: ['verbaasd', 'Dichtgevouwen, onder zijn arm, zo de trein in. Dus ik ging me dingen in mijn hoofd halen.', {
     'Een spion.': 'spion', 'Is hij voor iemand anders?': 'ander' }],
    spion: ['blij', 'Mijn eerste gedachte! Ik heb een week op zijn schoenen gelet. Gewone schoenen. Dat maakte het alleen maar erger.', {
     'Vraag het hem gewoon.': 'vraag', 'Een heel góéde spion dus.': ['vraag', 'De beste. Dus op een maandag heb ik het gewaagd.'] }],
    ander: ['verbaasd', 'Daar kwam ik pas na maanden op, en jij in tien tellen. Misschien moet jij hier staan.', {
     'Heb je het gevraagd?': 'vraag', 'Hoe laat begin je?': ['vraag', 'Half vijf op. … Nee hè? Dan vertel ik gewoon verder.'] }],
    vraag: ['neutraal',
      'Ik zei: staat er nog wat in? Hij deed die koptelefoon af en zei: voor mijn opa. Die lees ik hem voor. Door de telefoon.', {
     'Elke ochtend?': 'voor', 'Dan moet hij hem toch openslaan.': 'open' }],
    voor: ['blij',
      'In de trein, heel zacht. Zijn opa ziet niks meer. Eerst het weer, dan de overlijdens, dan het voetbal. Altijd in die volgorde.', {
     'Het weer eerst. Verstandig.': 'eindweer', 'En de hele coupé luistert mee.': 'eindcoupe' }],
    open: ['blij', 'Pas als hij een plekje heeft, zei hij. Anders mist opa de eerste zin, en de eerste zin is waar je het voor doet.', {
     'Heb je iets teruggezegd?': 'eindapart', 'Dan zit er vast iemand mee te luisteren.': 'eindcoupe' }],
    eindweer: ['neutraal', 'Voor iemand die niet meer buiten komt. Ja. Dat vond ik er ook zo mooi aan.',
      { weerzien: 'De opa belt nu soms zelf. Naar mij, naar de kiosk! Of er vandaag een bijlage bij zit.' }],
    eindcoupe: ['blij', 'Er zijn er drie die expres bij hem gaan zitten. Eentje vroeg of hij ook de puzzel wilde voorlezen.',
      { weerzien: 'Ze zijn nu met zijn zessen, rond die jongen. En ik bestel nog steeds één krant. Meer hoeft niet.' }],
    eindapart: ['blij', 'Nee. Maar ik leg hem nu apart. Onder de toonbank, met een elastiekje erom. Alsof het iets heel verbodens is.',
      { weerzien: 'De jongen had griep. Toen heb ik zelf die opa gebeld. Ik heb het voetbal voorgelezen. Ik snap niks van voetbal.' }],
    kan: ['neutraal', 'Het kan. Maar toen keek ik naar zijn duimen. Schoon!',
      'Iemand die elke dag een krant leest, heeft zwarte duimen. Dat weet ik van mijn eigen vader.', {
     'Dus hij las hem niet.': 'duim', 'Wat deed hij er dan mee?': 'lezen' }],
    duim: ['blij', 'Dat dacht ik! Ik ben er een week mee rondgelopen. Mijn vrouw zei: vraag het, of ga op de bank slapen.', {
     'Een duidelijke vrouw.': 'vraag', 'Wat dacht je dat het was?': 'spion' }],
  }),

  gesprek('lot-of-dromen',
    { over: 'grappig', rol: 'kiosk', titel: 'Wat je zou doen met een miljoen', als: { plek: ['winkel', 'hal', 'perron'] } }, {
    begin: ['blij', 'Wil je een lot, of wil je alleen even dromen? Dat tweede is gratis.', {
     'Dromen graag.': 'droom', 'Wat kost winnen?': 'kost', 'Heb jij weleens gewonnen?': 'zelf' }],
    droom: ['blij', 'Mooi. Je hebt gewonnen, alles is betaald. Wat doe je morgenochtend als allereerste?', {
     'Uitslapen.': 'uit', 'Mijn baas bellen.': 'baas', 'Hetzelfde als vandaag.': 'zelfde' }],
    kost: ['neutraal', 'Het lot zelf valt mee. Maar daarna komen je neven. Die rekenen mensen nooit mee.', {
     'Wat is er met die neven?': 'neef', 'Ik wil toch even dromen.': 'droom' }],
    zelf: ['blij', 'Een tientje. Daar heb ik weer lootjes van gekocht.', {
     'En, won je daarmee?': ['droom', 'Niks! Zo hoort het, dan blijft het een hobby. Nu jij.'],
      'Wat zou jij doen met een miljoen?': 'anders' }],
    neef: ['verbaasd',
      'Een vaste klant won een keuken. Binnen een week had hij drie neven die hij nog nooit gezien had. En die bleven allemaal eten.', {
     'In die nieuwe keuken.': 'eindneef', 'Had hij maar niks gezegd.': 'eindzwijg' }],
    uit: ['blij',
      'Dat zegt bijna iedereen. Dan vraag ik: tot hoe laat? En dan zeggen ze negen uur. Daar heb je toch geen miljoen voor nodig?', {
     'Nee, alleen een zaterdag.': 'eindzaterdag', 'Wat zeggen de anderen?': 'lijst' }],
    baas: ['blij', 'Heel populair. Alleen weet niemand wat hij dan moet zeggen. Oefen maar. Ik ben je baas. Hallo, met mij.', {
     'Ik kom niet.': 'eindbaas', 'Eh… bedankt voor alles?': 'eindbaas2' }],
    zelfde: ['verbaasd',
      'Dan ben jij de tweede. De eerste was een vrouw die ramen wast. Die zei: hetzelfde, maar dan met een betere trekker.', {
     'Heeft ze die gekregen?': 'trekker',
      'Is dat niet een beetje weinig?': ['lijst', 'Voor een miljoen wel. Maar luister eens naar de rest.'] }],
    trekker: ['blij', 'Van mij. Met een strik erom. Ze heeft hem aan de hele hal laten zien, alsof ze verloofd was.', {
     'Dan hebben jullie allebei gewonnen.': 'eindtrekker', 'En wat wil jij zelf?': 'anders' }],
    lijst: ['neutraal',
      'Eerst zeggen ze: een huis. Dan is het even stil. En dan zeggen ze een naam. Van iemand voor wie het dan ook beter gaat.', {
     'Altijd een naam?': 'eindnaam', 'Welke naam zou jij zeggen?': 'anders' }],
    anders: ['neutraal', 'Mijn zus. Die woont ver weg en ze belt altijd op het verkeerde moment.',
      'Ik zou haar gewoon hiernaast willen hebben, met een bloemenstal.', {
     'Dan komt ze de hele dag binnenlopen.': 'eindzus', 'Zeg haar dat eens.': 'eindzus2' }],
    eindneef: ['blij', 'Aan zijn eigen kookeiland! Met zijn eigen pollepel! Hij koopt sindsdien alleen nog kauwgom bij me.',
      { weerzien: 'Die van de keuken is er weer. Eén neef is gebleven. Die kan namelijk koken.' }],
    eindzwijg: ['blij', 'Hij had het maar tegen één iemand gezegd. Mij. … O. Ja, nu je het zo zegt.',
      { weerzien: 'Mocht jij ooit winnen: zeg niks tegen mij. Ik meen het goed, maar ik sta hier de hele dag te praten.' }],
    eindzaterdag: ['blij', 'Dan heb jij elke week de hoofdprijs. Gefeliciteerd. Ik hoef je niks te verkopen.',
      { weerzien: 'En, uitgeslapen? Tot negen uur? Dan heb je weer gewonnen.' }],
    eindbaas: ['neutraal', '… Oké. Dat was heel duidelijk. Ik ben een beetje beledigd, en ik ben je baas niet eens.',
      { weerzien: 'Hallo, met je baas. Kom je vandaag wel?' }],
    eindbaas2: ['blij', 'Graag gedaan. Zie je, dan ga je dus gewoon weer. Jij bent te aardig voor een miljoen.',
      { weerzien: 'Ha, die van bedankt voor alles. Ik heb het zelf ook eens tegen mijn baas gezegd. Hij schrok zich rot.' }],
    eindtrekker: ['blij', 'Ja. En ik heb nu de schoonste ruit van het station. Kijk maar, je ziet hem niet eens.',
      { weerzien: 'Er vloog bijna iemand tegen mijn ruit. Zo schoon. Ze was er heel trots op, en ze zei ook sorry.' }],
    eindnaam: ['neutraal', 'Altijd. Soms zijn ze er zelf verbaasd over. Dan lopen ze weg zonder lot, en dan pakken ze hun telefoon.',
      { weerzien: 'Hoe heette hij ook weer, die van jou? Je hebt toen geen naam gezegd. Hoeft ook niet, hoor.' }],
    eindzus: ['blij', 'Met een bos tulpen en een mening. Heerlijk. Ik zou er binnen een week gek van worden.',
      { weerzien: 'Mijn zus belde net. Er stonden acht mensen in de rij. Ze zei: zet me maar op de toonbank. Dus dat heb ik gedaan.' }],
    eindzus2: ['verbaasd', 'Dat zou ze raar vinden. … Dat zou ze heel erg leuk vinden. Straks. Als ze weer verkeerd belt.',
      { weerzien: 'Ik heb het gezegd, van die bloemenstal. Ze werd stil. En toen vroeg ze wat de huur was. Dus wie weet.' }],
  }),

  gesprek('puzzelboek-antwoorden',
    { over: 'hobby', rol: 'kiosk', titel: 'Een puzzelboek en de antwoorden achterin', als: { plek: ['winkel'] } }, {
    begin: ['neutraal', 'Neem je dat puzzelboek? Dan moet ik je iets bekennen over bladzijde veertien.', {
     'Heb jij hem al ingevuld?': 'ingevuld', 'Ik kijk alleen even.': 'kijk', 'Is die zo moeilijk?': 'moeilijk' }],
    ingevuld: ['neutraal', 'Niet in dit boek! In mijn hoofd. Ik blader ze door als het stil is, en dan leg ik ze weer keurig terug.', {
     'Dus je kent alle antwoorden.': 'antwoord', 'En veertien?': 'moeilijk' }],
    kijk: ['blij', 'Dat zegt iedereen. En dan blijven ze hangen bij vier horizontaal, en dan missen ze hun trein.', {
     'Wat is vier horizontaal?': 'vier',
      'Ik ben sterker dan dat.': ['antwoord', 'Dat zei de man van daarnet ook. Hij staat er nog, achter het tuinblad.'] }],
    moeilijk: ['boos', 'Water in Drenthe, vijf letters. Ik heb er drie nachten van wakker gelegen. En toen bleek het gewoon: regen.', {
     'Dat is gemeen.': 'gemeen', 'Dat is eigenlijk heel mooi.': 'mooi' }],
    antwoord: ['neutraal', 'Behalve als iemand ze vraagt. Dan zeg ik niks.',
      'Laatst stond hier een jongen te huilen om een sudoku. Ik heb alleen gekucht. Bij de zeven.', {
     'En snapte hij het?': 'eindkuch', 'Jij bent een orakel.': 'eindorakel' }],
    vier: ['blij', 'Troost in een kopje. Vier letters. Zeg niet thee. Iedereen zegt thee.', { 'Soep?': 'eindsoep', 'Thee.': 'eindthee' }],
    gemeen: ['boos', 'Ja, toch? Ik heb de makers geschreven. Drie kantjes. Ze stuurden een kaart terug met: goed gevonden, hè?', {
     'Wat een pestkoppen.': 'eindpest', 'Heb je teruggeschreven?': 'eindbrief' }],
    mooi: ['verbaasd',
      '… Water in Drenthe. Regen. Hè. Nu jij het zo zegt, met dat rustige gezicht erbij. Het is een gedicht van één woord.', {
     'Bladzijde vijftien ook lezen?': 'eindvijftien', 'Zo moet je ze voorlezen.': 'eindvoor' }],
    eindkuch: ['blij', 'Hij keek naar mij, en naar de zeven, en hij zei: verkouden? Ik zei: héél erg. We hebben allebei gelachen.',
      { weerzien: 'Die jongen van de sudoku heeft een zakje keelsnoepjes voor me gekocht. Bij mij. Voor mij.' }],
    eindorakel: ['blij', 'Met een toonbank en een koelkast. Vraag maar raak. Ik kuch terug.',
      { weerzien: 'Kuch. … Dat was gratis. Ik zeg niet waarover.' }],
    eindsoep: ['blij', 'SOEP! Eindelijk! Weet je hoeveel mensen hier al gestrand zijn? Jij mag voortaan zonder kloppen binnen.',
      { weerzien: 'Daar is Soep! Ik heb er weer een. Zes letters, doet pijn bij het lachen. Neem de tijd.' }],
    eindthee: ['neutraal', 'Ik vroeg het zó aardig. … Nou, vooruit. Het past. Het is alleen niet waar.',
      { weerzien: 'Ik heb jouw antwoord bij iemand geprobeerd, van die thee. Zij zei: ja hoor. Ik ben de enige die ermee zit.' }],
    eindpest: ['blij', 'En sindsdien ben ik de grootste klant. Ze hebben me te pakken. Vijf letters.',
      { weerzien: 'Nieuw boek binnen! Ik ben al bij negen. Ik heb al twee keer hardop boe geroepen.' }],
    eindbrief: ['blij', 'Een lege kaart. Met eronder: zes letters. Daar hebben ze nog steeds niet op gereageerd. Ik win.',
      { weerzien: 'Ze hebben gebeld, van dat boek. Ze wilden weten welke zes letters. Ik heb opgehangen. Heerlijk.' }],
    eindvijftien: ['neutraal', 'Vijftien is een doolhof met een konijn. Dat is minder diep. Of net zo diep, dat hangt van het konijn af.',
      { weerzien: 'Ik heb nog eens gekeken naar dat doolhof. Er is geen uitgang. Het konijn zit gewoon goed waar het zit.' }],
    eindvoor: ['blij', 'Bij de kassa? Tasje erbij? Water in Drenthe. Regen. … Ja! Dat ga ik doen!',
      { weerzien: 'Er kwam iemand terug voor nog een gedicht. Ik had er geen. Toen heb ik de achterkant van een reep voorgelezen.' }],
  }),

  gesprek('kaart-voor-wie', { over: 'dagelijks', rol: 'kiosk', titel: 'Wie koopt er nog een ansichtkaart', als: { plek: ['winkel'] } }, {
    begin: ['blij', 'Je hebt een kaart vast. Dat zie ik niet vaak. Voor wie is hij?', {
     'Voor mijn oma.': 'oma', 'Dat weet ik nog niet.': 'niet', 'Ik vond het plaatje mooi.': 'mooi' }],
    oma: ['blij', 'Dan moet je groot schrijven. En niks over het weer, daar weet zij meer van. Vertel iets doms dat je hebt gedaan.', {
     'Waarom iets doms?': 'dom', 'Er is genoeg keus.': 'keus' }],
    niet: ['neutraal', 'Dat is de mooiste soort. Dan ligt hij een week op tafel, en dan komt er vanzelf iemand in je hoofd.', {
     'Wie kwam er bij jou?': 'tante', 'En als er niemand komt?': 'niemand' }],
    mooi: ['neutraal',
      'Er zitten achtenveertig kaarten in dat rek en deze pakt nooit iemand. Weet je dat? Ik dacht al dat het aan de kaart lag.', {
     'Dan neem ik hem juist.': 'redden', 'Welke pakt iedereen?': 'populair' }],
    dom: ['neutraal', 'Omdat ze dan lacht en denkt: die heeft mij nog nodig. Mijn oma had er een schoenendoos van. Alleen de domme dingen.',
      { 'Heb je die doos nog?': 'doos', 'Wat stond er bijvoorbeeld in?': 'keus' }],
    keus: ['blij', 'Oma, ik heb de kat met het verkeerde kind naar huis gestuurd. Dat was mijn beste. Die hing een jaar boven haar bed.', {
     'Wacht, hoe gaat dat?': 'eindkat', 'Daar kan ik niet tegenop.': 'eindtegen' }],
    tante: ['verdrietig',
      'Een tante met wie ik een beetje ruzie had. Ik weet niet meer waarover. Er stond een ezel op, en die leek op haar.', {
     'Heb je dat erbij gezet?': 'eindezel', 'En hoe reageerde ze?': 'eindtante' }],
    niemand: ['neutraal', 'Dan stuur je hem naar jezelf. Dat doet een meneer hier elke maand. Dan heeft hij toch post, zegt hij.', {
     'Dat vind ik verdrietig.': 'meneer', 'Dat vind ik slim.': 'slim' }],
    meneer: ['neutraal',
      'Dat vond ik ook. Dus vorige maand heb ik stiekem mijn naam er ook op gezet, voordat hij hem dichtlikte. Nou ja, eronder dan.', {
     'Heeft hij het gemerkt?': 'eindmerk', 'Doe het nog eens.': 'eindnog' }],
    slim: ['blij',
      'Hij schrijft: goed gedaan, volhouden. En dan is hij het een paar dagen later alweer vergeten, en dan valt het op de mat.', {
     'Dat ga ik ook doen.': 'eindzelf', 'Wat zou jij jezelf schrijven?': 'eindschrijf' }],
    redden: ['blij', 'Jij bent iemand die in een asiel de oudste hond uitkiest. Dat zie ik nu meteen.', {
     'Met één oor.': 'eindoor', 'Zit hier een verhaal achter?': 'populair' }],
    populair: ['blij', 'Die met de koe. Altijd de koe. Zelfs mensen die net nog bij een koe hebben gestaan.', {
     'Doe mij dan toch die koe.': 'eindkoe', 'Arme andere kaarten.': 'keus' }],
    doos: ['neutraal', 'In mijn kast. Als ik een slechte week heb, lees ik er een paar. Dan denk ik: het viel eigenlijk altijd mee.', {
     'Dan ga ik nu iets doms opschrijven.': 'eindopschrijf', 'Bewaar jij ze ook van anderen?': 'eindanderen' }],
    eindkat: ['blij', 'Er waren twee tassen en één ervan bewoog. Meer zeg ik niet. Iedereen is goed terechtgekomen. Ook het kind.',
      { weerzien: 'Dat kind van die kat is nu dertig. Zij koopt hier haar koffie. Ze heeft drie katten. Mijn schuld.' }],
    eindtegen: ['blij', 'Je hebt nog de hele dag. Er komt vast iets. Hou je tas in de gaten.',
      { weerzien: 'En? Is er al iets doms gebeurd? Nee? Geduld. Ik geloof in je.' }],
    eindezel: ['blij', 'Nee! Dat zag ze zelf. Er kwam een kaart terug met een geit. Zonder tekst. Toen was het weer goed.',
      { weerzien: 'Er is weer een geit gekomen. Met een strik om. Het is wéér oorlog, geloof ik, maar wel een leuke.' }],
    eindtante: ['blij',
      'Ze belde en zei: ik ben ook nog steeds boos, kom je eten? Zo praat onze familie. Dat is liefde met een deksel erop.',
      { weerzien: 'Ik ben gaan eten bij die tante. Wij weten nu allebei echt niet meer waar het over ging. We hebben gezocht.' }],
    eindmerk: ['neutraal', 'Hij kwam de week erna. Hij legde een dropje op de toonbank. Hij zei: van iemand die ook post heeft gehad.',
      { weerzien: 'De meneer van de kaarten schrijft er nu twee per maand. Eentje is voor mij. Ik krijg hem gewoon over de toonbank.' }],
    eindnog: ['blij',
      'Elke maand een andere naam misschien. Dan heeft hij straks een hele vriendenkring. … Of ik vraag gewoon hoe hij heet.',
      { weerzien: 'Hij heet Anton. Ik heb het gewoon gevraagd. Zo makkelijk was het dus, al die tijd.' }],
    eindzelf: ['blij', 'Schrijf iets liefs. Je krijgt hem toch terug, dus je kunt het maar beter goed doen.',
      { weerzien: 'Heb je hem al binnen, die kaart van jezelf? Doe hem de groeten. Jezelf, bedoel ik.' }],
    eindschrijf: ['verbaasd', '… Ga eens een keer zitten. Dat zou ik schrijven. Wat gek. Dat komt er zomaar uit.',
      { weerzien: 'Ik heb een kruk achter de toonbank gezet. Er kwam een kaart. Van mij. Ik had groot gelijk.' }],
    eindoor: ['blij', 'En een moeilijk karakter. Neem mee, die kaart. Ik zie jullie samen wel oud worden.',
      { weerzien: 'Hoe is het met de kaart met één oor? Hangt hij ergens? Mooi. In dat rek werd hij toch niet gelukkig.' }],
    eindkoe: ['blij', 'Ik wist het. Iedereen bezwijkt. Het zijn die wimpers.',
      { weerzien: 'De koe was op. Er heeft een meneer gehuild. Morgen komen er nieuwe, zeg het voort.' }],
    eindopschrijf: ['blij', 'Groot, hè. En onderaan een kus. Domme dingen zonder kus zijn alleen maar domme dingen.',
      { weerzien: 'En, lachte je oma? Dan ben jij nu dus ook een doos begonnen.' }],
    eindanderen: ['neutraal',
      'Alleen als ze hier blijven liggen. Er ligt er nog een, die is al beschreven. Lieve Bas, sorry. Niemand komt hem halen.',
      { weerzien: 'Er kwam iemand voor die kaart van lieve Bas! Drie weken te laat. Ik heb er een postzegel bij gegeven.' }],
  }),

  gesprek('bladeren-mag-dat', { over: 'vakantie', rol: 'kiosk', titel: 'Lezen zonder te kopen', als: { plek: ['winkel'] } }, {
    begin: ['neutraal', 'Bladeren mag. Kreunen niet. Dat is mijn enige regel bij de tijdschriften.', {
     'Wie kreunt er dan?': 'wie', 'Ik zal heel stil bladeren.': 'stil', 'En als ik er een koop?': 'koop' }],
    wie: ['blij',
      'Bij het reisblad. Daar staat een strand in, op bladzijde dertig, en dan doen ze zo: hhhhhh. En dan is mijn hele rij verdrietig.', {
     'Laat eens zien, dat strand.': 'strand', 'Bij het tuinblad ook?': 'tuin' }],
    stil: ['blij', 'Je bent er een van de goede soort. Er zijn ook likkers. Die likken aan hun vinger. Dan leg ik er een beetje zout bij.',
      { 'Echt?': ['wie', 'Nee. Maar ik denk het heel hard. Kreuners zijn trouwens erger.'], 'Welk blad is het leukst?': 'tuin' }],
    koop: ['verbaasd', 'O. Dan mag je kreunen. Dan is het jouw blad, en dan is het jouw strand.', {
     'Welk strand?': 'strand', 'Leest er iemand hier wel eens alles uit?': 'uit' }],
    strand: ['neutraal', 'Kijk. Wit zand, geen mens. Wat ze er niet bij zetten: ik ben er geweest. Net naast de foto staat een friettent.',
      { 'Was hij goed, die friettent?': 'friet', 'Nu is het strand kapot.': 'kapot' }],
    tuin: ['blij', 'Het tuinblad, daar worden ze juist rustig van. Er komt elke maand een vrouw uit een flat.',
      'Zeshoog, geen balkon. Die weet alles van rozen.', { 'Waar laat ze die rozen dan?': 'rozen', 'Koopt ze het blad?': 'uit' }],
    uit: ['neutraal',
      'Eén meneer. Elke dag vijf bladzijden, rechtop, met zijn hoed af. Hij legt een draadje op de plek waar hij is gebleven.', {
     'En laat jij dat draadje liggen?': 'draadje', "Hij hoort zo'n blad gewoon te kopen.": 'hoort' }],
    friet: ['blij', 'Beste van mijn leven. Dus als ik dat strand zie, dan kreun ik zelf ook. Maar dan om de friet.', {
     'Dan snap je ze toch.': 'eindsnap', 'Scheur die bladzijde eruit.': 'eindscheur' }],
    kapot: ['blij', 'Nee joh, nu kun je erheen! Op een leeg strand weet je niet waar je moet gaan zitten.', {
     'Daar zit wat in.': 'eindstrand', 'Ik ga er toch van kreunen.': 'eindkreun' }],
    rozen: ['neutraal', 'Op papier. Ze tekent een plattegrond, met een krukje erin.',
      'Vorige maand vroeg ze ineens of ik wist hoe je een volkstuin aanvraagt.', {
     'En, wist je dat?': 'eindvolks', 'Dat papier heeft gewerkt.': 'eindpapier' }],
    draadje: ['neutraal',
      'Ja, en als er iemand anders dat blad wil kopen, dan pak ik een ander van de stapel. Deze is van hem. Hij weet dat niet.', {
     'Jij bent een bibliotheek.': 'eindbieb', 'En als het nieuwe nummer komt?': 'eindnummer' }],
    hoort: ['neutraal', 'Hij koopt pepermunt. Elke dag een rol. Ik denk niet dat hij van pepermunt houdt.', {
     'Dan is het netjes geregeld.': 'eindpeper', 'Arme man, al die pepermunt.': 'eindmunt' }],
    eindsnap: ['neutraal', '… Ja. Vooruit. Eén kreun per persoon. Zachtjes, en niet bij de kassa.',
      { weerzien: 'Je hebt nog een kreun tegoed. Ik heb het bijgehouden.' }],
    eindscheur: ['blij', 'Uit mijn eigen handel? … Er is er wel een met een vouw erin. Die kan ik toch niet meer verkopen. Hm.',
      { weerzien: 'Het strand hangt nu achter de toonbank. Ik heb er met pen een friettent bij getekend.' }],
    eindstrand: ['blij', 'Naast de friettent. Altijd. Dan weet je waar je handdoek ligt, en waar je avondeten is.',
      { weerzien: 'Ben je al geweest, naast de friettent? Nee? Ik ook niet meer. Maar we weten waar hij staat.' }],
    eindkreun: ['blij', 'Toe maar. Ik kijk naar de kauwgom. … Zo. Dat was een heel nette. Uit de buik.',
      { weerzien: 'Daar is de kreuner met de goede techniek. Bladzijde achttien, deze maand. Bergen. Doe rustig aan.' }],
    eindvolks: ['blij',
      'Nee, maar we hebben het samen opgezocht, op mijn telefoon. Er stond een rij van acht achter haar. Iedereen dacht mee.',
      { weerzien: 'Ze heeft haar tuintje! Ze bracht een roos. Eén. Hij staat in een koffiebeker, naast de kassa.' }],
    eindpapier: ['neutraal', 'Ja. Eerst het krukje en dan de rest. Zo zou je eigenlijk alles moeten beginnen.',
      { weerzien: 'Zij van de rozen heeft het krukje al. Echt. Nu de tuin nog. Ze zegt dat het zo de goede volgorde is.' }],
    eindbieb: ['blij', 'Sst. Dan moet ik lid worden van iets. En dan mag ik geen worstenbroodjes meer verkopen.',
      { weerzien: 'Welkom in de bibliotheek. Fluisteren hoeft niet. Er ligt een nieuw draadje, zie je? Bladzijde veertig.' }],
    eindnummer: ['neutraal', 'Dan ligt het oude in de la tot hij klaar is. Vorige keer was hij pas in de lente bij de kerstrecepten.',
      { weerzien: 'Hij is bij de laatste bladzijde! Vandaag! Ik heb iedereen gevraagd om even niet te piepen.' }],
    eindpeper: ['blij', 'Zo denk ik het ook. Wij hebben samen iets afgesproken waar we allebei niks van weten.',
      { weerzien: 'Hij nam vandaag geen pepermunt. Hij nam een dropje. Ik schrok ervan. Hij knipoogde.' }],
    eindmunt: ['blij', 'Zijn hele jas ruikt ernaar. En zijn hoed ook. Je weet al dat hij eraan komt voordat je hem ziet.',
      { weerzien: 'Ik kreeg een doos van die meneer. Dertig rollen pepermunt. Hij wist niet meer waar hij ze moest laten.' }],
  }),

  gesprek('kaasbroodje-gevaarlijk',
    { over: 'grappig', rol: 'kiosk', titel: 'Hoe eet je een warm kaasbroodje', als: { plek: ['winkel'] } }, {
    begin: ['neutraal', 'Een warm kaasbroodje? Dan moet ik je eerst wat vragen. Heb je haast?', {
     'Een beetje.': 'haast', 'Nee, alle tijd.': 'tijd', 'Waarom vraag je dat?': 'waarom' }],
    haast: ['verdrietig',
      'O jee. Haast en gesmolten kaas, dat is een slechte combinatie. Dan zou ik een croissant nemen. Die doet je niks.', {
     'Ik ben niet bang.': 'bang', 'Wat is er ooit gebeurd dan?': 'waarom' }],
    tijd: ['blij', 'Mooi. Dan mag je ervan genieten. Aan het hoekje beginnen, en dan blazen. Niet in het midden. Nooit in het midden.', {
     'Wat zit er in het midden?': 'midden', 'Ik begin altijd in het midden.': 'bang' }],
    waarom: ['neutraal', 'De kaas onthoudt de oven. Buiten is hij lekker lauw, en binnen denkt hij dat het nog kwart voor is.', {
     'Dat heb jij meegemaakt.': 'das', 'Hoe moet het dan wel?': 'midden' }],
    bang: ['blij', 'Dat zei de man met de das ook. Hij had een das. Dat is nu een stropdas met een korst.', {
     'Wat is er met hem gebeurd?': 'das', 'Ik heb geen das om.': 'eindgeen' }],
    das: ['neutraal', 'Eén hap, op weg naar een belangrijk gesprek.',
      'En toen zat er een draad van hier tot aan zijn riem. Hij kon niet voor- of achteruit.', {
     'Heb je hem losgeknipt?': 'knip', 'En dat gesprek?': 'gesprek' }],
    midden: ['neutraal',
      'Daar woont de kaas. Je moet hem laten weten dat je er bent. Eerst een klein gaatje, dan even wachten, en dan pas naar binnen.', {
     'Zo ga ik ook bij mijn schoonmoeder naar binnen.': 'eindschoon', 'Mag ik ook gewoon een donut?': 'donut' }],
    knip: ['blij', 'Met het schaartje van de kassarol! Heel plechtig. Er stonden mensen te klappen. Hij boog. Dat hielp de draad niet.', {
     'Hij boog!': 'eindboog', 'En toen naar zijn gesprek?': 'gesprek' }],
    gesprek: ['blij',
      'Hij heeft het gewoon verteld, toen ze naar zijn das keken. En toen moest de hele tafel lachen, en iedereen had er zo een.', {
     'Dus hij kreeg de baan?': 'eindbaan', 'Iedereen heeft een kaasverhaal.': 'eindverhaal' }],
    donut: ['blij', 'Verstandig. Een donut heeft in het midden niks. Daar is goed over nagedacht.', {
     'Dat is het mooiste aan een donut.': 'einddonut', 'Nee, geef me toch die kaas.': 'eindkaas' }],
    eindgeen: ['blij', 'Dan ben je alleen je kin kwijt. Hier, twee servetjes. Eén is voor de trots.',
      { weerzien: 'Je kin zit er nog! Goed gedaan. Ik had al een servetje klaargelegd, voor je weet maar nooit.' }],
    eindschoon: ['blij', 'Haha! En is ze ook zo heet van binnen? Niks zeggen. Ik zie het aan je. Veel sterkte.',
      { weerzien: 'Hoe was het bij je schoonmoeder? Eerst een klein gaatje gemaakt? Zie je wel. Het werkt overal.' }],
    eindboog: ['blij', 'Hij komt nog weleens. Dan gaat hij midden in de winkel staan en eet er één, zonder te knoeien. Uit principe.',
      { weerzien: 'De man met de das heeft een das van iemand gekregen. Met kaasbroodjes erop. Ik was het niet. Ik was het wel.' }],
    eindbaan: ['blij',
      'Ja! En elke eerste vrijdag haalt hij er twaalf, voor de hele afdeling. Met twaalf servetjes. Hij heeft ze ingelicht.',
      { weerzien: 'De afdeling is er net geweest. Twaalf stuks. Er is één gewonde. Hij kan er zelf om lachen.' }],
    eindverhaal: ['blij', 'Iedereen. Daarom vraag ik het altijd. Jij hebt er nog geen, hè? Over vijf minuten wel.',
      { weerzien: 'En? Heb je nu ook een kaasverhaal? Ik zie het aan je mouw. Welkom.' }],
    einddonut: ['neutraal', 'Vind je dat ook? Ik vind het rustgevend. Een heel gebakje om een beetje lucht heen.',
      { weerzien: 'Daar ben je. De donuts zijn vers, en er zit weer helemaal niks in het midden. Ik heb het gecontroleerd.' }],
    eindkaas: ['blij', 'Ik wist het. Je hebt het in je ogen. Hoekje, blazen, wachten. Ik kijk mee vanaf hier.',
      { weerzien: 'Ik heb het gezien, die keer. Hoekje, blazen, wachten. Als uit een boek. Ik heb het aan de nieuwe verteld.' }],
  }),
];
