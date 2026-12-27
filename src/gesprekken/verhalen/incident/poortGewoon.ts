import { gesprek } from '@/lib/gesprek/schrijf';

/** Iemand van de NS spreekt je aan omdat je zonder inchecken binnen bent. Past bij springen en bij meeglippen. */
export default [
  gesprek('poort-alarm', { over: 'werk', titel: 'Dat alarm gaat door merg en been', rol: 'service', als: { gebeurt: 'zwartrijden' } }, {
    begin: ['neutraal', 'Zo. Dat alarm was voor jou.', 'Ik hoor het vannacht nog in mijn slaap.', {
     'Kan het niet wat zachter?': 'zachter', 'Sorry, ik zag het poortje niet.': 'niet', 'Droom je van je werk?': 'droom' }],
    zachter: ['neutraal', 'Heb ik gevraagd. Toen zeiden ze: dan luistert er niemand meer. En kijk, daar ben jij.', {
     'Het werkt dus.': 'werkt', 'Ik kwam niet voor het alarm.': 'gewoon' }],
    niet: ['verbaasd', 'Je zag het niet. En toch kwam je er precies aan de goede kant weer uit. Knap gemikt.', {
     'Een soort zesde zintuig.': 'zintuig', 'Goed, ik zag het wel.': 'gewoon' }],
    droom: ['blij', 'Altijd dezelfde. Ik ben zelf het poortje, en iedereen wil erdoor.', {
     'Dat klinkt vermoeiend.': 'moe', 'Kwam ik er ook in voor?': 'voorspeld' }],
    werkt: ['blij', 'Bij jou wel. Er zijn er ook die gaan dansen. Die laat ik eerst uitdansen.', {
     'Mag dat nog?': 'dansen', 'Ik los het liever op.': 'gewoon' }],
    gewoon: ['neutraal', 'Dan doen we alsof je net binnenkomt. Welkom op het station. Waar kan ik je mee helpen?', {
     'Ik wil graag inchecken.': 'inchecken', 'Eén kaartje, alsjeblieft.': 'kaartje', 'Een boete, denk ik.': 'boete' }],
    zintuig: ['neutraal', 'Vraag dat zintuig dan eens waar je kaartje is.', {
     'Het zegt: er is geen kaartje.': 'gewoon', 'Het geeft geen antwoord.': 'smoes' }],
    moe: ['blij', 'Dat is het. En jij kunt me blij maken met één klein piepje.', {
     'Dat piepje krijg je.': 'inchecken', 'Ik heb geen pas bij me.': 'kaartje' }],
    voorspeld: ['verbaasd', 'Nu je het zegt. Er was iemand die zonder piep binnenkwam. Zelfde jas.', {
     'Dan was het dus voorbestemd.': 'smoes', 'Zeg die iemand dat het me spijt.': 'boete' }],
    dansen: ['blij', 'Ga je gang. … Goed. Dat was kort. Nu graag piepen of betalen.', {
     'Dan piep ik.': 'inchecken', 'Dan betaal ik.': 'boete' }],
    inchecken: ['blij', 'Dank je. Dat is een veel mooier geluidje. Daar kan ik op slapen.',
      { weerzien: 'Ik heb heel goed geslapen. Geen alarm, alleen maar nette piepjes. Een ervan was jij.' }],
    kaartje: ['blij', 'Komt goed. Zoek een automaat en neem de tijd. Ik geef mijn oren intussen even rust.',
      { weerzien: 'Hoor je dat? Niks. Daar heb jij aan meegewerkt.' }],
    boete: ['neutraal', 'Een boete in speelgeld. De som is klein, het gebaar is groot.',
      { weerzien: 'Ik heb over je gedroomd. Je betaalde in knopen. Het was eigenlijk best mooi.' }],
    smoes: ['blij', 'Dat schrijf ik op. En ik voorspel ook iets: de volgende keer check jij in.',
      { weerzien: 'Zeg het maar, kwam mijn voorspelling uit? Niet jokken, ik ken je zintuig.' }],
  }),

  gesprek('poort-netjes',
    { over: 'dagelijks', titel: 'Iets vervelends, heel aardig gevraagd', rol: 'service', als: { gebeurt: 'zwartrijden' } }, {
    begin: ['neutraal', 'Dag.', 'Ik kom je iets vervelends vragen, en ik doe het zo aardig mogelijk. Heb jij ingecheckt?', {
     'Nee.': 'nee', 'Volgens mij wel?': 'wel', 'Je doet het heel aardig.': 'lief' }],
    nee: ['blij', 'Zo. Dat is er in één keer uit. Meestal krijg ik eerst een tante die ziek is.', {
     'Mijn tante is kerngezond.': 'tante', 'Ik had het geld even niet.': 'geld' }],
    wel: ['neutraal', 'Dat denken er meer. Alleen denkt het poortje van niet, en dat kan goed onthouden.', {
     'Dan ging het vanzelf mis.': 'per', 'Oké. Ik wist het best.': 'nee' }],
    lief: ['blij', 'Dank je. Ik oefen thuis, op de kat. Maar je hebt nog geen antwoord gegeven.', {
     'Nee, ik heb niet ingecheckt.': 'nee', 'Wat zegt de kat?': 'kat' }],
    tante: ['blij', 'Fijn, doe haar de groeten. En wat gaan wij tweeën nu doen?', {
     'Ik ga alsnog inchecken.': 'inchecken', 'Schrijf maar een boete uit.': 'boete' }],
    geld: ['neutraal', 'Dat kan gebeuren. En dan is het niet leuk om hier zo aangesproken te worden.', {
     'Kunnen we iets regelen?': 'kaartje', 'Mag het voor één keer?': 'smoes' }],
    per: ['neutraal', 'Als het druk is, gaat dat zo. Je kunt het nu gewoon goedmaken.', {
     'Dat doe ik meteen.': 'inchecken', 'Dan koop ik een kaartje.': 'kaartje' }],
    kat: ['neutraal', 'Die kijkt dan weg. Zo weet ik dat ze ook niet heeft ingecheckt.', {
     'Ze heeft het van iemand geleerd.': 'smoes', 'Ik doe het beter dan de kat.': 'inchecken' }],
    inchecken: ['blij', 'Dank je. Voor je het weet is het een gewoonte, en dan komt niemand je meer iets vragen.',
      { weerzien: 'Ik hoef niks te vragen vandaag. Dag, fijne reis. Heerlijk is dat.' }],
    kaartje: ['blij', 'Zoek een automaat, dan kijken we wat er voor je klopt. Kom je er niet uit, dan kom je naar mij.',
      { weerzien: 'Lukte het, met dat kaartje? Je weet me te vinden als er iets is.' }],
    boete: ['neutraal', 'Eén boete in speelgeld. Ik heb er een vriendelijk handschrift voor.',
      { weerzien: 'Je bent me niet vergeten, zie ik. Kwam het door mijn handschrift?' }],
    smoes: ['blij', 'Voor één keer dan. Ik onthou gezichten, hoor. Dat van jou zit nu naast dat van de kat.',
      { weerzien: 'Ik heb thuis over je verteld. De kat keek weg.' }],
  }),
];
