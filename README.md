# GOSTRIKE server

Hra pro víc hráčů v prohlížeči. Kdo má adresu, hraje. Nikdo se nepřihlašuje.

## Jak ho spustit na Render.com

[![Nasadit na Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/pilzak/gostrike)

Klikni na tlačítko, nebo postupuj ručně:

1. Na render.com se přihlas přes GitHub a zvol **New > Blueprint**.
2. Vyber repozitář a do pole `OWNER_KEY` napiš svoje heslo majitele (aspoň 8 znaků).
3. Potvrď a počkej, až se server spustí. Adresu ukáže Render nahoře na stránce služby.

## Majitel hry

Otevři adresu hry s `#majitel` na konci a zadej heslo z `OWNER_KEY`.
Pak máš nekonečno coinů a můžeš jmenovat adminy. Prohlížeč si to pamatuje.

## Účty hráčů (jméno a heslo)

Postup přihlášených hráčů se ukládá do databáze Upstash Redis, která je zdarma.

1. Na upstash.com se přihlas a vytvoř databázi Redis (region Frankfurt).
2. Zkopíruj `UPSTASH_REDIS_REST_URL` a `UPSTASH_REDIS_REST_TOKEN`.
3. Na Renderu otevři službu > **Environment** a obě hodnoty tam přidej pod stejnými jmény.

Bez nich hra funguje dál, jen se nedá přihlásit a věci zůstávají v prohlížeči hráče.

## Zkouška na vlastním počítači

`OWNER_KEY=moje-heslo go run .` a otevři http://localhost:8080

## Temný rytíř (Holo pro Top 5)

- Nosit ho smí jen prvních pět hráčů v žebříčku podle výher. Shodu rozhodují zabití, potom méně smrtí, nakonec totožnost hráče. Pořadí počítá `topOrder` v `top.go`, stejné vidí i tabulka ve hře. Počet míst a sloupec se mění v konstantách `topTop` a `topRank`.
- Nárok se přepočítá po každé změně žebříčku. Kdo z Top 5 vypadne, tomu rytíř hned zmizí a vrátí se jeho uložená výstroj. Majitel ani admini ho automaticky nemají a nejde ho nikomu dát.
- Hra zatím nemá sezóny. Když se žebříček v databázi smaže (klíč `top`) a server restartuje, nárok zmizí všem.
- Zápasy počítá prohlížeč, server ale uzná jen tolik času, kolik hráč opravdu strávil na herním serveru, a k němu nejvýš přiměřený počet zabití a jednu výhru za 9 minut. Upravený program tak nemůže přeskočit čas, úplně vyloučit podvod ale nejde.
- Model je v `tools/knight.js` (`node tools/knight.js` → `hra/holo-knight.bin`), pohyb pláště a kouř v `hra/holo.js`. Pravidla hlídá `go test .`

## Zvuky zbraní

`python3 tools/zvuky.py <složka s nahrávkami>` spočítá zvuky odstřelovačky Abaddon, vystřihne střely z nahrávek a vše srovná na podobnou hlasitost. Výsledek je v `hra/voice.js`.

## Holo skiny

- `hra/holo.js` hýbe kostmi a kreslí záložku Holo, `hra/skin.js` kreslí materiály a srst, práva hlídá `holo.go`.
- Modely jsou v `tools/fox.js` a `tools/zombie.js`. Po úpravě spusť `node tools/fox.js` nebo `node tools/zombie.js`, vznikne `hra/holo-*.bin`. Hra je stáhne, až když skin někdo má na sobě.
- **Kitsune** (`fox`) mají automaticky majitel (kdo se přihlásí heslem `OWNER_KEY` na `/#majitel`) a všichni admini. Kdo přestane být adminem, o ni přijde. Koupit ani rozdávat nejde. Žádné ID není v kódu.
- **Revenant** (`zombie`) se kupuje za 140 000 coinů (`HOLO_PRICE` v `hra/gear.js`). Koupený nejde odebrat. Majitel nebo admin ho může dát zdarma adminovi; takový zmizí, když přestane být admin. Coiny jsou v profilu hráče, server je neověřuje.
- **Rozbitá loutka** (`puppet`) se kupuje stejně jako Revenant. Model je v `tools/puppet.js`, chůze na chůdách v `puppetGait` a cukání hlavy, čelist, drát a řetízky v `puppetPose` (`hra/holo.js`). Co je na prodej, určuje `holoSale` v `holo.go` a `HOLO_SALE` v `hra/gear.js`.
- Udělení, odebrání i odmítnuté pokusy jsou v logu serveru a v databázi pod klíčem `holo:log` (posledních 500).

- **Obsidian** (`crawler` a ženská varianta `crawlerf`) se kupuje stejně, zaplacené je pod `holo.3` a `holo.4`. Model obou je v `tools/crawler.js` (`node tools/crawler.js` a `node tools/crawler.js f`, každý asi 4 minuty). Chůze `crawlGait`, zadní nohy, oči a tlama `crawlPose` v `hra/holo.js`. Materiály 20 (oko), 21 (mokrý krunýř) a 22 (hrubá srst) v `hra/skin.js` se na zesvětlených mapách samy ztmaví (`uLift`). Hlášky zatím nemá: až budou nahrávky, přidat počet do `HLAS` a načasování do `RYTMUS` v `hra/vitez.js`. Test `tools/test/obsidian.py`.

## Žebříček

- `top.go` drží statistiky všech hráčů (i hostů) a ukládá je do databáze pod klíč `top`. Součty posílá hra po každém zápase, server je ořízne na to, co se za uplynulý čas dá stihnout.
- Vzhled je v `hra/social.js` (`topUi`).

## Zbraně 40–45, zrcadlový kov, hudba a inventář

- **Kroisos (40)** zlatý Desert Eagle, čísla shodná s Antihmotou (8). **Bruncvík (41)** stříbrná Bren 2, **Krakatit (42)**, **Golem (43)**. **Azure Vanguard (44)** má čísla Koščeje (20) a **Nova Pulse (45)** čísla Huginna (27), dokud majitel neurčí vlastní.
- **Kolekce výstroje** (85 kusů v osmi stylech) je v `hra/kolekce.js`: `HELM`, `ARMOR` + `RUK` (rukávy), `PANTS`, `BOOTS`. Ceny a barvy doplňků drží `KOL` v `hra/gear.js`, jména `KOLTXT` a styly `TEMA`/`TEMN` v `hra/i18n.js`; všude stejné pořadí. Čísla kusů navazují za sady, nové přidávej jen na konec, jinak by se hráčům proházely koupené věci. Barva `P` je týmový doplněk. Povrchy 20 až 33 jsou v `hra/engine.js`. Kontrola modelů: `node tools/test/kolekce.js`.
- **Dotykové ovládání** je v `hra/dotyk.js` (páka, míření, tlačítka) a na konci stylů v `index.html` pod `.dotyk`. Zapne se samo při dotyku, myš ho vypne. Zkouška s více prsty: `tools/test/vse.sh dotyk.py`.
- **Logo**: tvar je jen v `tools/logo.py`, skript ho přepíše do stránky, animací i 3D úvodu.
- Dodané GLB (Desert Eagle, Azure Vanguard, Nova Pulse) nemají kostru, animace ani textury. Tvary jsou podle nich postavené znovu v `hra/sdf.js`, pohyb řeší `hra/relics.js`.
- Materiál `s: 12` je zrcadlový kov (odráží oblohu, zem, slunce a světla mapy), `s: 13` je proudící energie. Oba jsou v shaderu v `hra/engine.js`.
- Hudba: `python3 tools/hudba.py` spočítá `hra/hudba.mp3` (smyčka 64 s), přehrává ji `hra/hudba.js`. Výchozí hlasitost je 35 % v lobby (`cfg.mus`) a 5 % v zápase (`cfg.musg`).
- Záložka Inventář ukazuje, co hráč vlastní; Výstroj a Zbraně jen to, co si může koupit.

## Ceny

Vše je v `hra/gear.js`: `ARMS` zbraně (kolem 12 000, kolem 28 000, prémiové 60 000), `SKINS` barevné a světelné skiny (5 000 až 36 000, přičítá se k ceně zbraně), výstroj je základ × 30.

## Mise

`hra/mise.js`: 3 denní (500, 1000, 1500 coinů) a 4 týdenní (3000, 5000, 7000, 10 000). Tabulka `MIS` drží odměny, druhy a cíle. Výběr se počítá z data, denní se mění o půlnoci a týdenní v pondělí podle hodin hráče. Postup je v profilu (`pf.mis`).

## Obraz

`hra/obraz.js` rozšiřuje engine: povrchy map (`SH.staticF`), odrazy v podlaze, zastínění koutů, záře a barevné ladění. Mapa si vzhled ladí v `env` (`refl` [lesk, louže, výška podlahy], `grade` [záře, sytost, kontrast, ztmavení krajů], `tint`, `lift`). Kvalita `cfg.q`: 0 rychlá, 1 střední, 2 plná. Pod 42 snímků za vteřinu se sama sníží (`Plyn`), dokud si ji hráč nevybere ručně.

## Smrt a krev, jména botů, čisté vzory

- `hra/smrt.js`: tělo padá ve směru zásahu (póza v `drawBody` přes `e.fall`), zbraň vypadne, krev stříkne na zem a zdi a rozlije se kaluž. Materiál krve je `s: 14`.
- `chF` v `hra/engine.js`: `nf()` rozplyne vzor menší než bod obrazovky, aby při pohybu nezrnil. Nové vzory pište přes `nf(poloha, frekvence)`.
- Přezdívky botů jsou v `BOTN` v `hra/i18n.js`, vybírá je `botName()` podle serveru a kola.

## Úvodní animace

`hra/intro.js` ukáže při prvním spuštění výzvu ke kliknutí a pak animaci loga (`store` klíč `intro`; znovu tlačítkem v lobby). Zvuk `hra/intro.mp3` skládá `python3 tools/intro.py <nahrávka>`; časy `IN` musí být v obou souborech stejné. Obraz závisí jen na čase `t`, takže se dá vykreslit i do videa přes `Intro.draw(t)`.

## Mapa Divadlo

- Je v `hra/divadlo.js` (ostatní mapy v `hra/maps.js`). Jeviště je na -z, foyer na +z.
- `m.bake` jsou lampy zapečené do vrcholů při načtení mapy (`buildWorldMesh`), za běhu nic nestojí. `m.lights` jsou světla počítaná za běhu, kreslí se jen čtyři nejbližší.
- `hid` u kvádru = neviditelná překážka pod ozdobným tvarem (sedadla, sloupy, stromy). `m.veils` jsou závěsy: projde se jimi a schovají hráče před boty.
- Nová mapa patří do `ARENAS` a `PERM_KIND` v `game.js`, `SRVTXT` a `map.*` v `i18n.js`, `ORB`, `MISTA` ve `vitez.js`, tlačítek `#mkkind` v `index.html` a seznamů v testech.

## Lobby a Arms Race

- Po startu je vidět jen postava a vlevo `#nav` (Hrát, Obchod, Inventář, Žebříček, dole Nastavení). Které záložky pod co patří, říká `SEC` v `hra/lobby.js`; `setTab('home')` panel zavře.
- Číslo serveru určuje mapu a režim: druh = mapa × 3 + režim (0 každý sám, 1 týmy, 2 Arms Race), viz `srvOf` a `PERM_KIND` v `hra/game.js`.
- Arms Race je v `hra/zavod.js`, pořadí zbraní v `LADDER`. Úroveň je přímo počet vyřazení `e.k`. Smrt úroveň nesníží (ani vyřazení nablízko), poslední stupeň se počítá jen nablízko.
- Výhra ukončí kolo dřív: hostitel posune začátek kola `G.ro` tak, aby hodiny ukázaly konec. Do statistik ani žebříčku se tenhle režim nepočítá (`G.st.ar`), coiny, úrovně a mise ano.

## Vítěz v Holo skinu

- Když skončí první hráč v Holo skinu, předvede na právě hrané mapě přes celou obrazovku svou animaci (po 3 s se posune vlevo a vpravo přijede tabulka) a všem na serveru zazní hláška. Vše je v `hra/vitez.js`: `VITEZ.<skin>.f(t)` vrací pózu v čase `t` sekund, místa na mapách jsou v `MISTA`, `kf(t, čas, hodnota, čas, hodnota…)` je plynulý přechod.
- Hlášky jsou `hra/hlas-<skin>-<číslo>.mp3`, jejich počet je v `HLAS`. Po výhře se střídají podle kola, takže všichni slyší stejnou. V lobby zazní jen tomu, kdo si skin nasadí.
- Rekvizity (lebka, mozek ve čtyřech stupních ukousnutí, prst) jsou v `hra/sdf.js`. Liška má v `MISTA` navíc střechu, ze které skáče; zvuky animací jsou v `ev`.
- Načasování na hlas je v `RYTMUS` (`hra/vitez.js`), zvlášť pro každou nahrávku: `w` = kdy hlas začne, `m` = dvojice čas ve scéně / čas v animaci, `d` = slova s důrazem, na která postava přikývne. Při výměně nahrávky je potřeba přeměřit. Scéna se řídí hodinami nahrávky (`Hlaska.cas`), takže se s ní nerozejde.
- Loutka u hlášky otevírá čelist podle hlasitosti nahrávky (`Hlaska.lvl`).

## Testy a denní kontrola

- `tools/test/vse.sh` sestaví server a projde testy v prohlížeči (Playwright, softwarové kreslení, celé asi 25 minut); jeden test: `tools/test/vse.sh sit.py`. Na konci má být `CHYBY []`. Spouštět jen jeden test najednou.
- `ucty.py` založení účtu, druhý počítač, posílání coinů, chat a změna hesla; databázi nahrazuje malá náhrada přímo v testu.
- `lobby.py` rozložení lobby na telefonech a tabletu, hlasitost po načtení, co nesmí zůstat do dalšího zápasu.
- `zbrane.py` všechny zbraně: výstřel, zásah, nabití, munice ze země, návrat do hry po smrti.
- `sit.py` špatné hodiny hráče, hra na pozadí, restart serveru uprostřed zápasu. `vitez.py` nákup Holo, hlášky, závěr kola. `mise.py`, `inventar.py`, `armsrace*.py` podle jména.
- `zatez.py` zrychleně odehraje celý zápas s boty na každém serveru: `padu` pády z mapy (Střechy asi 10–30, jinde 0), `zasek` boti stojící 8 s na místě (nejvýš pár), `nan` a `VYJIMKY` musí být prázdné. `cesty.py` hlídá, že se dá odevšad dojít všude, `chuze.py` zkouší projít každé spojení.
- Kolo běží podle hodin serveru (`tnow`, měření v `net.js`). Při vypnutí (SIGTERM) server uloží žebříček a odehraný čas, nový si ho převezme (`shutdown`, `playLoad` v `top.go`).
- Co našla denní kontrola, je v `KONTROLA.md`.
