# Denní kontrola

Nejnovější nahoře. U každého dne: co bylo špatně, co se opravilo, co zbývá.

## 2026-12-30

- Holo skiny (Kitsune, Temný rytíř, Revenant, Loutka) byly od přidání Obsidianu vybledlé do běla: úprava v `skin.js` rozbila textovou náhradu v `obraz.js` a celá postava dostala záři. Opraveno, `obsidian.py` to teď hlídá.

## 2026-12-29

- Kolo se řídilo hodinami v počítači hráče; kdo je měl špatně, mohl ostatním začít kolo znovu. Teď platí čas serveru a stejné kolo skončí jen jednou.
- Hráč, který hru minimalizoval, po návratu přepsal botům skóre starými čísly. Opraveno.
- Aktualizace serveru uprostřed zápasu: odehraný čas se předá novému serveru, hráč vidí, že spojení vypadlo a vrátilo se. Kdo začal hrát přesně při výpadku, zůstal sám; teď se připojí k ostatním.
- Zaplacený Holo skin, o kterém server po restartu neví, se obnoví sám.
- Zóna: na schodech ve skladu se postava cestou dolů zasekla hlavou o strop.
- Boti: mapa cest vedla skrz podlahy (Zóna) a u okrajů se boti zmítali na místě (Střechy). Zaseknutí kleslo ze 75 na jednotky za 12 zápasů.
- Přihlašování: počítání pokusů už nejde obejít podvrženou adresou.
- Zbývá: v Arms Race na Střechách boti občas spadnou při honění soupeře.
