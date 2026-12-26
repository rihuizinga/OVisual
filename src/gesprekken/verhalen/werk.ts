import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die vertellen over hun vak. */
export default [
  gesprek('bakker',
    { over: 'werk', titel: 'De bakker die vroeg naar bed moet', leeftijd: ['volwassen'], aard: ['uitbundig',
      'vriendelijk', 'nuchter'], als: { uur: [12, 21] } }, {
    begin: ['blij', 'Voor jou is het nu gewoon overdag. Voor mij is het bijna bedtijd. Ik ben bakker.', {
     'Hoe laat begin je dan?': 'laat', 'Ruik je nu ook naar brood?': 'ruik', 'Wat is je beste brood?': 'beste' }],
    laat: ['neutraal',
      'Kwart over twee. Dan kom ik soms jongelui tegen die net naar huis gaan. Zij wensen mij welterusten en ik hun goedemorgen.', {
     'En die willen dan zeker brood?': 'jongelui', 'Zie je je vrienden nog weleens?': 'vrienden' }],
    ruik: ['blij', 'Altijd. In de lift gaan mensen dichterbij staan. Op vakantie duurt het vijf dagen voor het eraf is, zegt mijn man.', {
     'Er zijn slechtere geuren.': 'beste', 'Wat vindt je man van die werktijden?': 'vrienden' }],
    beste: ['blij', 'Een donker rogge met karwij. Verkoopt voor geen meter. Vier per dag, altijd aan dezelfde vier mensen.', {
     'En toch blijf je het maken?': 'vier',
      'Ken je die vier?': ['vier', 'Alle vier. Op naam, op jas en op hoe ze hun kleingeld tellen.'] }],
    jongelui: ['blij', 'Ze kloppen op het raam! Eigenlijk mag het niet. Maar er mislukt altijd wel een bolletje. Dat is dan toevallig.', {
     'Elke nacht toevallig.': ['betaald', 'Elke nacht. Heel onhandig ben ik.'], 'Betalen ze?': 'betaald' }],
    betaald: ['blij',
      'Met verhalen. Ik weet van alle verkeringen in de buurt. En vorige winter hebben ze mijn stoep geveegd, met zijn elven.', {
     'Dan is het de prijs wel waard.': 'eindstoep',
      'Weten zij hoe jij heet?': ['eindstoep', 'Niemand vraagt dat. Ze hebben er zelf wat op bedacht.'] }],
    vrienden: ['verdrietig', 'Weinig. Een verjaardag begint om acht uur en dan lig ik al. Ze vroegen me op den duur niet meer.', {
     'Dat is wel verdrietig.': ['ontbijt', 'Ja. Je moet het ook niet te vaak hardop zeggen. … Wanneer zou het dan wel kunnen?'],
      'Dan nodig je hen uit op jouw tijd.': 'ontbijt' }],
    ontbijt: ['verbaasd', "Om drie uur 's middags dan? Een feestje met koffie en ik mag om zeven uur iedereen eruit gooien?", {
     'Klinkt perfect. Iedereen thuis op tijd.': 'eindfeest', 'Er zijn mensen die daarvan dromen.': 'eindfeest' }],
    vier: ['neutraal',
      'Er is er een bij, een mevrouw, die koopt hem voor haar broer in Zweden. Die krijgt hem per post. Dan is hij keihard.', {
     'Waarom doet ze dat?': 'zweden', 'Zo hard? Eet hij dat?': ['zweden', 'Dat dacht ik ook, die breekt zijn tanden.'] }],
    zweden: ['neutraal', 'Heb ik ook gevraagd. Hij eet hem niet. Hij doet het pak open en gaat erbij zitten, zei ze.', {
     'Dan bak je dus geheugen.': 'eindrogge', 'Nooit mee stoppen, met die rogge.': 'eindblijft' }],
    eindstoep: ['blij', 'Bakkie, noemen ze me. Ik ben tweeënvijftig en ik heet Bakkie. Best. Nou, welterusten, jij.',
      { weerzien: 'Een van die nachtvlinders komt bij mij in de leer! Hij is er nu om twee uur. Van de andere kant.' }],
    eindfeest: ['blij', 'Ik ga het doen. Zaterdag over twee weken. Dan bak ik iets met kardemom en dan zien we wel wie er durft.',
      { weerzien: 'Er waren er negentien! Om zeven uur zei ik: eruit. Ze klapten. Voor het eerst sinds jaren had ik een feest.' }],
    eindrogge: ['neutraal', 'Nee. Ik stop er nooit mee. En als er één dag maar drie verkocht worden, dan eet ik de vierde zelf.',
      { weerzien: 'De broer uit Zweden stond ineens in de winkel. Hij wees naar het rogge en kon even niks zeggen. Ik ook niet.' }],
    eindblijft: ['blij', 'Ik blijf. Ik schrijf er een briefje bij, voortaan. In mijn eigen handschrift. Voor bij het pak.',
      { weerzien: 'Er kwam een brief uit Zweden. Hij ruikt naar rogge, denk ik. Er stond in: het is weer dinsdag.' }],
  }),

  gesprek('glazenwasser',
    { over: 'werk', titel: 'Glazenwasser op grote hoogte', leeftijd: ['volwassen', 'jong'], aard: ['grappig', 'kortaf', 'nuchter'] }, {
    begin: ['neutraal/kijken', 'Zie je die ramen? Strepen. Van rechts naar links gedaan, door iemand die dacht aan zijn lunch.', {
     'Dat zie jij van hier?': 'zie', 'Ben je glazenwasser?': 'vak', 'Ik zie echt niks.': 'niks' }],
    niks: ['neutraal', 'Gelukkig maar. Sinds ik het zie, kan ik nergens meer normaal koffiedrinken.', {
     'Wat doe je dan?': 'vak', 'Dat lijkt me vermoeiend.': 'zie' }],
    zie: ['neutraal', 'Een timmerman kijkt naar deuren, een tandarts naar jou. Ik kijk naar ramen. Je kiest het niet.', {
     'Hoe hoog ga je?': 'hoog', 'Kijk je er ook doorheen?': 'binnen' }],
    vak: ['neutraal', "Hoogbouw. In zo'n bakje aan een kabel. Met Dennis, en Dennis neuriet.", {
     'Wat neuriet Dennis?': 'dennis', 'Hoe hoog is hoog?': 'hoog' }],
    hoog: ['neutraal',
      'Dertig verdiepingen. Boven de twintig is het gek genoeg rustiger. Dan is het geen vallen meer, dan is het uitzicht.', {
     'Ik krijg het al warm als ik het hoor.': 'eng', 'Wat zie je daar?': 'binnen' }],
    eng: ['neutraal', 'Mij krijg je dus niet op een keukentrap. Serieus. Boven op een kruk een lamp verwisselen: doet mijn vriendin.', {
     'Maar aan een kabel wel?': 'eindkruk', 'Dat meen je niet.': ['eindkruk', 'Serieus. Bij de derde tree ga ik zweten.'] }],
    binnen: ['blij', 'Je kijkt en je kijkt niet. Dat is de regel. Maar op elf zit een man die altijd een briefje voor het raam houdt.', {
     'Wat staat erop?': 'briefje',
      'Durf je terug te schrijven?': ['briefje', 'Met een vinger, in het schuim. In spiegelbeeld! Daar moest ik op oefenen.'] }],
    dennis: ['boos', 'Altijd de eerste regel van een liedje. Nooit de tweede! Acht jaar lang. Ik ken van niks de tweede regel.', {
     'Zing jij dan de tweede.': 'tweede', 'Heb je er ooit iets van gezegd?': 'tweede' }],
    briefje: ['blij', 'Eerst: MOOI WEER HÈ. Toen: HOE IS HET MET DENNIS. En vorige maand, heel groot: IK BEN OPA GEWORDEN.', {
     'Ach, wat leuk. Wat deden jullie?': 'opa',
      'En jij schreef terug?': ['opa', 'Een heel antwoord paste niet. Ik had nog één baan schuim over.'] }],
    opa: ['blij', 'Met schuim een hart op het raam. Van buiten. Dennis deed er een luier bij, dat had van mij niet gehoeven.', {
     'Dat is het beste raam van de flat.': 'eindhart', 'Ga er eens koffiedrinken.': 'eindkoffie' }],
    tweede: ['verbaasd', 'Ik heb het één keer gedaan. Hij keek me aan alsof ik in zijn boterham had gebeten.', {
     'Dan is het zijn liedje.': ['einddennis', 'Daar heb ik ook aan gedacht. Maar dan zou hij toch zeggen hoe het verdergaat?'],
      'Hij wist het zelf niet, denk ik.': 'eindzingt' }],
    eindkruk: ['blij', 'Aan die kabel is het geregeld, met een certificaat. Een keukentrap is maar een mening.',
      { weerzien: 'Ik ben op een keukentrap geweest. Twee treden. Mijn vriendin heeft het gefilmd.' }],
    eindhart: ['neutraal', 'Hij heeft het drie weken niet laten weghalen. Slecht voor mijn naam. Verder prima.',
      { weerzien: 'Op elf hangt nu een foto van de baby. Naar buiten gericht. Voor ons.' }],
    eindkoffie: ['neutraal', 'Aan de binnenkant? Raar idee. Dan zie ik zijn ramen van de verkeerde kant. Ja. Misschien moet dat maar eens.',
      { weerzien: 'Ik heb bij de man van elf koffie gehad. Zijn ramen zijn van binnen verschrikkelijk. Aardige vent.' }],
    einddennis: ['blij', 'Verdraaid. Dat is het. Hij kent hem niet. Acht jaar, en hij durft het gewoon niet te zeggen.',
      { weerzien: 'Ik heb Dennis een liedboek gegeven. Hij zingt nu hele coupletten. Ik mis de stilte.' }],
    eindzingt: ['blij', 'Dan zing ik morgen gewoon de tweede. Zachtjes. En ik kijk naar buiten, dan hoef ik zijn gezicht niet te zien.',
      { weerzien: 'Hij zong mee! Eén woord. Daarna keek hij naar de kabel alsof die het gedaan had.' }],
  }),

  gesprek('sollicitatie',
    { over: 'werk', titel: 'Onderweg naar een sollicitatie', leeftijd: ['volwassen',
      'jong'], aard: ['verlegen', 'grappig', 'nuchter'], als: { weekend: false, uur: [7, 17] } }, {
    begin: ['neutraal', 'Mag ik je wat vragen? Waar zie jij jezelf over vijf jaar?', {
     'Pardon?': 'pardon', 'Op een boot.': 'boot', 'Heb je een sollicitatie?': 'gesprek' }],
    pardon: ['blij', 'Precies wat ik ook altijd denk als ze dat vragen! Ik heb zo een sollicitatiegesprek.', {
     'Voor wat voor werk?': 'gesprek', 'Zeg dat dan: pardon?': 'eerlijk' }],
    boot: ['blij', 'Je hebt er niet eens over nagedacht. Ik krijg dan altijd kortsluiting en zeg: in een functie met uitdaging.', {
     'Zeg een boot.': 'eerlijk', 'Wat voor functie is het?': 'gesprek' }],
    gesprek: ['neutraal', 'Bij een archief. Dozen, papieren, stilte. Ik wil het zo graag dat ik er een beetje misselijk van ben.', {
     'Waarom wil je juist dat?': 'waarom', 'Hoeveel gesprekken heb je al gehad?': 'aantal' }],
    waarom: ['blij',
      'Ik vond ooit in een la een lijst van mijn overgrootvader. Alles wat hij bezat toen hij trouwde. Twee stoelen en een geit.', {
     'Vertel dát straks.': 'geit', 'Een geit!': ['geit', 'Een goede geit, zelfs. Dat stond erbij. Goede geit.'] }],
    aantal: ['verdrietig',
      'Dit is de zeventiende. Bij de laatste zeiden ze dat ik goed was, maar dat iemand anders beter paste. Alsof ik een schoen ben.', {
     'Dan was het hun maat niet.': 'schoen',
      'En toch ga je weer.': ['schoen', 'Ja. Vanmorgen stond ik mezelf in de spiegel uit te lachen, met die das.'] }],
    schoen: ['neutraal', 'Mijn partner zegt: je hoeft er maar één te krijgen. Dat klopt rekenkundig. Het voelt alleen niet zo.', {
     'Wat zou je op je best laten zien?': 'waarom', 'Wat ga je anders doen vandaag?': 'eerlijk' }],
    geit: ['blij',
      'Er stond ook bij hoe ze heette. Betje. Iemand heeft dat opgeschreven en iemand heeft het bewaard. Dat wil ik doen: bewaren.', {
     'Aangenomen, wat mij betreft.': 'eindbetje',
      'Nu nog precies zo zeggen.': ['eindbetje', 'Precies zo? Met Betje erin? … Ja. Waarom ook niet.'] }],
    eerlijk: ['verbaasd',
      'Gewoon zeggen wat er in me opkomt? Vorige keer zei ik dat mijn slechtste eigenschap punctualiteit was. En ik was te laat.', {
     'Dat is eigenlijk heel grappig.': ['eindlach', 'Hè? Dat dacht ik achteraf ook! In de lift. In mijn eentje.'],
      'Dan maar een beetje eerlijk.': 'eindeerlijk' }],
    eindbetje: ['blij', 'Oké. Betje dus. Als ze vragen waar ik mezelf zie over vijf jaar, zeg ik: tussen de dozen, met een geit.',
      { weerzien: 'Ik heb die baan! Ik werk nu in het archief. Boven mijn bureau hangt een tekening van een geit.' }],
    eindlach: ['blij', 'Zij lachten niet. Maar jij wel, dus het ligt aan de zaal. Fijn, nu is die knoop in mijn maag wat losser.',
      { weerzien: 'Het werd nummer achttien. Bij een andere plek. Ze lachten er wél, en ik begin maandag.' }],
    eindeerlijk: ['neutraal',
      'Een beetje. Hoeveel is dat? … Dat ik vorige keer huilde, op de wc? Dat laat ik weg. Dat vertel ik alleen aan jou.',
      { weerzien: 'Ik heb het toch verteld, van die wc. En de mevrouw zei: ik ook, voor deze functie. Ik mag terugkomen.' }],
  }),

  gesprek('pianostemmer',
    { over: 'muziek', titel: 'De pianostemmer', leeftijd: ['volwassen', 'oud'], aard: ['dromerig', 'nuchter', 'verlegen'] }, {
    begin: ['neutraal/luisteren', 'Hoor je dat? Dat gezoem, daar ergens boven ons. Dat is bijna een bes. Bíjna.', {
     'Heb je een absoluut gehoor?': 'gehoor', 'Ik hoor alleen gezoem.': 'gezoem', 'Stoort je dat?': 'stoort' }],
    gezoem: ['neutraal', 'Dat is ook gezonder. Ik ben pianostemmer. Bij mij staat het nooit uit.', {
     'Ook niet als je slaapt?': 'stoort', 'Wat maak je mee bij mensen thuis?': 'thuis' }],
    gehoor: ['neutraal',
      'Nee, dat is een misverstand. Je begint met een stemvork. De rest is luisteren of twee snaren met elkaar ruzie maken.', {
     'En hoe hoor je die ruzie?': 'zweving', 'Kom je bij veel mensen thuis?': 'thuis' }],
    stoort: ['neutraal',
      'Het stoort zoals een schilderij dat scheef hangt. Je gaat er niet dood aan, maar je luistert niet meer naar de gastheer.', {
     'Stem je weleens stiekem iets bij?': ['stiekem', 'Wie zegt dat? … Goed. Eén keer. Of vier.'],
      'Dan vast ook bij vrienden.': 'stiekem' }],
    zweving: ['blij', 'Het golft. Wauw-wauw-wauw. En je draait, heel weinig, en het wordt wauw… wauw… en dan ligt het water stil.', {
     'Dat wil ik een keer horen.': 'eindwater',
      'Mooi hoe je dat zegt.': ['eindwater', 'Er is geen woord voor dat klopt. Dus ik doe het maar voor.'] }],
    thuis: ['neutraal', 'Er liggen altijd dingen in een piano. Potloden, knikkers. Bij één meneer een trouwring. Al sinds 1988, bleek.', {
     'Wat zei hij?': 'ring', 'Hoe komt een ring in een piano?': ['ring', 'Door de spleet bij de toetsen. Daar kan van alles in.'] }],
    ring: ['neutraal', 'Hij deed hem af als hij speelde.',
      'Toen was hij weg, en hij heeft zijn vrouw nooit iets durven zeggen. Hij kocht dezelfde nog eens.', {
     'Heeft hij het toen opgebiecht?': 'biecht',
      'Zij wist het vast allang.': ['biecht', 'Dat dacht ik ook. Je zag het aan hoe ze de koekjes neerzette.'] }],
    biecht: ['blij', 'Ze kwam binnen met de koffie en ze zei: O, heb je hem eindelijk. Zij had hem er zien in vallen!', {
     'En al die jaren niks gezegd!': ['eindring', 'Vierendertig jaar. Bij elke verjaardag een blik op die hand.'],
      'Dat is of heel lief, of heel gemeen.': 'eindgemeen' }],
    stiekem: ['blij', "In een hotel in Zutphen, om zes uur 's ochtends. De g boven de middelste c. Ik kon het ontbijt anders niet aan.", {
     'Ben je betrapt?': 'zutphen',
      'Heb je zulk gereedschap altijd bij je?': ['zutphen',
        'In mijn binnenzak, naast mijn leesbril. Ik kan er niks aan doen. Ik was bijna klaar.'] }],
    zutphen: ['neutraal', 'Er stond een kok achter me, met een ei in zijn hand. Hij zei: Eindelijk. En hij ging weer weg.', {
     'Die leed dus ook in stilte.': 'eindkok2', 'Dan hoop ik op een extra ei.': ['eindkok', 'Je denkt als een kok.'] }],
    eindwater: ['blij', 'Zoek een piano, sla één toets aan en blijf luisteren tot hij helemaal weg is. Dat duurt langer dan je denkt.',
      { weerzien: 'En, heb je naar één toon geluisterd tot het eind? De meeste mensen halen de helft niet.' }],
    eindring: ['neutraal',
      'Ik heb het hun niet gevraagd. Ik heb gestemd, mijn koffie opgedronken, en ze speelden quatre-mains toen ik wegging.',
      { weerzien: 'Ik kwam weer bij die mensen van de ring. Hij draagt ze nu alle twee, aan één vinger.' }],
    eindkok: ['blij', 'Twee eieren. En hij knipoogde. Dat is de enige keer dat ik in mijn vak een knipoog heb gekregen.',
      { weerzien: 'Dat gezoem van laatst? Ik ben teruggegaan. Het is nu een echte bes. Vraag niet hoe.' }],
    eindgemeen: ['blij',
      'Lief, denk ik. Zij heeft al die jaren op dat gezicht van hem gewacht. En het was het wachten waard, ik was erbij.',
      { weerzien: 'Ik was er weer. Er lag een knikker in de piano. Zij keek naar hem. Hij keek naar mij. Ik keek naar de c.' }],
    eindkok2: ['neutraal',
      'Ik denk het. Hij heeft drie jaar lang elke ochtend een valse g gehoord, met een pan in zijn hand. Dat maakt een mens stil.',
      { weerzien: 'Ze hebben in dat hotel de piano verkocht. De kok heeft hem gekocht. Hij woont nu in zijn bijkeuken.' }],
  }),

  gesprek('gebarentolk',
    { over: 'werk', titel: 'Een tolk zonder stem', leeftijd: ['volwassen', 'jong'], aard: ['uitbundig', 'vriendelijk', 'nuchter'] }, {
    begin: ['blij', 'Sorry, ik zat met mijn handen te praten. Ik oefen een moeilijke zin. Ik ben tolk gebarentaal.', {
     'Welke zin?': 'zin', 'Is gebarentaal overal hetzelfde?': 'overal', 'Hoe zeg je hallo?': 'hallo' }],
    zin: ['neutraal',
      'Een grap. Bij een bruiloft morgen. De bruidegom maakt een woordgrap en ik moet zorgen dat zijn dove schoonvader ook lacht.', {
     'Hoe vertaal je een woordgrap?': 'grap',
      'En als hij niet grappig is?': ['grap', 'Dan ben ik er nog. Ik heb weleens een bruiloft gered, dat weet niemand.'] }],
    overal: ['neutraal', 'Nee, dat denkt iedereen! Elk land zijn eigen gebarentaal. En ook nog dialecten.',
      'In Groningen gingen sommige gebaren anders dan in het zuiden.', {
     'Dus je kunt ook met een accent gebaren?': 'accent', 'Hoe ben je erbij gekomen?': 'zus' }],
    hallo: ['blij/zwaaien', 'Gewoon zwaaien. Zie je, je kon het al. Nu je naam nog, met je handen, letter voor letter.', {
     'Dat duurt bij mij wel even.': ['naam', 'Het hoeft ook niet snel. Als je er maar bij kijkt. En later gaat het korter.'],
      'Heeft iedereen een eigen gebaar?': 'naam' }],
    naam: ['blij', 'Als je elkaar kent, krijg je een naamgebaar. Dat kies je niet zelf. Het mijne is: struikelt over tas.', {
     'Eén keer gestruikeld zeker?': 'struikel', 'Wat zou het mijne zijn?': 'eindnaam' }],
    struikel: ['blij',
      'Eén keer, in 2011, voor een volle zaal. En dat ben ik nu mijn leven lang. Er is geen loket waar je dat kunt wijzigen.', {
     'Kon erger.': 'eindnaam', 'Van wie kreeg je hem?': 'zus' }],
    accent: ['blij', 'Zeker. En mompelen kan ook! Mijn zus mompelt vreselijk, alles vanuit haar mouw.', {
     'Is je zus doof?': 'zus',
      'Zegt ze dat jij schreeuwt?': ['zus', 'Ze zegt dat ik articuleer als een nieuwslezer. Zij is doof, dus ze let erop.'] }],
    zus: ['neutraal', 'Mijn zusje is doof. Als kind vertaalde ik de televisie voor haar. Ook de reclames. En ik verzon er weleens wat bij.',
      { 'Wat verzon je dan?': 'verzon', 'Was dat niet zwaar, als kind?': 'zwaar' }],
    verzon: ['blij', 'Dat de weerman had gezegd dat zij de afwas moest doen. Heeft ze een heel jaar geloofd.', {
     'En hoe kwam ze erachter?': 'eindweer', 'Vreselijk. Briljant.': ['eindweer', 'Dank je. Ik was negen. Het was mijn beste werk.'] }],
    zwaar: ['neutraal', 'Bij de dokter wel. Dan moet je iets zeggen wat je zelf nog niet snapt.',
      'Daarom ben ik dit gaan doen: dat er iemand bij is die geen kind is.', {
     'Dat is een goede reden.': 'eindreden', 'Wat vindt je zus daarvan?': ['eindzus', 'Eerst zei ze: weer jij.'] }],
    grap: ['neutraal',
      'Je maakt een andere, op dezelfde plek. De een lacht om het woord en de ander om de handen, en als het lukt lachen ze tegelijk.', {
     'Tegelijk is het mooiste.': ['eindgrap', 'Ja. Als ik dat hoor en zie, tegelijk, dan is mijn dag goed.'],
      'En weet de bruidegom dat?': 'eindbruid' }],
    eindnaam: ['blij', 'Voor jou? Even kijken. Vraagt door. Ja, twee vingers en dan zo. Je bent gedoopt.',
      { weerzien: 'Hé, Vraagt Door! Kijk, ik weet je gebaar nog.' }],
    eindweer: ['blij', 'De weerman ging met pensioen. Zij pakte de theedoek en gaf hem aan mij. Zonder één woord, uiteraard.',
      { weerzien: 'Mijn zus wil jou leren kennen. Ik heb verteld dat je haar gelijk geeft over de afwas. Is dat goed?' }],
    eindzus: ['blij', 'Zij zegt: eindelijk krijg je betaald voor je bemoeizucht. Met een heel lief gebaar erachteraan.',
      { weerzien: 'Mijn zus zegt dat ik te hard gebaar als ik over jou vertel. Dat is een compliment, denk ik.' }],
    eindgrap: ['blij', 'Nee, die denkt dat hij heel geestig is. Dat laten we zo. Duim je morgen voor me?',
      { weerzien: 'Ze lachten tegelijk! De hele tafel. En de schoonvader gebaarde: jij was leuker dan hij.' }],
    eindbruid: ['blij', 'Nee. En de bruid wel, geloof ik. Zij keek naar mijn handen en stak haar duim op, onder de tafel.',
      { weerzien: 'De bruid is langsgekomen. Zij leert gebaren. Haar eerste zin was: de schoonvader is leuker dan hij denkt.' }],
    eindreden: ['neutraal', 'Dank je. Ik zeg het meestal niet. Meestal zeg ik: ik hou van talen. Dat is ook waar, maar korter.',
      { weerzien:
        'Ik was laatst bij een oudergesprek, voor een meisje. Zij kon zitten kleuren terwijl ik het deed. Toen dacht ik: daarom.' }],
  }),
];
