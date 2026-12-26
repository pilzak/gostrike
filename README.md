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

## Holo skiny (jen pro adminy)

- `hra/holo.js` hýbe kostmi a kreslí záložku Holo, `hra/skin.js` kreslí materiály a srst, práva hlídá `holo.go`.
- Modely jsou v `tools/fox.js` a `tools/zombie.js`. Po úpravě spusť `node tools/fox.js` nebo `node tools/zombie.js`, vznikne `hra/holo-*.bin`. Hra je stáhne, až když skin někdo má na sobě.
- **Kitsune** (`fox`) je jediný kus. Dostane ho automaticky ten, kdo se přihlásí heslem `OWNER_KEY` na `/#majitel`. Žádné ID není v kódu.
- **Revenant** (`zombie`) může dát majitel nebo jiný admin jen adminovi. Kdo přestane být admin, o skin přijde.
- Udělení, odebrání i odmítnuté pokusy jsou v logu serveru a v databázi pod klíčem `holo:log` (posledních 500).

## Žebříček

- `top.go` drží statistiky všech hráčů (i hostů) a ukládá je do databáze pod klíč `top`. Součty posílá hra po každém zápase, server je ořízne na to, co se za uplynulý čas dá stihnout.
- Vzhled je v `hra/social.js` (`topUi`).
