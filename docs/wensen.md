# Wensen voor de reisapp

## Wensen per feature
Beloof in de app niets wat de databron niet levert; toon schattingen als "ongeveer".

**Reisadvies**: houdt rekening met via-halte, gekozen vervoermiddelen, "zonder
trappen" en "extra overstaptijd" uit `Zoekvraag`. Kan de bron een optie niet
toepassen, meld dat dan bij het advies.

**Livekaart**: alleen de treinen uit de eigen reis (besluit gebruiker: andere
voertuigen zijn niet relevant). Geldt voor alle schermen, ook 3D.

**Aansluitingen** (in reisdetails, zelfde positiedata als de livekaart)
- Waar is het aansluitende voertuig: onderweg, bijna op het station, op het
  station of vertrokken. Met spoor en tijd van de laatste update.
- Hoeveel overstaptijd er nu over is, en of de aansluiting krap wordt.
- "Op het station" alleen tonen als de bron dat meldt of de positie recent is.

**Instaphulp**
- Ligging van sporen en perrons, en waar de trein ongeveer stopt.
- Ligging van tram-, bus- en metrohaltes bij het station, met per perron de lijn
  en richting, en de looproute ernaartoe.
- Reiziger tikt het eigen rijtuig aan; de app geeft de kortste looproute.
- Trappen, roltrappen en liften, met "omhoog" of "omlaag" als de verdieping bekend is.
- Voorkeur "zonder trappen".
- Toiletten in de trein, per rijtuig.

**Kaart (gedeeld)**: kijkrichting als kegel in `src/lib/kompas/` en
`src/components/kaart/`. Breder bij onzekerheid, weg zonder betrouwbare meting.
Locatie en richting blijven op het apparaat.
