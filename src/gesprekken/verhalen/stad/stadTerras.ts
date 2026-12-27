import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen op een terras. Ze zitten, en dat bevalt. */
export default [
  gesprek('terras-wiebeltafel',
    { over: 'dagelijks', titel: 'De tafel die altijd wiebelt', leeftijd: ['volwassen', 'oud'],
      als: { plek: ['stad'], bij: 'terras', houding: ['zit'] } }, {
    begin: ['neutraal', 'Niet tegenaan komen. Hij wiebelt. We hebben nu net een evenwicht.', {
     'Vouw een viltje dubbel.': 'viltje', 'Hoe lang al?': 'lang', 'Pak een andere tafel.': 'andere' }],
    viltje: ['blij', 'Er liggen er al vier onder. En een kassabon. En een munt uit een land dat niet meer bestaat.', {
     'En nog wiebelt hij?': 'poot', 'Dan is het de vloer.': 'vloer' }],
    lang: ['neutraal', 'Al sinds de soep. De soep is ook verhuisd, trouwens. Van het bord naar mijn broek.', {
     'Smakelijk.': 'broek', 'Dan had je moeten ruilen.': ['andere', 'Met die tafel hiernaast?'] }],
    andere: ['blij', 'Daar zat ik eerst. Die wiebelde de andere kant op.', {
     'Schuif ze tegen elkaar.': 'samen', 'Dan is het de vloer.': 'vloer' }],
    poot: ['verbaasd', 'Ja! Eerst was poot één te kort. Nu is poot drie te kort. Ik denk dat ze het onderling regelen.', {
     'Een samenzwering.': 'samen', 'Haal alles er weer onder weg.': 'eindweg' }],
    vloer: ['blij', 'De ober zegt dat het een oude straat is. Hij loopt er zelf ook een beetje schuin van.', {
     'En dan morst hij niks?': 'eindober', 'Dat went, zeker.': ['eindober', 'Bij hem wel.'] }],
    broek: ['verdrietig', 'Tomaat. Mijn buurvrouw zegt dat het lijkt op een zonsondergang. Ze zit te ver weg om eerlijk te zijn.', {
     'Het is wel een mooie kleur.': 'eindbroek', 'Neem voortaan een droge koek.': ['eindbroek', "Daar krijg ik zo'n dorst van."] }],
    samen: ['blij', 'Twee tafels die elkaar in balans houden. Dat is eigenlijk precies mijn huwelijk.', {
     'Mooi gezegd.': 'eindhuwelijk',
      'Wie is de kassabon?': ['eindhuwelijk', 'Onze hond. Ligt er altijd net tussen. En zonder hem valt alles om.'] }],
    eindweg: ['blij', 'Durf jij? Goed. Op drie. Eén… twee… Nee. Laat maar. Zo ongelukkig ben ik nou ook weer niet.',
      { weerzien: 'Hij staat stil vandaag! Ik durf me niet te bewegen. Hoe gaat het met jou?' }],
    eindober: ['blij', 'Hij zegt: op een rechte vloer val ik om. Daar moest ik een slok lang over nadenken.',
      { weerzien: 'De ober was op vakantie. In een heel vlak land. Hij heeft zich de hele week vastgehouden.' }],
    eindbroek: ['blij', 'Volgende keer bestel ik iets dat bij mijn kleren past. Kippensoep.',
      { weerzien: 'Vandaag een groene broek, en erwtensoep. Je leert het vanzelf.' }],
    eindhuwelijk: ['blij', 'Vanavond vertel ik het hem. Al weet ik niet of hij graag een tafel is.',
      { weerzien: 'Ik heb het verteld, van die tafel. Hij zei: dan ben ik poot drie. Ik vond het zo lief.' }],
  }),

  gesprek('terras-mensen-kijken',
    { over: 'dagelijks', titel: 'Levens verzinnen voor voorbijgangers', leeftijd: ['volwassen', 'oud'],
      als: { plek: ['stad'], bij: 'terras', houding: ['zit'] } }, {
    begin: ['blij', 'Ik heb net een heel leven bedacht voor een mevrouw die hier langsliep. Ze weet van niks.', {
     'Wat doet ze?': 'doet', 'Bedenk er eens een voor mij.': 'mij', 'Is dat niet raar?': 'raar' }],
    doet: ['blij', 'Ze komt van een geheime afspraak. Met een stoffeerder. Het gaat om een sofa, en niemand mag het weten.', {
     'Haar man zeker niet.': 'man', 'Dat is wel heel precies.': 'precies' }],
    mij: ['neutraal', 'Goed. Draai je eens om. … Aha. Jij hebt vandaag iets doorgeslikt wat je had willen zeggen.', {
     'Dat klopt eng goed.': 'zeg', 'Alleen een broodje.': 'broodje' }],
    raar: ['neutraal', 'Een beetje. Maar thuis heb ik een televisie, en daar loopt nooit iemand die mij groet.', {
     'Dag!': ['beste', 'Dag! Kijk, dat bedoel ik. De vorige liep gewoon door.'], 'Wat was de beste tot nu toe?': 'beste' }],
    man: ['blij', 'Die zit thuis op de oude sofa, en die denkt: wat kijkt ze toch steeds naar mijn plek.', {
     'Ik leef met hem mee.': 'eindsofa', 'Ik kies de stoffeerder.': ['eindsofa', 'Dat durft bijna niemand te zeggen.'] }],
    precies: ['blij', 'Dat moet. "Een mevrouw loopt." Daar ga je niet voor zitten.', {
     'Wie is de volgende?': 'beste', 'Je zou een boek moeten schrijven.': 'boek' }],
    zeg: ['blij', 'Zeg het dan nu. Tegen mij. Ik ken er toch niemand van.', {
     '"Nee, dat wil ik niet."': 'eindnee',
      'Ik bewaar het liever.': ['eindnee', 'Ook goed. Maar niet te lang, hoor. Het gaat drukken, onder je ribben.'] }],
    broodje: ['blij', '"Alleen een broodje." En dan lachen er twee mensen, en in de verte speelt een accordeon. Zo gaat hoofdstuk één.', {
     'Kom ik nog terug?': 'boek', 'Wie is die andere?': 'beste' }],
    beste: ['blij', 'Een man met een lege vogelkooi. Hij fluit, en hij kijkt omhoog. Meer zeg ik niet.', {
     'Heb je hem gevraagd waarom?': 'eindkooi', 'Die vogel komt terug.': ['eindkooi', 'Dat hoop ik. Zeker weten doe ik het niet.'] }],
    boek: ['neutraal', 'Dat heb ik gedaan. Er staat alleen nooit een einde in. De mensen lopen steeds de hoek om.', {
     'Loop er een keer achteraan.': 'eindhoek', 'Dat is juist mooi.': ['eindhoek', 'Dat vind ik nou ook.'] }],
    eindsofa: ['blij', 'We zullen het nooit weten. Tenzij ze straks terugkomt met stofjes. O, let op haar handen!',
      { weerzien: 'Ze is terug geweest. Met een staaltje. Groen fluweel! Ik had gelijk!' }],
    eindnee: ['blij', 'Zo. En, voel je dat? Je schouders staan twee vingers lager.',
      { weerzien: 'Heb je het gezegd, waar het hoorde? Ik zie het al. Je loopt anders.' }],
    eindkooi: ['blij', 'Nooit gevraagd. Stel je voor dat hij zegt: ik breng hem naar de schroot. Dan is alles stuk.',
      { weerzien: 'De man was er weer. Er zat iets in de kooi! Een krop sla. Ik moet helemaal opnieuw beginnen.' }],
    eindhoek: ['blij', 'Vandaar. Nou, loop jij ook maar de hoek om. Langzaam graag, dan heb ik er een bladzijde aan.',
      { weerzien: 'Daar ben je weer! In hoofdstuk vier woon je op een boot. Ik hoop dat dat mag.' }],
  }),

  gesprek('terras-wachten-op-bestelling',
    { over: 'dagelijks', titel: 'De kunst van de ober wenken', leeftijd: ['volwassen', 'oud'],
      als: { plek: ['stad'], bij: 'terras', houding: ['zit'] } }, {
    begin: ['neutraal', 'Mag ik even oefenen? Ik wil de ober roepen, maar ik weet nooit hoe.', {
     'Steek je hand op.': 'hand', 'Kijk hem aan.': 'kijk', 'Ik zou gewoon roepen.': 'roep' }],
    hand: ['neutraal', 'Heb ik gedaan. Toen heb ik ook gewonnen bij een veiling, aan die tafel daarachter.', {
     'Wat won je?': 'veiling', 'Dan een vinger.': 'vinger' }],
    kijk: ['blij', 'Hij kijkt altijd precies weg. Ik denk dat ze dat leren. De eerste week alleen maar langs mensen kijken.', {
     'Dan kijk je ook weg.': 'weg', 'Oefen maar op mij.': 'komt' }],
    roep: ['verbaasd', 'Wat dan? "Ober"? "Hallo"? "Meneer"? Ik zei laatst "mama". Per ongeluk. Heel hard.', {
     'En kwam er iemand?': 'mama', 'Dat is me ook weleens gebeurd.': ['mama', 'Dan weet je hoe dat voelt. Iedereen keek op.'] }],
    veiling: ['blij', 'Een staande klok. Hij past niet in de kamer. Maar hij loopt, dat is meer dan ik van mijn koffie kan zeggen.', {
     'Die loopt ook, naar iemand anders.': 'eindklok', 'Heb je nu wel de tijd.': ['eindklok', 'Ja, en ik kan hem nog horen ook.'] }],
    vinger: ['blij', "Zo'n vinger? Dan lijkt het of ik de windrichting bepaal.", {
     'Noordwest.': 'weg', 'Doe maar of ik de ober ben.': 'komt' }],
    weg: ['blij', 'Slim. Dan word ik een geheim. Dan móét hij komen. Kijk, ik lees nu heel hard mijn kaart.', {
     'Goedemiddag. Zegt u het maar.': 'komt', 'Je houdt hem ondersteboven.': 'eindkaart' }],
    komt: ['verbaasd', 'Nu meteen? Wat moet ik zeggen? Ik ben vergeten wat ik wilde!', {
     'Koffie.': 'eindkoffie', 'Zeg: doe maar hetzelfde.': ['eindkoffie', 'Hetzelfde als wie? … Nou, goed. Verras me.'] }],
    mama: ['blij', 'Vier moeders. En een ober, want die dacht dat er iets was. Ik kreeg meteen koffie.', {
     'Dus het werkt.': 'eindmama', 'En een aai over je hoofd.': ['eindmama', 'Die kreeg ik er gratis bij.'] }],
    eindklok: ['blij', 'Zo heb ik het nog niet bekeken. Hij slaat elk uur. Dan weet ik hoe lang ik hier al zit.',
      { weerzien: 'De klok staat nu in de tuin. De merels zijn sindsdien heel stipt.' }],
    eindkaart: ['blij', 'O. Vandaar. Ik dacht al, wat zijn dit voor buitenlandse gerechten?',
      { weerzien: 'Ik heb een kaart bij me, zie je? Van thuis. Ik oefen nu overal.' }],
    eindkoffie: ['blij', 'Koffie, alstublieft! Ha! Ik heb het gezegd! Ik ben zo trots dat ik er bijna geen zin meer in heb.',
      { weerzien: 'Kijk: vol kopje. En hij kwam vanzelf. Hij zei: "Hetzelfde?" Ik heb een hetzelfde!' }],
    eindmama: ['blij', 'Precies wat ik nodig had. Ik durf het alleen geen tweede keer.',
      { weerzien: 'Er riep net iemand anders "mama". Ik heb hem koffie gegeven. Je geeft het door.' }],
  }),

  gesprek('terras-zon-schuift',
    { over: 'weer', titel: 'Meeschuiven met de zon', leeftijd: ['volwassen', 'oud'],
      als: { plek: ['stad'], bij: 'terras', houding: ['zit'], weer: ['zon'] } }, {
    begin: ['blij/kijken', 'Zo, daar gaat hij weer. Over tien tellen zit ik in de schaduw van dat dak.', {
     'Schuif een stukje op.': 'schuif', 'Schaduw is ook lekker.': 'schaduw', 'Hoe vaak al?': 'vaak' }],
    schuif: ['blij', 'Doe ik al de hele middag. Ik ben begonnen bij de deur. Ik zit nu bijna bij de buren.', {
     'En de rekening?': 'rekening', 'Straks zit je in de gracht.': 'gracht' }],
    schaduw: ['verbaasd', 'Zeg dat niet in dit land! We hebben hier een halfjaar op gewacht.', {
     'Goed. Zon is alles.': 'halfjaar', 'Ik verbrand zo snel.': 'hoed' }],
    vaak: ['neutraal', 'Zeven keer. Mijn man is bij de derde blijven zitten. Ik zwaai af en toe naar hem.', {
     'Zit hij daar nog?': 'trui', 'Komt hij nog?': ['trui', 'Zodra de zon daar weer is.'] }],
    rekening: ['blij', 'Die komt van een andere zaak dan mijn koffie. Niemand weet nog van wie ik ben.', {
     'Een vrij mens.': 'eindvrij', 'Betaal gewoon allebei half.': ['eindvrij', 'Dan ben ik van allebei. Ook wat.'] }],
    gracht: ['blij', 'Dan drijf ik. Met mijn gezicht omhoog. Er zijn slechtere manieren om de middag door te komen.', {
     'Neem je kopje mee.': 'eindgracht', 'De eenden schuiven ook op.': ['eindgracht', 'Eenden zijn heel beleefd.'] }],
    halfjaar: ['blij', 'Let maar op. Straks zit iedereen met dichte ogen, dezelfde kant op. Net zonnebloemen, maar dan met jassen.', {
     'Ik doe even mee.': 'eindbloem', 'En als er een wolk komt?': 'wolk' }],
    hoed: ['blij', 'Dan moet je een hoed. De mijne heeft al drie zomers en een ezel overleefd.', {
     'Een ezel?': 'eindhoed', 'Hoe ziet hij er nu uit?': ['eindhoed', 'Een beetje aangevreten.'] }],
    trui: ['neutraal', 'Ja. Hij zegt: "De zon komt vanzelf weer langs." Morgen, ja. Om dezelfde tijd.', {
     'Hij heeft geduld.': 'eindman', 'Dan neemt hij nu een deken.': ['eindman', 'Vast. En mijn jas erbij.'] }],
    wolk: ['neutraal', 'Dan gaat er een zucht door de hele straat. Eén zucht, van honderd mensen. En dan weer: aaah.', {
     'Dat wil ik horen.': ['eindbloem', 'Dat kan bijna niet missen.'], 'Dat is bijna muziek.': 'eindbloem' }],
    eindvrij: ['blij', 'Als iemand het vraagt: ik was hier nooit. Ik was een zonnestraal.',
      { weerzien: 'Beide zaken groeten me nu bij mijn naam. Ik krijg twee koekjes.' }],
    eindgracht: ['blij', 'Ik zal zwaaien als ik langsdrijf. Hou de brug even vrij.',
      { weerzien: 'Ik ben droog gebleven. Net aan. Er zat nog één stoel tussen mij en het water.' }],
    eindbloem: ['blij', 'Kom erbij. Kin omhoog. Ogen dicht. Zo. Nu ben je een van ons.',
      { weerzien: 'Kin omhoog, ogen dicht. Je weet hoe het moet. Mooi, hè?' }],
    eindhoed: ['blij', 'Die ezel heeft er een hap uit genomen. Van achteren. Zo komt er wat frisse lucht bij.',
      { weerzien: 'De hoed is er nog. De ezel ook. Ze zien elkaar niet meer.' }],
    eindman: ['blij', "Drieëndertig jaar getrouwd. Hij zit, en ik schuif. En 's avonds zijn we allebei weer thuis.",
      { weerzien: 'Vandaag schoof hij mee! Eén keer. Hij was er bekaf van.' }],
  }),
];
