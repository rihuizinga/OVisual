import { gesprek } from '@/lib/gesprek/schrijf';

/** De servicebalie en de winkels op het station. */
export default [
  gesprek('gevonden-spullen',
    { over: 'ov', rol: 'service', titel: 'Wat mensen in de trein laten liggen', als: { plek: ['hal', 'perron'] } }, {
    begin: ['neutraal', 'Tel even je tas, je jas en je telefoon. Heb je ze? Dan ben je vandaag al beter dan de meesten.', {
     'Laten ze zoveel liggen?': 'veel', 'Mijn handschoen mis ik al weken.': 'handschoen' }],
    handschoen: ['blij', 'Links of rechts? Nee, serieus. Er is een soort wet, het is altijd de linker. Of de andere, natuurlijk.', {
     'Rechts.': 'veel', 'Komt er ook iets terug?': 'terug' }],
    veel: ['neutraal', 'Tienduizenden dingen per jaar, in het hele land. Oordopjes het meest. Telefoons, rugzakken, sleutels.', {
     'En het gekste?': 'gek', 'Komt dat ook weer terug?': 'terug' }],
    terug: ['neutraal', 'Bijna de helft vindt zijn eigenaar terug. En de andere helft, daar denk ik weleens aan. Die belt niet eens.', {
     'Waarom niet, denk je?': 'waarom', 'Wie belt er wel?': 'knuffel' }],
    gek: ['verbaasd', 'Een taart met kaarsjes. Ze waren uitgeblazen. Dus ergens is iemand jarig geweest, onderweg, en uitgestapt.', {
     'En de taart?': 'eindtaart', 'Wat raakt jou het meest?': 'knuffel' }],
    waarom: ['neutraal',
      'Ze denken: dat is toch weg. Mensen geven een paraplu sneller op dan ik. Ik zie hem liggen en ik denk: iemand wordt nat.', {
     'Dan bel ik voortaan.': 'eindbellen', 'Raak je er zelf aan gehecht?': 'knuffel' }],
    knuffel: ['neutraal', 'Er belde een vader. Olifant, grijs, één oog.',
      'Hij vroeg het heel zakelijk, alsof het een laptop was. Op de achtergrond hoorde ik iemand snikken.', {
     'Was hij er?': 'olifant', 'Wie snikte er?': 'eindsnik' }],
    olifant: ['blij',
      "Hij zat in een bak met paraplu's. En ik zei: meneer, hij is er, hij heeft nieuwe vrienden gemaakt. En toen werd het heel stil.", {
     'Van opluchting.': 'eindsnik', 'Heb je hem opgestuurd?': 'eindreis' }],
    eindtaart: ['neutraal', 'Eten mag niet mee op de plank. Dus we hebben even voor diegene gezongen, met zijn drieën. Achter de deur.',
      { weerzien: 'Tas, jas, telefoon? Goed zo. Vandaag had ik een step. Een hele step! Daar stáp je toch vanaf?' }],
    eindbellen: ['blij', 'Doen. En zeg erbij hoe hij eruitziet. Zwart helpt niet. Ze zijn allemaal zwart.',
      { weerzien: 'Er belde iemand over een paraplu, zwart met een verband om het handvat. Een verband! Binnen een minuut gevonden.' }],
    eindsnik: ['neutraal', 'De vader. Het kind riep er doorheen: papa, stil nou, ik versta het niet.',
      { weerzien: 'Ik kreeg een tekening. Een grijze vlek met één oog en daarnaast een vlek met een pet. Dat ben ik, denk ik.' }],
    eindreis: ['blij', 'In een doos met gaatjes. Dat hoefde niet, van die gaatjes. Maar ik kon het niet over mijn hart krijgen.',
      { weerzien: 'De doos van de olifant kwam retour. Leeg, met een briefje: hij heeft goed geademd.' }],
  }),

  gesprek('zelfde-vraag', { over: 'ov', rol: 'service', titel: 'De vraag die iedereen stelt', als: { plek: ['hal', 'perron'] } }, {
    begin: ['boos', 'Achter je. Het bord hangt achter je. Dat was je vraag, toch?', {
     'Nee, ik wilde iets anders vragen.': 'anders', 'Eh, ja.': 'ja', 'Hoe wist je dat?': 'ja' }],
    ja: ['neutraal', 'Tachtig keer per dag. Ik hoef niet eens meer op te kijken, ik hoor het aan de schoenen. Zoekende schoenen.', {
     'Hoe klinken die dan?': 'schoenen', 'Word je daar niet gek van?': 'gek' }],
    anders: ['verbaasd', 'O. Iets anders. Wacht, dan moet ik even overeind komen. Zeg het maar.', {
     'Wat is de leukste vraag die je kreeg?': 'leukste', 'Of jij een goede dag hebt.': 'dag' }],
    schoenen: ['blij', 'Tak tak tak, stop. Tak, stop. Draai. Tak. En dan staan ze voor me. Jij hebt dat ook, maar wel beschaafd.', {
     'Dat is een compliment, geloof ik.': 'eindschoen', 'En wie komt er rechtstreeks?': 'leukste' }],
    gek: ['neutraal', 'Jawel. Maar dan denk ik: voor hem is het de eerste keer. Ik doe tachtig keer hetzelfde, en zij allemaal één keer.', {
     'Dat is een aardige gedachte.': 'dag', 'Lukt dat ook bij nummer tachtig?': 'eindtachtig' }],
    dag: ['verbaasd', 'Dat vraagt niemand. Even denken, hoor. …',
      'Mijn voeten doen zeer en ik heb een krentenbol van een collega gekregen. Dus gelijkspel.', {
     'Wat trekt het over de streep?': 'leukste', 'Dan hoop ik op nog een krentenbol.': 'eindbol' }],
    leukste: ['blij',
      'Een meisje van een jaar of vijf. Ze keek naar mijn jasje en vroeg: ben jij van het station, of is het station van jou?', {
     'Wat zei je?': 'station', 'Goede vraag, eigenlijk.': 'station',
      'En, wat is het?': ['station', 'Ja, dat moest ik dus ook eerst uitzoeken.'] }],
    station: ['neutraal', 'Ik zei: van mij. Toen vroeg ze of ze op mijn bank mocht zitten.',
      'Ze ging er heel netjes op zitten, met haar handen op haar knieën.', {
     'En sindsdien is het van jou.': 'eindmijn', 'Heb je haar rondgeleid?': 'eindrond' }],
    eindschoen: ['blij', 'Neem het maar aan. Ik geef er twee per week. En het bord hangt nog steeds achter je.',
      { weerzien: 'Tak tak tak, zonder stop. Kijk eens aan. Jij weet waar je heen moet.' }],
    eindtachtig: ['neutraal', 'Tachtig wel. Bij eenentachtig wijs ik alleen nog. Maar wel met mijn hele arm.',
      { weerzien: 'Achter je, het b… O, jij bent het. Wat fijn. Dan hoef ik mijn arm niet op te tillen.' }],
    eindbol: ['blij', 'Jij hebt het begrepen. Als je er toevallig een tegenkomt, stuur hem mijn kant op.',
      { weerzien: 'Er lag gisteren een krentenbol op de balie. Zonder briefje. Was jij dat? Zeg maar niks. Hij was heerlijk.' }],
    eindmijn: ['neutraal', 'Ja. Gek is dat. Er lag een blikje en ik dacht niet: wie moet dat opruimen. Ik dacht: hé, in míjn hal.',
      { weerzien: 'Welkom op mijn station. Veeg je voeten, ik heb net laten dweilen.' }],
    eindrond: ['blij', 'Langs de lift, de klok en de duif. Die heet Henk, wist zij. Dat wist ik niet, en ik werk hier al negen jaar.',
      { weerzien: 'Henk is er vandaag niet. De duif. Ik maak me nog geen zorgen, maar ik kijk wel steeds.' }],
  }),

  gesprek('vaste-klant',
    { over: 'dagelijks', rol: 'winkel', titel: 'Achter de toonbank ken je iedereen', als: { plek: ['hal', 'perron'] } }, {
    begin: ['blij', 'Zeg niks. Jij bent… thee. Met iets erbij, maar dat zeg je pas op het laatst.', {
     'Bijna. Koffie.': 'bijna', 'Hoe doe je dat?': 'hoe',
      'Klopt precies.': ['hoe', 'Ha! Acht goed vandaag, vijf fout, en een meneer die wegliep.'] }],
    bijna: ['blij', 'Natuurlijk. Koffie. Ik zei het ook met twijfel in mijn stem, hoorde je dat?', {
     'Raad je het vaak goed?': 'hoe', 'Wat neem je zelf?': 'zelf' }],
    hoe: ['neutraal', 'Aan de portemonnee. Wie hem al open heeft, wil hetzelfde als gisteren.',
      'Wie naar boven kijkt, weet niks en wordt een broodje kaas.', { 'Heb je veel vaste klanten?': 'vast', 'Wat neem je zelf?': 'zelf' }],
    zelf: ['neutraal', 'Kraanwater. Als je de hele dag tussen de koekjes staat, dan ruik je ze niet meer. Dat is best een verlies, hoor.', {
     'Wat ruik je nog wel?': 'eindregen', 'En de klanten, wen je daaraan?': 'vast' }],
    vast: ['blij', 'Een stuk of dertig. Ik weet geen enkele naam. Voor mij heten ze Croissant, Dubbele Suiker en Mevrouw Met De Muntjes.', {
     'Mis je er weleens een?': 'mis', 'Weten ze dat van elkaar?': 'stel' }],
    stel: ['blij', 'Croissant en Dubbele Suiker stonden drie jaar achter elkaar in de rij.',
      'En vorige maand lieten ze ineens elkáár voorgaan. Heel lang.', {
     'En toen?': 'eindrij', 'Jij hebt daar een duwtje gegeven.': 'eindduw' }],
    mis: ['verdrietig', 'Mevrouw Met De Muntjes. Elke ochtend, drie jaar lang, tot op de cent gepast. En toen twee weken niet.', {
     'Wist je waar ze was?': 'muntjes', 'Dat blijft dan hangen.': 'muntjes',
      'Kon je iemand bellen?': ['muntjes', 'Met welke naam? Mevrouw Met De Muntjes? Daar zit je dan.'] }],
    muntjes: ['neutraal', 'Ik had haar krentenbol elke dag apart gelegd.',
      'En op een dinsdag stond ze er weer, met een arm in het gips. Ze kon niet bij haar muntjes.', {
     'Heb jij ze geteld?': 'eindtel', 'Weet je nu hoe ze heet?': 'eindnaam' }],
    eindregen: ['neutraal', 'Regen. Als er iemand binnenkomt met natte wol.',
      'Dan ben ik meteen op de boerderij van mijn oom. Voor niks, en je hoeft niet af te rekenen.',
      { weerzien: 'Hé, koffie met iets erbij! Of was het thee? Niet zeggen!' }],
    eindrij: ['blij', 'Ze zeiden allebei: nee, jij. Ik had zeven man staan. En niemand klaagde, want iedereen zat te kijken.',
      { weerzien: 'Croissant neemt er nu twee. Eén met dubbele suiker ernaast. Meer zeg ik niet, ik ben discreet.' }],
    eindduw: ['blij', 'Ik heb alleen een keer gezegd dat er nog maar één tafeltje vrij was. Er waren er vier. Ik ben slecht in tellen.',
      { weerzien: 'Er is weer maar één tafeltje vrij. Kijk niet zo. Ik ben nou eenmaal slecht in tellen.' }],
    eindtel: ['neutraal', 'Zij hield de portemonnee open en ik mocht erin. Dat doe je niet bij iedereen, hè. Dat voelde ik wel.',
      { weerzien: 'Het gips is eraf. Ze telt weer zelf. Ik moet zeggen: ik mis het een beetje.' }],
    eindnaam: ['blij', 'Corrie. En zij zei: en jij bent dus Met De Vlecht. Zo noemde ze mij, thuis. Drie jaar lang.',
      { weerzien: 'Corrie doet je de groeten. Nou, ik heb over je verteld. Jij heet bij ons Die Van Bijna.' }],
  }),

  gesprek('bijbaan-kassa',
    { over: 'dagelijks', rol: 'winkel', leeftijd: ['jong'], titel: 'Een bijbaan op het station', als: { plek: ['hal'] } }, {
    begin: ['neutraal', 'Bonnetje? O nee, je hebt niks gekocht. Sorry. Ik zeg het nu ook al tegen mijn ouders.', {
     'Werk je hier al lang?': 'lang', 'Doe maar, een bonnetje.': 'bon' }],
    bon: ['blij', 'Alsjeblieft. Eén gesprek, nul euro. Bewaren, hoor, anders kun je hem niet ruilen.', {
     'Tegen wat voor gesprek?': 'ruil', 'Hoe lang sta je hier al?': 'lang' }],
    lang: ['neutraal', 'Zeven weken. Op dag één heb ik een heel rek laten vallen. Dat zoemt nog na. Ze noemen me hier Domino.', {
     'Dat is best een coole naam.': 'naam', 'Waar spaar je voor?': 'sparen' }],
    ruil: ['blij', 'Eentje met een baas. Dan mag jij zeggen dat je echt te laat was vanwege een geit.', {
     'Is dat jouw smoes geweest?': 'geit', 'Ben je vaak te laat?': 'geit' }],
    naam: ['verbaasd', 'Vind je? Ik baalde. Maar als jij het zegt, klinkt het als iemand met een leren jas.', {
     'Zeg hem eens hardop.': 'einddomino', 'Waar werk je voor?': 'sparen' }],
    geit: ['neutraal', 'Waargebeurd. Hij stond op het fietspad en hij ging niet weg.',
      'En mijn chef zei: nieuwe smoes, tien punten. Hij gelooft me nog steeds niet.', {
     'Heb je geen foto?': 'eindfoto', 'Een baan vol verhalen.': 'sparen' }],
    sparen: ['neutraal', 'Rijlessen, zeg ik tegen iedereen. Maar eigenlijk voor een kaartje naar mijn vader. Hij woont in Lissabon.', {
     'Weet hij dat?': 'vader', 'Waarom zeg je rijlessen?': 'waarom' }],
    waarom: ['verdrietig', 'Omdat mensen dan niks meer vragen. Bij rijlessen zeggen ze: succes. Bij vader zeggen ze: o.', {
     'O.': 'eindo', 'Hoeveel moet je nog?': 'vader' }],
    vader: ['blij', 'Nog drie zaterdagen. Hij weet het niet. Ik ga gewoon aanbellen en zeggen: wilt u het bonnetje erbij?', {
     'Hij lacht of hij huilt.': 'eindbeide', 'Neem een extra rek mee.': 'eindrek' }],
    einddomino: ['blij', 'Domino. … Dómino. Oké. Ja. Ik ga anders lopen vandaag.',
      { weerzien: 'Domino, aangenaam. Ik heb er een naambordje van gemaakt. De chef heeft het nog niet gezien.' }],
    eindfoto: ['verbaasd', 'Jawel! Maar daar staat hij weg te kijken, dus hij kan ook een hond zijn. Ik had geen tijd om hem te vragen.',
      { weerzien: 'De chef kwam te laat. Weet je waarom? De geit. Ik kreeg tien punten én excuses.' }],
    eindo: ['blij', 'Haha. Nee, dat was een goeie. Dat was een goede o. De meeste zijn veel hoger.',
      { weerzien: 'Hé, jij van die goede o! Nog één zaterdag. Ik tel het af op de binnenkant van de kast.' }],
    eindbeide: ['neutraal', 'Allebei, denk ik. Dat heb ik van hem. O jee, daar gaat mijn stem al. Ik ga vakken vullen.',
      { weerzien: 'Hij deed open in zijn badjas. En hij zei: ja graag, het bonnetje. Meteen! Hij hád me gewoon door.' }],
    eindrek: ['blij', 'Dan zeker weten herkent hij me. Vroeger thuis was het de boekenkast.',
      { weerzien: 'Lissabon was geweldig. Niks omgegooid. Eén stoel. En dat was zijn eigen schuld, vindt hij ook.' }],
  }),

  gesprek('naam-op-beker', { over: 'grappig', rol: 'winkel', titel: 'Namen op koffiebekers', als: { uur: [6, 17] } }, {
    begin: ['blij', 'Mag ik je naam? Voor op de beker. Ik beloof dat ik hem verkeerd schrijf.', {
     'Verras me.': 'verras', 'Dat maakt mij niet uit.': 'uit', 'Is dat expres?': 'expres' }],
    verras: ['blij', 'Dan schrijf ik Gerben. Niet omdat je eruitziet als een Gerben. Omdat ik er vandaag nog geen heb gehad.', {
     'Ik voel me meteen anders.': 'eindgerben', 'Doe je dit altijd zo?': 'expres' }],
    uit: ['neutraal', 'Dat zeggen er meer. En dan schrijf ik iets fout en dan zijn ze gekwetst tot aan Zwolle.', {
     'Wat was de ergste?': 'ergste', 'Dus je doet het expres.': 'expres' }],
    expres: ['neutraal', "Nee! Het is gewoon hard, zo'n melkstomer. Iemand zegt Sjoerd en ik hoor Stoel.",
      'Dan schrijf ik Stoel. Je twijfelt niet, met een rij van negen.', {
     'Heeft Stoel geklaagd?': 'stoel', 'Wat was de ergste?': 'ergste' }],
    ergste: ['verdrietig',
      'Een man zei een naam en ik schreef hem op. Goed gespeld en alles. En hij keek ernaar en zei: zo heette mijn zoon.', {
     'O nee.': 'zoon', 'Had hij zich versproken?': 'zoon' }],
    stoel: ['blij',
      "Hij komt nog elke dag. Hij bestelt nu als Stoel. En zijn collega's doen mee. Ik heb een Tafel, een Kruk en een Bijzettafel.", {
     'Een hele zithoek.': 'eindhoek', 'Is het ooit écht misgegaan?': 'ergste' }],
    zoon: ['neutraal',
      'Hij zei: ik wilde hem weer eens hardop zeggen, en dat iemand hem dan roept. Dus ik heb hem geroepen. Zo duidelijk als ik kon.', {
     'Dat was goed van je.': 'eindroep', 'Komt hij nog?': 'eindbeker' }],
    eindgerben: ['blij', 'Mooi. Gerben is iemand die nooit iets vergeet en altijd een schroevendraaier bij zich heeft. Doe er wat mee.',
      { weerzien: 'Gerben! Heb je de schroevendraaier bij je? De koelkast hangt namelijk scheef.' }],
    eindhoek: ['blij', 'Compleet, op een lamp na. Als je zin hebt, dan ben je vanaf morgen Lamp. Je krijgt korting op niks.',
      { weerzien: 'Lamp! Eindelijk. Tafel vroeg al naar je.' }],
    eindroep: ['neutraal', 'Ik hoop het. Ik ben daarna even de melk gaan bijvullen. Die was al vol.',
      { weerzien: 'Sindsdien let ik op, bij namen. Iemand heeft er ooit over nagedacht, hè. Ook bij Stoel.' }],
    eindbeker: ['neutraal',
      'Op dinsdag. En dan zegt hij die naam, en dan roep ik hem, en dan zegt hij: hier. Verder niks. Meer hoeft niet.',
      { weerzien: 'Het is een dinsdagding gebleven, van die naam. De hele rij is dan even stil. Niemand heeft het afgesproken.' }],
  }),
];
