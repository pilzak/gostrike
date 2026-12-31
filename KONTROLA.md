# Denní kontrola

Nejnovější nahoře. U každého dne: co bylo špatně, co se opravilo, co zbývá.

## 2026-12-31

Zbraně a mise, k tomu včerejší novinky (Divadlo, nová výstroj, texty). Nový test `zbrane.py` zkouší všech 46 zbraní.

- Kdo sebral munici ze země, nemohl až do smrti levým tlačítkem sekat koupenou zbraní nablízko (hra hlásila, že došly náboje). V Arms Race tak šlo přijít o poslední stupeň. Opraveno; munice zároveň mizela i hráči s plnou zásobou.
- Klik, kterým se hráč po smrti vrací do hry, hned vystřelil: přišel o úvodní ochranu i o náboj. Opraveno. Pravý klik po smrti navíc vracel hráče se zapnutým zaměřovačem.
- Prohlížení zbraně (V) přerušilo nabíjení kteréhokoliv bota. Opraveno.
- Tabulka výsledků zůstala viset, když hráč s podrženým Tab odešel z okna. Opraveno.
- Divadlo chybělo v `zatez.py`, je doplněné (jen některé servery: `SRV=14,15 tools/test/vse.sh zatez.py`). Pády 0, zaseknutí nejvýš jedno za zápas. Mise, modely nové výstroje a texty ve třech jazycích bez chyb.
- Zbývá, rozhodne majitel: rychlé přepnutí na jinou zbraň a zpět zkrátí čekání mezi výstřely (Kvantum-X 10 ran za 5 s místo 4, Kerberos 10 místo 6, Perun 6 místo 3). Oprava by změnila sílu zbraní, proto jen zapsáno (`setW` v `hra/game.js`).
- Zbývá: na Střechách boti dál padají z mapy (12 až 30 za zápas).

## 2026-12-30

Účty, posílání coinů, chat a texty (nový test `ucty.py`, databázi v něm nahrazuje malá náhrada):

- Host s koupeným Holo skinem si založil účet a skin mu zmizel z těla; v obchodě byl znovu na prodej a tlačítko nic nedělalo. Server skin přenesl, ale nikomu to neřekl a neuložil. Opraveno.
- Účet otevřený na dvou místech: poslané coiny si občas připsalo starší okno, které se už neukládá, a ztratily se. Teď je bere jen okno, které se ukládá; ze staršího se coiny ani nedají poslat.
- Stav hráče se měřil ve znacích, limit je ale v bajtech: s dlouhými zprávami v azbuce se v husté přestřelce občas neodeslal a hráč ostatním na chvíli zamrzl. Opraveno.
- Dva hráči se stejným počtem vyřazení i smrtí: každý viděl vyhrát toho druhého a výhru nedostal nikdo. Teď všichni vidí stejného vítěze.
- Texty: všechny klíče mají tři jazyky i stejná místa pro čísla, nic nechybí.
- Zbývá: komu se změní heslo na jiném počítači, dozví se to až po obnovení stránky. Převod coinů hráči, který se už nevrátí, nejde zrušit.

Holo skiny:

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
