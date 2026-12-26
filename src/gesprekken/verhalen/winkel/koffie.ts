import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die koffie schenken. */
export default [
  gesprek('vaste-klant',
    { over: 'dagelijks', rol: 'koffie', titel: 'Achter de toonbank ken je iedereen', als: { plek: ['winkel', 'hal', 'perron'] } }, {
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

  gesprek('naam-op-beker', { over: 'grappig', rol: 'koffie', titel: 'Namen op koffiebekers', als: { uur: [6, 17] } }, {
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
     'O nee.': 'oei', 'Had hij zich versproken?': 'zoon' }],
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
    oei: ['neutraal', 'Ja. En er staat een rij van negen, en die melk gaat over.',
      'En jij hebt een stift in je hand waarmee je net een vrolijk gezichtje hebt getekend.', {
     'Een gezichtje erbij, ook nog.': 'gezicht', 'Wat zei hij toen?': 'zoon' }],
    gezicht: ['neutraal',
      'Dat doe ik bij iedereen. Ik wilde het wegvegen. En hij hield mijn hand tegen. Hij zei: laat staan, hij lachte altijd.', {
     'Dan klopte het.': 'eindlach', 'Waarom noemde hij die naam?': 'zoon' }],
    eindlach: ['neutraal', 'Ja. Ik teken ze nog steeds, bij iedereen. Maar ik doe er sindsdien iets beter mijn best op.',
      { weerzien: 'Ik heb een gezichtje op je beker gezet. Kijk. Deze heeft wenkbrauwen. Daar ben ik lang mee bezig geweest.' }],
  }),

  gesprek('hartje-in-het-schuim',
    { over: 'werk', rol: 'koffie', titel: 'Een hartje dat een eend wordt', als: { plek: ['winkel', 'hal', 'perron'] } }, {
    begin: ['neutraal', 'Bij een cappuccino hoort een hartje. Ik waarschuw je alvast: het wordt een eend.', {
     'Een eend is ook goed.': 'eend', 'Hoe moeilijk is dat hartje?': 'moeilijk', 'Er gaat toch een deksel op.': 'deksel' }],
    eend: ['blij', 'Echt? De meesten zeggen: ach, geeft niet. Maar dan kijken ze er toch even naar alsof hij ziek is.', {
     'Heb je weleens iets anders gemaakt?': 'anders', 'Laat zien, die eend.': 'laat' }],
    moeilijk: ['neutraal',
      'Je giet, je trilt een beetje en dan trek je erdoorheen. Mijn collega kan zwanen. Die van mij hebben altijd ergens last van.', {
     'Wie is die collega?': 'collega', 'Misschien tril je te veel.': 'tril' }],
    deksel: ['verdrietig',
      'Ja. Dat is het hele drama. Ik maak iets, en twee tellen later zit er plastic op. Jij bent de enige die het ooit ziet.', {
     'Dan kijk ik nu heel goed.': 'laat', 'Laat het deksel eraf.': 'eraf' }],
    anders: ['blij', 'Eén keer Limburg. Per ongeluk. Er stond een man uit Roermond en die werd er helemaal stil van.', {
     'Dat was dus je beste.': 'eindlimburg', 'Kun je mij ook doen?': 'eindportret' }],
    laat: ['neutraal', 'Komt-ie. … Hou je adem in. … Een vlek. Met een snavel. Hij kijkt naar rechts.', {
     'Hij is prachtig.': 'eindprachtig', 'Dat is geen eend, dat is een fluitketel.': 'eindketel' }],
    collega: ['neutraal',
      'Noor. Vier weken in dienst en ze kan een pauw. Ik werk hier zes jaar. Ze zegt dan ook nog: het lukt jou vast ook, hoor.', {
     'Dat doet pijn.': 'eindpauw', 'Vraag of ze het je leert.': 'leert' }],
    tril: ['verbaasd', 'Dat doe ik niet expres. Dat is de derde espresso.', {
     'Drink er dan geen drie.': 'eindthee', 'Je kunt niet zonder, hè.': 'eindzonder' }],
    eraf: ['blij', 'Dan moet je langzaam lopen. Heel langzaam. Als iemand die een kaars draagt. Wil jij dat voor een eend doen?', {
     'Voor deze eend wel.': 'eindkaars', 'Ik drink hem hier op.': 'eindhier' }],
    leert: ['neutraal', 'Dat heb ik gisteren gevraagd. Na sluitingstijd, met afwaswater.',
      'We hebben een uur staan gieten. En toen zei ze: mag ik jou ook iets vragen?', {
     'Wat wilde ze weten?': 'eindvraag', 'En, kun je hem nu?': 'eindkun' }],
    eindlimburg: ['neutraal',
      'Hij heeft hem niet opgedronken. Hij is ermee naar huis gegaan. Met de trein. Dat stond niet in de opleiding.',
      { weerzien: 'De man van Limburg was er weer. Hij vroeg of ik ook Zeeland kon. Ik zei: dan heb ik meer melk nodig.' }],
    eindportret: ['blij', 'Even kijken. Rond hoofd. Vriendelijk. Een beetje scheef. … Het is een eend geworden. Maar hij heeft jouw ogen.',
      { weerzien: 'Hé, de eend met de goede ogen! Weer zitten voor een portret?' }],
    eindprachtig: ['verbaasd', 'Dat heeft nog nooit iemand gezegd. Nou moet er dat deksel op. Zullen we dat samen doen? Dag, eend.',
      { weerzien: 'Ik noem ze nu gewoon eenden. Op bestelling. Er is een mevrouw die er twee nam, voor de gezelligheid.' }],
    eindketel: ['blij', '… Verhip. Hij fluit bijna. Dan ben ik dus eigenlijk heel goed, alleen in andere dingen.',
      { weerzien: 'Ik heb geoefend op de fluitketel. En nu wordt het steeds een hartje! Ik word er gek van.' }],
    eindpauw: ['neutraal',
      'Ja. En ze meent het ook nog. Als ze nou vals was, dan was het makkelijker. Dan had ik ook een zwaan gehad, van woede.',
      { weerzien: 'Noor had vandaag een eend! Per ongeluk! Ik heb haar op de schouder geklopt. Heel lang.' }],
    eindthee: ['verdrietig', 'Dan ga ik over op munt. … Dan sta ik daar dus. Rustig. Zonder eend. Wie ben ik dan nog?',
      { weerzien: 'Ik drink munt nu. Mijn handen zijn zo stil als een vijver. En wat denk je: eend. Hij zwemt nu wel mooier.' }],
    eindzonder: ['blij', 'Je kunt een kok ook niet vragen om niet te proeven. Dat zeg ik tegen mijn hart. Mijn hart zegt: tikketikketik.',
      { weerzien: 'Twee, vandaag. Van de drie. Ik ben trots, en ik heb een beetje slaap.' }],
    eindkaars: ['blij', 'Kijk hem gaan. Iedereen gaat opzij. Dit is het mooiste wat er ooit met een van mijn eenden is gebeurd.',
      { weerzien: 'Hoe ver ben je gekomen, die keer met die eend? Tot de trap? Dat is ver. Dat is heel ver, voor een eend.' }],
    eindhier: ['blij', 'Aan het tafeltje? Dan gaat hij langzaam onder. Zo hoort het bij een eend. Kop onder, en dan het staartje.',
      { weerzien: 'Je tafeltje is vrij. Ik doe er weer een dier in. Ik zeg niet welk. Ik weet het zelf ook nooit.' }],
    eindvraag: ['neutraal',
      'Hoe je onthoudt wat iedereen drinkt. Dat kan zij niet. Ik zei: je kijkt naar hun schoenen. Toen stond zij te trillen.',
      { weerzien: 'Noor weet er al elf uit haar hoofd. En ik kan een zwaan. Hij heeft het koud, denk ik, maar het is een zwaan.' }],
    eindkun: ['blij', 'In afwaswater wel! Een schitterend hart! Alleen kun je dat niemand aanbieden.',
      { weerzien: 'Kijk! Kijk snel! Een hart! In melk! … En weg. Deksel. Jij hebt het gezien, hè? Jij bent getuige.' }],
  }),

  gesprek('kies-jij-maar',
    { over: 'dagelijks', rol: 'koffie', titel: 'Niet kunnen kiezen bij de koffiebar', als: { plek: ['winkel', 'hal', 'perron'] } }, {
    begin: ['neutraal', 'Je kijkt al een tijdje naar dat bord. Zal ik kiezen, of wil je nog even lijden?', {
     'Kies jij maar.': 'kies', 'Ik lijd nog even.': 'lijden', 'Wat kiest iedereen?': 'iedereen' }],
    kies: ['blij', 'Dan stel ik drie vragen. Heb je geslapen? Is er iemand boos op je? En houd je van een deken?', {
     'Nee, ja, ja.': 'choco', 'Ja, nee, soms.': 'munt', 'Wat is dit voor test?': 'test' }],
    lijden: ['blij',
      'Neem de tijd. Er was hier een vrouw die kon ook niet kiezen. Na een kwartier zei ze: ik ga scheiden. En een thee, graag.', {
     'Echt waar?': 'scheiden', 'Bij mij gaat het echt om de koffie.': 'kies' }],
    iedereen: ['neutraal',
      'Koffie. Gewone. Maar dat zegt niks. Iedereen heeft ook een la met batterijen waarvan je niet weet of ze leeg zijn.', {
     "Ik heb zo'n la.": 'la', 'Kies dan maar voor mij.': 'kies' }],
    test: ['neutraal', 'Van mijn oma. Die schonk koffie in een bejaardenhuis.',
      'Zij zei: niemand weet wat hij wil drinken, maar iedereen weet hoe hij erbij zit.', {
     'Een wijze oma.': 'oma', 'Oké. Slecht geslapen, alles goed verder.': 'munt' }],
    choco: ['neutraal', 'Warme chocolademelk. Geen discussie. En wie er boos is, dat wordt vanavond minder. Het duurt alleen nog even.', {
     'Hoe weet je dat van vanavond?': 'vanavond', 'Daar word ik al warm van.': 'eindwarm' }],
    munt: ['blij', 'Verse munt. Met blaadjes erin. Dan heb je iets om naar te kijken, en je hoeft niks te vinden.', {
     'Precies wat ik nodig had.': 'eindmunt', 'Ik had koffie gehoopt.': 'eindkoffie' }],
    scheiden: ['neutraal', 'Ze schrok er zelf van. We hebben allebei naar die thee staan kijken.',
      'Hij was heel heet. Toen zei ze: het komt door dat bord. Zo veel mogelijkheden.', {
     'Hoe is het met haar?': 'eindhaar', 'Kijk ik nog even naar dat bord.': 'eindbord' }],
    la: ['blij', 'Iedereen! En een sleutel, en een kaarsje van een taart. Nou, dan zijn we dus gewoon allemaal koffie met iets erbij.', {
     'En wat is mijn iets erbij?': 'eindiets', 'Doe maar gewone koffie dan.': 'eindgewoon' }],
    oma: ['blij',
      'Ze had ook één man die altijd zei: verras me. Veertien jaar lang gaf ze hem hetzelfde. En veertien jaar lang zei hij: goh!', {
     'Hij wist het natuurlijk.': 'eindgoh', 'Verras mij ook.': 'eindverras' }],
    vanavond: ['neutraal',
      'Omdat jij er al de hele ochtend mee loopt. Dan doet die ander dat ook. En één van jullie krijgt trek. Zo gaat dat.', {
     'Dan neem ik er twee mee.': 'eindtwee', 'Ik hoop het.': 'eindhoop' }],
    eindwarm: ['blij', 'Dat is het halve werk. De andere helft staat zo voor je klaar. Pas op, hij is van onderen heter dan van boven.',
      { weerzien: 'Heb je geslapen? Kijk eens aan, je ziet er heel anders uit. Dan wordt het vandaag iets met schuim.' }],
    eindmunt: ['blij', 'Zie je? Je wist het wel. Je wist alleen niet dat je het wist. Dat is dan nul vragen voor de volgende keer.',
      { weerzien: 'Munt? Of is het een andere dag? Laat me kijken. … Nee. Munt. Je schouders zeggen munt.' }],
    eindkoffie: ['blij', 'Kijk! En nu wéét je het! Zo doe ik het. Ik kies iets verkeerds, en dan weet iedereen ineens wat hij wil.',
      { weerzien: 'Ik heb iets heel verkeerds voor je in gedachten vandaag. Klaar? Karnemelk. … Zie je, daar komt het al.' }],
    eindhaar: ['blij', 'Goed. Ze komt nog altijd voor thee. Ze kijkt niet meer op het bord. Ze zegt: ik heb gekozen, voor voorlopig.',
      { weerzien: 'Die vrouw van de thee had vandaag een man bij zich. Hij kon niet kiezen. Ze zei: doe maar rustig aan.' }],
    eindbord: ['blij', 'Voorzichtig! Alleen de linkerkant. Rechts staan de grote beslissingen. Daar hangt ook de latte.',
      { weerzien: 'Je hebt niks groots gedaan, hè, na dat bord? Niet verhuisd? Goed. Dan durf ik je er wel weer voor te zetten.' }],
    eindiets: ['neutraal', 'Hm. Jij bent koffie met een koekje dat je eerst niet hoeft, en dan toch.',
      { weerzien: 'Koffie met een koekje dat je eerst niet hoeft! Niet hoeven? Nee? … Ik leg het hier neer. Ik kijk weg.' }],
    eindgewoon: ['blij', 'Heel goed. Het is ook gewoon lekker. Daar wordt veel te weinig over gezegd.',
      { weerzien: 'Een gewone? Ik zeg het met respect.' }],
    eindgoh: ['neutraal', 'Allebei. Ze zei altijd: dat was geen koffie, dat was een grapje van tien seconden. En daar leefden ze op.',
      { weerzien: 'Zal ik je verrassen? … Alsjeblieft. Nu moet jij goh zeggen. Toe. Voor mijn oma.' }],
    eindverras: ['neutraal', 'Alsjeblieft. Koffie. … Wat zeg je dan?',
      { weerzien: 'Goh! Daar ben je weer. Zie je hoe leuk dat is, als iemand het zegt?' }],
    eindtwee: ['blij', 'Met een deksel erop. En dan niet zeggen: sorry. Gewoon: hier. Pas op, heet. Dat is hetzelfde.',
      { weerzien: 'Werkte het? Hier, pas op, heet? Ja, hè. Het is ouder dan sorry, volgens mij.' }],
    eindhoop: ['neutraal', 'Ik ook. Het is een lange dag, met een knoop erin. Drink hem maar met twee handen vast.',
      { weerzien: 'En, is hij los, die knoop? Ik heb er nog aan gedacht, bij het afwassen.' }],
  }),

  gesprek('wachten-op-de-molen',
    { over: 'dagelijks', rol: 'koffie', titel: 'Wat mensen doen als de bonen malen', als: { plek: ['winkel', 'hal', 'perron'] } }, {
    begin: ['blij', 'WAT ZEG JE? … Wacht. De molen. … Zo. Nu is hij klaar. Wat zei je?', {
     'Ik zei nog niks.': 'niks', 'IK ZEI HOI!': 'hoi', "Maakt hij altijd zo'n herrie?": 'herrie' }],
    niks: ['blij', 'O. Dan heb ik je horen denken. Dat komt vaker voor. Je dacht: het duurt lang.', {
     'Ik dacht: het ruikt lekker.': 'ruik', 'Betrapt.': 'duurt' }],
    hoi: ['blij', 'HOI! … Ha. Die dame daar zegt ook hoi terug. Zo gaat het altijd. Eerst schreeuwt er één, en dan is iedereen los.', {
     'Praten mensen door die molen heen?': 'geheim', 'Doe hem nog eens aan.': 'aan' }],
    herrie: ['neutraal', 'Altijd. En altijd precies als iemand iets belangrijks zegt.',
      'Een man vroeg hier zijn vriendin ten huwelijk en zij hoorde alleen: krrrrrr.', {
     'O nee. En toen?': 'huwelijk', 'Hoor je zelf nog wat?': 'geheim' }],
    duurt: ['neutraal',
      'Nog geen halve minuut. Maar kijk eens wat mensen doen in die tijd. Ze pakken hun telefoon alsof ze gaan verdrinken.', {
     'Wat zou ik moeten doen?': 'doen', 'En wat doe jij dan?': 'jij' }],
    ruik: ['blij', 'Ja, hè! Dat is het beste moment. Lekkerder dan de koffie zelf, maar dat heb je niet van mij.', {
     'Je zou dat in een flesje moeten doen.': 'eindfles', 'Kun je dat nog ruiken, na een hele dag?': 'jij' }],
    geheim: ['neutraal',
      'Mensen denken dat ik ze niet hoor als hij aanstaat. Maar ik kan liplezen. Zes jaar oefening. Ik weet vreselijke dingen.', {
     'Noem er een.': 'noem', 'Dan ga ik mijn hand ervoor houden.': 'eindhand' }],
    aan: ['blij', 'Oké, maar dan moet jij iets schreeuwen wat je anders nooit zegt. Klaar? KRRRRRR.', {
     'IK KAN NIET FIETSEN!': 'eindfiets', 'IK VIND DIT LEUK!': 'eindleuk' }],
    huwelijk: ['neutraal',
      'Hij moest het nog een keer vragen. En toen was de molen uit, en was de hele zaak stil. Hij durfde bijna niet meer.', {
     'Maar hij deed het.': 'eindja', 'Heb jij hem geholpen?': 'eindaan' }],
    doen: ['neutraal',
      'Niks. Gewoon staan. Er is een jongen die altijd zijn ogen dichtdoet. Ik dacht dat hij moe was. Hij zei: dit is mijn vakantie.', {
     'Een vakantie van een halve minuut.': 'eindvakantie', 'Ik probeer het nu.': 'eindprobeer' }],
    jij: ['blij', "Ik neurie. Precies de toon van de molen. En dan ga ik er een klein stukje boven zitten. Mijn collega's haten het.", {
     'Laat horen!': 'eindneurie', 'Een tweede stem met een apparaat.': 'eindtweede' }],
    noem: ['neutraal', 'Er was een meisje dat tegen haar vriendin zei: ik durf hem niet te zeggen dat ik zijn hond leuker vind dan hem.', {
     'En kwam die hond ook?': 'eindhond', 'Daar had je iets mee moeten doen.': 'eindmoeten' }],
    eindfles: ['blij', 'Voor achter je oren! Dan loopt er de hele dag iemand achter je aan met een koekje.',
      { weerzien: 'Ik heb het geprobeerd, met een theelepel, achter mijn oor. De hond van de buren gaat niet meer bij me weg.' }],
    eindhand: ['blij', 'Slim. Maar nu weet ik dus dat er iets is. Dat is nog leuker. Ik ga de hele middag raden.',
      { weerzien: 'Met je hand voor je mond, weet je nog? Ik heb het geraden. Je houdt niet van koffie. Hè? Nee?' }],
    eindfiets: ['verbaasd', '… De molen was al uit. Dat heeft dus iedereen gehoord. Die meneer daar zegt dat hij ook niet kan zwemmen.',
      { weerzien: 'Hé, jij van het fietsen! Er hebben zich sinds jou al twee mensen gemeld. Het lucht op, zeggen ze.' }],
    eindleuk: ['blij', 'Dat mag ook zónder molen, hoor! Dat hoeft niemand te verbergen! … Maar het klonk wel goed zo.',
      { weerzien: 'Ik zette hem vanmorgen aan en er riep iemand: IK OOK! Ik denk dat jij iets begonnen bent.' }],
    eindja: ['neutraal', 'Heel zacht. En zij zei: dat had ik de eerste keer ook wel verstaan, hoor, maar ik wilde het nog een keer horen.',
      { weerzien: 'Ze zijn hier op hun trouwdag koffie komen halen. In het wit. Hij vroeg of de molen aan mocht.' }],
    eindaan: ['blij',
      'Ik heb de molen nog een keer aangezet, en ik wees naar hem: nu! Toen schreeuwde hij het. Iedereen heeft het gehoord.',
      { weerzien:
        'Hij vroeg of ik op de bruiloft wilde komen. Met de molen. Ik dacht dat het een grapje was. Er lag een verlengsnoer klaar.' }],
    eindvakantie: ['neutraal', 'Vier keer per week. Hij zegt dat hij dit jaar al anderhalf uur is weggeweest.',
      { weerzien: 'De jongen van de vakantie had vandaag een zonnebril op. Bij de molen. Ik heb er een parapluutje in gedaan.' }],
    eindprobeer: ['blij', 'Mooi. Ogen dicht. Ik maal. Krrr… … … Zo. Welkom terug. Je bent iets bruiner.',
      { weerzien: 'Terug van vakantie? Wil je nog een keer? Er is plek. Er is altijd plek.' }],
    eindneurie: ['blij', 'Mmmmm. Hoor je? En dan hij: krrrr. Samen is het net een heel verdrietig orgel.',
      { weerzien: 'We hebben nu een derde stem. De melk. Pssjj. Kom om vier uur, dan doen we het hele stuk.' }],
    eindtweede: ['blij', 'Hij luistert beter dan mijn vorige band. En hij komt altijd op tijd.',
      { weerzien: 'De molen was gisteren stuk. Het was zo stil. Ik heb hem vanmorgen heel hartelijk begroet.' }],
    eindhond: ['blij', 'Elke dag. Een heel leuke hond, ik kon het haar niet kwalijk nemen. De jongen was ook wel aardig.',
      { weerzien: 'Van dat meisje en die hond: ze zijn nog samen. Alle drie. Zij houdt de riem vast. Het baasje loopt erachter.' }],
    eindmoeten: ['neutraal',
      'Ik heb gezegd: leuke hond. Heel nadrukkelijk. En ze werd rood tot aan haar sjaal. Meer mag een mens niet doen.',
      { weerzien: 'Er vroeg vandaag iemand of ik kon liplezen. Ik zei: wat zegt u? Zo hou je het geheim.' }],
  }),

  gesprek('tafeltje-bij-het-raam',
    { over: 'ontmoeting', rol: 'koffie', titel: 'Wie er altijd aan het raam zit', als: { plek: ['winkel'] } }, {
    begin: ['neutraal', 'Drink je hem hier? Dan mag je overal zitten, behalve aan dat tafeltje bij het raam. Of… nee, toch wel.', {
     'Is het gereserveerd?': 'reserveer', 'Je twijfelt.': 'twijfel', 'Ik neem hem mee.': 'mee' }],
    reserveer: ['neutraal',
      'Niet officieel. Er zat altijd een man, met een schrijfblok. Elke ochtend één kop, tot hij koud was. Dan nam hij de eerste slok.', {
     'Wat schreef hij?': 'schreef', 'Zat?': 'zat' }],
    twijfel: ['neutraal', 'Ik hou hem al weken vrij en ik weet niet eens waarom. Er zat altijd iemand, en nu niet meer.', {
     'Wie zat daar?': 'reserveer', 'Is er iets gebeurd?': 'zat' }],
    mee: ['neutraal',
      "Jammer. Dit is zo'n plek waar je na vijf minuten vergeten bent dat je haast had. Er zat iemand die dat elke dag deed.", {
     'Vertel, ik heb nog even.': 'reserveer',
      'Misschien morgen.': ['twijfel', 'Morgen is hij ook vrij. Ik hou hem namelijk vrij. Dat is eigenlijk raar, hè?'] }],
    schreef: ['blij',
      'Dat mocht ik niet zien. Dan legde hij zijn mouw erover, als een jongen in de klas. Maar hij zei altijd hardop de laatste zin.', {
     'Weet je er nog een?': 'zin', 'Waar is hij nu?': 'zat' }],
    zat: ['neutraal', 'Hij is verhuisd. Naar zijn dochter, aan zee. Gelukkig maar, je dacht aan iets ergers, hè? Ik zag je schrikken.', {
     'Ja, even wel.': 'zee', 'Heeft hij dag gezegd?': 'dag' }],
    zin: ['neutraal',
      'En toen deed zij het licht uit, en was het pas echt licht. Die. Ik heb hem op een servetje geschreven. Ik snap hem niet.', {
     'Ik geloof dat ik hem wel snap.': 'eindsnapt', 'Hang hem op, bij dat raam.': 'eindhang' }],
    zee: ['blij',
      'Ze heeft daar ook een raam. Met uitzicht op echt water, in plaats van op mensen met koffers. Hij twijfelde of dat beter was.', {
     'Mensen met koffers bewegen meer.': 'eindkoffer', 'Mis je hem?': 'mis' }],
    dag: ['neutraal', 'Hij heeft zijn kop zelf afgewassen. Hij kwam achter de bar staan, alsof hij hier werkte.',
      'En toen zei hij: tot morgen. Uit gewoonte.', {
     'Dus je houdt hem vrij voor morgen.': 'eindmorgen', 'Heb je hem verbeterd?': 'eindverbeter' }],
    mis: ['verdrietig', 'Zijn slurp. Die eerste, als de koffie koud was. Hhh, lekker. Koud! Ik heb er nooit iets van gezegd.', {
     'Zal ik daar gaan zitten?': 'eindzit', 'Stuur hem koude koffie.': 'eindstuur' }],
    eindsnapt: ['verbaasd', 'Echt? Zeg het niet. … Of zeg het de volgende keer. Dan heb ik iets om op te wachten.',
      { weerzien: 'Jij snapte die zin. Ik heb er een week over nagedacht. En ineens, bij het afsluiten, licht uit: o! Dank je.' }],
    eindhang: ['blij', 'Met een punaise, naast het kozijn. Dan zit daar toch altijd iemand. Ja. Dat vind ik wel iets.',
      { weerzien: 'Er hangen er nu vier, bij het raam. Mensen schrijven zelf wat op. Over licht. Eentje over soep.' }],
    eindkoffer: ['blij', 'Dat schrijf ik hem! Hij belde vorige week. Hij zei: Karin, er is hier de hele dag maar één boot.',
      { weerzien: 'Hij is teruggeweest! Een middag. Hij heeft mensen met koffers geteld. Hij zei dat hij er weer een maand tegen kon.' }],
    eindmorgen: ['neutraal', '… O. Ja. Zo zit het. Nou, dan is het nu wel morgen geweest. Ga maar zitten. Echt. Het mag.',
      { weerzien: 'Het tafeltje is voor wie het eerst komt. Sinds jou. Er zat vandaag een meisje te tekenen. Met haar mouw erover.' }],
    eindverbeter: ['neutraal', 'Nee. Ik zei ook: tot morgen. We wisten het allebei. Soms is dat beter dan dag.',
      { weerzien: 'Er kwam een kaart van zee. Er stond: tot morgen. Verder niks. Ik heb hem naast de suiker gezet.' }],
    eindzit: ['neutraal', 'Doe maar. En laat hem gerust koud worden, als je kunt. Ik kijk wel af en toe of het lijkt.',
      { weerzien: 'Jouw tafeltje? Of zijn tafeltje? Ons tafeltje. Ga maar gauw, voor er iemand met een laptop komt.' }],
    eindstuur: ['blij', 'In een thermosfles! Met een briefje: wachten tot hij niks meer is. Daar moet hij zo om lachen.',
      { weerzien: 'Hij heeft gebeld over die thermosfles. Hij liet de slurp horen. Door de telefoon. Ik moest even naar achter.' }],
  }),
];
