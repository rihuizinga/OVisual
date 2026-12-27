import { gesprek } from '@/lib/gesprek/schrijf';

/** Jij raapte iets op dat iemand liet vallen. Het einde zegt of je het teruggeeft. */
export default [
  gesprek('verloren-want',
    { over: 'dagelijks', titel: 'Er was er altijd één kwijt', leeftijd: ['volwassen', 'oud'], als: { gebeurt: 'verloren' } }, {
    begin: ['verbaasd', 'Hé, wat heb je daar?', 'Volgens mij is dat er een van mij. Ik laat overal iets vallen. Ik ben een soort boom.', {
     'Is dit van jou?': 'jou', 'Bewijs het maar.': 'bewijs', 'Hoe vaak gebeurt dat?': 'vaak' }],
    jou: ['blij', 'Ja! Die kan ik niet missen. Ik heb er thuis nog precies één van alles. Eén want, één sok, één oorbel.', {
     'Dan heb je nu een paar.': 'paar', 'Wat doe je met al die enen?': 'enen' }],
    bewijs: ['blij', 'Goed. Hij is een beetje versleten, hij is al vaker kwijt geweest, en hij kijkt blij nu hij me ziet.', {
     'Dat klopt precies.': 'terug', 'Hij kijkt anders heel gewoon.': 'gewoon' }],
    vaak: ['neutraal', 'Elke dag. Laatst mijn sleutels, daarvoor mijn paraplu. En één keer een taart, maar die viel wel op.', {
     'Een hele taart?': 'taart', 'Dan let ik op je.': 'paar' }],
    paar: ['blij', 'Een paar! Weet je hoe lang dat geleden is? Ik word er een beetje emotioneel van.', {
     'Hier, pak aan.': 'terug', 'Ik vind hem zelf ook mooi.': 'gewoon' }],
    enen: ['blij', 'Die liggen in een la. Ik noem het de wachtkamer. Af en toe gaat hij open, en dan kijken ze allemaal op.', {
     'Deze hoeft er niet in.': 'terug', 'Mag deze bij mij wachten?': 'hou' }],
    taart: ['verdrietig', 'Slagroom naar beneden. Er stond "HOERA" op. Op de stoep stond daarna "AREOH", dat vond ik ook feestelijk.', {
     'Hier is in elk geval dit.': 'terug', 'Mis je dit dan nog wel?': 'gewoon' }],
    gewoon: ['neutraal', 'O jee. Je gaat eraan hechten. Dat gevoel ken ik. Zo is de la ook begonnen.', {
     'Nee hoor, hier.': 'terug', 'Ik houd hem nog even.': 'hou' }],
    terug: ['blij', 'Dank je wel!', 'Ik stop hem diep weg. In de zak met het gat. Nee! Grapje. In de andere.',
      { weerzien: 'Kijk, ik heb hem nog! En ik ben nu iets anders kwijt. Vraag niet wat, dat weet ik ook niet.' }],
    hou: ['blij', 'Weet je? Hou maar. Dan ligt hij eens ergens met uitzicht. Maar wel af en toe tegen hem praten.',
      { weerzien: 'Hoe gaat het met hem? Zeg maar dat het in de la nog precies zo is als vroeger.' }],
  }),

  gesprek('verloren-lijstje',
    { over: 'grappig', titel: 'Een lijstje met rare dingen erop', leeftijd: ['jong', 'volwassen', 'oud'], als: { gebeurt: 'verloren' } }, {
    begin: ['neutraal', 'O, je hebt het gevonden!', 'Viel het uit mijn zak? Heb je erin gekeken? Zeg eerlijk.', {
     'Een klein beetje.': 'beetje', 'Nee, niks gezien.': 'niks', 'Wat is het dan?': 'wat' }],
    beetje: ['verbaasd', 'Dan weet je het nu dus. Van woensdag.',
      'Ik kan het uitleggen. Er is een heel goede reden voor die twaalf citroenen.', { 'Welke reden?': 'reden', 'Woensdag?': 'woensdag' }],
    niks: ['blij', 'Je knippert. Mensen die niks gezien hebben, knipperen niet. Dat heb ik van mijn oma.', {
     'Goed, ik zag citroenen.': 'reden', 'Ik heb iets in mijn oog.': 'oog' }],
    wat: ['blij', 'Iets voor een verrassing. Als mijn zus het ziet, is het mislukt. En zij ziet alles. Zij ziet door jassen heen.', {
     'Dan geef ik het snel terug.': 'terug', 'Wat voor verrassing?': 'woensdag' }],
    reden: ['blij', 'Mijn zus trouwt. En toen ze zeven was, zei ze: later wil ik een citroenboom die binnen staat, met een strik.', {
     'En dat ben jij nog niet vergeten.': 'zus', 'Kan dat, zelf maken?': 'boom' }],
    woensdag: ['neutraal',
      'Woensdag is de dag. Verder zeg ik niks. Je kunt me hooguit nog aan het praten krijgen door heel lang stil te zijn.', {
     '…': 'reden', 'Dan hoef ik het niet te weten.': 'terug' }],
    oog: ['blij', 'Links of rechts? … Je wees naar je neus.', 'Je bent echt niet goed in liegen. Dat vind ik een heel fijne eigenschap.', {
     'Hier, je geheim.': 'terug', 'Ik kan ook heel goed zwijgen.': 'zwijg' }],
    zus: ['blij', 'Zij wel, denk ik. Dat is het mooie. Dan komt ze binnen, en dan is ze heel even weer zeven.', {
     'Hier. Raak het niet weer kwijt.': 'terug', 'Mag ik het lijstje bewaren?': 'hou' }],
    boom: ['blij', 'Met touw, lijm en een kapstok. Hij stond gisteren al. Tot de kat er zin in kreeg.', {
     'Dan heb je dit hard nodig.': 'terug', 'Ik houd het in de gaten.': 'zwijg' }],
    zwijg: ['neutraal', 'Tegen niemand? Ook niet tegen een vrouw met een rode jas die heel onschuldig naar citroenen vraagt?', {
     'Mijn lippen zijn dicht.': 'terug', 'Dan kan ik het beter bewaren.': 'hou' }],
    terug: ['blij', 'Dank je! Je hebt een bruiloft gered.', 'Als je woensdag ergens gejuich hoort, dan was dat ook een beetje voor jou.',
      { weerzien: 'Ze huilde! En toen lachte ze. En toen viel er een citroen op de dominee. Het was perfect.' }],
    hou: ['blij', 'Slim. Bij jou zoekt ze nooit. Ik ken het toch uit mijn hoofd. Alleen dat ene van die geit moet ik nog even onthouden.',
      { weerzien: 'Heb jij mijn lijstje nog? Wat stond er onder de geit? Nee. Zeg maar niet. Het is al gebeurd.' }],
  }),
];
