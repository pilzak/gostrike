// Texty hry ve třech jazycích: čeština | angličtina | ukrajinština. Všechna jména zbraní a výstroje jsou tady.
'use strict';
const LANGS = [['cs', 'cs-CZ'], ['en', 'en-US'], ['uk', 'uk-UA']];
let LANG = (() => {
  let c = null; try { c = JSON.parse(localStorage.getItem('odpal.cfg')); if (!c && localStorage.getItem('odpal.pf')) c = {}; } catch { }
  const i = c?.lang === 'ru' ? 2 : LANGS.findIndex(l => l[0] === c?.lang); if (i >= 0) return i; if (c) return 0; // dosavadní hráči zůstanou u češtiny
  const n = (navigator.language || 'en').slice(0, 2); return n === 'cs' || n === 'sk' ? 0 : n === 'uk' ? 2 : 1;
})();
const tri = s => { const a = s.split('|'); return a.length === 3 ? a : [s, s, s]; };
const lines = s => s.trim().split('\n').map(l => l.split(';').map(x => tri(x.trim())));

// ---------- zbraně (pořadí jako WPN): jméno; druh ----------
const WTXT = lines(`
Mechatron|Mechatron|Мехатрон; hasák|wrench|гайковий ключ
Pulsar-9|Pulsar-9|Пульсар-9; samopal|submachine gun|пістолет-кулемет
Kerberos|Cerberus|Цербер; brokovnice|shotgun|дробовик
Kvantum-X|Quantum-X|Квант-X; odstřelovací puška|sniper rifle|снайперська гвинтівка
Graviton|Graviton|Гравітон; granátová pistole|grenade pistol|гранатний пістолет
Supernova|Supernova|Наднова; raketomet|rocket launcher|ракетниця
Tachyon-7|Tachyon-7|Тахіон-7; kulomet|machine gun|кулемет
Neutrino|Neutrino|Нейтрино; pistole|pistol|пістолет
Antihmota|Antimatter|Антиматерія; těžká pistole|heavy pistol|важкий пістолет
Orbital-X|Orbital-X|Орбіта-X; přesná puška|marksman rifle|влучна гвинтівка
Fenrir|Fenrir|Фенрір; runová brokovnice|runic shotgun|рунічний дробовик
Anubis|Anubis|Анубіс; relikviový revolver|relic revolver|реліктовий револьвер
Plazmatron|Plasmatron|Плазматрон; krystalomet|crystal launcher|кристаломет
Lešij|Leshy|Лісовик; trnomet|thorn gun|шипомет
Banshee|Banshee|Банші; přízračné dělo|phantom cannon|примарна гармата
Thanatos|Thanatos|Танатос; halapartna|halberd|алебарда
Valkýra|Valkyrie|Валькірія; dávková puška|burst rifle|гвинтівка з чергами
Morana|Morana|Морана; kosa duší|soul scythe|коса душ
Gorynyč|Gorynych|Горинич; dračí plamenomet|dragon flamethrower|драконячий вогнемет
Raidžin|Raijin|Райдзін; blesková puška|lightning rifle|грозова гвинтівка
Koščej|Koschei|Кощій; kostěný kulomet|bone machine gun|кістяний кулемет
Ymir|Ymir|Імір; ledová brokovnice|ice shotgun|крижаний дробовик
Amaterasu|Amaterasu|Аматерасу; sluneční karabina|sun carbine|сонячний карабін
Medúza|Medusa|Медуза; hadí pistole|serpent pistol|зміїний пістолет
Žar-ptica|Zhar-Ptitsa|Жар-птиця; ohnivá pistole|fire pistol|вогняний пістолет
Kryo-7|Cryo-7|Кріо-7; ledová pistole|ice pistol|крижаний пістолет
Lamia|Lamia|Ламія; krvavý křesadlák|blood flintlock|кривавий кремінний пістоль
Huginn|Huginn|Хугін; havraní samopal|raven SMG|воронячий автомат
Hor|Horus|Гор; sokolí odstřelovačka|falcon sniper|соколина гвинтівка
Perun|Perun|Перун; hromová odstřelovačka|thunder sniper|громова гвинтівка
Fáfnir|Fafnir|Фафнір; dračí opakovačka|dragon repeater|драконяча гвинтівка
Temná hmota|Dark Matter|Темна матерія; půlnoční puška|midnight rifle|опівнічна гвинтівка
Artemis|Artemis|Артеміда; měsíční kuše|moon crossbow|місячний арбалет
Excalibur|Excalibur|Екскалібур; runový meč|runic sword|рунічний меч
Mjölnir|Mjölnir|Мйольнір; bouřné kladivo|storm hammer|молот бурі
Carnwennan|Carnwennan|Карнвеннан; stínová dýka|shadow dagger|кинджал тіні
Tiamat|Tiamat|Тіамат; dračí sekera|dragon axe|драконяча сокира
Gáe Bulg|Gáe Bulg|Га Болг; kopí úsvitu|spear of dawn|спис світанку
Seléné|Selene|Селена; stříbrná paprsková odstřelovačka|silver beam sniper|срібна променева снайперка
Abaddon|Abaddon|Абаддон; karmínová odstřelovačka|crimson sniper|багряна снайперка
Kroisos|Croesus|Крез; zlatý Desert Eagle|golden Desert Eagle|золотий Desert Eagle
Bruncvík|Bruncvik|Брунцвік; stříbrná puška Bren 2|silver Bren 2 rifle|срібна гвинтівка Bren 2
Krakatit|Krakatit|Кракатит; výbušná karabina|explosive carbine|вибуховий карабін
Golem|Golem|Голем; automatická brokovnice|automatic shotgun|автоматичний дробовик
Azure Vanguard|Azure Vanguard|Azure Vanguard; modrá přesná puška|blue precision rifle|синя точна гвинтівка
Nova Pulse|Nova Pulse|Nova Pulse; modrý bullpup samopal|blue bullpup SMG|синій булпап-автомат`);

// ---------- výstroj (pořadí jako GEAR) ----------
const GTXT = {
  helm: lines(`
Samson|Samson|Самсон; účes|haircut|зачіска
Šinobi|Shinobi|Сінобі; kukla|balaclava|балаклава
Leonidas|Leonidas|Леонід; přilba|combat helmet|каска
Puk|Puck|Пак; kšiltovka|cap|кепка
Daidalos|Daedalus|Дедал; stavební helma|hard hat|будівельна каска
Neonpunk|Neonpunk|Неонпанк; číro|mohawk|ірокез
Warp|Warp|Варп; motorkářská helma|biker helmet|мотошолом
Inaba|Inaba|Інаба; zaječí uši|hare ears|заячі вуха
Berserkr|Berserker|Берсерк; vikingská helma|viking helmet|шолом вікінга
Merlin|Merlin|Мерлін; čarodějný klobouk|wizard hat|капелюх чарівника
Android-01|Android-01|Андроїд-01; robotí hlava|robot head|голова робота
Lancelot|Lancelot|Ланселот; rytířská helma|knight helmet|лицарський шолом
Samhain|Samhain|Самайн; dýně|pumpkin|гарбуз
Kosmos-2099|Cosmos-2099|Космос-2099; kosmická helma|space helmet|шолом космонавта
Artuš|Arthur|Артур; královská koruna|royal crown|королівська корона`),
  armor: lines(`
Enkidu|Enkidu|Енкіду; tričko|T-shirt|футболка
Nanoštít|Nanoshield|Нанощит; vesta|vest|жилет
Robin Hood|Robin Hood|Робін Гуд; mikina|hoodie|худі
Faust|Faust|Фауст; smoking|tuxedo|смокінг
Ankou|Ankou|Анку; kostlivec|skeleton|скелет
Dracula|Dracula|Дракула; plášť|cape|плащ
Goliáš|Goliath|Голіаф; plátová zbroj|plate armor|лати
Mantikora|Manticore|Мантикора; ostnatá zbroj|spiked armor|шипована броня
Mecha-08|Mecha-08|Меха-08; robotí tělo|robot body|корпус робота
Ionjet|Ionjet|Іонджет; tryskový batoh|jetpack|реактивний ранець
Íris|Iris|Ірида; duhová křídla|rainbow wings|райдужні крила`),
  pants: lines(`
Odysseus|Odysseus|Одіссей; džíny|jeans|джинси
Argonaut|Argonaut|Аргонавт; kapsáče|cargo pants|карго
Satyr|Satyr|Сатир; kraťasy|shorts|шорти
Hypersonik|Hypersonic|Гіперзвук; tepláky|sweatpants|спортивні штани
Próteus|Proteus|Протей; maskáče|camo pants|камуфляж
Exoskelet|Exoskeleton|Екзоскелет; chrániče|knee pads|наколінники
Cú Chulainn|Cú Chulainn|Кухулін; kilt|kilt|кілт
Beowulf|Beowulf|Беовульф; plátové nohavice|plate greaves|латні поножі
Hydraulix|Hydraulix|Гідравлікс; robotí nohy|robot legs|ноги робота`),
  boots: lines(`
Antigrav|Antigrav|Антиграв; tenisky|sneakers|кеди
Romulus|Romulus|Ромул; kanady|combat boots|берці
Vodník|Vodyanoy|Водяник; holínky|rubber boots|гумові чоботи
Pecos Bill|Pecos Bill|Пекос Білл; kovbojky|cowboy boots|ковбойські чоботи
Domovoj|Domovoy|Домовик; bačkory|slippers|капці
Magnetar|Magnetar|Магнетар; brusle|skates|ковзани
Atlás|Atlas|Атлант; plátové boty|plate boots|латні чоботи
Talaria|Talaria|Таларії; raketové boty|rocket boots|ракетні черевики`),
  glass: lines(`
Bez brýlí|No glasses|Без окулярів; |
Hélios|Helios|Геліос; sluneční brýle|sunglasses|темні окуляри
Athéna|Athena|Афіна; kulaté brýle|round glasses|круглі окуляри
Ódin|Odin|Одін; páska přes oko|eye patch|пов'язка на око
Yeti|Yeti|Єті; lyžařské brýle|ski goggles|лижні окуляри
Kyklop|Cyclops|Циклоп; monokl|monocle|монокль
Erós|Eros|Ерот; srdíčkové brýle|heart glasses|окуляри-сердечка
Hologram|Hologram|Голограма; VR brýle|VR headset|VR-шолом
8-Bit|8-Bit|8-Біт; pixelové brýle|pixel glasses|піксельні окуляри
Kyberoptika|Cyberoptic|Кібероптика; kyborgovo oko|cyborg eye|око кіборга
Fotonix|Photonix|Фотонікс; laserové hledí|laser visor|лазерний візор`)
};
// 20 sad: jméno; druh pokrývky hlavy
const SETTXT = lines(`
Mínótauros|Minotaur|Мінотавр; rohatá helma|horned helm|рогатий шолом
Hádés|Hades|Аїд; maska|mask|маска
Midas|Midas|Мідас; koruna|crown|корона
Achilleus|Achilles|Ахіллес; helma|helm|шолом
Cernunnos|Cernunnos|Кернуннос; kápě s parohy|antlered hood|каптур з рогами
Krampus|Krampus|Крампус; rohatá maska|horned mask|рогата маска
Centurion-X|Centurion-X|Центуріон-X; helma|helm|шолом
Svjatogor|Svyatogor|Святогор; přilba|kettle helm|шишак
Mictlan|Mictlan|Міктлан; lebka|skull|череп
Kvasar|Quasar|Квазар; helma|helm|шолом
Surt|Surt|Сурт; ohnivá helma|fire helm|вогняний шолом
Morozko|Morozko|Морозко; ledová koruna|ice crown|крижана корона
Eldorádo|El Dorado|Ельдорадо; zlatá helma|golden helm|золотий шолом
Erebos|Erebus|Ереб; dýmová maska|smoke mask|димова маска
Omega-X|Omega-X|Омега-X; rohatá helma|horned helm|рогатий шолом
Aktaión|Actaeon|Актеон; helma s parohy|antlered helm|шолом з рогами
Faunus|Faun|Фавн; rohatá kápě|horned hood|рогатий каптур
Fantom-17|Phantom-17|Фантом-17; maska|mask|маска
Héfaistos|Hephaestus|Гефест; přilba|kettle helm|шишак
Zeus|Zeus|Зевс; blesková koruna|lightning crown|грозова корона`);
// ---------- nová kolekce výstroje (pořadí jako v kolekce.js) ----------
// styly kolekce a kolik po sobě jdoucích kusů do nich patří
const TEMA = lines(`
Armáda|Military|Армія
Hippie|Hippie|Гіпі
Temný středověk|Dark fantasy|Темне середньовіччя
Horor|Horror|Горор
Kyberpunk|Cyberpunk|Кіберпанк
Po apokalypse|Post-apocalyptic|Постапокаліпсис
Luxus|Luxury|Розкіш
Legrace|Fun|Розвага`).map(l => l[0]), TEMN = { helm: [4, 3, 4, 4, 2, 2, 3, 3], armor: [4, 3, 4, 2, 2, 1, 2, 2], pants: [3, 3, 3, 3, 2, 1, 2, 3], boots: [3, 3, 3, 3, 2, 1, 2, 3] };
const KOLTXT = {
  helm: lines(`
Argos-4|Argus-4|Аргос-4; helma s nočním viděním|night vision helmet|шолом нічного бачення
Verdandi|Verdandi|Верданді; ocelový klobouk|brodie helmet|сталевий шолом
Hajný|Leshy Scout|Лісник; maskovací klobouk|camo boonie hat|маскувальний капелюх
Aigis|Aegis|Егіда; zásahová helma|riot helmet|штурмовий шолом
Flóra|Flora|Флора; květinový věnec|flower crown|квітковий вінок
Hélios 69|Helios 69|Геліос 69; afro s čelenkou|afro and headband|афро з пов'язкою
Cybelé|Cybele|Кібела; semišový klobouk|suede hat|замшевий капелюх
Morová maska|Plague Doctor|Чумний лікар; zobáková maska|beaked mask|маска з дзьобом
Mordred|Mordred|Мордред; gotická přilba|gothic bascinet|готичний шолом
Hektór|Hector|Гектор; korintská helma|Corinthian helmet|коринфський шолом
Morana|Morana|Морана; kostěná koruna|bone crown|кістяна корона
Strašák|Scarecrow|Опудало; pytlová maska|burlap mask|маска з мішковини
Doktor Nikdo|Doctor Nobody|Доктор Ніхто; obvázaná hlava|bandaged head|забинтована голова
Kyklopská pec|Cyclops Furnace|Піч циклопа; svářečská maska|welding mask|зварювальна маска
Nyktea|Nyctea|Ніктея; kápě s maskou|hooded mask|каптур з маскою
Raijin|Raijin|Райдзін; neonová polomaska|neon half mask|неонова напівмаска
Bastet-9|Bastet-9|Бастет-9; kočičí helma|cat helmet|котячий шолом
Charón|Charon|Харон; plynová maska|gas mask|протигаз
Cirkulárka|Sawblade|Циркулярка; cedník s pilou|colander and saw|друшляк з пилкою
Casanova|Casanova|Казанова; třírohý klobouk|tricorne|трикутний капелюх
Gardista|Royal Guard|Гвардієць; medvědí čepice|bearskin cap|ведмежа шапка
Colombina|Colombina|Коломбіна; benátská maska|Venetian mask|венеційська маска
Kačer Triton|Triton Duck|Качур Тритон; kachna na hlavě|duck on the head|качка на голові
Kanál 13|Channel 13|Канал 13; televize|TV head|телевізор
Toustovač|Toaster|Тостер; toustovač|toaster head|тостер`),
  armor: lines(`
Triarius|Triarius|Тріарій; taktický nosič|plate carrier|тактичний жилет
Behemoth|Behemoth|Бегемот; pyrotechnický oblek|bomb suit|саперний костюм
Simún|Simoom|Самум; pouštní výbava|desert rig|пустельне спорядження
Plukovník|Colonel|Полковник; vojenský kabát|military coat|військова шинель
Woodstock|Woodstock|Вудсток; třásňová bunda|fringed jacket|куртка з бахромою
Nirvána|Nirvana|Нірвана; batikované tričko|tie-dye shirt|футболка тай-дай
Gaia|Gaia|Гея; pončo z látek|patchwork poncho|клаптикове пончо
Nibelung|Nibelung|Нібелунг; gotická zbroj|gothic plate|готичні лати
Galahad|Galahad|Галахад; kroužky a suknice|mail and tabard|кольчуга й сюрко
Alchymista|Alchemist|Алхімік; kabát s lahvičkami|coat with vials|плащ з колбами
Vlčí jarl|Wolf Jarl|Вовчий ярл; kosti a kožešina|bone and fur|кістки й хутро
Pacient nula|Patient Zero|Пацієнт нуль; svěrací kazajka|straitjacket|гамівна сорочка
Shoggoth|Shoggoth|Шоггот; prorostlá zbroj|corrupted armor|спотворена броня
Neon Kitsune|Neon Kitsune|Неон Кіцуне; péřovka|puffer jacket|пуховик
Prométheus-X|Prometheus-X|Прометей-X; exoskelet|exoskeleton|екзоскелет
Šrotoun|Scrapper|Брухтар; zbroj ze šrotu|scrap armor|броня з брухту
Medici|Medici|Медічі; barokní kyrys|baroque cuirass|барокова кіраса
Princ regent|Prince Regent|Принц-регент; královská uniforma|royal uniform|королівський мундир
Plavčík|Lifeguard|Рятувальник; nafukovací kachna|inflatable duck|надувна качка
Robot z krabice|Box Robot|Робот з коробки; kartonová zbroj|cardboard armor|картонна броня`),
  pants: lines(`
Triarius|Triarius|Тріарій; taktické kalhoty|tactical pants|тактичні штани
Behemoth|Behemoth|Бегемот; pancéřové kalhoty|blast trousers|броньовані штани
Plukovník|Colonel|Полковник; jezdecké kalhoty|breeches|галіфе
Woodstock|Woodstock|Вудсток; zvonové džíny|bell-bottoms|кльош
Nirvána|Nirvana|Нірвана; harémové kalhoty|harem pants|шаровари
Gaia|Gaia|Гея; záplatované zvony|patchwork flares|клаптикові кльоші
Galahad|Galahad|Галахад; kroužkové nohavice|mail chausses|кольчужні штани
Nibelung|Nibelung|Нібелунг; gotické pláty|gothic greaves|готичні поножі
Spartakus|Spartacus|Спартак; kožená suknice|leather kilt|шкіряна спідниця
Pacient nula|Patient Zero|Пацієнт нуль; obvazy|bandages|бинти
Revenant|Revenant|Ревенант; roztrhané kalhoty|torn trousers|подерті штани
Řezník|Butcher|Різник; gumové kalhoty se zástěrou|waders and apron|гумові штани з фартухом
Neon Kitsune|Neon Kitsune|Неон Кіцуне; techwear|techwear|техвір
Prométheus-X|Prometheus-X|Прометей-X; hydraulické nohy|hydraulic legs|гідравлічні ноги
Šrotoun|Scrapper|Брухтар; džíny a plechy|jeans and scrap|джинси й брухт
Princ regent|Prince Regent|Принц-регент; dvorní kalhoty|court breeches|придворні штани
Medici|Medici|Медічі; nabírané kalhoty|pumpkin hose|пишні штани
Dinosaurus|Dinosaur|Динозавр; nafukovací nohy|inflatable legs|надувні ноги
Amor|Cupid|Амур; srdíčkové trenky|heart boxers|труси з сердечками
Kráva Audhumla|Audhumla|Аудумла; kravské chapsy|cow chaps|коров'ячі чапси`),
  boots: lines(`
Triarius|Triarius|Тріарій; polní boty|field boots|польові черевики
Behemoth|Behemoth|Бегемот; boty s ocelovou špicí|steel-toe boots|чоботи зі сталевим носком
Plukovník|Colonel|Полковник; boty s ovinkami|boots and puttees|черевики з обмотками
Disko Venuše|Disco Venus|Диско Венера; boty na platformě|platform boots|чоботи на платформі
Mokasín|Moccasin|Мокасин; mokasíny s korálky|beaded moccasins|мокасини з бісером
Flóra|Flora|Флора; sandály s květy|flower sandals|сандалі з квітами
Mordred|Mordred|Мордред; špičaté železné boty|pointed sabatons|гострі сабатони
Tristan|Tristan|Трістан; ohrnuté kožené boty|cuffed leather boots|шкіряні чоботи
Vlčí jarl|Wolf Jarl|Вовчий ярл; boty s drápy|clawed boots|чоботи з кігтями
Pacient nula|Patient Zero|Пацієнт нуль; ortézy|leg braces|ортези
Revenant|Revenant|Ревенант; rozpadlé boty|rotten shoes|зотлілі черевики
Shoggoth|Shoggoth|Шоггот; chapadla|tentacles|щупальця
Neon Kitsune|Neon Kitsune|Неон Кіцуне; svítící tenisky|LED sneakers|світні кросівки
Prométheus-X|Prometheus-X|Прометей-X; pístové boty|piston boots|поршневі черевики
Šrotoun|Scrapper|Брухтар; boty z pneumatik|tyre sandals|черевики з шин
Princ regent|Prince Regent|Принц-регент; jezdecké boty|riding boots|ботфорти
Medici|Medici|Медічі; střevíce s přezkou|buckled shoes|туфлі з пряжкою
Kačer Triton|Triton Duck|Качур Тритон; kachní nohy|duck feet|качині лапи
Klaun Momus|Momus the Clown|Клоун Момус; klaunské boty|clown shoes|клоунські черевики
Sumec|Catfish|Сом; rybí pantofle|fish slippers|рибні капці`)
};
const SETPIECE = { armor: tri('zbroj|armor|обладунок'), pants: tri('nohavice|legs|поножі'), boots: tri('boty|boots|чоботи') };
const COLTXT = 'Oranžová|Orange|Помаранчевий;Červená|Red|Червоний;Růžová|Pink|Рожевий;Fialová|Purple|Фіолетовий;Modrá|Blue|Синій;Azurová|Azure|Лазуровий;Tyrkysová|Teal|Бірюзовий;Zelená|Green|Зелений;Limetková|Lime|Лаймовий;Žlutá|Yellow|Жовтий;Krémová|Cream|Кремовий;Šedá|Gray|Сірий;Ocelová|Steel|Сталевий;Černá|Black|Чорний;Hnědá|Brown|Коричневий;Písková|Sand|Пісочний'.split(';').map(tri);
const PALTXT = 'Smaragd|Emerald|Смарагд;Krev|Blood|Кров;Led|Ice|Лід;Zlato|Gold|Золото;Stín|Shadow|Тінь'.split(';').map(tri);
const SKINTXT = 'Původní|Original|Звичайний;Poušť|Desert|Пустеля;Džungle|Jungle|Джунглі;Arktida|Arctic|Арктика;Krvavá|Blood|Кривавий;Smaragd|Emerald|Смарагд;Bonbon|Candy|Льодяник;Neon|Neon|Неон;Královská|Royal|Королівський;Stín|Shadow|Тінь;Zlatá|Gold|Золотий;Plameny|Flames|Полум’я;Blesky|Lightning|Блискавки;Galaxie|Galaxy|Галактика;Duha|Rainbow|Веселка;Fialový dým|Purple smoke|Фіолетовий дим'.split(';').map(tri);
const BOTN = 'Kubis_cz xTomino Viky07 Lumpik99 noScopeJara Matyx_ Kikuska Dejvid420 Ondrisek Fandaa Zuzkaaa Mr_Knedlik Tygrik Honzis88 Bobik_CZ Sejdik Adelka_x Rychlik Petris13 JirkaBlesk Smrtak_ Klarinka Vojtas_ Terka2k Domis_X Kapitan_Lev Radecek MaraShot Nikolka_ Pavliik Luckyy_ Sima_07 Krtecek5 Stepisek Bara_play Fidorka1 Filipesss Orel_z_Brna Mates_o7 Kocourek_ Samuraj_K Vlk_Samotar Jezevec77 Tonda_pro Anicka_GG Danecek Rohlik_z_mlhy Zmrzlinka Prcek_ Baruu Vexor nyxshade Ravenn_ zer0calm Krypt0n_x silentmoss Drakkar_ Lynx404 vantablack_ Quickfang iceborne_ Ph4ntom_K Orbit99 mistral_ Kestrel_7 sh4rpie Onyxx Frostbyte_ wraithling Tempestt Hexaaa blinkdust Rogue_Fern sn1ffle Zephyrr_ coldbrew_ Novak_01 Grimsy Echoo_9 pixelmoth Talon_X lowtide_ Marrow_ Solstice_ jitterbug_ Vortexx Nimbus_k tacoverlord Corvus_ dustrunner Skylarkk mint_condition Ashfall_ Riftwalkr toastyyy Obsidiann lazyfox_ Warden_9 Cinderr halfpastdead Bohdan_UA Taras_7 Kozak_Mamai Solomiya_ Yarko_ Marichkaa Ostap_K Lvivskyi Vedmid_ Nazar4ik Sirko_ Zirka_x Danylo_GG Kalyna_ Bober_UA Vitaliik Sokil_9 Olesiaa Hrim_ Borsch_pro Maksym_o Lisova_ Romchyk Stepan_X Vyshnya_ Lukas_dmg Hansi_77 Pierrot_ Kasia_x Janek_PL Wilczek_ Matteo_9 Giulia_gg Sven_ow Freja_ Jonas_K Emil_z Zoltan_ Bence_7 Miki_SK Janko_Hrasko Zuzu_SK Ferko_ Tibor_x Lenka_BA Nikosss Ivo_ZG Dario_x Maja_ Luka_07'.split(' '); // přezdívky botů, stejné ve všech jazycích

// servery: deset stálých a jména pro ty, které založí hráči
const SRVTXT = 'Obsidián|Obsidian|Обсидіан;Portál|Portal|Портал;Asgard|Asgard|Асгард;Olymp|Olympus|Олімп;Avalon|Avalon|Авалон;Valhalla|Valhalla|Вальгалла;Orion|Orion|Оріон;Nebula|Nebula|Небула;Andromeda|Andromeda|Андромеда;Eclipse|Eclipse|Екліпс;Ragnarök|Ragnarok|Рагнарок;Tartaros|Tartarus|Тартар;Hyperion|Hyperion|Гіперіон;Kronos|Kronos|Кронос;Dionýsos|Dionysus|Діоніс;Melpomené|Melpomene|Мельпомена;Thálie|Thalia|Талія'.split(';').map(tri);
const NEWTXT = 'Nexus|Nexus|Нексус;Vortex|Vortex|Вортекс;Kryptos|Kryptos|Криптос;Zenit|Zenith|Зеніт;Titan|Titan|Титан;Ragnarök|Ragnarok|Рагнарок;Elysium|Elysium|Елізіум;Proxima|Proxima|Проксима;Sirius|Sirius|Сіріус;Helix|Helix|Гелікс;Fénix|Phoenix|Фенікс;Aurora|Aurora|Аврора;Kraken|Kraken|Кракен;Meteor|Meteor|Метеор;Styx|Styx|Стікс;Impuls|Impulse|Імпульс'.split(';').map(tri);

// ---------- texty rozhraní; {0}, {1} se doplní ----------
const TX = Object.fromEntries(`
loading = Připravuji lobby… | Preparing the lobby… | Готую лобі…
webgl = Hra potřebuje WebGL 2. Zapni v prohlížeči hardwarovou akceleraci a načti stránku znovu. | The game needs WebGL 2. Turn on hardware acceleration in your browser and reload the page. | Грі потрібен WebGL 2. Увімкни апаратне прискорення в браузері та перезавантаж сторінку.
tab.play = Servery | Servers | Сервери
tab.mis = Mise | Missions | Місії
mis.day = Denní mise | Daily missions | Щоденні місії
mis.week = Týdenní mise | Weekly missions | Щотижневі місії
mis.ind = Nové za {0} d {1} h | New in {0} d {1} h | Нові через {0} д {1} год
mis.inh = Nové za {0} h {1} min | New in {0} h {1} min | Нові через {0} год {1} хв
mis.k = Vyřaď soupeře | Take out opponents | Знешкодь суперників
mis.hs = Vyřaď soupeře ranou do hlavy | Get headshot kills | Знешкодь пострілом у голову
mis.as = Pomoz s vyřazením | Get assists | Допоможи знешкодити
mis.sn = Vyřaď soupeře sniperkou | Get sniper kills | Знешкодь зі снайперки
mis.sec = Vyřaď soupeře sekundární zbraní | Get secondary weapon kills | Знешкодь другорядною зброєю
mis.ml = Vyřaď soupeře nablízko | Get melee kills | Знешкодь у ближньому бою
mis.d3 = Vyřaď tři soupeře rychle po sobě | Get triple kills | Знешкодь трьох поспіль за мить
mis.go = Získej GOKILL! | Get a GOKILL! | Отримай GOKILL!
mis.dm = Způsob poškození | Deal damage | Завдай шкоди
mis.tm = Hraj zápasy (minuty) | Play matches (minutes) | Грай матчі (хвилини)
mis.m = Odehraj zápasy, aspoň 4 minuty | Play matches, at least 4 minutes each | Зіграй матчі, щонайменше 4 хвилини
mis.win = Vyhraj zápasy | Win matches | Вигравай матчі
mis.take = Vyzvednout odměnu | Claim reward | Забрати нагороду
mis.got = Vyzvednuto | Claimed | Отримано
mis.done = Mise splněna! | Mission complete! | Місію виконано!
mis.auto = Připsali jsme ti {0} coinů za splněné mise. | You received {0} coins for completed missions. | Тобі нараховано монети за виконані місії: {0}.
mis.info = Denní mise se mění o půlnoci, týdenní v pondělí. Nevyzvednutá odměna se připíše sama. | Daily missions change at midnight, weekly ones on Monday. Unclaimed rewards are added automatically. | Щоденні місії змінюються опівночі, щотижневі в понеділок. Незабрана нагорода нарахується сама.
tab.inv = Inventář | Inventory | Інвентар
inv.all = Všechno odtud už máš. Najdeš to v Inventáři. | You own everything here. Find it in your Inventory. | Ти вже маєш усе звідси. Шукай в Інвентарі.
inv.got = {0}: koupeno a nasazeno. Najdeš v Inventáři. | {0}: bought and equipped. Find it in your Inventory. | {0}: куплено й вдягнено. Шукай в Інвентарі.
intro.go = Klikni pro spuštění | Click to start | Натисни, щоб почати
intro.skip = Přeskočit kliknutím | Click to skip | Натисни, щоб пропустити
intro.re = Přehrát intro | Play intro | Переглянути інтро
mus = Hudba v lobby | Lobby music | Музика в лобі
musg = Hudba ve hře | In-game music | Музика в грі
mus.b = Hudba | Music | Музика
tab.gear = Výstroj | Gear | Спорядження
tab.arms = Zbraně | Weapons | Зброя
tab.people = Hráči | Players | Гравці
tab.stats = Statistiky | Stats | Статистика
tab.top = Žebříček | Leaderboard | Рейтинг
top.n = hráčů: {0} | players: {0} | гравців: {0}
top.p = Hráč | Player | Гравець
top.lvl = Úroveň | Level | Рівень
top.me = Jsi na {0}. místě. | You are number {0}. | Ти на {0}-му місці.
top.nome = Zatím tu nejsi, dohraj první zápas. | You are not here yet, finish your first match. | Тебе тут ще немає, зіграй перший матч.
top.knight = Prvních 5 podle výher může nosit Holo Temný rytíř. | The first 5 by wins can wear the Dark Knight Holo. | Перші 5 за перемогами можуть носити Holo Темний лицар.
top.hint = Kliknutím na sloupec změníš řazení. | Click a column to sort. | Натисни на стовпець, щоб змінити порядок.
top.kd = Podle K/D se řadí až od 20 zabití. | K/D ranking starts at 20 kills. | За K/D рахуються гравці від 20 вбивств.
top.load = Načítám žebříček… | Loading the leaderboard… | Завантажую рейтинг…
top.none = Zatím nikdo nedohrál zápas. Buď první. | Nobody has finished a match yet. Be the first. | Ще ніхто не дограв матч. Будь першим.
top.more = Další hráči | More players | Більше гравців
tab.chat = Chat | Chat | Чат
role.owner = Majitel | Owner | Власник
role.admin = Admin | Admin | Адмін
xpto = do další úrovně {0} XP | {0} XP to next level | до наступного рівня {0} XP
s.kd = K/D | K/D | K/D
s.m = Zápasy | Matches | Матчі
s.w = Výhry | Wins | Перемоги
s.b = Nejdelší série | Best streak | Найкраща серія
s.t = Čas ve hře | Time played | Час у грі
s.e = Vydělané coiny | Coins earned | Зароблено монет
coinsnow = Coiny teď | Coins now | Монет зараз
s.multi = Série zabití | Multikills | Серії вбивств
s.guns = Zbraně podle zabití | Weapons by kills | Зброя за вбивствами
s.none = Zatím nic. Zahraj zápas a uvidíš tu svoje nejlepší zbraně. | Nothing yet. Play a match and your best weapons will show here. | Поки порожньо. Зіграй матч, і тут з’явиться твоя найкраща зброя.
s.fav = Oblíbená zbraň | Favourite weapon | Улюблена зброя
p.on = Online | Online | Онлайн
p.was = Byli tu dřív | Seen before | Були раніше
p.alone = Teď jsi tu jen ty. Pozvi kamarády tlačítkem Sdílet. | You are the only one here. Invite friends with the Share button. | Зараз тут лише ти. Поклич друзів кнопкою «Поділитися».
p.me = to jsi ty | that's you | це ти
p.lobby = v lobby | in the lobby | у лобі
p.srv = hraje na serveru {0} | playing on {0} | грає на сервері {0}
p.seen = naposledy {0} | last seen {0} | востаннє {0}
p.away = offline | offline | офлайн
p.join = Jít za ním | Join them | Приєднатися
c.how = Kolik coinů | How many coins | Скільки монет
c.send = Poslat coiny | Send coins | Надіслати монети
c.sent = Posláno {0} coinů. Dostane je {1}. | Sent {0} coins to {1}. | Надіслано монет: {0}. Отримувач: {1}.
c.got = {0} ti posílá {1} coinů | {0} sent you {1} coins | {0} дарує тобі монети: {1}
c.bad = Zadej celé číslo od 1 do 1 000 000. | Enter a whole number from 1 to 1,000,000. | Введи ціле число від 1 до 1 000 000.
c.low = Tolik coinů nemáš, máš {0}. | You don't have that many coins, you have {0}. | Стільки монет у тебе немає, є {0}.
c.off = Tenhle hráč už není online. | This player is no longer online. | Цього гравця вже немає в мережі.
c.wait = Počkej, až se doručí předchozí platby. | Wait until your earlier transfers arrive. | Зачекай, доки дійдуть попередні перекази.
c.pend = Čeká na doručení: | Waiting to be delivered: | Чекає на доставку:
a.give = Udělat adminem | Make admin | Зробити адміном
a.take = Odebrat admina | Remove admin | Забрати адмінку
a.on = {0} je teď admin. | {0} is now an admin. | {0} тепер адмін.
a.off = {0} už není admin. | {0} is no longer an admin. | {0} більше не адмін.
a.err = Nepovedlo se to uložit, zkus to znovu. | Could not save that, try again. | Не вдалося зберегти, спробуй ще раз.
a.anon = Tenhle hráč nemá ověřený účet, admina mu dát nejde. | This player has no verified account, so they can't be an admin. | У цього гравця немає підтвердженого акаунта, тому адміном його не зробити.
a.mute = Ztlumit na 10 minut | Mute for 10 minutes | Заглушити на 10 хвилин
a.unmute = Zrušit ztlumení | Unmute | Зняти заглушення
a.kick = Vyhodit na 10 minut | Kick for 10 minutes | Вигнати на 10 хвилин
a.unkick = Pustit zpátky | Let back in | Пустити назад
a.kicked = Admin tě vyhodil, na servery můžeš zase za pár minut. | An admin kicked you. You can join servers again in a few minutes. | Адмін тебе вигнав. На сервери можна буде за кілька хвилин.
h.info = Holo zakryje celou výstroj, po sundání se zase ukáže. | A Holo covers all your gear, which comes back when you take it off. | Holo закриває все спорядження, а після зняття воно повертається.
h.paid = Koupeno: {0}. Nasaď si ho v záložce Holo. | Purchased: {0}. Equip it in the Holo tab. | Куплено: {0}. Одягни його у вкладці Holo.
h.crawler = Obsidian Mnohooký | Obsidian Many-Eye | Обсидіан Багатоокий
h.crawler.d = Černý pavoučí lovec s deseti očima a čtyřma nohama na zádech. | A black spider hunter with ten eyes and four legs on its back. | Чорний павучий мисливець із десятьма очима й чотирма ногами на спині.
h.crawlerf = Obsidian Mnohooká | Obsidian Many-Eye Female | Обсидіан Багатоока
h.crawlerf.d = Štíhlejší pavoučí lovkyně s korunou z krunýře. | A slimmer spider huntress with a crown of chitin. | Стрункіша павуча мисливиця з короною з панцира.
h.give.crawler = Dát Holo Mnohooký | Give Many-Eye Holo | Дати Holo Багатоокий
h.rem.crawler = Vzít Holo Mnohooký | Remove Many-Eye Holo | Забрати Holo Багатоокий
h.give.crawlerf = Dát Holo Mnohooká | Give Many-Eye Female Holo | Дати Holo Багатоока
h.rem.crawlerf = Vzít Holo Mnohooká | Remove Many-Eye Female Holo | Забрати Holo Багатоока
h.puppet = Rozbitá loutka | Broken Puppet | Зламана лялька
h.puppet.d = Loutka na chůdách ze zapomenutého divadla. | A stilt puppet from a forgotten theatre. | Лялька на ходулях із забутого театру.
h.no.paid = Tenhle skin si hráč koupil, nejde mu vzít. | The player bought this skin, it cannot be removed. | Гравець купив цей скін, його не можна забрати.
h.fox = Kitsune, první liška | Kitsune, the First Fox | Кіцуне, перша лисиця
h.fox.d = Nosí ji jen majitel a admini. | Only the owner and admins can wear it. | Її носять лише власник та адміни.
h.zombie = Revenant RX-13 | Revenant RX-13 | Ревенант RX-13
h.zombie.d = Kyborg zombie s reaktorem v hrudi. | Cyborg zombie with a reactor in its chest. | Кіборг-зомбі з реактором у грудях.
h.knight = Temný rytíř | Dark Knight | Темний лицар
h.knight.d = Jen pro 5 hráčů s nejvíc výhrami v žebříčku. | Only for the 5 players with the most wins on the leaderboard. | Лише для 5 гравців із найбільшою кількістю перемог у рейтингу.
h.rank = Jsi na {0}. místě, rytíř je tvůj. | You are number {0}, the knight is yours. | Ти на {0}-му місці, лицар твій.
h.norank = Zatím nejsi v Top 5. | You are not in the Top 5 yet. | Ти ще не в Топ-5.
h.gain = Jsi v Top 5! V záložce Holo na tebe čeká Temný rytíř. | You made the Top 5! The Dark Knight is waiting in the Holo tab. | Ти в Топ-5! Темний лицар чекає у вкладці Holo.
h.lost = Vypadl jsi z Top 5, Temného rytíře teď má někdo jiný. | You dropped out of the Top 5, the Dark Knight now belongs to someone else. | Ти випав із Топ-5, Темний лицар тепер в іншого гравця.
h.no.top = Temného rytíře může nosit jen Top 5 žebříčku. | Only the Top 5 of the leaderboard can wear the Dark Knight. | Темного лицаря може носити лише Топ-5 рейтингу.
h.on = Nasadit | Equip | Одягнути
h.off = Sundat Holo | Take Holo off | Зняти Holo
h.take = Vzít si | Claim | Забрати собі
h.only = Mají ho jen majitel a admini | Only the owner and admins have it | Є лише у власника та адмінів
h.give.puppet = Dát Holo Loutka | Give Puppet Holo | Дати Holo Лялька
h.rem.puppet = Vzít Holo Loutka | Remove Puppet Holo | Забрати Holo Лялька
h.give.zombie = Dát Holo Revenant | Give Revenant Holo | Дати Holo Ревенант
h.rem.zombie = Vzít Holo Revenant | Remove Revenant Holo | Забрати Holo Ревенант
h.warn = Máš na sobě Holo skin, proto výstroj není vidět. | You are wearing a Holo skin, so your gear is hidden. | На тобі Holo-скін, тому спорядження не видно.
h.no.load = Server teprve načítá data, zkus to za chvíli. | The server is still loading, try again in a moment. | Сервер ще завантажує дані, спробуй за мить.
h.no.role = Tenhle Holo skin nemáš. | You don't own this Holo skin. | У тебе немає цього Holo-скіна.
h.no.own = Tenhle Holo skin nemáš. | You don't own this Holo skin. | У тебе немає цього Holo-скіна.
h.no.unique = Tenhle Holo skin nejde koupit ani předat. | This Holo skin can't be bought or given away. | Цей Holo-скін не можна купити чи передати.
h.no.target = Holo skin může dostat jen admin. | Only an admin can receive a Holo skin. | Holo-скін може отримати лише адмін.
h.no.rank = Na tohle nemáš oprávnění. | You are not allowed to do that. | У тебе немає на це прав.
a.muted = Admin ti na chvíli ztlumil chat. | An admin muted your chat for a while. | Адмін на деякий час вимкнув тобі чат.
chat.none = Zatím ticho. Napiš první zprávu. | Quiet so far. Write the first message. | Поки тихо. Напиши перше повідомлення.
chat.off = Chat funguje, jen když jsi online | Chat works only when you are online | Чат працює лише онлайн
chat.send = Poslat | Send | Надіслати
map.strechy = Střechy | Rooftops | Дахи
map.chram = Chrám | Temple | Храм
map.portal = Portály | Portals | Портали
map.zona = Zóna | The Zone | Зона
map.divadlo = Divadlo | Theatre | Театр
assists = Asistence | Assists | Асисти
dmg = Poškození | Damage | Шкода
assist = Asistence: {0}, +5 coinů | Assist: {0}, +5 coins | Асист: {0}, +5 монет
lvlup = +{0} coinů za novou úroveň | +{0} coins for the new level | +{0} монет за новий рівень
nextlvl = Za úroveň {0} dostaneš {1} coinů. | Level {0} gives you {1} coins. | За рівень {0} отримаєш {1} монет.
r.as = Asistence | Assists | Асисти
r.dm = Poškození {0} | Damage {0} | Шкода {0}
r.tm = Čas {0} min | Time {0} min | Час {0} хв
md.1 = Zlato | Gold | Золото
md.2 = Stříbro | Silver | Срібло
md.3 = Bronz | Bronze | Бронза
aw.k = Nejvíc zabití | Most kills | Найбільше вбивств
aw.g = Nejvíc poškození | Most damage | Найбільше шкоди
aw.h = Nejvíc do hlavy | Most headshots | Найбільше в голову
aw.b = Nejdelší série | Best streak | Найдовша серія
aw.a = Nejvíc asistencí | Most assists | Найбільше асистів
aw.m = Nejlepší nablízko | Best at melee | Найкращий у ближньому бою
aw.d = Nejmíň smrtí | Fewest deaths | Найменше смертей
ffa = Každý sám za sebe | Free for all | Кожен за себе
teams = Týmy | Teams | Команди
teamfight = Týmový boj | Team fight | Командний бій
go.ffa = {0}, každý sám | {0}, free for all | {0}, кожен за себе
go.team = {0}, týmy | {0}, teams | {0}, команди
go.arms = {0}, Arms Race | {0}, Arms Race | {0}, гонка озброєнь
ar = Arms Race | Arms Race | Гонка озброєнь
ar.goal = Každé vyřazení ti dá další zbraň, vyhrává první přes všech {0} | Every kill gives you the next weapon, first through all {0} wins | Кожне вбивство дає наступну зброю, перемагає перший, хто пройде всі {0}
ar.lv = Úroveň {0} / {1} | Level {0} / {1} | Рівень {0} / {1}
ar.next = Další: {0} | Next: {0} | Далі: {0}
ar.fin = Vyřaď soupeře nablízko a vyhraješ | Get a melee kill to win | Убий суперника в ближньому бою і переможеш
ar.up = Úroveň {0} | Level {0} | Рівень {0}
ar.last = Poslední zbraň | Final weapon | Остання зброя
ar.col = Úroveň | Level | Рівень
gm.all = Vše | All | Усі
gm.0 = Každý sám | Free for all | Кожен за себе
gm.1 = Týmy | Teams | Команди
gm.2 = Arms Race | Arms Race | Гонка озброєнь
gmi.all = Vyber režim, nebo rovnou server. | Pick a mode or go straight for a server. | Вибери режим або одразу сервер.
gmi.0 = Bojuješ proti všem. Nejvíc vyřazených za 10 minut vyhrává. | You against everyone. Most kills in 10 minutes wins. | Ти проти всіх. Перемагає той, у кого більше вбивств за 10 хвилин.
gmi.1 = Dva týmy proti sobě. Za 10 minut vyhrává tým s víc vyřazenými. | Two teams. The one with more kills after 10 minutes wins. | Дві команди. Через 10 хвилин перемагає та, у якої більше вбивств.
gmi.2 = Všichni začínají stejně a každé vyřazení dá další zbraň. Když umřeš, úroveň i zbraň ti zůstanou. Kdo první projde všech 16 zbraní, vyhrál. Do statistik a žebříčku se nepočítá. | Everyone starts equal and every kill gives the next weapon. When you die, you keep your level and weapon. First through all 16 weapons wins. Not counted in stats or the leaderboard. | Усі починають однаково, кожне вбивство дає наступну зброю. Якщо загинеш, рівень і зброя залишаться. Перемагає перший, хто пройде всі 16 видів зброї. До статистики й рейтингу не зараховується.
nav.play = Servery | Servers | Сервери
nav.shop = Obchod | Shop | Магазин
nav.inv = Inventář | Inventory | Інвентар
nav.top = Žebříček | Leaderboard | Рейтинг
nav.set = Nastavení | Settings | Налаштування
back.b = Zpět | Back | Назад
sound = Zvuk a intro | Sound and intro | Звук та інтро
controls = Ovládání | Controls | Керування
nick = Přezdívka | Nickname | Нікнейм
player = Hráč | Player | Гравець
noname = Bezejmenný | Nameless | Безіменний
bots = jen boti | bots only | лише боти
net.on = Vyber server a hraj, nic se nestahuje. Kamarády pozveš tlačítkem Sdílet a tvůj server hned uvidí v seznamu. | Pick a server and play, nothing to download. Invite friends with the Share button and they will see your server in the list. | Вибери сервер і грай, нічого завантажувати не треба. Клич друзів кнопкою «Поділитися», і вони одразу побачать твій сервер у списку.
net.off = Offline, hraješ s boty. Hráče na serverech uvidíš po přihlášení do Claude s pozvánkou od majitele hry. | Offline, you play against bots. Sign in to Claude with an invite from the game's owner to see players on servers. | Офлайн, ти граєш з ботами. Щоб бачити гравців на серверах, увійди в Claude за запрошенням власника гри.
net.lost = Spojení se serverem vypadlo, zkouším to znovu… | Connection lost, trying again… | Зв’язок із сервером втрачено, пробую ще раз…
net.back = Spojení je zpátky | Connected again | Зв’язок відновлено
net.wait = Připojuji se k ostatním… | Connecting to other players… | Підключаюся до інших гравців…
online = Online: {0} | Online: {0} | Онлайн: {0}
offline = Offline | Offline | Офлайн
mksrv = Vytvořit server | Create a server | Створити сервер
full = plno | full | повний
quick = Rychlá hra: {0} | Quick play: {0} | Швидка гра: {0}
keys = <b>WASD</b> pohyb, <b>mezerník</b> skok, <b>myš</b> střelba, <b>pravé tlačítko</b> zaměřovač sniperky nebo těžký úder, <b>R</b> nabít, <b>F</b> zbraň nablízko, <b>V</b> prohlédnout zbraň, <b>Shift</b> sprint, <b>1–3 / kolečko</b> zbraně, <b>Q</b> poslední zbraň, <b>Tab</b> skóre, <b>Enter</b> chat | <b>WASD</b> move, <b>Space</b> jump, <b>mouse</b> shoot, <b>right button</b> sniper scope or heavy attack, <b>R</b> reload, <b>F</b> melee weapon, <b>V</b> inspect weapon, <b>Shift</b> sprint, <b>1–3 / wheel</b> weapons, <b>Q</b> last weapon, <b>Tab</b> score, <b>Enter</b> chat | <b>WASD</b> рух, <b>пробіл</b> стрибок, <b>миша</b> стрільба, <b>права кнопка</b> снайперський приціл або важкий удар, <b>R</b> перезаряджання, <b>F</b> ближній бій, <b>V</b> оглянути зброю, <b>Shift</b> біг, <b>1–3 / коліщатко</b> зброя, <b>Q</b> попередня зброя, <b>Tab</b> рахунок, <b>Enter</b> чат
rewards = <b>Coiny za zápas:</b> vyřazení +10, asistence +5, do hlavy +5 navíc, každých 40 poškození +1, každá minuta hraní +4, dvojitý +10, trojitý +25, čtyřnásobný +50, GOKILL! +100, výhra +50, smrt −3 | <b>Coins per match:</b> kill +10, assist +5, headshot +5 extra, every 40 damage +1, every minute played +4, double +10, triple +25, quad +50, GOKILL! +100, win +50, death −3 | <b>Монети за матч:</b> вбивство +10, асист +5, у голову ще +5, кожні 40 шкоди +1, кожна хвилина гри +4, подвійне +10, потрійне +25, четверне +50, GOKILL! +100, перемога +50, смерть −3
touch = <b>Levý palec</b> chodí, posunutím až za okraj kruhu dopředu sprintuješ. <b>Pravý palec</b> míří, a to i když držíš střelbu. <b>Zbraň</b> změníš klepnutím na její název dole. Hraje se na šířku. | <b>Left thumb</b> moves, push past the edge of the ring to sprint. <b>Right thumb</b> aims, even while you hold fire. Tap a <b>weapon</b> name at the bottom to switch. Play in landscape. | <b>Лівий палець</b> рухає, за край кола вперед це біг. <b>Правий палець</b> цілиться, навіть коли тримаєш вогонь. <b>Зброю</b> зміниш дотиком до її назви внизу. Грай горизонтально.
d.fire = Střílet | Fire | Вогонь
d.jump = Skok | Jump | Стрибок
d.rel = Nabít | Reload | Перезарядити
d.aim = Zaměřovač nebo těžký úder | Scope or heavy attack | Приціл або важкий удар
d.score = Skóre | Score | Рахунок
d.chat = Chat | Chat | Чат
d.turn = Otoč telefon na šířku | Turn your phone sideways | Поверни телефон горизонтально
d.tap = Vracíš se do hry | Getting back in | Повертаєшся в гру
play = Hrát | Play | Грати
say = Zpráva ostatním | Message to others | Повідомлення іншим
say.ph = Napiš a potvrď Enterem | Type and press Enter | Напиши й натисни Enter
shield = štít | shield | щит
health = zdraví | health | здоров’я
kills = Vyřazení | Kills | Вбивства
deaths = Smrti | Deaths | Смерті
pause = Pauza | Paused | Пауза
resume = Pokračovat | Resume | Продовжити
sens = Citlivost míření | Aim sensitivity | Чутливість прицілу
fov = Zorné pole | Field of view | Поле зору
vol = Hlasitost | Volume | Гучність
gfx = Grafika | Graphics | Графіка
gfx.0 = Rychlá, bez stínů | Fast, no shadows | Швидка, без тіней
gfx.1 = Střední | Medium | Середня
gfx.2 = Plná, s odrazy | Full, with reflections | Повна, з відбиттями
gfx.low = Snížil jsem kvalitu grafiky, aby hra běžela plynule. | Graphics quality was lowered to keep the game smooth. | Якість графіки знижено, щоб гра йшла плавно.
diff = Boti | Bots | Боти
diff.0 = Lehcí | Easy | Легкі
diff.1 = Střední | Medium | Середні
diff.2 = Těžcí | Hard | Складні
lang = Jazyk | Language | Мова
fs = Celá obrazovka | Full screen | На весь екран
quit = Odejít do nabídky | Leave to menu | Вийти в меню
level = Úroveň {0} | Level {0} | Рівень {0}
r.k = Vyřazení | Kills | Вбивства
r.hs = Do hlavy | Headshots | У голову
r.d2 = Dvojitý | Double | Подвійне
r.d3 = Trojitý | Triple | Потрійне
r.d4 = Čtyřnásobný | Quad | Четверне
r.d5 = GOKILL! | GOKILL! | GOKILL!
r.d = Smrti | Deaths | Смерті
r.win = Výhra | Win | Перемога
match = Za zápas  | This match  | За матч 
st.dmg = Poškození | Damage | Шкода
st.rate = Rychlost střelby | Fire rate | Темп стрільби
st.range = Dosah | Range | Дальність
slot.helm = Helma | Helmet | Шолом
slot.armor = Brnění | Armor | Броня
slot.pants = Kalhoty | Pants | Штани
slot.boots = Boty | Boots | Взуття
slot.glass = Brýle | Glasses | Окуляри
slot.prim = Primární | Primary | Основна
slot.sec = Sekundární | Secondary | Запасна
slot.snip = Sniperka | Sniper | Снайперка
slot.melee = Nablízko | Melee | Ближній бій
on = Nasazeno | Equipped | Вдягнено
have = Máš | Owned | Є
lit = Světelná | Animated | Світиться
flt.all = Všechny skiny | All skins | Усі скіни
orig = Původní | Original | Звичайний
missing = {0}: chybí ti {1} coinů | {0}: you need {1} more coins | {0}: бракує {1} монет
buy = Koupit: {0}, {1} coinů | Buy: {0}, {1} coins | Купити: {0}, {1} монет
coins = +{0} coinů | +{0} coins | +{0} монет
headshot = Přímo do hlavy | Headshot | Просто в голову
wrench = Hasákem! | Wrenched! | Гайковим ключем!
killed = Vyřazen {0} | You took out {0} | Вибито: {0}
i.hp = +40 zdraví | +40 health | +40 здоров’я
i.ar = +50 štít | +50 shield | +50 щита
i.ammo = Munice | Ammo | Набої
i.mega = +100 zdraví | +100 health | +100 здоров’я
joined = {0} je ve hře | {0} joined | {0} у грі
left = {0} už tu není | {0} left | {0} більше не в грі
noammo = Bez munice | Out of ammo | Немає набоїв
round = Nové kolo | New round | Новий раунд
winbonus = +50 coinů za výhru | +50 coins for the win | +50 монет за перемогу
nextsoon = Další kolo za chvíli | Next round soon | Скоро новий раунд
nextin = Další kolo za {0} s | Next round in {0} s | Новий раунд через {0} с
draw = Remíza | Draw | Нічия
team.0 = Rudí | Reds | Червоні
team.1 = Modří | Blues | Сині
teamwin = {0} vyhráli | {0} win | {0} перемогли
youwin = Vyhrál jsi! | You win! | Перемога!
winner = Vítěz: {0} | Winner: {0} | Переможець: {0}
connecting = Připojuji… | Connecting… | Підключаюся…
myteam = Tvůj tým: {0} | Your team: {0} | Твоя команда: {0}
goal = Nejvíc vyřazených za 10 minut vyhrává | Most kills in 10 minutes wins | Перемагає той, у кого більше вбивств за 10 хвилин
reloading = nabíjím | reloading | заряджаю
you = Ty | You | Ти
killedby = Vyřadil tě {0} | Killed by {0} | Тебе вибив {0}
selfkill = Vyřadil ses sám | You killed yourself | Ти вибив сам себе
back = Návrat za {0} | Back in {0} | Повернення через {0}
click = Klikni a jsi zpátky | Click to respawn | Клікни, щоб повернутися
fell = spadl dolů | fell off | падає вниз
boom = se odpálil | blew up | підриває сам себе
fall = pád | fall | падіння`.trim().split('\n').map(l => { const i = l.indexOf(' = '); return [l.slice(0, i), l.slice(i + 3).split(' | ')]; }));
const tr = (k, ...a) => TX[k][LANG].replace(/\{(\d)\}/g, (_, i) => a[i]);
const loc = o => LANGS[LANG][1];
const players = n => n + ' ' + (LANG === 0 ? n === 1 ? 'hráč' : n < 5 ? 'hráči' : 'hráčů' : LANG === 1 ? n === 1 ? 'player' : 'players' : n % 10 === 1 && n % 100 !== 11 ? 'гравець' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'гравці' : 'гравців');
// vlastnost, která se vždy přečte v právě zvoleném jazyce
const live = (o, k, f) => Object.defineProperty(o, k, { get: f, enumerable: true });
function langDom() {
  document.documentElement.lang = LANGS[LANG][0];
  document.querySelectorAll('[data-i]').forEach(e => { e.textContent = tr(e.dataset.i); });
  document.querySelectorAll('[data-ih]').forEach(e => { e.innerHTML = tr(e.dataset.ih); }); // jen vlastní texty výše
  const s = document.getElementById('say'); s.placeholder = tr('say.ph'); s.ariaLabel = tr('say');
  document.querySelectorAll('#lang button').forEach((b, i) => { b.ariaPressed = i === LANG; }); document.getElementById('o_lang').value = LANG;
}
langDom();
