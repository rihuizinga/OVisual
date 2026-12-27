import { gesprek } from '@/lib/gesprek/schrijf';

/** Twee agenten nadat je de fiets van een ander meenam. Een van de twee praat. De naam van het einde zegt wat je kiest. */
export default [
  gesprek('politie-uw-fiets', { over: 'dagelijks', titel: 'Is dit uw fiets?', rol: 'politie', als: { gebeurt: 'fietsdiefstal' } }, {
    begin: ['neutraal/kijken', 'Goedendag. Eén simpele vraag, en we hebben de tijd.', 'Is dit uw fiets?', {
     'Ja hoor.': 'ja', 'Nee.': 'nee', 'Hij voelt wel als mijn fiets.': 'voelt' }],
    ja: ['neutraal', 'Mooi. En hoe kijkt de fiets daar zelf tegenaan?', {
     'Die is het met me eens.': 'eens', 'Goed. Het is niet mijn fiets.': 'nee' }],
    nee: ['blij', 'Kijk, dat noemen wij een vlot gesprek. Mijn collega had er een halfuur voor ingepland.', {
     'Ik breng hem terug.': 'teruggeven', 'Ik had hem alleen geleend.': 'leen' }],
    voelt: ['verbaasd', 'Dat hoor ik voor het eerst. Mijn collega schrijft het op, die spaart zulke zinnen.', {
     'Hij remt ook zo fijn.': 'remt', 'Goed, het is een gevoel. Geen feit.': 'nee' }],
    eens: ['neutraal', 'Dan staat het twee tegen één. Alleen belde er ook nog iemand, en die zei: dat is mijn fiets.', {
     'Dat was dan de eigenaar.': 'eigenaar', 'Tellen fietsen mee bij het stemmen?': 'stemmen' }],
    leen: ['neutraal', 'Lenen is dat de ander het weet. Weet de ander het?', {
     'Nog niet.': 'geleend', 'Eh. Nee.': ['teruggeven', 'Dan heet het anders. Maar u zegt het eerlijk.'] }],
    remt: ['neutraal', 'Laat eens zien. Hier, tot aan mijn schoen.', {
     'Stil. En nu afstappen, zeker?': 'teruggeven', 'Liever de andere kant op.': 'doorfietsen' }],
    stemmen: ['blij', 'In dit land nog niet. Mijn collega is voor. Die zegt ook altijd dag tegen lantaarnpalen.', {
     'Dan geef ik me gewonnen.': 'teruggeven', 'Ik win nog wel, op snelheid.': 'doorfietsen' }],
    eigenaar: ['verdrietig', 'En die loopt nu naar huis, met een zak uien.', {
     'Nu voel ik me heel slecht.': 'teruggeven', 'Ik wilde hem terugbrengen, echt.': 'geleend' }],
    teruggeven: ['blij', 'Dat is netjes. Zet hem maar terug waar hij was, dan zwaaien wij u uit. Lopend.',
      { weerzien: 'Goedendag. U loopt. Wij zien het, en we zijn trots.' }],
    geleend: ['neutraal', 'Dan maken we er een echte leen van. U brengt hem terug, en u laat een briefje achter. Met sorry erop.',
      { weerzien: 'Mijn collega vraagt of u dat briefje nog hebt geschreven. Er mocht ook een tekeningetje bij.' }],
    doorfietsen: ['verbaasd', 'Hé! Nou. Daar gaat de fiets. Mijn collega gaat er zo achteraan. Eerst die veter nog.',
      { weerzien: 'U was sneller dan wij. Dat zeggen we niet graag. En waar is die fiets nu?' }],
  }),

  gesprek('politie-belletje',
    { over: 'grappig', titel: 'Een belletje over een fiets', rol: 'politie', als: { gebeurt: 'fietsdiefstal' } }, {
    begin: ['blij/kijken', 'Dag. Wij kregen een belletje over een fiets. Precies zo een.', 'Mooi ding, vindt u niet?', {
     'Dank u.': 'dank', 'Wie heeft er gebeld?': 'gebeld', 'Moet ik afstappen?': 'af' }],
    dank: ['neutraal', 'U zegt dank u. Hebt u hem dan zelf uitgekozen?', {
     'Ja, vanochtend.': 'ochtend', 'Ik heb hem gepakt waar hij was.': 'gepakt' }],
    gebeld: ['neutraal', 'Iemand die buiten kwam, en toen heel lang naar een lege plek heeft gekeken.', {
     'Dat vind ik naar.': 'naar', 'Lege plekken zijn ook mooi.': 'leeg' }],
    af: ['blij', 'Dat zou prettig zijn. Met iemand die nog trapt, praat het zo onrustig.', {
     'Ik luister.': ['gepakt', 'Fijn. U hebt hem zomaar meegenomen, hoorden wij.'], 'En als ik doortrap?': 'doorfietsen' }],
    ochtend: ['blij', 'Een vroege aankoop. En wat zei de verkoper?', { 'Er was geen verkoper.': 'gepakt', 'Die sliep nog.': 'slaap' }],
    gepakt: ['neutraal', 'Zo gaat het met bramen. Niet met fietsen.', {
     'Ik wilde hem even lenen.': 'even', 'Ik zet hem weer terug.': 'teruggeven' }],
    naar: ['blij', 'Dat is een goed teken. Mijn collega zegt altijd: wie het naar vindt, brengt hem ook terug.', {
     'Uw collega heeft gelijk.': 'teruggeven', 'Ik was hem alleen even aan het lenen.': 'even' }],
    leeg: ['verbaasd', 'U bent een dichter. Mijn collega ook. Dat maakt de nachtdiensten heel lang.', {
     'Dan wil ik geen gedicht.': ['teruggeven', 'Heel verstandig. Het schriftje was al open.'], 'Er rijmt vast iets op lenen.': 'even' }],
    slaap: ['neutraal', 'Een winkel dus, zonder deur, zonder kassa, en met een slapende verkoper.', {
     'Als u het zo zegt…': ['gepakt', 'Dan zegt u het nu zelf: gewoon gepakt.'], 'Zelfbediening!': 'doorfietsen' }],
    even: ['neutraal', 'Even. Dat is een rekbaar woord. Hoe lang duurt even bij u?', {
     'Tot nu.': 'geleend', 'Tot u weg bent.': 'doorfietsen' }],
    teruggeven: ['blij', 'Dat horen we graag. Straks komt er iemand buiten en die denkt: o, daar is hij gewoon.',
      { weerzien: 'Er belde net weer iemand. Niks aan de hand. Alleen om te zeggen dat de fiets er weer was.' }],
    geleend: ['blij', 'Dat is het kortste even dat ik ken. U brengt hem terug, en zeg er iets aardigs bij.',
      { weerzien: 'Hoe lang duurt even vandaag? U lacht. Mooi, u weet het nog.' }],
    doorfietsen: ['neutraal', 'En er wordt ook nog bij gezwaaid. Collega, schrijf op: vrolijk type, fietst naar het oosten. Of het westen.',
      { weerzien: 'Wij hebben de hele middag naar het oosten gelopen. U ging naar het westen, hè?' }],
  }),

  gesprek('politie-sleuteltje',
    { over: 'dagelijks', titel: 'Het sleuteltje van de fiets', rol: 'politie', als: { gebeurt: 'fietsdiefstal' } }, {
    begin: ['neutraal/kijken', 'Goeiedag. Mogen wij het sleuteltje van deze fiets eens zien?', {
     'Dat ben ik kwijt.': 'kwijt', 'Welk sleuteltje?': 'welk', 'Hij was open.': 'open' }],
    kwijt: ['blij', 'Dat overkomt iedereen. Mijn collega heeft er thuis een pot vol van. Welke kleur had het?', {
     'Zilver.': 'zilver', 'Eh… sleutelkleur.': 'sleutel' }],
    welk: ['verbaasd', 'Van de fiets. Die u nu vasthoudt.', { 'O, díé fiets.': ['die', 'Ja. Die.'], 'Hij is niet van mij.': 'eerlijk' }],
    open: ['neutraal', 'Mijn koelkast is ook weleens open. Dan gaat er toch niemand met de melk vandoor?', {
     'Dat hangt van de melk af.': 'melk', 'Nee. U hebt gelijk.': 'eerlijk' }],
    zilver: ['neutraal', 'Dat was een strikvraag. De eigenaar heeft het sleuteltje. In de hand. We hebben het net gezien.', {
     'Dan geef ik me over.': 'eerlijk', 'Ik dacht aan een andere fiets.': 'die' }],
    sleutel: ['blij', 'Mijn collega moet lachen. Dat gebeurt niet zo vaak. U hebt nu een streepje voor.', {
     'Mag ik dat inruilen?': 'ruil', 'Dan zeg ik ook de waarheid.': 'eerlijk' }],
    die: ['neutraal', 'Er zijn er hier genoeg, dat geef ik toe. Dan pak je zo de verkeerde.', {
     'Dat was het! De verkeerde.': ['geleend', 'Dan noemen we het per ongeluk geleend. Dat past nog net op het formulier.'],
      'Nee, ik pakte hem expres.': 'eerlijk' }],
    melk: ['blij', 'Ik ga vanavond thuis mijn melk tellen. En u?', {
     'Ik breng eerst de fiets terug.': 'teruggeven', 'Ik ga er nu vandoor.': 'doorfietsen' }],
    eerlijk: ['blij', 'Dank u. Dat is moeilijker dan fietsen, en u deed het zonder zijwieltjes.', {
     'En nu?': 'nu', 'Ik zet hem meteen terug.': 'teruggeven' }],
    ruil: ['neutraal', 'Voor een streepje krijgt u één diepe zucht. Hier: hèhè.', {
     'Goed, ik geef hem terug.': 'teruggeven', 'Ik had er meer van verwacht.': 'doorfietsen' }],
    nu: ['neutraal', 'Niks ergs. U brengt hem terug, en dan hebben wij het even over het weer.', {
     'Graag.': 'teruggeven', 'Mag ik er nog één rondje mee?': 'geleend' }],
    teruggeven: ['blij', 'Heel goed. Koopt u ooit zelf een fiets, neem dan een slot. U weet nu waarvoor.',
      { weerzien: 'Al een eigen fiets? En welke kleur heeft het sleuteltje?' }],
    geleend: ['neutraal', 'Vooruit, een klein stukje, en het eindigt waar hij was. Mijn collega telt. Die kan goed tellen.',
      { weerzien: 'Dat stukje van u duurde precies een stukje. Mijn collega was ontroerd.' }],
    doorfietsen: ['blij', 'Daar gaat u. Zonder te bellen in de bocht. Dat vind ik dan weer jammer.',
      { weerzien: 'U belt nog steeds niet in de bocht. Verder zeg ik even niks.' }],
  }),

  gesprek('politie-gezocht',
    { over: 'grappig', titel: 'Gezocht: één fiets, licht gebruikt', rol: 'politie', als: { gebeurt: 'fietsdiefstal' } }, {
    begin: ['neutraal/kijken', 'Wij zoeken een fiets.', 'Twee wielen, een stuur, en hij reed weg terwijl de eigenaar nog binnen was.', {
     'Er zijn er zoveel.': 'zoveel', 'Dan bedoelt u deze.': 'deze', 'Hoe weet u dat het deze is?': 'weet' }],
    zoveel: ['neutraal', 'Klopt. Daarom beginnen we altijd bij degene die heel onschuldig de lucht in kijkt.', {
     'Ik kijk altijd omhoog.': 'omhoog', 'Goed, u bedoelt deze.': 'deze' }],
    deze: ['blij', 'Dat dachten wij ook. Fijn dat we er samen uitkomen. Mijn collega had al een vergrootglas mee.', {
     'Een echt vergrootglas?': 'glas', 'Ik wilde hem terugbrengen.': 'wilde' }],
    weet: ['neutraal', 'De eigenaar zei: hij rammelt bij elk steentje. En wij hoorden u al van ver.', {
     'Het is wel een gezellig gerammel.': 'rammel', 'Verraden door een spatbord.': 'deze' }],
    omhoog: ['blij', 'En, hangt daar ook een antwoord op de vraag van wie deze fiets is?', {
     'Niet van mij.': 'deze', 'Alleen een meeuw.': ['doorfietsen', 'Een meeuw. Mijn collega kijkt nu ook. Ho, wacht eens even!'] }],
    glas: ['blij', 'Voor sporen. Tot nu toe hebben we er alleen een boterham mee bekeken.', {
     'En wat zag u?': 'boterham', 'Dan mag het nu weer in de doos.': 'teruggeven' }],
    wilde: ['neutraal', 'Wilde. En toen kwam er wind in de rug, en een lekker lege straat, en nog een straat?', {
     'Precies zo ging het.': 'geleend', 'Nee. Ik had het niet moeten doen.': 'teruggeven' }],
    rammel: ['blij', 'Dat vindt de eigenaar ook. Die mist het. Het is daar nu heel stil.', {
     'Dan breng ik het geluid terug.': 'teruggeven', 'Mag ik het nog één straat horen?': 'geleend' }],
    boterham: ['blij', 'Pindakaas. Zaak opgelost. Nu deze nog.', {
     'Die is ook opgelost. Ik geef hem terug.': 'teruggeven', 'Nou, tot ziens!': 'doorfietsen' }],
    teruggeven: ['blij', 'Zo zien wij het graag. Een zaak zonder rennen, dan zijn we ook op tijd voor de soep.',
      { weerzien: 'De soep was heerlijk, die dag. Dank u wel nog.' }],
    geleend: ['neutraal', 'Goed. Eén straat, en dan terug. En zeg sorry tegen de eigenaar, niet tegen ons.',
      { weerzien: 'Hebt u nog sorry gezegd? De fiets rammelt weer waar hij hoort.' }],
    doorfietsen: ['neutraal', 'Hoort u dat? Dan hoeven we tenminste niet te zoeken. We volgen gewoon het gerammel.',
      { weerzien: 'We dachten u al te horen. Het was een winkelwagentje. Maar toch.' }],
  }),

  gesprek('politie-met-tweeen',
    { over: 'ontmoeting', titel: 'Een praat en een zwijgt', rol: 'politie', als: { gebeurt: 'fietsdiefstal' } }, {
    begin: ['blij', 'Goedendag. Schrik niet, wij zijn het maar.', 'Zullen we het even over die fiets hebben?', {
     'Welke fiets?': 'welke', 'Ik kan het uitleggen.': 'uitleg', 'Zijn jullie altijd met zijn tweeën?': 'twee' }],
    welke: ['neutraal', 'Dat is onze favoriete vraag. Mijn collega heeft er een liedje op.', {
     'Laat maar horen.': 'lied', 'Goed. Deze fiets.': 'uitleg' }],
    uitleg: ['blij', 'Daar zijn we dol op. In de vorige kwam een trouwjurk voor. Dus leg de lat niet te laag.', {
     'Ik was moe van het lopen.': 'moe', 'Hij keek me aan.': 'keek', 'Er is geen uitleg.': 'geen' }],
    twee: ['blij', 'Ja. Eén praat en één zwijgt. We wisselen om de dag. Vandaag mag ik.', {
     'En wat zou uw collega zeggen?': 'collega', 'Dan hebt u geluk.': 'uitleg' }],
    lied: ['neutraal', 'Nu niet, zie ik. Er moet eerst iemand bekennen. Dan komt het vanzelf.', {
     'Goed. Hij is niet van mij.': 'geen', 'Dan ga ik maar eens.': 'doorfietsen' }],
    moe: ['neutraal', 'Dat begrijp ik. Mijn voeten zijn ook niet nieuw meer. Alleen loopt er nu een ander met zere voeten.', {
     'Dat was niet eerlijk van me.': 'teruggeven', 'Het was maar voor de laatste straat.': 'geleend' }],
    keek: ['verbaasd', 'De fiets keek. En u keek terug. En toen?', {
     'Toen waren we samen.': 'samen', 'Toen deed ik iets doms.': 'teruggeven' }],
    geen: ['blij', 'Dat is de kortste uitleg van dit jaar. En de beste. Mijn collega knikt. Dat is veel.', {
     'Ik breng hem nu terug.': 'teruggeven', 'Zegt uw collega ook nog iets?': 'zingen' }],
    collega: ['neutraal', 'Die zou zeggen: fiets terug, hand erop, klaar. Het is niet iemand van de lange zinnen.', {
     'Een wijs mens.': 'teruggeven', 'Ik wilde hem alleen lenen.': 'geleend' }],
    samen: ['blij', 'Mooi verhaal. Maar er is ook een eigenaar, en die was eerst.', {
     'Dan ga ik ertussenuit.': 'teruggeven', 'De liefde wint altijd.': 'doorfietsen' }],
    zingen: ['blij', 'Die zingt liever. "Welke fiets, welke fiets, ik weet van niets…" Zo. Langer is het niet.', {
     'Prachtig. Hier is de fiets.': 'teruggeven', 'Ik zing het onderweg na.': 'doorfietsen' }],
    teruggeven: ['blij', 'Dank u wel. Neem de tijd. Lopen is fietsen, maar dan met meer te zien.',
      { weerzien: 'Mijn collega heeft een tweede couplet. U komt erin voor. Het loopt goed af.' }],
    geleend: ['neutraal', 'Dan is die laatste straat nu op. Breng hem terug, en loop de rest. Wij doen het de hele dag.',
      { weerzien: 'Zere voeten? Wij ook. Zo heb je toch iets samen.' }],
    doorfietsen: ['verbaasd', 'O. Fietsend weg. Nou, dan mag mijn collega morgen praten. Aan mij ligt het blijkbaar.',
      { weerzien: 'Mijn collega doet vandaag het woord. … Ja, dit was het. Meer komt er niet.' }],
  }),

  gesprek('politie-hoog-zadel',
    { over: 'dagelijks', titel: 'Het zadel is te hoog voor u', rol: 'politie', als: { gebeurt: 'fietsdiefstal' } }, {
    begin: ['neutraal', 'Hallo. Fijne fiets. Wel een hoog zadel.', 'Kunt u er zelf een beetje bij?', {
     'Net aan.': 'net', 'Ik hou van hoog.': 'hoog', 'Hij is niet op mij gesteld.': 'gesteld' }],
    net: ['blij', 'Dat zagen we. U stapte op met een zwaai waar mijn collega een tien voor gaf.', {
     'Een tien!': 'tien', 'Misschien is hij niet van mij.': 'misschien' }],
    hoog: ['neutraal', 'Dan kijkt u ook ver. Ziet u toevallig iemand zonder fiets, met een helm in de hand?', {
     'O jee.': 'ojee', 'Nee, het is wazig daar.': 'wazig' }],
    gesteld: ['blij', 'Dat klopt twee keer. Het zadel is niet op u gesteld, en de eigenaar op dit moment ook niet.', {
     'Dat kan ik me voorstellen.': 'ojee', 'We leren elkaar net kennen.': 'kennen' }],
    tien: ['blij', 'In de categorie drama. Maar nu serieus. Van wie is hij?', {
     'Van iemand die langer is.': 'misschien',
      'Van mij, ik groei nog.': ['kennen', 'Dan is hij over een paar jaar misschien iets voor u.'] }],
    misschien: ['neutraal', 'Misschien. Dat is halverwege de waarheid. Zullen we het laatste stukje ook nog doen?', {
     'Hij is van een ander.': 'ojee', 'Halverwege is ook mooi.': ['kennen', 'Halverwege, met een fiets. Dat klinkt als een afspraakje.'] }],
    ojee: ['verdrietig', 'Ja. Die moest naar de muziekles. Op een stoeprand zitten met een helm is geen muziekles.', {
     'Ik breng hem nu meteen.': 'teruggeven', 'Ik wilde hem zo terugbrengen.': 'geleend' }],
    wazig: ['verbaasd', 'Mijn collega heeft een schoon zakdoekje. Voor uw ogen. Kijk nog eens.', {
     'Goed. Ik zie iemand.': 'ojee', 'Dan zie ik jullie ook niet. Dag!': 'doorfietsen' }],
    kennen: ['neutraal', 'Hou het bij een eerste ontmoeting. Er is al iemand die op hem wacht.', {
     'Dan neem ik afscheid.': 'teruggeven', 'Nog één blokje om?': 'geleend' }],
    teruggeven: ['blij', 'Heel fijn. Vraag meteen welk instrument het is. Dan hebt u iets om over te praten.',
      { weerzien: 'Het was een tuba. Hebt u het nog gevraagd? Een tuba, op die fiets!' }],
    geleend: ['neutraal', 'Vlug dan, en geen omweg. En een sorry doet het goed bij mensen met een helm in de hand.',
      { weerzien: 'De muziekles is gehaald. Iets te laat, zei de tuba.' }],
    doorfietsen: ['neutraal', 'Daar gaat u, op uw tenen. Dat houdt niemand lang vol. Wij lopen er rustig achteraan.',
      { weerzien: "Zere tenen? Dat dachten we al. Zo'n zadel vergeet niks." }],
  }),
];
