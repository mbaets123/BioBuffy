-- Inhoudelijke correcties Biologie met Buffy. Akkoord van Mike op 22 december 2026; vier rijken, zoals in de les van 3.1.
-- UITGEVOERD op de echte database op 22 december 2026. Back-up van de oude lesstof: Downloads/2026-12-21-buffy-lesstof-backup.json.
-- Alleen de categorieen "fout" en "misleidend" uit bevindingen.md.
-- Elke UPDATE eist id EN de huidige tekst. Is de rij intussen gewijzigd, dan raakt hij 0 rijen en overschrijft hij niets.
-- Wil je een correctie niet? Zet er -- voor of haal het blok weg; de blokken zijn onafhankelijk,
-- behalve het blok over de vier rijken (vraag 145, 146, 147, 152, 155): neem die samen of laat ze samen weg.
-- Eerst proefdraaien? Zet onderaan COMMIT op ROLLBACK.

BEGIN;

-- [1] FOUT | questions 15 | paragraaf 1-2
-- Waarom: Tarwe is eenzaadlobbig. De voorraad zit in het meellichaam (ongeveer 83% van de korrel), niet in de zaadlob. De les legt zaadlobben uit met de bruine boon.
-- Oud question: Tarwebrood is gemaakt van tarwezaden. Uit welk deel van het tarwezaad komen de meeste voedingsstoffen in het brood?
-- Oud explanation: De zaadlobben bevatten het meeste reservevoedsel (zetmeel en eiwitten) en vormen het grootste deel van het tarwezaad.
UPDATE questions
SET question = 'Bruinebonensoep is gemaakt van bruine bonen. Een bruine boon is een zaad. Uit welk deel van de boon komen de meeste voedingsstoffen in de soep?',
    explanation = 'De twee zaadlobben zitten vol reservevoedsel (zetmeel en eiwitten) en vormen het grootste deel van de bruine boon.'
WHERE id = 15
  AND question = 'Tarwebrood is gemaakt van tarwezaden. Uit welk deel van het tarwezaad komen de meeste voedingsstoffen in het brood?'
  AND explanation = 'De zaadlobben bevatten het meeste reservevoedsel (zetmeel en eiwitten) en vormen het grootste deel van het tarwezaad.';

-- [2] FOUT | questions 35 | paragraaf 1-4
-- Waarom: Zelfde fout als vraag 15: tarwemeel komt uit het meellichaam.
-- Oud answer: Tarwebodem: zaad (zaadlobben van tarwekorrel); rode ui: blad (bol bestaat uit bladschubben); olijven: vrucht; sperziebonen: vrucht met zaad; tomaten: vrucht.
UPDATE questions
SET answer = 'Tarwebodem: zaad (de tarwekorrel); rode ui: blad (bol bestaat uit bladschubben); olijven: vrucht; sperziebonen: vrucht met zaad; tomaten: vrucht.'
WHERE id = 35
  AND answer = 'Tarwebodem: zaad (zaadlobben van tarwekorrel); rode ui: blad (bol bestaat uit bladschubben); olijven: vrucht; sperziebonen: vrucht met zaad; tomaten: vrucht.';

-- [3] FOUT | questions 51 | paragraaf 1-5
-- Waarom: Omgekeerd: een snavel groeit door. Bij te weinig slijtage wordt een haaksnavel langer en krommer, niet rechter. De vraag noemt ook geen roofvogel, het antwoord wel.
-- Oud question: Een dierenarts wil weten of een vogel in het wild heeft geleefd of in gevangenschap. Ze kijkt naar snavelkleur en slijtage. Welke kenmerken verwacht je bij elk?
-- Oud answer: Een vrij levende roofvogel heeft een gebogen, sterk gesleten snavel door het verscheuren van prooi. Een vogel in gevangenschap met zachte stukjes heeft een minder gesleten, rechter snavel en mogelijk een blekere kleur.
-- Oud explanation: Aanpassingen die door gebruik worden gevormd geven informatie over de leefomstandigheden van het dier.
UPDATE questions
SET question = 'Een dierenarts wil weten of een roofvogel in het wild heeft geleefd of in gevangenschap. Ze kijkt naar de slijtage van de snavel. Wat verwacht je bij een wilde roofvogel en wat bij een roofvogel in gevangenschap? Leg uit.',
    answer = 'Een wilde roofvogel scheurt prooien in stukken, waardoor zijn snavel slijt en een goede lengte houdt. Een roofvogel in gevangenschap die zacht voer in kleine stukjes krijgt, gebruikt zijn snavel minder. De snavel slijt dan minder en kan te lang en te krom doorgroeien.',
    explanation = 'Een snavel groeit steeds door, net als je nagels. Door gebruik slijt hij af. De slijtage vertelt dus iets over hoe de vogel leeft.'
WHERE id = 51
  AND question = 'Een dierenarts wil weten of een vogel in het wild heeft geleefd of in gevangenschap. Ze kijkt naar snavelkleur en slijtage. Welke kenmerken verwacht je bij elk?'
  AND answer = 'Een vrij levende roofvogel heeft een gebogen, sterk gesleten snavel door het verscheuren van prooi. Een vogel in gevangenschap met zachte stukjes heeft een minder gesleten, rechter snavel en mogelijk een blekere kleur.'
  AND explanation = 'Aanpassingen die door gebruik worden gevormd geven informatie over de leefomstandigheden van het dier.';

-- [4] FOUT | questions 55 | paragraaf 1-6
-- Waarom: Twee goede antwoorden: bij ademhaling (verbranding) worden glucose én zuurstof verbruikt. De eigen uitleg zegt dat ook.
-- Oud options: ["Koolstofdioxide", "Glucose", "Zuurstof", "Water"]
UPDATE questions
SET options = '["Koolstofdioxide", "Glucose", "Stikstof", "Water"]'::jsonb
WHERE id = 55
  AND options = '["Koolstofdioxide", "Glucose", "Zuurstof", "Water"]'::jsonb;

-- [5] FOUT | questions 92 | paragraaf 2-2
-- Waarom: Verzonnen verklaring. Afgesneden selderij heeft geen wortel meer; de kleur zie je omdat het gekleurde water in de vaten zit.
-- Oud question: Als je selderij in gekleurd water zet, worden de stengels gekleurd. Leg uit via welk orgaanstelsel het gekleurde water omhoog gaat en waarom je het kleur pas in de stengel ziet.
-- Oud answer: Het gekleurde water gaat via de houtvaten (vaatstelsel) omhoog van wortel naar stengel en blad. In de wortel gaat het transport te snel om kleur zichtbaar te maken; in de stengel concentreert het kleurstof in de vaatbundels en wordt zichtbaar.
-- Oud explanation: De houtvaten vormen een doorlopend systeem van wortel naar blad; kleuring van water maakt dit transportsysteem zichtbaar.
UPDATE questions
SET question = 'Als je een afgesneden stengel bleekselderij in gekleurd water zet, zie je na een tijdje gekleurde streepjes in de stengel en gekleurde bladeren. Leg uit via welk stelsel het gekleurde water omhoog gaat en waarom je streepjes ziet.',
    answer = 'Het gekleurde water gaat omhoog door de vaten (het vatenstelsel), van de stengel naar de bladeren. Je ziet streepjes omdat het water alleen door de vaten stroomt. De vaten liggen in groepjes bij elkaar: de vaatbundels.',
    explanation = 'Vaten zijn lange, dunne buisjes die water vervoeren. De kleurstof reist met het water mee en maakt de vaatbundels zichtbaar.'
WHERE id = 92
  AND question = 'Als je selderij in gekleurd water zet, worden de stengels gekleurd. Leg uit via welk orgaanstelsel het gekleurde water omhoog gaat en waarom je het kleur pas in de stengel ziet.'
  AND answer = 'Het gekleurde water gaat via de houtvaten (vaatstelsel) omhoog van wortel naar stengel en blad. In de wortel gaat het transport te snel om kleur zichtbaar te maken; in de stengel concentreert het kleurstof in de vaatbundels en wordt zichtbaar.'
  AND explanation = 'De houtvaten vormen een doorlopend systeem van wortel naar blad; kleuring van water maakt dit transportsysteem zichtbaar.';

-- [6] FOUT | questions 145 | paragraaf 3-1
-- Waarom: De les van 3-1 en begrip 107 leren vier rijken (dieren, planten, schimmels, bacteriën). Wie goed heeft geleerd kiest 4 en krijgt fout. Vijf rijken is op zich een bestaande indeling; het gaat om de botsing met je eigen les.
-- Oud question: Hoeveel rijken worden er in de biologie onderscheiden?
-- Oud answer: 5
-- Oud explanation: In de moderne biologie worden vijf rijken onderscheiden: bacteriën, protisten, schimmels, planten en dieren. Elk rijk heeft unieke celkenmerken.
UPDATE questions
SET question = 'In hoeveel rijken worden organismen in deze les ingedeeld?',
    answer = '4',
    explanation = 'Organismen worden ingedeeld in vier rijken: dieren, planten, schimmels en bacteriën. Elk rijk heeft eigen celkenmerken.'
WHERE id = 145
  AND question = 'Hoeveel rijken worden er in de biologie onderscheiden?'
  AND answer = '5'
  AND explanation = 'In de moderne biologie worden vijf rijken onderscheiden: bacteriën, protisten, schimmels, planten en dieren. Elk rijk heeft unieke celkenmerken.';

-- [7] FOUT | questions 146 | paragraaf 3-1
-- Waarom: Idem: protisten komen nergens in de les voor.
-- Oud question: Noem de vijf rijken en geef bij elk rijk een voorbeeld van een organisme.
-- Oud answer: De vijf rijken zijn: 1) Bacteriën (bijv. E. coli), 2) Protisten (bijv. amoebe), 3) Schimmels (bijv. champignon), 4) Planten (bijv. eik), 5) Dieren (bijv. mens).
-- Oud explanation: De vijf rijken worden onderscheiden op basis van celkenmerken: aanwezigheid van celkern, celwand en het vermogen tot fotosynthese.
UPDATE questions
SET question = 'Noem de vier rijken en geef bij elk rijk een voorbeeld van een organisme.',
    answer = 'De vier rijken zijn: 1) Bacteriën (bijv. de tuberculosebacterie), 2) Schimmels (bijv. champignon), 3) Planten (bijv. eik), 4) Dieren (bijv. mens).',
    explanation = 'De vier rijken worden onderscheiden op basis van celkenmerken: is er een celkern, een celwand en zijn er bladgroenkorrels?'
WHERE id = 146
  AND question = 'Noem de vijf rijken en geef bij elk rijk een voorbeeld van een organisme.'
  AND answer = 'De vijf rijken zijn: 1) Bacteriën (bijv. E. coli), 2) Protisten (bijv. amoebe), 3) Schimmels (bijv. champignon), 4) Planten (bijv. eik), 5) Dieren (bijv. mens).'
  AND explanation = 'De vijf rijken worden onderscheiden op basis van celkenmerken: aanwezigheid van celkern, celwand en het vermogen tot fotosynthese.';

-- [8] FOUT | questions 147 | paragraaf 3-1
-- Waarom: Op basis van de les (celkern + bladgroenkorrels) is Planten het logische antwoord; dat wordt fout gerekend.
-- Oud question: Algen zijn eencellige organismen met een celkern en chloroplasten maar zonder wortels, stengels of bladeren. Tot welk rijk behoren ze?
-- Oud options: ["Dieren", "Planten", "Protisten", "Schimmels"]
-- Oud answer: Protisten
-- Oud explanation: Algen hebben wel een celkern en chloroplasten (zoals planten), maar ze missen de typische plantenstructuur. Ze behoren daardoor tot de protisten.
UPDATE questions
SET question = 'Een organisme heeft cellen met een celkern, een celwand en bladgroenkorrels. Tot welk rijk behoort het?',
    options = '["Bacteriën", "Dieren", "Schimmels", "Planten"]'::jsonb,
    answer = 'Planten',
    explanation = 'Alleen planten hebben cellen met een celkern, een celwand én bladgroenkorrels. Schimmels hebben geen bladgroenkorrels, dieren hebben geen celwand en bacteriën hebben geen celkern.'
WHERE id = 147
  AND question = 'Algen zijn eencellige organismen met een celkern en chloroplasten maar zonder wortels, stengels of bladeren. Tot welk rijk behoren ze?'
  AND options = '["Dieren", "Planten", "Protisten", "Schimmels"]'::jsonb
  AND answer = 'Protisten'
  AND explanation = 'Algen hebben wel een celkern en chloroplasten (zoals planten), maar ze missen de typische plantenstructuur. Ze behoren daardoor tot de protisten.';

-- [9] FOUT | questions 151 | paragraaf 3-1
-- Waarom: De cellen in een tarwekorrel (en dus in brood) hebben geen bladgroenkorrels; alleen groene delen van de plant hebben die.
-- Oud answer: Gistcellen hebben een celwand van chitine; tarwecellen hebben een celwand van cellulose. Bovendien bevatten tarwecellen chloroplasten voor fotosynthese; gistcellen niet.
-- Oud explanation: Celwandmateriaal is het meest betrouwbare kenmerk om schimmels van planten te onderscheiden onder de microscoop.
UPDATE questions
SET answer = 'Gistcellen en tarwecellen hebben allebei een celwand, maar die is van ander materiaal: bij gist (schimmel) onder andere van chitine, bij tarwe (plant) van cellulose. Letten op bladgroenkorrels helpt hier niet: die zitten wel in de groene bladeren van tarwe, maar niet in de korrel waar brood van wordt gemaakt.',
    explanation = 'Het materiaal van de celwand is een verschil tussen schimmels en planten.'
WHERE id = 151
  AND answer = 'Gistcellen hebben een celwand van chitine; tarwecellen hebben een celwand van cellulose. Bovendien bevatten tarwecellen chloroplasten voor fotosynthese; gistcellen niet.'
  AND explanation = 'Celwandmateriaal is het meest betrouwbare kenmerk om schimmels van planten te onderscheiden onder de microscoop.';

-- [10] FOUT | questions 152 | paragraaf 3-1
-- Waarom: Botst met de vier rijken uit de les. In stap 2 komt een amoebe bovendien bij de dieren uit.
-- Oud answer: Stap 1: Is er een celkern aanwezig? Nee → bacterie. Stap 2: Is er een celwand? Nee → dier. Stap 3: Celwand van cellulose? Ja → plant. Van chitine? Ja → schimmel. Stap 4: Zijn er chloroplasten? Ja → plant of protist.
-- Oud explanation: Door systematisch celkenmerken te controleren kun je elk organisme in een van de vijf rijken plaatsen.
UPDATE questions
SET answer = 'Stap 1: Is er een celkern? Nee → bacterie. Stap 2: Is er een celwand? Nee → dier. Stap 3: Zijn er bladgroenkorrels? Ja → plant. Nee → schimmel.',
    explanation = 'Door stap voor stap celkern, celwand en bladgroenkorrels te controleren, vind je het rijk waar een organisme bij hoort.'
WHERE id = 152
  AND answer = 'Stap 1: Is er een celkern aanwezig? Nee → bacterie. Stap 2: Is er een celwand? Nee → dier. Stap 3: Celwand van cellulose? Ja → plant. Van chitine? Ja → schimmel. Stap 4: Zijn er chloroplasten? Ja → plant of protist.'
  AND explanation = 'Door systematisch celkenmerken te controleren kun je elk organisme in een van de vijf rijken plaatsen.';

-- [11] FOUT | questions 155 | paragraaf 3-1
-- Waarom: Botst met de vier rijken uit de les.
-- Oud question: Vroeger werden organismen ingedeeld in twee rijken: dieren en planten. Later kwamen er vijf rijken. Welke ontdekkingen maakten deze uitbreiding noodzakelijk?
-- Oud answer: De uitvinding van de microscoop en later de elektronenmicroscoop toonden aan dat bacteriën geen celkern hebben (prokaryoten) — fundamenteel anders dan alle andere organismen. Verder bleek dat schimmels geen fotosynthese doen en een celwand van chitine hebben. Ook protisten vormen een eigen groep met kenmerken van zowel planten als dieren.
-- Oud explanation: Meer technologie = meer kennis = betere indeling. De vijf-rijkenindeling weerspiegelt echte biologische verschillen op celniveau.
UPDATE questions
SET question = 'Vroeger werden organismen ingedeeld in twee rijken: dieren en planten. Nu gebruiken we er vier. Welke ontdekkingen maakten deze uitbreiding noodzakelijk?',
    answer = 'De uitvinding van de microscoop en later de elektronenmicroscoop toonden aan dat bacteriën geen celkern hebben (prokaryoten) — fundamenteel anders dan alle andere organismen. Verder bleek dat schimmels geen fotosynthese doen en een celwand van chitine hebben. Daarom kregen bacteriën en schimmels allebei een eigen rijk.',
    explanation = 'Door betere microscopen weten we meer over cellen en kunnen we organismen beter indelen.'
WHERE id = 155
  AND question = 'Vroeger werden organismen ingedeeld in twee rijken: dieren en planten. Later kwamen er vijf rijken. Welke ontdekkingen maakten deze uitbreiding noodzakelijk?'
  AND answer = 'De uitvinding van de microscoop en later de elektronenmicroscoop toonden aan dat bacteriën geen celkern hebben (prokaryoten) — fundamenteel anders dan alle andere organismen. Verder bleek dat schimmels geen fotosynthese doen en een celwand van chitine hebben. Ook protisten vormen een eigen groep met kenmerken van zowel planten als dieren.'
  AND explanation = 'Meer technologie = meer kennis = betere indeling. De vijf-rijkenindeling weerspiegelt echte biologische verschillen op celniveau.';

-- [12] FOUT | questions 167 | paragraaf 3-3
-- Waarom: Varens zijn vaatplanten én sporenplanten. De tegenstelling uit de les is zaadplanten tegenover sporenplanten.
-- Oud question: Wat is het kenmerkende verschil tussen vaatplanten en sporenplanten?
-- Oud options: ["Vaatplanten hebben zaden; sporenplanten hebben sporen", "Vaatplanten leven op land; sporenplanten in water", "Vaatplanten zijn groener", "Sporenplanten zijn groter"]
-- Oud answer: Vaatplanten hebben zaden; sporenplanten hebben sporen
-- Oud explanation: Het voortplantingssysteem is het kernverschil: vaatplanten vermeerderen zich via zaden (beschermd); sporenplanten via sporen (onbeschermd, afhankelijk van water voor bevruchting).
UPDATE questions
SET question = 'Wat is het kenmerkende verschil tussen zaadplanten en sporenplanten?',
    options = '["Zaadplanten hebben zaden; sporenplanten hebben sporen", "Zaadplanten leven op land; sporenplanten in water", "Zaadplanten zijn groener", "Sporenplanten zijn groter"]'::jsonb,
    answer = 'Zaadplanten hebben zaden; sporenplanten hebben sporen',
    explanation = 'Het voortplantingssysteem is het kernverschil: zaadplanten vermeerderen zich via zaden (beschermd); sporenplanten via sporen (onbeschermd, afhankelijk van water voor bevruchting).'
WHERE id = 167
  AND question = 'Wat is het kenmerkende verschil tussen vaatplanten en sporenplanten?'
  AND options = '["Vaatplanten hebben zaden; sporenplanten hebben sporen", "Vaatplanten leven op land; sporenplanten in water", "Vaatplanten zijn groener", "Sporenplanten zijn groter"]'::jsonb
  AND answer = 'Vaatplanten hebben zaden; sporenplanten hebben sporen'
  AND explanation = 'Het voortplantingssysteem is het kernverschil: vaatplanten vermeerderen zich via zaden (beschermd); sporenplanten via sporen (onbeschermd, afhankelijk van water voor bevruchting).';

-- [13] FOUT | questions 169 | paragraaf 3-3
-- Waarom: De les en begrip 121/122: sporendoosjes horen bij mossen, sporenhoopjes bij varens. Het lesantwoord "sporenhoopjes" staat er niet eens bij.
-- Oud options: ["Ziekteplekken", "Sporendoosjes", "Zaadknoppen", "Worteluitlopers"]
-- Oud answer: Sporendoosjes
-- Oud explanation: Varens zijn sporenplanten. De bruine vlekjes aan de bladonderzijde zijn sporendoosjes (sori) die sporen bevatten voor de voortplanting.
UPDATE questions
SET options = '["Ziekteplekken", "Sporenhoopjes", "Zaadknoppen", "Worteluitlopers"]'::jsonb,
    answer = 'Sporenhoopjes',
    explanation = 'Varens zijn sporenplanten. De bruine vlekjes aan de onderkant van het blad zijn sporenhoopjes. Daarin ontstaan de sporen waarmee de varen zich voortplant.'
WHERE id = 169
  AND options = '["Ziekteplekken", "Sporendoosjes", "Zaadknoppen", "Worteluitlopers"]'::jsonb
  AND answer = 'Sporendoosjes'
  AND explanation = 'Varens zijn sporenplanten. De bruine vlekjes aan de bladonderzijde zijn sporendoosjes (sori) die sporen bevatten voor de voortplanting.';

-- [14] FOUT | questions 170 | paragraaf 3-3
-- Waarom: Geldt voor mossen, niet voor varens. Varens hebben echte wortels en vaatbundels.
-- Oud answer: Zaadplanten hebben vaatbundels die water efficiënt door de plant transporteren. Hun zaden zijn beschermd en behoeven geen vrij water voor bevruchting (stuifmeel wordt door wind of insecten overgebracht). Sporenplanten missen efficiënte vaatbundels en hebben vrij water nodig voor bevruchting.
-- Oud explanation: Vaatbundels + zaadvoortplanting = onafhankelijkheid van water. Dat maakt zaadplanten de heersers op het droge land.
UPDATE questions
SET answer = 'Zaadplanten hebben voor de bevruchting geen water nodig: het stuifmeel wordt door de wind of door insecten overgebracht. Hun zaden zijn beschermd tegen uitdroging. Sporenplanten hebben wel water nodig voor de bevruchting. Mossen hebben bovendien geen echte wortels en geen vaatbundels, waardoor ze snel uitdrogen.',
    explanation = 'Stuifmeel en zaden maken zaadplanten minder afhankelijk van een natte omgeving. Daarom groeien ze op veel meer plekken dan sporenplanten.'
WHERE id = 170
  AND answer = 'Zaadplanten hebben vaatbundels die water efficiënt door de plant transporteren. Hun zaden zijn beschermd en behoeven geen vrij water voor bevruchting (stuifmeel wordt door wind of insecten overgebracht). Sporenplanten missen efficiënte vaatbundels en hebben vrij water nodig voor bevruchting.'
  AND explanation = 'Vaatbundels + zaadvoortplanting = onafhankelijkheid van water. Dat maakt zaadplanten de heersers op het droge land.';

-- [15] FOUT | questions 175 | paragraaf 3-3
-- Waarom: Zelfde fout: dit geldt voor mossen.
-- Oud question: In een vochtig bos groeit mos op stenen. Op dezelfde steen groeit geen varen of boom. Leg uit waarom mos juist op die plek groeit en welke beperkingen sporenplanten hebben.
-- Oud answer: Mos kan op stenen groeien omdat het geen wortels nodig heeft en water direct opneemt via zijn cellen. In een vochtig bos is altijd genoeg water. Beperkingen van sporenplanten: geen vaatbundels (slecht watertransport bij droogte), afhankelijk van vrij water voor bevruchting, kleine lichaamsgrootte door gebrek aan stevigheid.
UPDATE questions
SET question = 'In een vochtig bos groeit mos op stenen. Op dezelfde steen groeit geen varen of boom. Leg uit waarom mos juist op die plek groeit en welke beperkingen mossen hebben.',
    answer = 'Mos kan op stenen groeien omdat het geen wortels nodig heeft en water direct opneemt via zijn cellen. In een vochtig bos is altijd genoeg water. Beperkingen van mossen: geen vaatbundels (slecht watertransport bij droogte), afhankelijk van vrij water voor bevruchting, kleine lichaamsgrootte door gebrek aan stevigheid.'
WHERE id = 175
  AND question = 'In een vochtig bos groeit mos op stenen. Op dezelfde steen groeit geen varen of boom. Leg uit waarom mos juist op die plek groeit en welke beperkingen sporenplanten hebben.'
  AND answer = 'Mos kan op stenen groeien omdat het geen wortels nodig heeft en water direct opneemt via zijn cellen. In een vochtig bos is altijd genoeg water. Beperkingen van sporenplanten: geen vaatbundels (slecht watertransport bij droogte), afhankelijk van vrij water voor bevruchting, kleine lichaamsgrootte door gebrek aan stevigheid.';

-- [16] FOUT | questions 176 | paragraaf 3-3
-- Waarom: Zelfde fout. Ook "zaden die geen vrij water nodig hebben voor bevruchting" klopt niet: niet het zaad wordt bevrucht, maar de eicel.
-- Oud answer: Lavendel is het meest geschikt. Lavendel is een zaadplant met vaatbundels die efficiënt water transporteren van wortel naar blad. Bovendien verspreidt lavendel zich via zaden die geen vrij water nodig hebben voor bevruchting. Varen en mos zijn sporenplanten zonder effectieve vaatbundels en niet bestand tegen droogte.
-- Oud explanation: Vaatbundels + zaadvoortplanting = droogtetolerantie. Voor een droge tuin kies je altijd een vaatplant met zaden.
UPDATE questions
SET answer = 'Lavendel is het meest geschikt. Lavendel is een zaadplant met wortels en vaatbundels die water uit de grond naar de bladeren vervoeren. Voor de voortplanting met zaden is geen nat milieu nodig. Mos heeft geen vaatbundels en droogt snel uit. Een varen heeft wel vaatbundels, maar is een sporenplant die water nodig heeft voor de bevruchting en het best groeit op een vochtige plek.',
    explanation = 'Vaatbundels vervoeren water door de plant. Zaden maken de voortplanting minder afhankelijk van water. Lavendel heeft allebei.'
WHERE id = 176
  AND answer = 'Lavendel is het meest geschikt. Lavendel is een zaadplant met vaatbundels die efficiënt water transporteren van wortel naar blad. Bovendien verspreidt lavendel zich via zaden die geen vrij water nodig hebben voor bevruchting. Varen en mos zijn sporenplanten zonder effectieve vaatbundels en niet bestand tegen droogte.'
  AND explanation = 'Vaatbundels + zaadvoortplanting = droogtetolerantie. Voor een droge tuin kies je altijd een vaatplant met zaden.';

-- [17] FOUT | questions 188 | paragraaf 3-4
-- Waarom: Verwarring van acres en hectares: het gaat om 2.385 acres, dat is ongeveer 965 hectare.
-- Oud question: Wetenschappers ontdekten dat het grootste organisme op aarde een honingzwam is die 2400 hectare beslaat via schimmeldraden (mycelium). Waarom is dit organisme zo moeilijk te zien en hoe is het eigenlijk één organisme?
UPDATE questions
SET question = 'Wetenschappers ontdekten dat het grootste organisme op aarde een honingzwam is die ruim 900 hectare beslaat via schimmeldraden (mycelium). Waarom is dit organisme zo moeilijk te zien en hoe is het eigenlijk één organisme?'
WHERE id = 188
  AND question = 'Wetenschappers ontdekten dat het grootste organisme op aarde een honingzwam is die 2400 hectare beslaat via schimmeldraden (mycelium). Waarom is dit organisme zo moeilijk te zien en hoe is het eigenlijk één organisme?';

-- [18] FOUT | questions 237 | paragraaf 4-2
-- Waarom: Zegt het tegenovergestelde van wat bedoeld is.
-- Oud answer: Het calciumzoutgehalte neemt af. Hierdoor worden botten minder hard en steviger, waardoor ze makkelijker breken. Bij ernstig kalkverlies spreek je van osteoporose: botten worden poreus en breekbaar, met meer kans op botbreuken bij een val.
UPDATE questions
SET answer = 'Het calciumzoutgehalte neemt af. Hierdoor worden botten minder hard en minder stevig, waardoor ze makkelijker breken. Bij ernstig kalkverlies spreek je van osteoporose: botten worden poreus en breekbaar, met meer kans op botbreuken bij een val.'
WHERE id = 237
  AND answer = 'Het calciumzoutgehalte neemt af. Hierdoor worden botten minder hard en steviger, waardoor ze makkelijker breken. Bij ernstig kalkverlies spreek je van osteoporose: botten worden poreus en breekbaar, met meer kans op botbreuken bij een val.';

-- [19] FOUT | questions 245 | paragraaf 4-3
-- Waarom: De les (en leerdoel 76) noemt naden, kraakbeenverbindingen, gewrichten en banden. Kogel- en scharniergewricht zijn soorten gewrichten, geen soorten beenverbindingen. Wie het lesantwoord geeft, loopt risico op fout. NB: veel schoolboeken noemen "vergroeid" in plaats van "banden"; controleer je les.
-- Oud question: Noem vier typen beenverbindingen en geef bij elk een voorbeeld van waar in het lichaam je ze vindt.
-- Oud answer: 1) Kogelgewricht — schouder en heup (alle richtingen). 2) Scharniergewricht — knie en elleboog (één richting). 3) Rolgewricht — onderarm (draaien). 4) Vaste verbinding — schedelnaden (geen beweging).
-- Oud explanation: Het type gewricht bepaalt welke bewegingen mogelijk zijn: meer vrijheid = minder stevigheid en andersom.
UPDATE questions
SET question = 'Noem de vier manieren waarop botten met elkaar verbonden kunnen zijn en geef bij elk een voorbeeld.',
    answer = '1) Naden: de botten van de schedel (geen beweging). 2) Kraakbeenverbindingen: tussen de ribben en het borstbeen (een klein beetje beweging). 3) Gewrichten: schouder, elleboog of knie (veel beweging). 4) Banden: de stevige banden bij een gewricht, zoals in de knie of enkel.',
    explanation = 'Hoe botten verbonden zijn, bepaalt hoeveel beweging mogelijk is: bij naden geen, bij kraakbeen een beetje en bij gewrichten veel.'
WHERE id = 245
  AND question = 'Noem vier typen beenverbindingen en geef bij elk een voorbeeld van waar in het lichaam je ze vindt.'
  AND answer = '1) Kogelgewricht — schouder en heup (alle richtingen). 2) Scharniergewricht — knie en elleboog (één richting). 3) Rolgewricht — onderarm (draaien). 4) Vaste verbinding — schedelnaden (geen beweging).'
  AND explanation = 'Het type gewricht bepaalt welke bewegingen mogelijk zijn: meer vrijheid = minder stevigheid en andersom.';

-- [20] FOUT | questions 251 | paragraaf 4-3
-- Waarom: Slangenwervels hebben juist een bol-en-kom-verbinding, met extra uitsteeksels die draaien tegengaan. Een leerling die "kogelgewricht" zegt, kan onterecht fout krijgen.
-- Oud question: Een slang heeft honderden wervels. Welk type gewricht verwacht je tussen de wervels van een slang?
-- Oud answer: Bij een slang verwacht je scharniergewrichten en beperkte rolgewrichten tussen de wervels. Door de vele kleine gewrichten kunnen kleine bewegingen per wervel samen zorgen voor de soepele, golvende beweging van een slang. Veel kleine beperkte gewrichten = samen grote totale bewegelijkheid.
UPDATE questions
SET question = 'Een slang heeft honderden wervels. Tussen twee wervels is maar een beetje beweging mogelijk. Leg uit hoe een slang toch zo soepel kan kronkelen.',
    answer = 'Tussen alle wervels zit een verbinding die een beetje kan bewegen. Omdat een slang honderden wervels heeft, tellen al die kleine bewegingen bij elkaar op. Samen geven ze een grote, soepele beweging.'
WHERE id = 251
  AND question = 'Een slang heeft honderden wervels. Welk type gewricht verwacht je tussen de wervels van een slang?'
  AND answer = 'Bij een slang verwacht je scharniergewrichten en beperkte rolgewrichten tussen de wervels. Door de vele kleine gewrichten kunnen kleine bewegingen per wervel samen zorgen voor de soepele, golvende beweging van een slang. Veel kleine beperkte gewrichten = samen grote totale bewegelijkheid.';

-- [21] FOUT | questions 315 | paragraaf 5-2
-- Waarom: Klopt alleen als de lederhuid helemaal verbrand is (derdegraads). Een tweedegraads brandwond zit ook in de lederhuid en is juist erg pijnlijk. Belangrijk, want pijn wordt anders verkeerd ingeschat.
-- Oud question: Bij brandwonden in de lederhuid voelen patiënten weinig aan de verbrandde plek. Waarom?
-- Oud explanation: De zintuigcellen voor tastzin (zenuwuiteinden) zitten in de lederhuid. Als de lederhuid verbrand is, zijn deze zenuwuiteinden vernield en kunnen ze geen signalen meer doorzenden.
UPDATE questions
SET question = 'Bij een derdegraads brandwond is de hele lederhuid verbrand. Patiënten voelen dan op die plek weinig of niets. Waarom?',
    explanation = 'De pijnpunten en zintuigen liggen in de lederhuid. Is de lederhuid helemaal verbrand, dan zijn ze vernield en sturen ze geen impulsen meer. Een minder diepe brandwond doet juist veel pijn.'
WHERE id = 315
  AND question = 'Bij brandwonden in de lederhuid voelen patiënten weinig aan de verbrandde plek. Waarom?'
  AND explanation = 'De zintuigcellen voor tastzin (zenuwuiteinden) zitten in de lederhuid. Als de lederhuid verbrand is, zijn deze zenuwuiteinden vernield en kunnen ze geen signalen meer doorzenden.';

-- [22] FOUT | questions 345 | paragraaf 5-5
-- Waarom: Verdedigbaar als observatie: de vraag zegt zelf al dat ze ziet dat een stok wordt gebruikt om termieten te vangen, en de les noemt een observatie "iedereen ziet hetzelfde". Met een echte interpretatie is de vraag eenduidig.
-- Oud question: Een biologe ziet een chimpansee die een stok gebruikt om termieten te vangen. Ze schrijft: "De chimpansee gebruikt gereedschap." Is dit een observatie of interpretatie?
-- Oud options: ["Observatie, want ze ziet wat er letterlijk gebeurt", "Interpretatie, want gereedschap gebruiken is een conclusie die ze trekt", "Beide tegelijk", "Geen van beide"]
-- Oud answer: Interpretatie, want gereedschap gebruiken is een conclusie die ze trekt
-- Oud explanation: Ze ziet de handeling (observatie), maar "gereedschap gebruiken" is een interpretatie: ze geeft er een betekenis aan die niet direct zichtbaar is.
UPDATE questions
SET question = 'Een biologe ziet een chimpansee die met een stok termieten uit een heuvel haalt en opeet. Ze schrijft: "De chimpansee heeft honger." Is dit een observatie of interpretatie?',
    options = '["Observatie, want ze ziet wat er letterlijk gebeurt", "Interpretatie, want honger is een conclusie die ze trekt", "Beide tegelijk", "Geen van beide"]'::jsonb,
    answer = 'Interpretatie, want honger is een conclusie die ze trekt',
    explanation = 'Wat ze ziet is dat de chimpansee termieten eet: dat is de observatie. Dat hij honger heeft, kun je niet zien. Dat is wat zij denkt dat het gedrag betekent.'
WHERE id = 345
  AND question = 'Een biologe ziet een chimpansee die een stok gebruikt om termieten te vangen. Ze schrijft: "De chimpansee gebruikt gereedschap." Is dit een observatie of interpretatie?'
  AND options = '["Observatie, want ze ziet wat er letterlijk gebeurt", "Interpretatie, want gereedschap gebruiken is een conclusie die ze trekt", "Beide tegelijk", "Geen van beide"]'::jsonb
  AND answer = 'Interpretatie, want gereedschap gebruiken is een conclusie die ze trekt'
  AND explanation = 'Ze ziet de handeling (observatie), maar "gereedschap gebruiken" is een interpretatie: ze geeft er een betekenis aan die niet direct zichtbaar is.';

-- [23] FOUT | questions 390 | paragraaf 6-2
-- Waarom: Een klaproos maakt geen nectar; bijen komen er alleen voor stuifmeel. Een andere bloem lost het op.
-- Oud question: Een bij bezoekt een klaproos. Beschrijf stap voor stap hoe bestuiving plaatsvindt.
-- Oud answer: 1. De bij wordt aangetrokken door de rode kleur en geur van de klaproos. 2. De bij landt op de bloem en gaat op zoek naar nectar. 3. Terwijl de bij nectar verzamelt, raakt hij de meeldraden aan en blijft stuifmeel aan zijn lichaam plakken (kleverig stuifmeel). 4. De bij vliegt naar een andere klaproos. 5. Bij de nieuwe bloem raakt het stuifmeel op het lichaam van de bij de kleverige stempel. Dit is bestuiving.
UPDATE questions
SET question = 'Een bij bezoekt een appelbloesem. Beschrijf stap voor stap hoe bestuiving plaatsvindt.',
    answer = '1. De bij wordt aangetrokken door de kleur en geur van de appelbloesem. 2. De bij landt op de bloem en gaat op zoek naar nectar. 3. Terwijl de bij nectar verzamelt, raakt hij de meeldraden aan en blijft stuifmeel aan zijn lichaam plakken (kleverig stuifmeel). 4. De bij vliegt naar een andere appelbloesem. 5. Bij de nieuwe bloem raakt het stuifmeel op het lichaam van de bij de kleverige stempel. Dit is bestuiving.'
WHERE id = 390
  AND question = 'Een bij bezoekt een klaproos. Beschrijf stap voor stap hoe bestuiving plaatsvindt.'
  AND answer = '1. De bij wordt aangetrokken door de rode kleur en geur van de klaproos. 2. De bij landt op de bloem en gaat op zoek naar nectar. 3. Terwijl de bij nectar verzamelt, raakt hij de meeldraden aan en blijft stuifmeel aan zijn lichaam plakken (kleverig stuifmeel). 4. De bij vliegt naar een andere klaproos. 5. Bij de nieuwe bloem raakt het stuifmeel op het lichaam van de bij de kleverige stempel. Dit is bestuiving.';

-- [24] FOUT | questions 394 | paragraaf 6-2
-- Waarom: Kaskomkommers vormen vruchten zónder bestuiving (daarom zitten er geen zaden in). Bestuiving is daar juist ongewenst. Botst ook met vraag 13. Courgette past wel: aparte mannelijke en vrouwelijke bloemen.
-- Oud question: In kassen worden komkommers met de hand bestoven. Waarom is dit nodig en welk bloemdeel raken de tuinders aan?
-- Oud answer: In een gesloten kas zijn geen of weinig bijen en andere insecten aanwezig die de bloemen zouden bezoeken. Zonder bestuiving worden geen komkommers gevormd. De tuinders brengen met een kwastje of de vinger stuifmeel van een mannelijke bloem over naar de stempel van een vrouwelijke bloem. Het bloemdeel dat ze aanraken is de stempel (het kleverige, bovenste deel van de stamper).
-- Oud explanation: Komkommers hebben mannelijke en vrouwelijke bloemen op dezelfde plant. Handbestuiving vervangt in de kas de rol van bijen in de natuur.
UPDATE questions
SET question = 'Een tuinder kweekt courgettes in een kas waar geen insecten bij kunnen. Hij bestuift de bloemen met de hand. Waarom is dit nodig en op welk bloemdeel brengt hij het stuifmeel aan?',
    answer = 'In een gesloten kas zijn geen of weinig bijen en andere insecten aanwezig die de bloemen zouden bezoeken. Zonder bestuiving groeien de vruchten niet goed uit. De tuinder brengt met een kwastje of de vinger stuifmeel van een mannelijke bloem over naar de stempel van een vrouwelijke bloem. Het bloemdeel waar het stuifmeel op moet komen is de stempel (het kleverige, bovenste deel van de stamper).',
    explanation = 'Courgettes hebben mannelijke en vrouwelijke bloemen op dezelfde plant. Handbestuiving vervangt in de kas de rol van bijen in de natuur.'
WHERE id = 394
  AND question = 'In kassen worden komkommers met de hand bestoven. Waarom is dit nodig en welk bloemdeel raken de tuinders aan?'
  AND answer = 'In een gesloten kas zijn geen of weinig bijen en andere insecten aanwezig die de bloemen zouden bezoeken. Zonder bestuiving worden geen komkommers gevormd. De tuinders brengen met een kwastje of de vinger stuifmeel van een mannelijke bloem over naar de stempel van een vrouwelijke bloem. Het bloemdeel dat ze aanraken is de stempel (het kleverige, bovenste deel van de stamper).'
  AND explanation = 'Komkommers hebben mannelijke en vrouwelijke bloemen op dezelfde plant. Handbestuiving vervangt in de kas de rol van bijen in de natuur.';

-- [25] FOUT | questions 408 | paragraaf 6-3
-- Waarom: Bij planten wordt meestal een stukje weefsel (blad, stengel, jong embryo) gebruikt, waaruit een hele plant wordt opgekweekt. De bevruchte eicel is de route bij dieren. Voor deze paragraaf hoort de vraag er eigenlijk niet in; weghalen kan ook.
-- Oud question: Bij genetische modificatie (GMO) worden genen ingebracht in de bevruchte eicel van een plant. Leg uit op welk moment in de reproductiecyclus dit het meest effectief is en waarom.
-- Oud answer: Het meest effectieve moment is direct na bevruchting, wanneer de zygote (bevruchte eicel) nog maar één cel is. Op dat moment heeft elke volgende celdeling de ingebrachte genetische informatie in alle nieuwe cellen. Als het gen later wordt ingebracht, bevat slechts een deel van de plant het nieuwe gen (mozaïcisme). Bovendien zijn eencellige embryo's het best toegankelijk voor genetische modificatietechnieken zoals CRISPR of Agrobacterium-infectie.
-- Oud explanation: Vroeg ingrijpen in de zygote garandeert dat alle cellen van de volwassen plant het gewenste gen bevatten. Dit is het fundament van transgene plantbiotechnologie.
UPDATE questions
SET question = 'Bij genetische modificatie van een dier, zoals een muis, kan een gen worden ingebracht in de bevruchte eicel. Leg uit waarom juist dat moment handig is.',
    answer = 'De bevruchte eicel is nog maar één cel. Alle cellen van het dier ontstaan daaruit door celdeling. Bij elke celdeling wordt het nieuwe gen meegekopieerd, dus uiteindelijk zit het in alle cellen. Breng je het gen later in, dan krijgt maar een deel van de cellen het.',
    explanation = 'Alle cellen van een organisme stammen af van de bevruchte eicel. Een verandering in die ene cel komt daardoor in alle cellen terecht.'
WHERE id = 408
  AND question = 'Bij genetische modificatie (GMO) worden genen ingebracht in de bevruchte eicel van een plant. Leg uit op welk moment in de reproductiecyclus dit het meest effectief is en waarom.'
  AND answer = 'Het meest effectieve moment is direct na bevruchting, wanneer de zygote (bevruchte eicel) nog maar één cel is. Op dat moment heeft elke volgende celdeling de ingebrachte genetische informatie in alle nieuwe cellen. Als het gen later wordt ingebracht, bevat slechts een deel van de plant het nieuwe gen (mozaïcisme). Bovendien zijn eencellige embryo''s het best toegankelijk voor genetische modificatietechnieken zoals CRISPR of Agrobacterium-infectie.'
  AND explanation = 'Vroeg ingrijpen in de zygote garandeert dat alle cellen van de volwassen plant het gewenste gen bevatten. Dit is het fundament van transgene plantbiotechnologie.';

-- [26] FOUT | questions 424 | paragraaf 6-5
-- Waarom: Alleen de bestuiving gebeurt aan de buitenkant. De bevruchting zelf vindt plaats in het zaadbeginsel, dus binnen in de bloem. De eigen uitleg van vraag 402 zegt dat ook.
-- Oud answer: Overeenkomsten: in beide gevallen versmelten een eicel en een zaadcel, en bevat de nakomeling 50% DNA van elke ouder. Verschillen: bij mensen vindt bevruchting inwendig plaats (in de eileider), bij planten uitwendig via stuifmeel op de stempel en een kiembuis. Mensen hebben geen stuifmeel of stempel; planten geen eileider of baarmoeder. Bij mensen is de zaadcel beweeglijk en zwemt actief naar de eicel; bij planten groeit de kiembuis passief door de stijl.
UPDATE questions
SET answer = 'Overeenkomsten: in beide gevallen versmelt een mannelijke geslachtscel met een eicel, en krijgt de nakomeling van elke ouder de helft van het DNA. Ook vindt de bevruchting in beide gevallen binnen in het organisme plaats. Verschillen: bij mensen gebeurt dat in de eileider, bij planten in het zaadbeginsel. Bij mensen zwemt de zaadcel zelf naar de eicel. Bij planten komt het stuifmeel eerst op de stempel (bestuiving) en groeit er daarna een stuifmeelbuis door de stijl naar de eicel.'
WHERE id = 424
  AND answer = 'Overeenkomsten: in beide gevallen versmelten een eicel en een zaadcel, en bevat de nakomeling 50% DNA van elke ouder. Verschillen: bij mensen vindt bevruchting inwendig plaats (in de eileider), bij planten uitwendig via stuifmeel op de stempel en een kiembuis. Mensen hebben geen stuifmeel of stempel; planten geen eileider of baarmoeder. Bij mensen is de zaadcel beweeglijk en zwemt actief naar de eicel; bij planten groeit de kiembuis passief door de stijl.';

-- [27] FOUT | concepts 35 | paragraaf 1-2
-- Waarom: Les 1-2: zaadlobben zijn twee dikke helften vol reservevoedsel; de eerste échte blaadjes komen daarna. Vraag 12, 14, 15 en 18 vragen naar reservevoedsel, dus wie dit begrip leert, antwoordt fout.
-- Oud definition: De eerste blaadjes die boven de grond komen
UPDATE concepts
SET definition = 'Delen van een zaad die vol reservevoedsel zitten voor de kiem'
WHERE id = 35
  AND definition = 'De eerste blaadjes die boven de grond komen';

-- [28] MISLEIDEND | concepts 26 | paragraaf 1-1
-- Waarom: Mist het afgeven van koolstofdioxide en past niet bij vissen en planten. De les noemt beide.
-- Oud definition: Lucht opnemen
UPDATE concepts
SET definition = 'Zuurstof opnemen en koolstofdioxide afgeven'
WHERE id = 26
  AND definition = 'Lucht opnemen';

-- [29] MISLEIDEND | concepts 109 | paragraaf 3-1
-- Waarom: Geldt voor alle organismen, en het kernpunt uit de les (vruchtbare nakomelingen) ontbreekt.
-- Oud definition: De kleinste groep waarin je dieren kunt indelen
UPDATE concepts
SET definition = 'De kleinste groep waarin je organismen kunt indelen; ze lijken op elkaar en kunnen samen vruchtbare nakomelingen krijgen'
WHERE id = 109
  AND definition = 'De kleinste groep waarin je dieren kunt indelen';

-- [30] MISLEIDEND | concepts 144 | paragraaf 4-1
-- Waarom: Beenderen is een ander woord voor botten (zo staat het in de les). Nu lijkt het iets anders dan begrip 143.
-- Oud definition: Weefsel dat stevig is en waardoor je rechtop kunt staan
UPDATE concepts
SET definition = 'Ander woord voor botten'
WHERE id = 144
  AND definition = 'Weefsel dat stevig is en waardoor je rechtop kunt staan';

-- [31] MISLEIDEND | concepts 227 | paragraaf 5-4
-- Waarom: De les zegt "en andersom". Zonder de weg terug kun je geen dwarslaesie (vraag 339) uitleggen.
-- Oud definition: Deel van het centrale zenuwstelsel dat impulsen vanaf de romp en ledematen naar de hersenen geleidt via zenuwen
UPDATE concepts
SET definition = 'Deel van het centrale zenuwstelsel dat impulsen van de romp en ledematen naar de hersenen geleidt en andersom'
WHERE id = 227
  AND definition = 'Deel van het centrale zenuwstelsel dat impulsen vanaf de romp en ledematen naar de hersenen geleidt via zenuwen';

-- [32] MISLEIDEND | concepts 258 | paragraaf 6-1
-- Waarom: De les zegt: stuifmeelkorrels bevátten de mannelijke geslachtscellen. Vraag 398 en 399 maken dat onderscheid ook.
-- Oud definition: Mannelijke geslachtscellen van een plant.
UPDATE concepts
SET definition = 'Korrels uit de helmknop die de mannelijke geslachtscellen van een plant bevatten.'
WHERE id = 258
  AND definition = 'Mannelijke geslachtscellen van een plant.';

-- [33] MISLEIDEND | questions 3 | paragraaf 1-1
-- Waarom: Dat is geen van de zeven levenskenmerken uit de les; daar heet het waarnemen ("reageren op de omgeving"). Ook "stofwisseling" en "voortbeweging" zijn geen lesnamen.
-- Oud options: ["Groei", "Reactie op prikkels", "Stofwisseling", "Voortbeweging"]
-- Oud answer: Reactie op prikkels
-- Oud explanation: Organismen reageren op veranderingen in hun omgeving; het reageren op een gevaarsprikkel is het levenskenmerk reactie op prikkels.
UPDATE questions
SET options = '["Groeien", "Uitscheiden", "Voortplanten", "Waarnemen"]'::jsonb,
    answer = 'Waarnemen',
    explanation = 'De salamander ruikt het gevaar en reageert daarop. Reageren op de omgeving hoort bij het levenskenmerk waarnemen.'
WHERE id = 3
  AND options = '["Groei", "Reactie op prikkels", "Stofwisseling", "Voortbeweging"]'::jsonb
  AND answer = 'Reactie op prikkels'
  AND explanation = 'Organismen reageren op veranderingen in hun omgeving; het reageren op een gevaarsprikkel is het levenskenmerk reactie op prikkels.';

-- [34] MISLEIDEND | questions 6 | paragraaf 1-1
-- Waarom: Het antwoord legt alleen "dood" uit en zegt daarna dat levenloos iets anders is; de vraag blijft half onbeantwoord. De les lost dit op met het bankje: het materiaal is dood, het voorwerp levenloos.
-- Oud answer: Chips is dood: het is gemaakt van aardappelcellen die ooit leefden maar door het productieproces geen levenskenmerken meer vertonen. Levenloos materiaal zoals steen heeft nooit geleefd.
-- Oud explanation: Dood materiaal bestond ooit uit levende cellen maar vertoont geen enkel levenskenmerk meer; levenloos materiaal is nooit levend geweest.
UPDATE questions
SET answer = 'Het materiaal is dood: chips is gemaakt van aardappel, en die heeft geleefd en had levenskenmerken. Het chipje zelf, als voorwerp, is levenloos: een chipje heeft nooit geleefd en heeft nooit een levenskenmerk gehad.',
    explanation = 'Vergelijk het met een houten bankje: het hout is dood, want het komt van een boom. Het bankje zelf heeft nooit geleefd.'
WHERE id = 6
  AND answer = 'Chips is dood: het is gemaakt van aardappelcellen die ooit leefden maar door het productieproces geen levenskenmerken meer vertonen. Levenloos materiaal zoals steen heeft nooit geleefd.'
  AND explanation = 'Dood materiaal bestond ooit uit levende cellen maar vertoont geen enkel levenskenmerk meer; levenloos materiaal is nooit levend geweest.';

-- [35] MISLEIDEND | questions 31 | paragraaf 1-4
-- Waarom: Licht is energie, geen stof. De les zegt "drie dingen nodig".
-- Oud question: Wat zijn de drie grondstoffen voor fotosynthese?
-- Oud explanation: Fotosynthese gebruikt water, koolstofdioxide en lichtenergie als grondstoffen om glucose en zuurstof te produceren.
UPDATE questions
SET question = 'Welke drie dingen heeft een plant nodig voor fotosynthese?',
    explanation = 'Een plant gebruikt water en koolstofdioxide als grondstoffen. Licht levert de energie. Zo maakt de plant glucose en zuurstof.'
WHERE id = 31
  AND question = 'Wat zijn de drie grondstoffen voor fotosynthese?'
  AND explanation = 'Fotosynthese gebruikt water, koolstofdioxide en lichtenergie als grondstoffen om glucose en zuurstof te produceren.';

-- [36] MISLEIDEND | questions 61 | paragraaf 1-6
-- Waarom: Een zonnepaneel slaat niets op. Dat is juist het mooiste verschil met een plant.
-- Oud answer: Overeenkomsten: beide vangen lichtenergie op en zetten die om in bruikbare energie; beide werken het beste bij directe belichting. Verschillen: planten slaan energie op als glucose, zonnepanelen als elektriciteit; planten produceren ook zuurstof en biomassa, zonnepanelen niet.
UPDATE questions
SET answer = 'Overeenkomsten: beide vangen lichtenergie op en zetten die om in bruikbare energie; beide werken het beste bij directe belichting. Verschillen: planten slaan de energie op in glucose, zonnepanelen maken elektriciteit en slaan zelf niets op; planten produceren ook zuurstof en biomassa, zonnepanelen niet.'
WHERE id = 61
  AND answer = 'Overeenkomsten: beide vangen lichtenergie op en zetten die om in bruikbare energie; beide werken het beste bij directe belichting. Verschillen: planten slaan energie op als glucose, zonnepanelen als elektriciteit; planten produceren ook zuurstof en biomassa, zonnepanelen niet.';

-- [37] MISLEIDEND | questions 67 | paragraaf 1-7
-- Waarom: Die term hoort bij insecten zonder popstadium. De les noemt de kikker een echt voorbeeld van gedaanteverwisseling.
-- Oud explanation: De levenscyclus van een kikker is een voorbeeld van onvolledige metamorfose waarbij een dier geleidelijk van vorm en leefomgeving verandert.
UPDATE questions
SET explanation = 'De kikker is een voorbeeld van metamorfose: zowel de lichaamsbouw als de leefwijze verandert, van kieuwen en leven in het water naar longen en leven op het land.'
WHERE id = 67
  AND explanation = 'De levenscyclus van een kikker is een voorbeeld van onvolledige metamorfose waarbij een dier geleidelijk van vorm en leefomgeving verandert.';

-- [38] MISLEIDEND | questions 71 | paragraaf 1-7
-- Waarom: Spinnen hebben helemaal geen metamorfose, en dus geen larven.
-- Oud question: Spinnen ondergaan geen volledige metamorfose. Jonge spinnen lijken al op volwassen spinnen. Noem een voordeel en een nadeel ten opzichte van volledige metamorfose.
-- Oud answer: Voordeel: jonge spinnen hoeven geen popstadium te doorlopen en zijn direct actief. Nadeel: larven en volwassenen concurreren om hetzelfde voedsel omdat ze dezelfde lichaamsbouw en leefwijze hebben.
-- Oud explanation: Onvolledige metamorfose is eenvoudiger maar leidt tot meer competitie binnen de soort.
UPDATE questions
SET question = 'Spinnen ondergaan geen metamorfose. Jonge spinnen lijken al op volwassen spinnen. Noem een voordeel en een nadeel ten opzichte van dieren met metamorfose.',
    answer = 'Voordeel: jonge spinnen hoeven geen popstadium door te maken, waarin een dier weerloos is. Nadeel: jonge en volwassen spinnen leven op dezelfde manier en kunnen elkaar beconcurreren om voedsel en ruimte.',
    explanation = 'Bij metamorfose eten jong en volwassen dier vaak iets anders, zoals rups en vlinder. Zonder metamorfose is dat verschil kleiner.'
WHERE id = 71
  AND question = 'Spinnen ondergaan geen volledige metamorfose. Jonge spinnen lijken al op volwassen spinnen. Noem een voordeel en een nadeel ten opzichte van volledige metamorfose.'
  AND answer = 'Voordeel: jonge spinnen hoeven geen popstadium te doorlopen en zijn direct actief. Nadeel: larven en volwassenen concurreren om hetzelfde voedsel omdat ze dezelfde lichaamsbouw en leefwijze hebben.'
  AND explanation = 'Onvolledige metamorfose is eenvoudiger maar leidt tot meer competitie binnen de soort.';

-- [39] MISLEIDEND | questions 79 | paragraaf 2-1
-- Waarom: Hart en longen zijn net zo goed verdedigbaar (de longen voeren ook een afvalstof af: koolstofdioxide).
-- Oud question: Een atleet heeft na een wedstrijd hoge concentraties afvalstoffen in zijn bloed. Welk orgaan werkt dan het hardst?
-- Oud explanation: De nieren filteren afvalstoffen uit het bloed en scheiden ze uit via de urine; bij meer afvalproductie moeten de nieren harder werken.
UPDATE questions
SET question = 'Na een wedstrijd zitten er veel afvalstoffen in het bloed van een atleet. Welk orgaan filtert deze stoffen uit het bloed en maakt er urine van?',
    explanation = 'De nieren filteren afvalstoffen uit het bloed. Die verlaten het lichaam met de urine.'
WHERE id = 79
  AND question = 'Een atleet heeft na een wedstrijd hoge concentraties afvalstoffen in zijn bloed. Welk orgaan werkt dan het hardst?'
  AND explanation = 'De nieren filteren afvalstoffen uit het bloed en scheiden ze uit via de urine; bij meer afvalproductie moeten de nieren harder werken.';

-- [40] MISLEIDEND | questions 119 | paragraaf 2-5
-- Waarom: Onjuist: ze kunnen nog alle kanten op, maar niet alle genen staan tegelijk aan.
-- Oud explanation: Embryonale stamcellen zijn pluripotent: alle genen zijn nog actief, zodat ze elk celtype kunnen worden afhankelijk van de signalen die ze ontvangen.
UPDATE questions
SET explanation = 'Embryonale stamcellen zijn nog niet gespecialiseerd. Welk celtype ze worden, hangt af van de signalen die ze krijgen.'
WHERE id = 119
  AND explanation = 'Embryonale stamcellen zijn pluripotent: alle genen zijn nog actief, zodat ze elk celtype kunnen worden afhankelijk van de signalen die ze ontvangen.';

-- [41] MISLEIDEND | questions 132 | paragraaf 2-6
-- Waarom: Afweercellen (witte bloedcellen) zijn geen dekweefsel.
-- Oud answer: Eerst: bloed (bindweefsel) stolt de wond. Dan: afweercellen (dekweefsel en bindweefsel) ruimen bacterien op. Vervolgens: bindweefselcellen vormen tijdelijk littekenweefsel. Ten slotte: dekweefsel groeit over de wond en herstelt de huidbarriere.
UPDATE questions
SET answer = 'Eerst: bloed (bindweefsel) stolt de wond. Dan: afweercellen uit het bloed ruimen bacteriën op. Vervolgens: bindweefselcellen vormen tijdelijk littekenweefsel. Ten slotte: dekweefsel groeit over de wond en herstelt de huidbarrière.'
WHERE id = 132
  AND answer = 'Eerst: bloed (bindweefsel) stolt de wond. Dan: afweercellen (dekweefsel en bindweefsel) ruimen bacterien op. Vervolgens: bindweefselcellen vormen tijdelijk littekenweefsel. Ten slotte: dekweefsel groeit over de wond en herstelt de huidbarriere.';

-- [42] MISLEIDEND | questions 164 | paragraaf 3-2
-- Waarom: Twee poten is één paar: het genoemde verschil bestaat niet. Duizendpoten en pissebedden hebben ook voelsprieten.
-- Oud answer: Stap 1: Tel de poten. 6 poten → insect. 8 poten → spin. Meer dan 8 → duizendpoot of pissebed. Stap 2: Kijk naar lichaamsgedeelten. Insect: 3; spin: 2; duizendpoot: veel gelijke segmenten met 2 poten per segment; pissebed: segmenten met 1 paar poten. Stap 3: Vleugels/antennes → insect; spinorganen → spin.
UPDATE questions
SET answer = 'Stap 1: Tel de poten. 6 poten → insect. 8 poten → spin. Meer dan 8 → duizendpoot of pissebed. Stap 2: Kijk naar het lichaam. Een insect heeft 3 delen, een spin heeft er 2. Een duizendpoot is lang en smal met heel veel poten. Een pissebed is kort en ovaal en heeft 14 poten. Stap 3: Controleer met een extra kenmerk: heeft het dier vleugels, dan is het een insect. Heeft het geen voelsprieten, dan past dat bij een spin.'
WHERE id = 164
  AND answer = 'Stap 1: Tel de poten. 6 poten → insect. 8 poten → spin. Meer dan 8 → duizendpoot of pissebed. Stap 2: Kijk naar lichaamsgedeelten. Insect: 3; spin: 2; duizendpoot: veel gelijke segmenten met 2 poten per segment; pissebed: segmenten met 1 paar poten. Stap 3: Vleugels/antennes → insect; spinorganen → spin.';

-- [43] MISLEIDEND | questions 166 | paragraaf 3-2
-- Waarom: Vliegen gaat met vleugels, niet met poten (punt 3 van hetzelfde antwoord).
-- Oud answer: 1) Uitwendig skelet beschermt tegen uitdroging en vijanden. 2) Gelede poten geven grote variatie in beweging (lopen, zwemmen, vliegen). 3) Vleugels bij insecten maken verspreiding over grote afstanden mogelijk. 4) Kleine lichaamsomvang = weinig voedsel nodig. 5) Snelle voortplanting en korte generatietijd = snelle evolutie.
UPDATE questions
SET answer = '1) Uitwendig skelet beschermt tegen uitdroging en vijanden. 2) Gelede poten geven grote variatie in beweging (lopen, graven, zwemmen). 3) Vleugels bij insecten maken verspreiding over grote afstanden mogelijk. 4) Kleine lichaamsomvang = weinig voedsel nodig. 5) Snelle voortplanting en korte generatietijd = snelle evolutie.'
WHERE id = 166
  AND answer = '1) Uitwendig skelet beschermt tegen uitdroging en vijanden. 2) Gelede poten geven grote variatie in beweging (lopen, zwemmen, vliegen). 3) Vleugels bij insecten maken verspreiding over grote afstanden mogelijk. 4) Kleine lichaamsomvang = weinig voedsel nodig. 5) Snelle voortplanting en korte generatietijd = snelle evolutie.';

-- [44] MISLEIDEND | questions 221 | paragraaf 3-7
-- Waarom: Idem; de vraag vraagt naar lucht, maar vleugels ontbreken in het antwoord.
-- Oud answer: 1) Uitwendig skelet beschermt tegen uitdroging en vijanden — essentieel voor het leven op land. 2) Gelede poten bieden enorme variatie in beweging: lopen, graven, zwemmen en vliegen. 3) Kleine lichaamsomvang = weinig voedsel nodig = leven in kleine niches. Bovendien: snelle voortplanting en korte generatietijd zorgen voor snelle aanpassing via evolutie.
UPDATE questions
SET answer = '1) Uitwendig skelet beschermt tegen uitdroging en vijanden — essentieel voor het leven op land. 2) Gelede poten bieden enorme variatie in beweging: lopen, graven en zwemmen. Veel insecten hebben daarnaast vleugels om te vliegen. 3) Kleine lichaamsomvang = weinig voedsel nodig = leven in kleine niches. Bovendien: snelle voortplanting en korte generatietijd zorgen voor snelle aanpassing via evolutie.'
WHERE id = 221
  AND answer = '1) Uitwendig skelet beschermt tegen uitdroging en vijanden — essentieel voor het leven op land. 2) Gelede poten bieden enorme variatie in beweging: lopen, graven, zwemmen en vliegen. 3) Kleine lichaamsomvang = weinig voedsel nodig = leven in kleine niches. Bovendien: snelle voortplanting en korte generatietijd zorgen voor snelle aanpassing via evolutie.';

-- [45] MISLEIDEND | questions 179 | paragraaf 3-4
-- Waarom: De veroorzaker (Phytophthora) lijkt op een schimmel maar is het niet. Ook "schadelijke toepassingen" is vreemd: een toepassing is bedoeld.
-- Oud question: Noem twee nuttige en twee schadelijke toepassingen van schimmels voor de mens.
-- Oud answer: Nuttig: 1) Gist bij broodbakken en bierbrouwen (CO2 doet deeg rijzen), 2) Penicilline — antibioticum gewonnen uit Penicillium. Schadelijk: 1) Schimmelinfecties bij mensen (bijv. voetschimmel), 2) Schimmelziekten bij gewassen (bijv. aardappelziekte).
UPDATE questions
SET question = 'Noem twee manieren waarop schimmels nuttig zijn voor de mens en twee manieren waarop ze schadelijk zijn.',
    answer = 'Nuttig: 1) Gist bij broodbakken en bierbrouwen (CO2 doet deeg rijzen), 2) Penicilline — antibioticum gewonnen uit Penicillium. Schadelijk: 1) Schimmelinfecties bij mensen (bijv. zwemmerseczeem), 2) Schimmelziekten bij gewassen (bijv. meeldauw).'
WHERE id = 179
  AND question = 'Noem twee nuttige en twee schadelijke toepassingen van schimmels voor de mens.'
  AND answer = 'Nuttig: 1) Gist bij broodbakken en bierbrouwen (CO2 doet deeg rijzen), 2) Penicilline — antibioticum gewonnen uit Penicillium. Schadelijk: 1) Schimmelinfecties bij mensen (bijv. voetschimmel), 2) Schimmelziekten bij gewassen (bijv. aardappelziekte).';

-- [46] MISLEIDEND | questions 435 | paragraaf 6-6
-- Waarom: Zie 179.
-- Oud answer: Alle aardappelplanten van één ongeslachtelijk vermeerderd ras zijn genetisch identiek. Ze zijn allemaal even gevoelig (of even resistent) voor dezelfde ziekte. Als Phytophthora één plant infecteert, kan de schimmel razendsnel alle identieke planten aantasten, want er zijn geen genetisch verschillende individuen die weerstand bieden. Dit is precies wat er gebeurde tijdens de Ierse aardappelhongersnood (1845-1852), waarbij bijna de hele oogst verloren ging.
UPDATE questions
SET answer = 'Alle aardappelplanten van één ongeslachtelijk vermeerderd ras zijn genetisch identiek. Ze zijn allemaal even gevoelig (of even resistent) voor dezelfde ziekte. Als Phytophthora één plant infecteert, kan de ziekteverwekker razendsnel alle identieke planten aantasten, want er zijn geen genetisch verschillende individuen die weerstand bieden. Dit is precies wat er gebeurde tijdens de Ierse aardappelhongersnood (1845-1852), waarbij bijna de hele oogst verloren ging.'
WHERE id = 435
  AND answer = 'Alle aardappelplanten van één ongeslachtelijk vermeerderd ras zijn genetisch identiek. Ze zijn allemaal even gevoelig (of even resistent) voor dezelfde ziekte. Als Phytophthora één plant infecteert, kan de schimmel razendsnel alle identieke planten aantasten, want er zijn geen genetisch verschillende individuen die weerstand bieden. Dit is precies wat er gebeurde tijdens de Ierse aardappelhongersnood (1845-1852), waarbij bijna de hele oogst verloren ging.';

-- [47] MISLEIDEND | questions 233 | paragraaf 4-2
-- Waarom: Begrip 150 zegt letterlijk dat kalk voor de stevigheid zorgt en lijmstof voor de buigzaamheid. "Alleen kalk" is dus verdedigbaar. Collageen komt in de les niet voor; daar heet het lijmstof.
-- Oud question: Wat geeft botten stevigheid?
-- Oud options: ["Collageen alleen", "Calciumzouten (kalk) en collageen", "Alleen kalk", "Vet in het beenmerg"]
-- Oud answer: Calciumzouten (kalk) en collageen
-- Oud explanation: Botweefsel bestaat uit twee componenten: calciumzouten geven hardheid en stevigheid; collageen geeft veerkracht. Samen maken ze botten hard maar niet te breekbaar.
UPDATE questions
SET question = 'Uit welke twee stoffen bestaat botweefsel vooral?',
    options = '["Vet en water", "Kalk en vet", "Kalk en lijmstof", "Lijmstof en suiker"]'::jsonb,
    answer = 'Kalk en lijmstof',
    explanation = 'Kalk maakt het bot hard en stevig. Lijmstof (collageen) maakt het bot een beetje buigzaam. Samen zorgen ze dat een bot sterk is en niet snel breekt.'
WHERE id = 233
  AND question = 'Wat geeft botten stevigheid?'
  AND options = '["Collageen alleen", "Calciumzouten (kalk) en collageen", "Alleen kalk", "Vet in het beenmerg"]'::jsonb
  AND answer = 'Calciumzouten (kalk) en collageen'
  AND explanation = 'Botweefsel bestaat uit twee componenten: calciumzouten geven hardheid en stevigheid; collageen geeft veerkracht. Samen maken ze botten hard maar niet te breekbaar.';

-- [48] MISLEIDEND | questions 234 | paragraaf 4-2
-- Waarom: De leerling leert "lijmstof". Dat woord ontbreekt in het voorbeeldantwoord, dus de AI kan het afkeuren.
-- Oud answer: 1) Calciumzouten (kalk): geven hardheid en stevigheid aan het bot. 2) Collageen (eiwit): geeft veerkracht zodat botten niet meteen breken bij een klap.
UPDATE questions
SET answer = '1) Calciumzouten (kalk): geven hardheid en stevigheid aan het bot. 2) Lijmstof (collageen, een eiwit): maakt het bot een beetje buigzaam zodat botten niet meteen breken bij een klap.'
WHERE id = 234
  AND answer = '1) Calciumzouten (kalk): geven hardheid en stevigheid aan het bot. 2) Collageen (eiwit): geeft veerkracht zodat botten niet meteen breken bij een klap.';

-- [49] MISLEIDEND | questions 259 | paragraaf 4-4
-- Waarom: Spreekt vraag 263 en les 4-5 tegen: spierpijn achteraf komt door lichte beschadiging. Melkzuur hoort bij het branderige gevoel tijdens de inspanning.
-- Oud explanation: Anaerobe verbranding = energie zonder zuurstof, maar met melkzuur als afvalproduct. Melkzuur = spierpijn.
UPDATE questions
SET explanation = 'Verbranding zonder zuurstof levert snel energie, maar er ontstaat melkzuur. Dat hoort bij het branderige gevoel tijdens zware inspanning. De spierpijn van de dag erna komt door kleine beschadigingen in de spier.'
WHERE id = 259
  AND explanation = 'Anaerobe verbranding = energie zonder zuurstof, maar met melkzuur als afvalproduct. Melkzuur = spierpijn.';

-- [50] MISLEIDEND | questions 262 | paragraaf 4-4
-- Waarom: Bekend misverstand: op de hoogte van het ISS is de zwaartekracht nog ongeveer 90%. Astronauten zweven omdat ze samen met het ruimtestation om de aarde vallen.
-- Oud answer: In de ruimte is er geen zwaartekracht, waardoor spieren nauwelijks belast worden. Spieren die niet gebruikt worden, breken af (atrofie): de spiercellen worden dunner. Op aarde gebruiken we constant onze spieren om te bewegen en de zwaartekracht te weerstaan. Zonder die belasting is er geen prikkel voor de spieren om sterk te blijven.
UPDATE questions
SET answer = 'In een ruimtestation zijn astronauten gewichtloos, waardoor spieren nauwelijks belast worden. Spieren die niet gebruikt worden, breken af (atrofie): de spiercellen worden dunner. Op aarde gebruiken we constant onze spieren om te bewegen en de zwaartekracht te weerstaan. Zonder die belasting is er geen prikkel voor de spieren om sterk te blijven.'
WHERE id = 262
  AND answer = 'In de ruimte is er geen zwaartekracht, waardoor spieren nauwelijks belast worden. Spieren die niet gebruikt worden, breken af (atrofie): de spiercellen worden dunner. Op aarde gebruiken we constant onze spieren om te bewegen en de zwaartekracht te weerstaan. Zonder die belasting is er geen prikkel voor de spieren om sterk te blijven.';

-- [51] MISLEIDEND | questions 328 | paragraaf 5-3
-- Waarom: Spreekt vraag 308 tegen, waar een hoortoestel juist helpt bij schade in het slakkenhuis. Het verschil is hoeveel haarcellen nog werken.
-- Oud question: Iemand met gehoorverlies in de cochlea herstelt niet met een hoortoestel, maar wel met een cochleair implantaat. Leg het verschil uit.
UPDATE questions
SET question = 'Bij iemand zijn bijna alle haarcellen in het slakkenhuis kapot. Een hoortoestel helpt dan nauwelijks, maar een cochleair implantaat wel. Leg het verschil uit.'
WHERE id = 328
  AND question = 'Iemand met gehoorverlies in de cochlea herstelt niet met een hoortoestel, maar wel met een cochleair implantaat. Leg het verschil uit.';

-- [52] MISLEIDEND | questions 368 | paragraaf 5-7
-- Waarom: Het antwoord gaat over gedrag (vaker harde muziek), niet over gevoeligheid. Een leerling die een lichamelijke oorzaak zoekt, wordt op het verkeerde been gezet.
-- Oud question: Waarom zijn jonge mensen gevoeliger voor permanente gehoorschade dan ouderen?
UPDATE questions
SET question = 'Waarom lopen jongeren extra risico op blijvende gehoorschade?'
WHERE id = 368
  AND question = 'Waarom zijn jonge mensen gevoeliger voor permanente gehoorschade dan ouderen?';

-- [53] MISLEIDEND | questions 406 | paragraaf 6-3
-- Waarom: Dat zijn twee soorten; vraag 403 en de les leren juist dat stuifmeel van een andere soort niet werkt. Kruisen van rassen binnen één soort is het gewone voorbeeld. Elstar is echt zo ontstaan, in Wageningen.
-- Oud question: Perziken en kersen worden gekruist om nieuwe fruitrassen te maken. Leg uit welke stappen (bestuiving, bevruchting) worden uitgevoerd en waarom genetische variatie het doel is.
-- Oud answer: De veredeler neemt stuifmeel van de ene plantensoort en brengt dit handmatig over naar de stempel van de andere soort (handbestuiving = kunstmatige kruisbestuiving). Daarna vindt bevruchting plaats: de kiembuis groeit door de stijl en de zaadcellen versmelten met de eicellen. De bevruchte eicellen groeien uit tot zaden. Uit die zaden groeien hybride planten met eigenschappen van beide ouders. Het doel van genetische variatie is het combineren van gewenste eigenschappen, zoals smaak van de kers met ziekteweerstand van de perzik.
-- Oud explanation: Plantenveredeling via kruisbestuiving en -bevruchting is al eeuwen oud. Moderne veredeling combineert dit met selectie op specifieke kenmerken.
UPDATE questions
SET question = 'De appel Elstar is ontstaan door twee appelrassen te kruisen: Golden Delicious en Ingrid Marie. Leg uit welke stappen (bestuiving, bevruchting) hierbij nodig zijn en waarom een kweker twee rassen kruist.',
    answer = 'De kweker brengt met de hand stuifmeel van het ene appelras op de stempel van het andere ras (bestuiving). Daarna groeit een stuifmeelbuis door de stijl en versmelt de mannelijke geslachtscel met de eicel (bevruchting). Er ontstaan zaden met erfelijke eigenschappen van beide rassen. Uit elk zaad groeit een andere boom. De kweker kiest daaruit de boom met de beste combinatie van eigenschappen, zoals smaak en houdbaarheid.',
    explanation = 'Bij kruisen combineer je de eigenschappen van twee ouders. Dat geeft variatie, en daaruit kan de kweker kiezen.'
WHERE id = 406
  AND question = 'Perziken en kersen worden gekruist om nieuwe fruitrassen te maken. Leg uit welke stappen (bestuiving, bevruchting) worden uitgevoerd en waarom genetische variatie het doel is.'
  AND answer = 'De veredeler neemt stuifmeel van de ene plantensoort en brengt dit handmatig over naar de stempel van de andere soort (handbestuiving = kunstmatige kruisbestuiving). Daarna vindt bevruchting plaats: de kiembuis groeit door de stijl en de zaadcellen versmelten met de eicellen. De bevruchte eicellen groeien uit tot zaden. Uit die zaden groeien hybride planten met eigenschappen van beide ouders. Het doel van genetische variatie is het combineren van gewenste eigenschappen, zoals smaak van de kers met ziekteweerstand van de perzik.'
  AND explanation = 'Plantenveredeling via kruisbestuiving en -bevruchting is al eeuwen oud. Moderne veredeling combineert dit met selectie op specifieke kenmerken.';

-- [54] MISLEIDEND | questions 422 | paragraaf 6-5
-- Waarom: Bestaat niet in het Nederlands; de term is crossing-over. Hij staat hier in het goede antwoord. Zie ook 428 en 429.
-- Oud options: ["Er zijn meer nakomelingen", "DNA van twee ouders wordt gecombineerd, plus kruisingsover tijdens meiose", "Mutaties komen vaker voor", "De nakomelingen zijn groter"]
-- Oud answer: DNA van twee ouders wordt gecombineerd, plus kruisingsover tijdens meiose
-- Oud explanation: Bij geslachtelijke voortplanting komen geslachtscellen tot stand via meiose, waarbij chromosomen van vader en moeder door elkaar worden gemengd (kruisingsover). Bij bevruchting combineert DNA van twee ouders. Dit levert elke nakomeling een unieke combinatie van erfelijke eigenschappen op.
UPDATE questions
SET options = '["Er zijn meer nakomelingen", "DNA van twee ouders wordt gecombineerd, plus het mengen van chromosomen bij de vorming van geslachtscellen", "Mutaties komen vaker voor", "De nakomelingen zijn groter"]'::jsonb,
    answer = 'DNA van twee ouders wordt gecombineerd, plus het mengen van chromosomen bij de vorming van geslachtscellen',
    explanation = 'Bij geslachtelijke voortplanting komen geslachtscellen tot stand via meiose, waarbij chromosomen van vader en moeder door elkaar worden gemengd (crossing-over). Bij bevruchting combineert DNA van twee ouders. Dit levert elke nakomeling een unieke combinatie van erfelijke eigenschappen op.'
WHERE id = 422
  AND options = '["Er zijn meer nakomelingen", "DNA van twee ouders wordt gecombineerd, plus kruisingsover tijdens meiose", "Mutaties komen vaker voor", "De nakomelingen zijn groter"]'::jsonb
  AND answer = 'DNA van twee ouders wordt gecombineerd, plus kruisingsover tijdens meiose'
  AND explanation = 'Bij geslachtelijke voortplanting komen geslachtscellen tot stand via meiose, waarbij chromosomen van vader en moeder door elkaar worden gemengd (kruisingsover). Bij bevruchting combineert DNA van twee ouders. Dit levert elke nakomeling een unieke combinatie van erfelijke eigenschappen op.';

-- [55] MISLEIDEND | questions 428 | paragraaf 6-5
-- Waarom: Zie 422.
-- Oud answer: Bij meiose worden chromosomen van vader en moeder door elkaar gemengd via kruisingsover, en er vindt willekeurige verdeling van chromosomen plaats. Elke geslachtscel (eicel of zaadcel) heeft daardoor een unieke chromosoomcombinatie. Na bevruchting combineert het DNA van beide ouders tot een nieuw, uniek individu. Biologisch voordeel: elk kind heeft zijn eigen combinatie van sterke eigenschappen van beide ouders, plus nieuwe combinaties die misschien beter zijn aangepast aan de omgeving.
UPDATE questions
SET answer = 'Bij meiose worden chromosomen van vader en moeder door elkaar gemengd via crossing-over, en er vindt willekeurige verdeling van chromosomen plaats. Elke geslachtscel (eicel of zaadcel) heeft daardoor een unieke chromosoomcombinatie. Na bevruchting combineert het DNA van beide ouders tot een nieuw, uniek individu. Biologisch voordeel: elk kind heeft zijn eigen combinatie van sterke eigenschappen van beide ouders, plus nieuwe combinaties die misschien beter zijn aangepast aan de omgeving.'
WHERE id = 428
  AND answer = 'Bij meiose worden chromosomen van vader en moeder door elkaar gemengd via kruisingsover, en er vindt willekeurige verdeling van chromosomen plaats. Elke geslachtscel (eicel of zaadcel) heeft daardoor een unieke chromosoomcombinatie. Na bevruchting combineert het DNA van beide ouders tot een nieuw, uniek individu. Biologisch voordeel: elk kind heeft zijn eigen combinatie van sterke eigenschappen van beide ouders, plus nieuwe combinaties die misschien beter zijn aangepast aan de omgeving.';

-- [56] MISLEIDEND | questions 429 | paragraaf 6-5
-- Waarom: Zie 422.
-- Oud answer: Het mechanisme is de willekeurige combinatie van chromosomen tijdens meiose (kruisingsover en onafhankelijke chromosoomverdeling) en bevruchting. Elk kind heeft een andere combinatie van de chromosomen van beide ouders. Gevolg voor erfelijke ziekten: als beide ouders drager zijn van een recessieve erfelijke ziekte, heeft elk kind een kans van 25% op de ziekte, maar elk kind afzonderlijk heeft zijn eigen chromosoomcombinatie. Prenataal onderzoek (vruchtwaterpunctie of vlokkentest) kan bepalen welke combinatie het specifieke kind heeft.
UPDATE questions
SET answer = 'Het mechanisme is de willekeurige combinatie van chromosomen tijdens meiose (crossing-over en onafhankelijke chromosoomverdeling) en bevruchting. Elk kind heeft een andere combinatie van de chromosomen van beide ouders. Gevolg voor erfelijke ziekten: als beide ouders drager zijn van een recessieve erfelijke ziekte, heeft elk kind een kans van 25% op de ziekte, maar elk kind afzonderlijk heeft zijn eigen chromosoomcombinatie. Prenataal onderzoek (vruchtwaterpunctie of vlokkentest) kan bepalen welke combinatie het specifieke kind heeft.'
WHERE id = 429
  AND answer = 'Het mechanisme is de willekeurige combinatie van chromosomen tijdens meiose (kruisingsover en onafhankelijke chromosoomverdeling) en bevruchting. Elk kind heeft een andere combinatie van de chromosomen van beide ouders. Gevolg voor erfelijke ziekten: als beide ouders drager zijn van een recessieve erfelijke ziekte, heeft elk kind een kans van 25% op de ziekte, maar elk kind afzonderlijk heeft zijn eigen chromosoomcombinatie. Prenataal onderzoek (vruchtwaterpunctie of vlokkentest) kan bepalen welke combinatie het specifieke kind heeft.';

-- [57] MISLEIDEND | questions 447 | paragraaf 6-7
-- Waarom: De pindaplant duwt zijn eigen peulen de grond in; eekhoorns die pinda's begraven is geen natuurlijke verspreiding. De vraagzin ("niet als vrucht maar als zaad") klopt ook niet: een pinda in de dop is een peulvrucht. Met hazelnoot klopt het wel.
-- Oud question: Pinda's worden niet als vrucht maar als zaad verspreid. Hoe is dit mogelijk als het zaad eetbaar is?
-- Oud options: ["Het zaad wordt door de wind verspreid", "Dieren eten de pinda maar begraven de rest — de niet-opgegeten zaden kunnen kiemen", "De zaadhuid is te hard om te verteren", "Pinda's verspreiden zich via water"]
-- Oud answer: Dieren eten de pinda maar begraven de rest — de niet-opgegeten zaden kunnen kiemen
-- Oud explanation: Eekhoorns en andere dieren begraven pinda's als voedselreserve. Niet alle begraven pinda's worden teruggevonden en opgegeten. De vergeten pinda's (zaden) liggen in de grond op de juiste diepte en kunnen ontkiemen. De verspreiding werkt dus via het opslaggedrag van dieren, ook al is het zaad zelf eetbaar.
UPDATE questions
SET question = 'Muizen en eekhoorns eten hazelnoten. Hoe kan de hazelaar zich dan toch via deze dieren verspreiden?',
    options = '["De noten worden door de wind verspreid", "Dieren begraven een voorraad en vergeten een deel", "De dieren kunnen de noten niet verteren", "De noten drijven weg via het water"]'::jsonb,
    answer = 'Dieren begraven een voorraad en vergeten een deel',
    explanation = 'Muizen en eekhoorns verstoppen hazelnoten als wintervoorraad. De noten die ze vergeten, kunnen kiemen en uitgroeien tot een nieuwe hazelaar.'
WHERE id = 447
  AND question = 'Pinda''s worden niet als vrucht maar als zaad verspreid. Hoe is dit mogelijk als het zaad eetbaar is?'
  AND options = '["Het zaad wordt door de wind verspreid", "Dieren eten de pinda maar begraven de rest — de niet-opgegeten zaden kunnen kiemen", "De zaadhuid is te hard om te verteren", "Pinda''s verspreiden zich via water"]'::jsonb
  AND answer = 'Dieren eten de pinda maar begraven de rest — de niet-opgegeten zaden kunnen kiemen'
  AND explanation = 'Eekhoorns en andere dieren begraven pinda''s als voedselreserve. Niet alle begraven pinda''s worden teruggevonden en opgegeten. De vergeten pinda''s (zaden) liggen in de grond op de juiste diepte en kunnen ontkiemen. De verspreiding werkt dus via het opslaggedrag van dieren, ook al is het zaad zelf eetbaar.';

-- [58] MISLEIDEND | questions 448 | paragraaf 6-7
-- Waarom: De harde schaal is de binnenste laag van de vruchtwand; het zaad zit daarbinnen (het witte kokosvlees hoort erbij). Ook een plakfout: "luchtrijkzodat".
-- Oud answer: De kokosnoot heeft een drijvende vezellaag (de harde bruine buitenkant is eigenlijk het zaad, de vezellaag eromheen is de vruchtwand). Deze vezellaag is licht en luchtrijkzodat de noot drijft. De noot is waterbestendig en kan maanden in zout water overleven zonder te rotten. De voedselreserve (kokosvlees en kokoswater) voorziet de kiem van voedsel totdat hij op land kiemt.
UPDATE questions
SET answer = 'De kokosnoot heeft een drijvende vezellaag (de vezels en de harde schaal horen bij de vruchtwand, het zaad zit daarbinnen). Deze vezellaag is licht en luchtrijk, zodat de noot drijft. De noot is waterbestendig en kan maanden in zout water overleven zonder te rotten. De voedselreserve (kokosvlees en kokoswater) voorziet de kiem van voedsel totdat hij op land kiemt.'
WHERE id = 448
  AND answer = 'De kokosnoot heeft een drijvende vezellaag (de harde bruine buitenkant is eigenlijk het zaad, de vezellaag eromheen is de vruchtwand). Deze vezellaag is licht en luchtrijkzodat de noot drijft. De noot is waterbestendig en kan maanden in zout water overleven zonder te rotten. De voedselreserve (kokosvlees en kokoswater) voorziet de kiem van voedsel totdat hij op land kiemt.';

COMMIT;
