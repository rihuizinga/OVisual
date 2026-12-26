import { gesprek } from "@/lib/gesprek/schrijf";

/** Over kinderen, ouders en wie er nog bij komt. */
export default [
  gesprek('kind-verhuist',
    { over: 'dagelijks', kenmerk: 'metOuder', titel: 'Een kamer in een doos', leeftijd: ['kind'], aard: ['uitbundig',
      'vriendelijk', 'verlegen', 'nuchter'] }, {
    begin: ['neutraal', 'Mijn hele kamer zit in negen dozen. Ik heb geteld. En één zak met alleen maar kussens.', {
     'Gaan jullie verhuizen?': 'verhuis', 'Past een kamer in negen dozen?': 'past', 'Waarom een zak kussens?': 'kussens' }],
    verhuis: ['neutraal', 'Vandaag. Wij gaan met de trein en de bank gaat met een vrachtauto. De bank mag voorin, denk ik.', {
     'Heb je er zin in?': 'zin', 'Wat gaat er niet mee?': 'niet' }],
    past: ['blij', 'Alles behalve het plafond. Daar zaten lichtsterren op. Die gingen kapot als je ze eraf haalde, dus die zijn er nog.', {
     'Voor het volgende kind.': 'sterren', 'Dan heb je nieuwe nodig.': 'zin' }],
    kussens: ['blij', 'Voor als we er vanavond nog geen bedden hebben! Dan slapen we op een berg. Mama zei nee, maar papa zei misschien.', {
     'Een misschien is bijna ja.': 'eindberg', 'En hoe is je nieuwe kamer?': 'zin' }],
    zin: ['verdrietig', 'Een beetje. Er is een zolder. Maar er is geen Noud. Noud woont naast ons. Nou ja, naast waar we woonden.', {
     'Heb je dag gezegd tegen Noud?': 'noud', 'Een zolder is wel heel goed.': 'zolder' }],
    niet: ['verdrietig', 'De boom, de drempel met mijn streepjes, en Noud. Noud is mijn buurjongen. Die wilde wel, maar zijn moeder niet.',
      { 'Wat voor streepjes?': 'streepjes', 'Heb je dag gezegd?': 'noud' }],
    sterren: ['neutraal', 'Ja. Ik heb een briefje op de muur geplakt: als het donker is, moet je omhoogkijken. Anders weet ze het niet.', {
     'Dat is een heel goed briefje.': 'eindster', 'Weet je al wie er komt wonen?': 'eindkind' }],
    streepjes: ['neutraal',
      'Van hoe groot ik was. Met een potlood. Papa heeft er een foto van gemaakt, met een meetlint erbij, en die gaan we overtekenen.', {
     'Dan groei je gewoon door.': 'eindgroei', 'Mag Noud er ook op?': 'eindnoud' }],
    noud: ['neutraal',
      'We zeiden niks. We hebben gewoon gevoetbald, en toen moest ik in de auto. Hij stond op de stoep met de bal. Het was míjn bal.', {
     'Je hebt hem gegeven?': 'eindbal', 'Dan moet je terug om hem te halen.': 'eindhalen' }],
    zolder: ['blij', 'Met een luik! En een touw! Als ik het touw optrek, dan kan er niemand bij. Behalve als ik honger heb.', {
     'Mag Noud er wel bij?': 'eindnoud', 'Dan heb je een kasteel.': 'eindkasteel' }],
    eindberg: ['blij', 'Dat ga ik tegen papa zeggen! PAPA! EEN MISSCHIEN IS BIJNA JA! … Hij doet alsof hij iemand anders is.',
      { weerzien: 'We hebben op de berg geslapen! Allemaal! Mama lag onderop en die zei steeds: wie is dit?' }],
    eindster: ['blij',
      'Met plakband, want punaises mochten niet. En ik heb erbij getekend waar de maan zit. Doei! Ik moet op doos vier letten.',
      { weerzien: 'Er kwam een kaart! Van het nieuwe kind in mijn oude kamer. Er stond: ik kijk elke avond. Ze heet Fien.' }],
    eindkind: ['neutraal',
      'Een meisje. Ze keek heel boos, de hele rondleiding. Dus zij wil ook niet weg waar ze vandaan komt. Dat snap ik wel.',
      { weerzien: 'Ik mocht nieuwe sterren. Ik heb ze zelf geplakt. Ze staan allemaal bij elkaar, dat is gezelliger voor ze.' }],
    eindgroei: ['blij', 'Tot aan de zolder! Dan heb ik geen trap meer nodig. Dan ben ik de trap.',
      { weerzien: 'De streepjes staan erop! En ik was meteen een stukje gegroeid. Mama zegt dat het door mijn schoenen komt.' }],
    eindnoud: ['blij', 'Ja! Noud altijd! Ik ga hem een kaartje sturen met een wachtwoord. Het is KAASVOET. Niet zeggen, hoor.',
      { weerzien: 'Noud is geweest! Hij zei het wachtwoord verkeerd. Hij zei kaasteen. Hij mocht toch naar boven.' }],
    eindbal: ['neutraal', 'Hij lag al onder zijn arm. En toen dacht ik: dan heeft hij wat om tegenaan te schoppen als hij het stom vindt.',
      { weerzien: 'Noud heeft de bal over het dak geschoten. Per ongeluk. Hij heeft hem teruggevonden. Hij belde speciaal.' }],
    eindhalen: ['verbaasd', '… Dat had ik nog niet bedacht! Dan MOETEN we terug! MAMA! IK HEB IETS VERGETEN! EXPRES!',
      { weerzien: 'We hebben de bal gehaald! En toen heb ik mijn trui laten liggen. Nu moeten we volgende week weer.' }],
    eindkasteel: ['blij', 'En doos negen is de draak. Daar zitten mijn knikkers in, dus hij gromt als je ertegen duwt. Dag!',
      { weerzien: 'In mijn kasteel is het koud. Ik heb nu een kachel, een deken en een tosti. Meer heeft een koning niet nodig.' }],
  }),

  gesprek('naam-voor-de-baby',
    { over: 'dagelijks', titel: 'Nog één week en geen naam', leeftijd: ['volwassen'], aard: ['uitbundig', 'vriendelijk', 'grappig'] }, {
    begin: ['neutraal', 'Hoe heet jij? Nee, niet zeggen! Als het een mooie naam is, word ik jaloers.', {
     'Waarom jaloers?': 'waarom', 'Zoek je een naam?': 'zoek', 'Het is een heel gewone.': 'gewoon' }],
    waarom: ['blij',
      'Over een week krijgen wij een kind en alle namen zijn op. Allemaal. Er was er één over en zo heet de hond van mijn zwager.', {
     'Welke was dat?': 'hond', 'Waar loopt het op vast?': 'vast' }],
    zoek: ['neutraal',
      'Al sinds de zomer. We hadden er veertig. En elke keer kent mijn vriendin er iemand mee die vroeger in haar arm heeft geknepen.', {
     'Dan blijft er weinig over.': 'vast', 'En de namen van jouw kant?': 'opa' }],
    gewoon: ['blij', "Gewoon is prachtig! Weet je wat wij op de lijst hebben staan? Fjord. FJORD. Dat was om drie uur 's nachts.", {
     'Wie bedacht Fjord?': 'vast', 'Heb je hem al geroepen, hardop?': 'roep' }],
    hond: ['blij', 'Bram! En die hond is schat, hoor. Maar dan roep je op een verjaardag BRAM, AF. En dan gaat ons kind liggen.', {
     'Dat is ook weleens handig.': 'eindaf', 'En welke staat er nu bovenaan?': 'opa' }],
    vast: ['neutraal', 'We willen iets wat je kunt fluisteren en wat je kunt schreeuwen.',
      'Dat moet allebei. Probeer het maar. De meeste kunnen maar één ding.', {
     'Test hem hier eens.': 'roep', 'Welke staat er bovenaan?': 'opa' }],
    opa: ['neutraal',
      'Job. Zo heette mijn opa. Hij was timmerman en hij floot altijd vals. Maar ik durf het niet te zeggen, want dan moet het meteen.', {
     'Weet je vriendin dat niet?': 'vriendin', 'Job kun je fluisteren.': 'roep' }],
    roep: ['blij', 'Hier? Nu? … JOB! … Er keek een meneer om! Een heel aardige meneer! Die heet dus zo!', {
     'Dat is een teken.': 'eindteken', 'En nu fluisteren.': 'eindfluister' }],
    vriendin: ['neutraal', 'Ze heeft vanmorgen gevraagd waarom ik steeds vals floot in de badkamer. Ik zei: zomaar.', {
     'Ze weet het allang.': 'eindweet', 'Zeg het vanavond.': 'eindavond' }],
    eindaf: ['blij', 'Ha! En hier, en zit. Mijn zwager zou het een eer vinden. Mijn vriendin iets minder.',
      { weerzien: 'Het is een meisje! We hadden dus de verkeerde veertig. Ze heet Jet. De hond is dol op haar.' }],
    eindteken: ['blij', 'Vind je? Hij zwaaide zelfs. Ik ga naar hem toe. Ik ga vragen of hij er een beetje gelukkig mee is geweest.',
      { weerzien: 'Hij heet Job! Drie kilo acht! Die meneer van toen zei: het is een naam die alles kan hebben. En dat is zo.' }],
    eindfluister: ['neutraal', '… job. … Ja. O. Die doet het. Ik krijg er helemaal… Heb jij een zakdoek?',
      { weerzien: 'Job ligt thuis te slapen. Ik fluister het de hele dag. Het schreeuwen komt later, zeggen ze.' }],
    eindweet: ['verbaasd', '… Ze neuriede het mee. Nu je het zegt. Vals. Ze neuriede het vals mee!',
      { weerzien: 'Ze zei: ik wachtte tot jij het zei. Zes weken had ze gewacht! Hij heet Job. Hij huilt in de maat.' }],
    eindavond: ['blij', 'Bij de afwas. Gewoon, tussen twee borden door. Job. En dan kijken of ze iets laat vallen.',
      { weerzien: 'Ze liet een vergiet vallen. Van blijdschap. Job is er nu, en als er iets valt, wordt hij er rustig van.' }],
  }),

  gesprek('zes-jaar-niet-gebeld',
    { over: 'ontmoeting', titel: 'Voor het eerst weer samen eten', leeftijd: ['oud',
      'volwassen'], aard: ['nuchter', 'vriendelijk', 'kortaf'] }, {
    begin: ['neutraal', 'Wat bestel je voor iemand die je zes jaar niet gezien hebt? Ik sta er al een kwartier over na te denken.', {
     'Wie is het?': 'wie', 'Iets warms.': 'warm', 'Zes jaar is lang.': 'lang' }],
    wie: ['neutraal', 'Mijn zoon. We hebben een tijd niet… Nou ja. We waren allebei heel goed in niet bellen.', {
     'Wie heeft er dan nu gebeld?': 'belde', 'Ben je zenuwachtig?': 'zenuw' }],
    warm: ['blij', 'Dat dacht ik ook. Vroeger was het macaroni met te veel kaas. Maar misschien is hij nu iemand van salade.', {
     'Vraag het hem.': 'zenuw', 'Is het je zoon?': 'wie' }],
    lang: ['verdrietig', 'Het waren eerst drie weken. Toen werd het gênant. En toen werd het Kerst, en daarna was het een gewoonte.', {
     'En wie doorbrak die gewoonte?': 'belde', 'Waar ging het om?': 'om' }],
    belde: ['blij', 'Hij stuurde een foto. Van een ladder. Mijn ladder! Die had hij nog. Eronder stond: moet je deze terug?', {
     'Dat ging niet over de ladder.': 'ladder', 'Wat heb je geantwoord?': 'antwoord' }],
    om: ['neutraal', 'Ik zei iets over zijn werk. Eén zin. Ik kan hem nog letterlijk opzeggen. En hij ook, vrees ik.', {
     'Neem hem terug.': 'eindterug', 'En toen bleef het stil.': 'belde' }],
    zenuw: ['neutraal',
      'Ik heb drie overhemden aangehad. Dit is weer het eerste. Straks herkent hij me niet, en dan ben ik ook nog verkeerd gestreken.', {
     'Hij herkent je loop.': 'eindloop', 'Waar gaan jullie het over hebben?': 'ladder' }],
    ladder: ['blij', 'Ik weet er alles van. Aluminium, vier meter, één trede ontbreekt. Daar kunnen we zeker een voorgerecht mee vullen.', {
     'En het hoofdgerecht?': 'eindhoofd', 'Neemt hij hem mee?': 'eindmee' }],
    antwoord: ['neutraal', 'Breng maar. En toen, heel snel erachteraan: dan kook ik. Ik kan niet koken. Dus nu gaan we ergens eten.', {
     'Dat is een goed begin.': 'eindbegin', 'En als hij die ladder echt meebrengt?': 'eindmee' }],
    eindterug: ['neutraal', 'Ja. Nog voor de kaart op tafel ligt. Anders zit die zin er de hele avond bij, als een derde persoon.',
      { weerzien: 'Ik heb hem teruggenomen, die zin. Mijn zoon zei: welke? Hij wist het heus. Maar dat hij dat zei.' }],
    eindloop: ['verbaasd', 'Mijn loop? … Mijn vrouw zei altijd dat wij hetzelfde lopen. Als twee mannen met een kast tussen zich in.',
      { weerzien: 'Ik zag hem van heel ver aankomen. Dat was hem. Met die kast. Ik heb niet eens naar zijn gezicht gekeken.' }],
    eindhoofd: ['neutraal', 'Dan zeg ik niks. Dan is hij aan de beurt. En dan eet ik heel langzaam.',
      { weerzien: 'We zijn tot sluitingstijd gebleven. Hij is van de salade én van de macaroni. Ik had het allebei besteld.' }],
    eindmee: ['blij', 'In een restaurant. Vier meter. … Dat doet hij, hoor. Daar heeft hij de humor voor. Van mij.',
      { weerzien: 'Hij had hem bij zich. In het restaurant. De ober hing er een jas aan. We hebben gehuild van het lachen.' }],
    eindbegin: ['blij', 'Vind je? Goed. Dan ga ik erheen. Een kwartier te vroeg. Dat is ook iets wat hij van me kent.',
      { weerzien: 'Hij zat er al. Hij was twintig minuten te vroeg. Het is erfelijk.' }],
  }),

  gesprek('plek-aangeboden',
    { over: 'ov', titel: 'Voor het eerst mag je zitten', leeftijd: ['volwassen',
      'oud'], aard: ['grappig', 'uitbundig', 'nuchter'], als: { plek: ['trein'] } }, {
    begin: ['verbaasd', 'Er stond net iemand voor mij op. Voor mij! Een jongen met een rugzak! Hij zei: gaat u maar zitten.', {
     'Dat is toch aardig?': 'aardig', 'En, ben je gaan zitten?': 'zitten', 'Hoe oud schatte hij je?': 'schatte' }],
    aardig: ['boos', 'Heel aardig. Dat maakt het zo erg. Ik ben eenenzestig, ik heb vanmorgen nog een kast verzet.', {
     'Alleen?': 'kast', 'Misschien keek je moe.': 'moe' }],
    zitten: ['neutraal', 'Uit beleefdheid. Heel rechtop, op het puntje. Zodat hij kon zien dat het niet nodig was.', {
     'En zat het lekker?': 'lekker', 'Heb je bedankt gezegd?': 'bedankt' }],
    schatte: ['verdrietig', 'Dat heb ik gevraagd! Hij werd rood tot in zijn nek en zei: gewoon, een volwassene. Dat was heel diplomatiek.',
      { 'Die komt ver in het leven.': 'bedankt', 'Je ziet er niet oud uit.': 'moe' }],
    kast: ['neutraal',
      '… Met mijn buurman. En er moest een tussenpauze in. En nu heb ik iets in mijn rug. Maar dat kon die jongen niet weten.', {
     'Hij zag het misschien.': 'moe', 'Dan kwam die stoel goed uit.': 'lekker' }],
    moe: ['neutraal',
      'Zou dat het zijn? Dat ik niet oud ben, maar gewoon een beetje gekreukeld. Daar kan ik mee leven. Dat strijk je eruit.', {
     'Een dutje helpt.': 'eindkreukel', 'Wanneer stond jij zelf voor het laatst op?': 'zelf' }],
    lekker: ['blij', 'Heerlijk. Dat is het vreselijke. Mijn voeten zeiden: eindelijk! En mijn hoofd zei: verraders.', {
     'Luister eens naar je voeten.': 'eindvoeten', 'En die jongen?': 'bedankt' }],
    bedankt: ['neutraal', 'Iets te hard. HEEL VRIENDELIJK. Hij schrok ervan. Straks durft hij het nooit meer, en dan is het mijn schuld.', {
     'Zeg het nog een keer, zachter.': 'eindzachter', 'Geef het door aan een ander.': 'zelf' }],
    zelf: ['verbaasd', 'Vorige week nog, voor een mevrouw. Ze was… O. Ze keek precies zo. O nee. Die was misschien ook eenenzestig.', {
     'Nu zijn jullie een club.': 'eindclub', 'Iedereen is een keer de eerste.': 'eindeerste' }],
    eindkreukel: ['blij', 'In de trein, op een aangeboden plek. Met open mond. Dan is het in één keer officieel. Nou, vooruit.',
      { weerzien: 'Ik heb geslapen, die keer. Tot het eindpunt. Fris als een hoentje, en veertig minuten te ver.' }],
    eindvoeten: ['neutraal', 'Ze zijn even oud als ik, en ze hebben veel meer gedaan. Goed. De voeten mogen voortaan beslissen.',
      { weerzien: "De voeten hebben besloten: nieuwe schoenen. Met zo'n dikke zool. Spuuglelijk. We zijn heel gelukkig." }],
    eindzachter: ['neutraal', 'Hij zit daar op zijn rugzak. … Hé. Dank je wel. … Hij stak zijn duim op. Zo. Nu kan ik pas echt zitten.',
      { weerzien: 'Die jongen met de rugzak was er weer. Ik ben opgestaan. Voor hem. Je had zijn gezicht moeten zien.' }],
    eindclub: ['blij',
      'De club van zitten uit beleefdheid. Met een jaarfeest waar niemand als eerste gaat zitten. Haha. Ik word voorzitter.',
      { weerzien: 'Voorzitter. Snap je hem? Voor-zitter. Ik heb hem aan iedereen verteld. Eén persoon lachte.' }],
    eindeerste: ['neutraal',
      'Dat is zo. De eerste keer u. De eerste keer een leesbril. En nu dit. Bij de leesbril heb ik ook een week geklaagd.',
      { weerzien: 'Er stond weer iemand voor me op. En ik zei gewoon dank je wel, en ging zitten. Een heel klein diploma was dat.' }],
  }),

  gesprek('losse-tand', { over: 'grappig', titel: 'De tand die bijna los is', leeftijd: ['kind'] }, {
    begin: ['blij', 'Wil je mijn tand zien? Hij kan helemaal plat. Kijk.', {
     'Oei! Doet dat pijn?': 'pijn', 'Laat zien!': 'zien', 'Liever niet, ik heb net gegeten.': 'vies' }],
    vies: ['blij', 'Er zit geen bloed aan. Nu niet.',
      'Gisteren wel, op een boterham, en toen wilde mijn zus niet meer eten, en toen kreeg ik die van haar ook.', {
     'Zo krijg je dus twee boterhammen.': 'slim', 'Oké, laat dan maar zien.': 'zien' }],
    pijn: ['neutraal', 'Nee. Een beetje, maar op een leuke manier. Heb jij nog losse tanden?', {
     'Ik hoop het niet.': ['groot', 'Hoop je het niet? Maar je krijgt er geld voor!'], 'Nee, alles zit vast.': 'groot' }],
    zien: ['blij', 'Zie je! Hij hangt aan één draadje. Mijn opa wil hem eraf trekken met een deur.',
      'Dat deden ze vroeger, toen ze nog geen internet hadden.', {
     'Doe maar niet, met die deur.': 'deurtand', 'Wat vind je zelf?': 'deur' }],
    groot: ['neutraal', 'Dan heb je dus geen geld meer te verdienen. Ik krijg twee euro per tand.',
      'En ik heb er nog heel veel, ik heb geteld met mijn tong.', {
     'Wat ga je kopen?': 'kopen', 'Je bent gewoon rijk, van binnen.': ['kopen', 'Van binnen! Haha! Ik ben een spaarpot met spuug.'] }],
    slim: ['blij', 'Ja, maar het was niet expres! De tweede keer wel.', { 'Eerlijk van je.': 'kopen', 'Wat zei je zus?': 'deur' }],
    deur: ['verdrietig',
      'Ik wil eigenlijk dat hij er nog even in blijft. Want iedereen kijkt nu naar mij. En als hij eruit is, dan ben ik gewoon weer ik.', {
     'Dan heb je een gat. Dat is ook bijzonder.': 'gat', 'Gewoon jij is best leuk.': 'eindgewoonik' }],
    kopen: ['neutraal', 'Een slot. Voor op mijn kamer. En dan geef ik iedereen een sleutel, want ik vind het ook wel gezellig.', {
     'Dan is het geen slot meer.': 'eindslot',
      'Ik snap dat heel goed.': ['eindslot', 'Je mag er ook een. Maar dan moet je wel kloppen.'] }],
    gat: ['verbaasd',
      'O ja! Met een gat kan je fluiten! En een rietje erdoor! En water spuiten, kan Milan uit mijn klas, tot aan het bord!', {
     'Waar was de juf?': 'eindgat', 'Dan is het opeens een voordeel.': ['eindgat', 'Een heel nat voordeel. Doei!'] }],
    eindslot: ['neutraal', 'Jawel, een vriendelijk slot. Dag! Ik ga weer wiebelen.',
      { weerzien: 'Hij is eruit! Hij zat in een appel. Ik heb hem ingeslikt, denk ik. Of de appel heeft hem.' }],
    eindgat: ['blij', 'Achter Milan. Die was nat. Doei! Ik ga hem nu toch een beetje draaien, denk ik.',
      { weerzien: 'Kijk! Fffiet! Hoor je dat? Door het gat! Nu mag ik niet meer aan tafel fluiten.' }],
    eindgewoonik: ['blij', 'Echt? … Dan ga ik er morgen een dag naar kijken. Naar gewoon ik. Dag!',
      { weerzien: "Hij is eruit! Ik was even gewoon ik, en toen was Milan z'n tand los. Nu is het zijn beurt." }],
    deurtand: ['verbaasd',
      'Nee, hè? Dan heb je een deur met een tand eraan. Dat wil niemand. En dan moet je hem elke keer aaien als je naar binnen gaat.', {
     'Een deur die kan bijten.': 'bijt', 'Wat wil je zelf?': 'deur' }],
    bijt: ['blij',
      'JA! Een bijtdeur! Voor als mijn zus zonder kloppen binnenkomt! Hap! Dan moet er wel eerst nog een tand bij. Eén is meer prikken.', {
     'Vraag opa om een tand.': 'eindbijt', 'En jouw tand dan?': 'deur' }],
    eindbijt: ['blij', 'Opa heeft er een heleboel! Los! In een glas! OPAAA! MAG IK JE TANDEN VOOR DE DEUR?',
      { weerzien:
        'Opa zei nee van die tanden. Maar hij heeft er een getekend op de deur, met een heel grote mond. Mijn zus klopt nu. Echt waar.' }],
  }),
];
