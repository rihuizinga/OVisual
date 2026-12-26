import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen met haast, mensen in de nacht en mensen op een feestdag. */
export default [
  gesprek('bijna-opa', { over: 'dagelijks', titel: 'Op weg naar een geboorte', leeftijd: ['volwassen', 'oud'], haast: true }, {
    begin: ['verbaasd/telefoon', 'Ze zijn begonnen! Mijn dochter! Ze zijn begonnen en ik ben nog hier!', {
     'Waarmee?': 'waarmee', 'Een baby?': 'baby', 'Adem eerst even.': 'adem' }],
    waarmee: ['verbaasd', 'Met bevallen! Het had nog tien dagen moeten duren! Ik had een schema!', {
     "Baby's lezen geen schema's.": 'baby', 'Adem. In en uit.': 'adem' }],
    adem: ['blij', 'Dat zegt de verloskundige tegen háár. … Hff. Hff. Oké. Het helpt wel.', {
     'Wordt het je eerste kleinkind?': 'baby', 'Heb je alles bij je?': 'tas' }],
    baby: ['blij', 'Mijn eerste! Ik word opa. Ik ben nog helemaal geen opa, ik heb net een nieuwe spijkerbroek gekocht.',
      'Moet je daar iets voor kunnen?', {
     'Pannenkoeken bakken.': 'koek',
      'Ja zeggen als de ouders nee zeggen.': ['kunnen', 'Dat ligt me. Dat heb ik dertig jaar opgespaard.'] }],
    tas: ['verdrietig', 'Ik heb… een kruiswoordboekje, een banaan en één want. Eén. Het is niet eens mijn want.', {
     'Dat is precies genoeg.': 'eindwant', 'Koop daar iets zachts.': 'eindbeer' }],
    kunnen: ['neutraal', 'Dat kan ik. Dat kan ik allebei. O jee, ik geloof dat ik ga huilen. Ik huil nooit. Alleen bij schaatsen.', {
     'Dit is nog groter dan schaatsen.': 'eindhuil', 'Bewaar er een beetje voor straks.': 'eindopa' }],
    eindwant: ['blij', 'Goed. Dan ga ik. Met de want. Dag! Dag! Ik moet die kant op. Nee, die!',
      { weerzien: 'Een meisje! Ze heet Roos! Die ene want past om haar hele hoofd, we hebben een foto!' }],
    eindbeer: ['blij', 'Iets zachts. Een beer! Ja! Een kleine, geen grote, grote beren zijn eng. Dag! Bedankt!',
      { weerzien: 'Het is een jongen en hij heeft een beer die groter is dan hijzelf. Ik raakte in paniek in die winkel.' }],
    eindhuil: ['blij', 'Ik ga rennen. Nee, snelwandelen. Een opa snelwandelt. Dag!',
      { weerzien: 'Ik was op tijd! Ze legden hem in mijn armen en ik zei: goedenavond. Goedenavond! Tegen een baby!' }],
    eindopa: ['verdrietig', 'Ik bewaar het. Mijn eigen vader huilde nooit. Die ging dan de auto wassen. … Ik ga niet de auto wassen.',
      { weerzien: 'Ik heb hem vastgehouden. Drie kilo en een beetje. En ik heb staan janken, midden op die gang. De auto is nog vies.' }],
    koek: ['blij', 'Pannenkoeken! Dat kan ik! Ik kan ze omgooien! Eén keer is er een in de lamp gebleven, maar toen was ik nog geen opa.', {
     "Precies zo'n opa wil een kind.": 'lamp', 'En ja zeggen, kun je dat ook?': 'kunnen' }],
    lamp: ['blij', 'Hij heeft er drie dagen gehangen. Mijn dochter was vijf.',
      'Ze nam vriendinnetjes mee om hem te laten zien. O jee. Vijf. En nu krijgt ze er zelf een.', {
     'Ga dan! Straks mis je het.': 'eindhuil', 'Neem alvast een pan mee.': 'eindpan' }],
    eindpan: ['blij', 'Een pan mee naar het ziekenhuis! Nee. Ja! Nee. Ik koop wel stroop. Dan heb ik in elk geval stroop. Dag!',
      { weerzien:
        'Het is een jongetje! Ik kwam binnen met een fles stroop! De zuster zei: dat had nog even gekund, meneer. Hij heeft mijn oren!' }],
  }),

  gesprek('ringen-vergeten', { over: 'grappig', titel: 'De getuige zonder ringen', leeftijd: ['jong', 'volwassen'], haast: true }, {
    begin: ['verbaasd', 'Jij! Heb jij toevallig twee ringen om? Goudkleurig? Ik breng ze vanavond terug.', {
     'Wat is er aan de hand?': 'wat', 'Nee, sorry!': 'nee', 'Om te trouwen?': 'wat' }],
    wat: ['verdrietig', 'Ik ben getuige. Ik had één taak. Eén! En die ene taak ligt bij mij thuis op de wasmachine.', {
     'Kan iemand ze brengen?': 'brengen', 'Weten ze het al?': 'weten' }],
    nee: ['neutraal', 'Nee, logisch. Waarom zou je ook. Ik heb al een conducteur gevraagd en een man met een oorbel.', {
     'Eén oorbel? Bijna een ring.': 'oorbel', 'Vertel, wat is er?': 'wat' }],
    oorbel: ['blij', 'Hij was echt bereid hem uit te doen! Er zijn zo veel lieve mensen. En geen van allen met twee ringen.', {
     'Kun je iets knutselen?': 'knutsel', 'Bel het bruidspaar.': 'weten' }],
    brengen: ['verbaasd',
      'De buurjongen! Die heeft een sleutel. En een scooter. En hij is me nog iets schuldig, van dat ene met de vissenkom.', {
     'Bel hem. Nu.': 'eindscoot',
      'Wat was er met die vissenkom?': ['eindscoot', 'Leeg. Dat was er mee. Het hele verhaal komt in zijn speech, ben ik bang.'] }],
    weten: ['verdrietig', 'De bruid wel. Die zei: ik ken jou al twintig jaar, ik had een plan B. Zij hád een plan B! Voor míj!', {
     'Dat is ook liefde.': 'eindliefde', 'Wat was plan B?': 'eindplan' }],
    knutsel: ['neutraal', 'Van wat? Ik heb een sleutelbos, een paperclip en een zakje suiker.', {
     'Een sleutelring!': 'eindsleutel',
      'Twee paperclips waren beter geweest.': ['eindsleutel', 'Ja, sorry, ik heb thuis een hele doos! Wacht. Die bos zelf. Die ringen.'] }],
    eindscoot: ['blij', 'Hij neemt op! … Jayden? Jayden, luister. Wasmachine. Nee, niet repareren! Dag, bedankt, ik moet door!',
      { weerzien: 'Jayden was er eerder dan ik! In een helm, voor in de kerk, met die ringen. Ze klapten voor hém.' }],
    eindplan: ['neutraal', 'Ringen van winegums. Ze had ze gisteren al gekocht. Ik ga nu heel hard lopen, uit schaamte. Dag!',
      { weerzien: 'Ze hebben ja gezegd met winegums. Hij at de zijne op tijdens de toespraak. De echte kwamen bij de taart.' }],
    eindsleutel: ['blij', 'Een sleutelring. Twee sleutelringen! Jij bent geniaal, en ik kom straks mijn huis niet in. Doei!',
      { weerzien: 'Hij draagt die sleutelring nog steeds! De gouden ligt in een la. En ik heb eindelijk een nieuwe sleutel.' }],
    eindliefde: ['blij', 'Ja. Zij kent me, en ze komt tóch. Dat is de hele bruiloft eigenlijk al, in één zin.',
      { weerzien: 'We zijn getrouwd! Met de echte ringen. Maar die van winegum zat in haar tas, voor de zekerheid. Hij plakte.' }],
  }),

  gesprek('acteur-te-laat',
    { over: 'werk', titel: 'Over een uur op het toneel', leeftijd: ['volwassen',
      'jong', 'oud'], haast: true, als: { uur: [16, 21], heeft: 'tas' } }, {
    begin: ['neutraal', '"Mevrouw, uw paard is terug, maar uw man niet." Nee. "Uw man is terug…" Verdorie!', {
     'Dat verandert het verhaal wel.': 'verhaal', 'Is dat een toneelstuk?': 'stuk', 'Mijn paard?': 'paard' }],
    paard: ['blij', "Ha! Goed gespeeld. Kon je dat vanavond maar doen, met zo'n gezicht, dan was ik gered.", {
     'Speel je vanavond?': 'stuk', 'Hoeveel zinnen heb je?': 'zinnen' }],
    verhaal: ['neutraal', 'Precies! De vorige keer zei ik het verkeerd om, en toen kon de weduwe niet meer huilen.',
      'Ze moest toen maar doen of ze teleurgesteld was.', { 'Beter dan niks.': 'zinnen', 'Hoe laat begint het?': 'stuk' }],
    stuk: ['neutraal', 'Over een uur doek op. Ik ben de bode. Ik kom op, ik zeg één zin, ik ga af. En ik moet nog een snor.', {
     'Eén zin?': 'zinnen', 'Een snor?': 'snor' }],
    zinnen: ['neutraal', 'Eén. Dat is erger dan honderd. Bij honderd zinnen mag je er een missen.',
      'Bij één ben je dan gewoon een man die verkeerd binnenkwam.', { 'Oefen hem op mij.': 'oefen', 'Zeg hem langzaam.': 'langzaam' }],
    snor: ['verdrietig', 'In mijn tas. Hij viel er gisteren af in de soep van de graaf. En die graaf at door. Vakman.', {
     'Doe hem er nu alvast op.': 'eindsnor', 'Neem een tube lijm mee.': 'eindlijm' }],
    oefen: ['neutraal', '"Mevrouw. Uw paard is terug. … Maar uw man niet."', {
     'O nee! Mijn man!': 'eindraak', 'Kippenvel. Zo houden.': 'houden' }],
    eindsnor: ['blij', 'Goed idee, dan went hij. Zit hij recht? Laat maar, geen tijd! Ik ga!',
      { weerzien: 'De snor bleef zitten! Hij zat er de volgende ochtend nog. Ik heb hem er met azijn af moeten halen.' }],
    eindraak: ['blij', 'Dat was hem. Dat wás hem! Niks meer zeggen nu. Paard, man. Paard, man. Dag!',
      { weerzien: 'Paard, man! Het ging goed! Iemand in de zaal riep zachtjes: och. Dat was het mooiste och van mijn carrière.' }],
    eindlijm: ['verbaasd', 'Een winkel! Eén minuut! Als je me morgen in de krant ziet, dan is het zonder snor. Dag!',
      { weerzien: 'Die lijm was voor hout. Hij heeft er drie dagen gezeten, die snor. Mijn dochter vond hem me staan.' }],
    houden: ['blij', 'Zo houden, zo houden… En mijn hand? Waar was mijn hand? Ik geloof dat ik iets met mijn hand deed.', {
     'Op je hart.': 'hart', 'Die hing er gewoon bij.': 'eindhand' }],
    hart: ['verbaasd', 'Op mijn hart! Voor een paard! Dat is het natuurlijk! De bode hield van dat paard! Niemand heeft dat ooit bedacht!',
      { 'Speel het zo.': 'eindpaard', 'Niet te veel nadenken nu.': 'eindraak' }],
    eindpaard: ['blij', 'Dan huil ik dus om het paard en niet om de man. De regisseur gaat me vermoorden. Of een prijs geven. Ik ga!',
      { weerzien:
        'De krant schreef over één ding: de bode. Hij hield zichtbaar van zijn paard, stond er. De weduwe praat niet meer tegen me.' }],
    eindhand: ['verdrietig',
      'Erbij? Hángen? Vier jaar toneelschool! … Goed. Dan laat ik hem hangen. Dan heeft de bode gewoon een moe handje.',
      { weerzien: 'Het moeie handje was een succes. Er waren twee mensen die dachten dat het iets betekende. Ik heb het zo gelaten.' }],
    langzaam: ['neutraal', 'Mevrouw. … … … Uw paard. … … Nee, nu ben ik te langzaam. Nu denkt ze dat ik haar paard te koop aanbied.', {
     'Ik zou hem kopen.': 'koop', 'Doe hem eens gewoon.': 'oefen' }],
    koop: ['blij', 'Ha! Niet doen, het is een kist met een deken! De achterkant is Willem van het licht. Die is allergisch voor de deken.',
      { 'Dan niest het paard?': 'eindnies', 'Terug naar je zin.': 'oefen' }],
    eindnies: ['blij', 'Elke avond! Precies na mijn zin! Dus ik zeg: uw paard is terug.',
      'En dan: HATSJOE. … O. Daar moet ik dus op spelen. Gezondheid! Dat zeg ik! Dag!',
      { weerzien:
        'Ik zei gezondheid tegen het paard! De hele zaal lag plat. De weduwe ook. Willem heeft nu een zakdoek van de theatergroep.' }],
  }),

  gesprek('kerst-voor-twee',
    { over: 'dagelijks', titel: 'Een kerstdiner in een boodschappentas', leeftijd: ['volwassen',
      'oud'], als: { feest: 'kerst', heeft: 'tas' } }, {
    begin: ['neutraal', 'Ruik je het al? Er zit een complete kalkoen in deze tas en hij is nog warm.', {
     'Voor hoeveel mensen?': 'hoeveel', 'In een boodschappentas?': 'tas', 'Fijne kerst!': 'fijn' }],
    fijn: ['blij', 'Jij ook! Waar ga jij naartoe, of zit je er al middenin?', {
     'Ik ga naar familie.': 'hoeveel', 'Ik ben even ontsnapt.': 'ontsnapt', 'Ik vier het niet zo.': 'niet' }],
    tas: ['neutraal', 'In drie handdoeken, met een kruik. Mijn oven is hier, maar het feest is daar.',
      'Dat krijg je als je broer alleen een kookplaatje heeft.', {
     'Dus jij kookt voor je broer.': 'broer', 'Voor hoeveel mensen?': 'hoeveel' }],
    hoeveel: ['neutraal',
      'Twee. Ik weet het, het is een kalkoen voor tien. Bij de slager durfde ik niet te zeggen dat we met zijn tweeën waren.', {
     'Dan eten jullie tot februari.': 'februari', 'Wie is de ander?': 'broer' }],
    broer: ['neutraal', 'Mijn broer. Hij woont in een opvang, sinds de zomer. Het was een lang jaar.',
      'Hij zei: kom maar niet, ik heb niks. Dus ik kom juist wel.', {
     'Daar zijn vast meer mensen met trek.': 'meer', 'Hij gaat blij zijn.': 'blij' }],
    ontsnapt: ['blij',
      'Slim. Een kwartiertje frisse lucht redt meer gezinnen dan je denkt. Neem straks iets mee terug, dan had je een reden.', {
     'Goeie tip.': 'eindlucht', 'Mag ik een poot?': 'eindpoot' }],
    niet: ['neutraal',
      'Dat mag ook. Ik vier eigenlijk ook geen kerst. Ik breng gewoon een kalkoen naar mijn broer, en het is toevallig december.', {
     'Dat klinkt als kerst.': 'broer', 'Dan zijn we met zijn tweeën.': 'eindlucht' }],
    februari: ['blij', 'Kalkoensoep, kalkoen op brood, kalkoen in de thee. Wat zou jij doen met acht porties over?', {
     'Uitdelen, daar ter plekke.': 'meer', 'Invriezen.': 'blij' }],
    meer: ['verbaasd',
      'Er wonen er daar veertien. Veertien! Dan heb ik er ineens te weinig. Maar er was ook nog brood. En ik heb vijf pakken stoofpeer.', {
     'Dan is het gewoon een diner.': 'einddiner',
      'Jij hebt dit onbewust gepland.': ['eindveertien', 'Mijn zus zegt dat ik ook onbewust drie kinderen heb gekregen.'] }],
    blij: ['neutraal', 'Hij gaat zeggen dat hij droog is. Dat zegt hij elk jaar, van de kalkoen.',
      'Ik heb er dit keer extra jus bij. Laat hem het maar zeggen.', {
     'Dan weet je dat hij er is.': 'eindjus',
      'En dan krijgt hij de jus.': ['eindjus', 'Dan zegt hij: zie je wel. Dat is zijn manier van dank je.'] }],
    eindlucht: ['blij', 'Proost dan maar, met een lucht van kalkoen. Pas goed op jezelf.',
      { weerzien: 'Jij was er met kerst! Toen had ik een kalkoen in mijn tas. Nu alleen een krant. Veel minder warm.' }],
    eindpoot: ['blij', '… Vooruit. Nee, echt. Het is kerst. Hier, in een servetje. Ik zeg wel dat hij mank liep.',
      { weerzien: 'Mijn broer telde de poten. Ik heb alles moeten opbiechten. Je krijgt de groeten.' }],
    eindveertien: ['blij', 'Veertien borden. Ik hoop dat ze veertien borden hebben. O, dit wordt leuk.',
      { weerzien: 'We waren met negentien. Er was één bord te weinig, dus ik at uit de deksel. Beste kerst in jaren.' }],
    eindjus: ['neutraal', 'Zo is het. Fijne dagen, hè. Met droge kalkoen en al.',
      { weerzien: 'Hij zei het. Hij is droog. En toen nam hij nog een stuk, en nog een. Hij heeft nu een eigen kamer.' }],
    einddiner: ['blij', 'Een diner! Dan moet er iets op tafel. Een kaars. Ik heb een kaars, ergens. Van een verjaardag, met een cijfer.',
      { weerzien: 'Die kaars was een zeven. Niemand wist waarom. We hebben erop geproost: op de zeven!' }],
  }),

  gesprek('kleedje-koningsdag',
    { over: 'dagelijks', titel: 'Spullen verkopen op Koningsdag', leeftijd: ['kind',
      'jong'], als: { feest: 'koningsdag', heeft: 'tas' } }, {
    begin: ['blij', 'Wil je een puzzel kopen? Mijn kleedje is al opgerold, maar ik verkoop nog door.',
      'Er missen maar twee stukjes, en ik weet precies welke.', {
     'Welke dan?': 'stukjes', 'Wat kost hij?': 'prijs', 'Wat heb je nog meer?': 'meer' }],
    stukjes: ['neutraal', 'Het oog van het paard en een stuk lucht. Die lucht kun je zelf bedenken. Dat oog is wel een beetje raar.', {
     'Dan knipoogt het paard.': 'knipoog', 'Wat kost een paard zonder oog?': 'prijs' }],
    prijs: ['neutraal', 'Eén euro. Of vijftig cent als je ook zegt dat mijn jas mooi is.', {
     'Je jas is heel mooi.': 'mooi', 'Ik geef je twee euro.': 'twee' }],
    meer: ['blij', "Drie auto's, een jurk van toen ik klein was, en mijn blokfluit.",
      'Die moet echt weg, zei mijn vader. Hij wil er zelfs geld bij geven.', {
     'Speel eens iets.': 'fluit',
      'Hoeveel geld?': ['fluit', 'Twee euro. Maar dan mag ik nooit meer een andere kopen. Luister eerst even.'] }],
    knipoog: ['blij', 'O ja! Een knipoogpaard! Dan is hij meer waard. Dan is hij nu één euro vijftig. Sorry, dat komt door jou.', {
     'Dat is mijn eigen schuld.': 'eindkorting', 'Zo hoort handel te gaan.': 'eindpaard' }],
    mooi: ['blij', 'Dank je! Dat zeg ik tegen iedereen, en ze doen het allemaal. Ik heb al zestien complimenten en maar vier euro.', {
     'Wat ga je kopen van dat geld?': 'sparen',
      'Complimenten kun je niet uitgeven.': ['sparen',
        'Dat zei ik ook tegen die mevrouw! Toen gaf ze er nog een. Ik spaar eigenlijk ergens voor.'] }],
    twee: ['verbaasd', 'Dat is meer! Dat is de verkeerde kant op! Je moet afdingen, anders is het geen Koningsdag.', {
     'Oké. Vijfenzeventig cent.': 'eindpaard', 'En als ik gul wil zijn?': 'sparen' }],
    fluit: ['neutraal', 'Goed. … Tuut. Tuuuut. Tut. Dat was het Wilhelmus. Mijn vader is even naar de overkant gelopen.', {
     'Ik herkende het. Bijna.': 'eindfluit', 'Hier heb je een euro. Hou hem.': 'eindtoegift' }],
    sparen: ['neutraal',
      'Voor een plek voor egels. Een echt huisje. Er zit er een bij ons onder de heg en die heeft alleen maar een bloempot.', {
     'Dan doe ik er een euro bij.': ['eindegel', 'Echt?! Dan krijgt hij ook een raam.'], 'Hoe heet de egel?': 'eindegel' }],
    eindpaard: ['blij', 'Verkocht! Wil je een tasje? Dat kost twintig cent. Grapje. Tien.',
      { weerzien: 'Heb je het knipoogpaard al gemaakt? Ik heb het oog gevonden! Het zat in de blokfluit.' }],
    eindfluit: ['blij', 'Zie je, papa! Iemand wil dat ik hem hou! Ik ga door. Het volgende heet ook Tuut.',
      { weerzien: 'Ik zit op blokfluitles! Mijn vader zegt dat dat door jou komt. Hij zei het niet zo aardig.' }],
    eindegel: ['blij', 'Hij heet Prik. Of zij. Dat kun je niet zomaar vragen. Dankjewel! Fijne Koningsdag!',
      { weerzien: 'Prik woont in het huisje! Ik heb de hele nacht gewacht, tot half negen, en toen ging hij erin.' }],
    eindtoegift: ['blij', 'Een euro! Papa! PAPA! Ik heb een concert gegeven! … Hij komt niet terug. Hij koopt een broodje, denk ik.',
      { weerzien: 'Ik zit nu op fluitles! Van een echte meneer. Papa zit dan in de auto, met de ramen dicht.' }],
    eindkorting: ['blij', 'Weet je wat, omdat je eerlijk bent: een euro. En dan mag je nog een keer knipogen, maar niet naar mijn zus.',
      { weerzien: 'Jij was de knipoger! Ik heb het onthouden. Volgend jaar kost alles twee euro, dan kan er iets af.' }],
  }),

  gesprek('laatste-dienst',
    { over: 'werk', titel: 'Na sluitingstijd van het café', leeftijd: ['jong',
      'volwassen'], aard: ['nuchter', 'dromerig', 'grappig'], als: { uur: [23, 5] } }, {
    begin: ['neutraal', 'Mijn oren piepen nog. Hoor jij dat ook, of is dat van mij?', {
     'Dat is van jou.': 'cafe', 'Kom je van een feest?': 'cafe', 'Ik hoor alleen de nacht.': 'nacht' }],
    nacht: ['blij', 'Mooi. Daar wacht ik dus de hele avond op. Op iets wat niks zegt.', {
     'Je had een drukke avond?': 'cafe', 'Dan zwijg ik.': 'zwijg' }],
    cafe: ['neutraal', 'Ik sta achter de bar in een buurtcafé. Om twaalf uur stoelen op tafel, en dan ga ik hierheen.',
      'Al mijn vrienden slapen als ik iets te vertellen heb.', {
     'Vertel het mij.': 'vertel', 'Wat hoor je zoal, achter een bar?': 'hoort' }],
    zwijg: ['blij', '…', '… Nee, nu mis ik het toch. Zeg maar iets.', {
     'Wat was het leukste van vanavond?': 'vertel', 'Wat vertellen mensen je?': 'hoort' }],
    hoort: ['neutraal', 'Alles. Je poetst een glas en je zegt hm. Meer is het niet.',
      'Ik weet van drie scheidingen, een zeilboot en een buitenaardse ontmoeting in Lelystad.', {
     'Lelystad?': 'lelystad', 'Aan wie vertel jij zelf dingen?': 'zelf' }],
    vertel: ['blij', 'Er kwam een man binnen met een taart. Zijn vaste tafel was bezet door een meisje dat zat te leren.',
      'Hij zei: blijf zitten, snij jij? Hij was jarig, hij was alleen gekomen.', {
     'En toen?': 'taart', 'Je was erbij, hij was niet alleen.': ['taart', 'Dat zei dat meisje ook. En toen begon er iemand achterin.'] }],
    taart: ['blij',
      'Het hele café heeft gezongen. Met twee stemmen, zelfs. En dat meisje heeft hem scheikunde uitgelegd tot sluitingstijd.', {
     "Zo'n café moet nooit dicht.": 'eindcafe', 'Dat wil ik ook, op mijn verjaardag.': 'eindjarig' }],
    lelystad: ['neutraal', 'Op een parkeerplaats. Ze vroegen de weg. Hij heeft ze naar Almere gestuurd, zei hij, want daar zijn ze ruimer.',
      { 'Beleefde buitenaardsen.': 'eindruimte', 'En jij zei hm?': 'eindhm2' }],
    zelf: ['neutraal', 'Goeie. … Aan de afwasmachine, denk ik. En nu dus aan jou. Vind je dat vervelend?', {
     'Helemaal niet. Hm.': 'eindhm',
      'Ik heb geen glas om te poetsen.': ['eindhm', 'Een glas is alleen voor je handen. Het zit in je wenkbrauwen.'] }],
    eindcafe: ['neutraal', 'Nee hè. Volgende maand praten we over de huur. Ik ga dit verhaal vertellen, als ze over cijfers beginnen.',
      { weerzien: 'Het café blijft open! De huisbaas kwam zelf kijken, op een dinsdag. Hij is nu ook vast.' }],
    eindjarig: ['blij', 'Dan kom je maar. Neem taart mee en ga aan een bezette tafel zitten. Dan komt het vanzelf goed.',
      { weerzien: 'Ben je al jarig geweest? Er staat een tafel. Hij is altijd bezet, dat is juist het idee.' }],
    eindruimte: ['blij', 'Ik zei hm. En ik heb gevraagd of ze dorst hadden. Slaap lekker straks.',
      { weerzien: 'De man uit Lelystad kwam terug. Ze waren er weer. Almere was vol.' }],
    eindhm: ['blij', 'Hm. Je kunt het. Je zou zo kunnen beginnen. Welterusten, hè.',
      { weerzien: 'Hm. Ken je me nog? Ik ben een keer naar een ander café gegaan, na het werk. Aan de goede kant van de bar.' }],
    eindhm2: ['neutraal', 'Soms is dat alles wat er nodig is. Iemand die zijn glas poetst en niet weggaat. Al waren ze paars geweest.',
      { weerzien: 'Die van de buitenaardsen was er weer. Hij vroeg hoe het met míj ging. Daar had ik niet van terug. Hm, zei ik.' }],
  }),

  gesprek('vouwfiets', { over: 'dagelijks', titel: 'De man met de vouwfiets', leeftijd: ['volwassen'], aard: ['kortaf', 'nuchter'] }, {
    begin: ['boos', 'Mijn vouwfiets is bij de fietsenmaker. Kijk me nou. Ik weet niet waar ik mijn handen moet laten.', {
     'Ik zei niks.': 'niks', 'Dan stoot vandaag niemand zijn been.': 'klem', 'Handig ding.': 'handig' }],
    niks: ['neutraal', 'Je dacht iets.', { 'Ik denk altijd wel iets.': 'kijken', 'Oké, een beetje.': 'klem' }],
    klem: ['neutraal', '… O. Ja. Eerlijk is eerlijk. Pardon, namens de fiets. Normaal is het onzin als ze dat zeggen.', {
     'Geeft niet.': 'handig', 'Krijg je er vaak ruzie over?': 'ruzie' }],
    handig: ['neutraal',
      'Negentien tellen, open of dicht. Mijn record is dertien. Toen zat mijn duim ertussen, dus dat telt eigenlijk niet.', {
     'Laat zien, zonder fiets!': 'zien', 'Doe je dat elke dag?': 'dag' }],
    kijken: ['neutraal', 'Hm. Dat zegt mijn zoon ook als ik iets vraag. Heb jij kinderen? Laat maar. Gaat me niks aan.', {
     'Hoe oud is je zoon?': 'zoon', 'Vraag gerust.': ['zoon', 'Vragen! Ik vroeg niks. Nou. Ik heb er dus eentje.'] }],
    ruzie: ['neutraal', 'Dagelijks. Een vrouw noemde hem een wandelend wasrek. Ze had wel gevoel voor taal, moet ik zeggen.', {
     'Dat had ik willen horen.': 'wasrek',
      'En wat zei jij?': ['wasrek', 'Daar heb ik in bed nog over liggen denken. Maar toen, op dat moment?'] }],
    dag: ['neutraal', 'Al negen jaar. Vier kilometer trappen, trein, zes kilometer trappen.',
      'En dan ben ik op kantoor en dan heb ik al iets gedaan vandaag.', {
     'Waarom niet met de auto?': 'zoon', 'Ook in de sneeuw?': 'eindsneeuw' }],
    zien: ['blij', 'In de lucht? Ga dan achteruit. Verder. … Klik, klak, zadel. Ha! Zeventien. En een half.', {
     'Bravo!': 'eindrecord', 'Dat halfje kan eraf.': 'eindhalf' }],
    zoon: ['neutraal', 'Tweeëntwintig. Wil niks van mij aannemen.',
      'En gisteren vroeg hij ineens of hij die oude vouwfiets mocht lenen. Ik zei: moet je zelf weten. Stom.', {
     'Je was blij.': 'blij', 'Zeg het hem nog.': ['blij', 'Zeggen, zeggen. Ik heb zijn banden opgepompt. Dat is ook zeggen.'] }],
    blij: ['neutraal', 'Ja. Natuurlijk was ik blij. Dat zeg je dan toch niet? Zeg jij dat?', {
     'Ik probeer het wel.': 'eindzoon', 'Leer hem de negentien tellen.': 'eindleer' }],
    wasrek: ['blij',
      'Ik zei: mevrouw, dit is een fiets. En toen zei ze: dat zeggen ze allemaal. Ze zit nu elke dinsdag tegenover me. We knikken.', {
     'Dat wordt nog wat.': 'eindmens', 'Knikken is een begin.': 'eindknik' }],
    eindsneeuw: ['neutraal', 'Ook in de sneeuw. Dan loop ik ernaast. Dan is hij inderdaad een wasrek.',
      { weerzien: 'Hij is gemaakt. Er zat een kiezel in. Eén kiezel, veertig euro. Zeg maar niks.' }],
    eindrecord: ['neutraal', 'Dat halfje is de zadelpen. Die moet in de olie. … Aardig dat je keek. Meen ik.',
      { weerzien: 'Zestien. Vanmorgen, bij de voordeur. Er was niemand bij. Nu weet jij het.' }],
    eindzoon: ['neutraal', 'Hm. Ik stuur hem wel een bericht. Dat de banden hard moeten. Dat snapt hij wel.',
      { weerzien: 'Hij stuurde terug: banden zijn hard, pa. Met een hartje. Een hártje. Nou ja.' }],
    eindleer: ['blij', 'Dat is niet slecht. Zaterdag, in de garage, met een stopwatch. Dan hoeven we niet te praten.',
      { weerzien: 'Hij doet het in veertien. Mijn eigen zoon. In vier zaterdagen. Ik ben er kapot van, en hartstikke trots.' }],
    eindknik: ['neutraal', 'We zullen zien. Dinsdag neem ik misschien een knijper mee. Voor het wasrek.',
      { weerzien: 'Ze moest lachen om die knijper. Ze heeft hem gehouden. Ze heet Annelies, voor wie het wil weten.' }],
    eindhalf: ['boos', 'Eraf? Weet je hoelang ik over die laatste seconde heb gedaan? … Twee winters. En nu wegwezen, ik moet oefenen.',
      { weerzien: 'Zestien komma acht. Ik zeg het maar even. Je hoeft niks te zeggen. Zestien. Komma. Acht.' }],
    eindmens: ['neutraal', 'Klets niet. … Ze had vorige week andere oorbellen in. Dat zegt niks. Ik zag het toevallig.',
      { weerzien: 'Ze heet Annelies. Meer zeg ik er niet over. … Ze houdt ook niet van praten. Dat doen we nu samen.' }],
  }),
];
