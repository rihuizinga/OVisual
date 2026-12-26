import { gesprek } from "@/lib/gesprek/schrijf";

/** Mensen achter de toonbank van de kiosk. */
export default [
  gesprek('krant-voor-een',
    { over: 'dagelijks', rol: 'kiosk', titel: 'De laatste krant in het rek', als: { plek: ['winkel', 'hal', 'perron'] } }, {
    begin: ['neutraal', 'Eén krant per dag bestel ik nog voor het rek. Eén. Raad eens wie hem koopt.', {
     'Een oude heer?': 'heer', 'Jijzelf.': 'zelf',
      'Niemand.': ['heer', 'Dat dacht de bestellijn ook. Die belde of het een vergissing was.'] }],
    heer: ['blij', 'Een jongen van een jaar of twintig, met een koptelefoon. Elke ochtend, gepast geld, nooit een woord.', {
     'En leest hij hem ook?': 'lezen', 'Dat kan toch?': ['lezen', 'Kan. Maar aan zijn leeftijd verkoop ik verder alleen opladers.'] }],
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
];
