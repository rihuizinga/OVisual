import { gesprek } from '@/lib/gesprek/schrijf';

/** Mensen die vertellen over hun vak. */
export default [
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
     'Je bent toch niet gegaan?': 'pak', 'En de bruiloft?': ['pak', 'Die ging gewoon door. Met één getuige minder.'] }],
    pak: ['blij', "Lieslaarzen eroverheen. Om vier uur was ik terug, voor de taart. Op alle foto's zie je bij mij een streep, tot hier.", {
     'Dat is een eremedaille.': 'eindstreep', 'Wat zei je broer?': 'eindstreep' }],
    kleindochter: ['blij', 'Ze zei: dus jij hebt je hele leven dingen onder water geduwd. Ja, zei ik. Zo kun je het ook zien.', {
     'Wil zij ook tunnels gaan bouwen?': 'eindklein', 'Slim kind.': ['eindklein', 'Te slim. Ze keek erbij alsof ík zeven was.'] }],
    eindtrommel: ['neutraal', 'Doe het deksel er goed op. Anders krijg je een kelder, en dat is een ander vak.',
      { weerzien: 'Heb je het geprobeerd met die trommel? Ik zie aan je gezicht van niet. Jammer.' }],
    eindstreep: ['neutraal',
      "Niks. Hij wees naar mijn stropdas, die was droog gebleven. Goed, ik ga weer kijken. Jij ook eens doen, naar zo'n wand.",
      { weerzien: 'Ik heb die trouwfoto opgezocht. De streep zat hoger dan ik dacht.' }],
    eindklein: ['blij',
      'Ze wil bruggen bouwen. Bruggen! Ik heb er een nacht van wakker gelegen en toen heb ik een rekenliniaal voor haar gekocht.',
      { weerzien: 'Mijn kleindochter bouwde een brug van spaghetti. Hij hield negen kilo. Ik geef het toe: mooi ding.' }],
  }),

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
     'Dan bak je dus geheugen.': 'eindrogge',
      'Nooit mee stoppen, met die rogge.': ['eindrogge',
        'Mijn vrouw heeft het weleens uitgerekend. We verliezen er per week acht euro op.'] }],
    eindstoep: ['blij', 'Bakkie, noemen ze me. Ik ben tweeënvijftig en ik heet Bakkie. Best. Nou, welterusten, jij.',
      { weerzien: 'Een van die nachtvlinders komt bij mij in de leer! Hij is er nu om twee uur. Van de andere kant.' }],
    eindfeest: ['blij', 'Ik ga het doen. Zaterdag over twee weken. Dan bak ik iets met kardemom en dan zien we wel wie er durft.',
      { weerzien: 'Er waren er negentien! Om zeven uur zei ik: eruit. Ze klapten. Voor het eerst sinds jaren had ik een feest.' }],
    eindrogge: ['neutraal', 'Nee. Ik stop er nooit mee. En als er één dag maar drie verkocht worden, dan eet ik de vierde zelf.',
      { weerzien: 'De broer uit Zweden stond ineens in de winkel. Hij wees naar het rogge en kon even niks zeggen. Ik ook niet.' }],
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
      'Hij wist het zelf niet, denk ik.': 'einddennis' }],
    eindkruk: ['blij', 'Aan die kabel is het geregeld, met een certificaat. Een keukentrap is maar een mening.',
      { weerzien: 'Ik ben op een keukentrap geweest. Twee treden. Mijn vriendin heeft het gefilmd.' }],
    eindhart: ['neutraal', 'Hij heeft het drie weken niet laten weghalen. Slecht voor mijn naam. Verder prima.',
      { weerzien: 'Op elf hangt nu een foto van de baby. Naar buiten gericht. Voor ons.' }],
    eindkoffie: ['neutraal', 'Aan de binnenkant? Raar idee. Dan zie ik zijn ramen van de verkeerde kant. Ja. Misschien moet dat maar eens.',
      { weerzien: 'Ik heb bij de man van elf koffie gehad. Zijn ramen zijn van binnen verschrikkelijk. Aardige vent.' }],
    einddennis: ['blij', 'Verdraaid. Dat is het. Hij kent hem niet. Acht jaar, en hij durft het gewoon niet te zeggen.',
      { weerzien: 'Ik heb Dennis een liedboek gegeven. Hij zingt nu hele coupletten. Ik mis de stilte.' }],
  }),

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
     'Zo wil ik ook zijn.': ['eindhand', 'Begin met goedemorgen. Dan ben je al een heel eind.'], 'Wat was dat voor man?': 'eindhand' }],
    mannetje: ['blij', 'Hij staat op mijn vensterbank. Tussen de geraniums. Ik zeg elke morgen: jij komt er wel overheen.', {
     'En? Gaat het al beter met hem?': 'eindpop',
      'Zoek een vrouwtje voor hem.': ['eindpop', 'Waar haal je die, los? Bij de bakker keken ze me vreemd aan.'] }],
    karel: ['neutraal', 'Ik heb gebeden dat ze is gegaan. Mijn dochter zegt: mam, het was misschien wel de loodgieter.',
      'Maar je schrijft een loodgieter niet lieve.', {
     'Dat hangt van de loodgieter af.': ['eindkarel', 'Nou! Bij ons heet hij: waar blijft die man.'],
      'Ze is gegaan. Ik weet het zeker.': 'eindkarel' }],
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
      'Dan maar een beetje eerlijk.': 'eindlach' }],
    eindbetje: ['blij', 'Oké. Betje dus. Als ze vragen waar ik mezelf zie over vijf jaar, zeg ik: tussen de dozen, met een geit.',
      { weerzien: 'Ik heb die baan! Ik werk nu in het archief. Boven mijn bureau hangt een tekening van een geit.' }],
    eindlach: ['blij', 'Zij lachten niet. Maar jij wel, dus het ligt aan de zaal. Fijn, nu is die knoop in mijn maag wat losser.',
      { weerzien: 'Het werd nummer achttien. Bij een andere plek. Ze lachten er wél, en ik begin maandag.' }],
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
      'Dat is of heel lief, of heel gemeen.': 'eindring' }],
    stiekem: ['blij', "In een hotel in Zutphen, om zes uur 's ochtends. De g boven de middelste c. Ik kon het ontbijt anders niet aan.", {
     'Ben je betrapt?': 'zutphen',
      'Heb je zulk gereedschap altijd bij je?': ['zutphen',
        'In mijn binnenzak, naast mijn leesbril. Ik kan er niks aan doen. Ik was bijna klaar.'] }],
    zutphen: ['neutraal', 'Er stond een kok achter me, met een ei in zijn hand. Hij zei: Eindelijk. En hij ging weer weg.', {
     'Die leed dus ook in stilte.': 'eindkok', 'Dan hoop ik op een extra ei.': ['eindkok', 'Je denkt als een kok.'] }],
    eindwater: ['blij', 'Zoek een piano, sla één toets aan en blijf luisteren tot hij helemaal weg is. Dat duurt langer dan je denkt.',
      { weerzien: 'En, heb je naar één toon geluisterd tot het eind? De meeste mensen halen de helft niet.' }],
    eindring: ['neutraal',
      'Ik heb het hun niet gevraagd. Ik heb gestemd, mijn koffie opgedronken, en ze speelden quatre-mains toen ik wegging.',
      { weerzien: 'Ik kwam weer bij die mensen van de ring. Hij draagt ze nu alle twee, aan één vinger.' }],
    eindkok: ['blij', 'Twee eieren. En hij knipoogde. Dat is de enige keer dat ik in mijn vak een knipoog heb gekregen.',
      { weerzien: 'Dat gezoem van laatst? Ik ben teruggegaan. Het is nu een echte bes. Vraag niet hoe.' }],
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
     'Dat is een goede reden.': 'eindzus', 'Wat vindt je zus daarvan?': ['eindzus', 'Eerst zei ze: weer jij.'] }],
    grap: ['neutraal',
      'Je maakt een andere, op dezelfde plek. De een lacht om het woord en de ander om de handen, en als het lukt lachen ze tegelijk.', {
     'Tegelijk is het mooiste.': ['eindgrap', 'Ja. Als ik dat hoor en zie, tegelijk, dan is mijn dag goed.'],
      'En weet de bruidegom dat?': 'eindgrap' }],
    eindnaam: ['blij', 'Voor jou? Even kijken. Vraagt door. Ja, twee vingers en dan zo. Je bent gedoopt.',
      { weerzien: 'Hé, Vraagt Door! Kijk, ik weet je gebaar nog.' }],
    eindweer: ['blij', 'De weerman ging met pensioen. Zij pakte de theedoek en gaf hem aan mij. Zonder één woord, uiteraard.',
      { weerzien: 'Mijn zus wil jou leren kennen. Ik heb verteld dat je haar gelijk geeft over de afwas. Is dat goed?' }],
    eindzus: ['blij', 'Zij zegt: eindelijk krijg je betaald voor je bemoeizucht. Met een heel lief gebaar erachteraan.',
      { weerzien: 'Mijn zus zegt dat ik te hard gebaar als ik over jou vertel. Dat is een compliment, denk ik.' }],
    eindgrap: ['blij', 'Nee, die denkt dat hij heel geestig is. Dat laten we zo. Duim je morgen voor me?',
      { weerzien: 'Ze lachten tegelijk! De hele tafel. En de schoonvader gebaarde: jij was leuker dan hij.' }],
  }),
];
