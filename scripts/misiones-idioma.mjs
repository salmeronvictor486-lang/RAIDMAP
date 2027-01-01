/**
 * Traduce al español y al ruso los objetivos y premios que la wiki solo tiene en inglés.
 * Primero mira la frase entera en misiones-textos.txt (inglés¦español¦ruso, con {0}, {1}… en los
 * enlaces y # en las cifras); si no está, la arma por partes con estas reglas. Así los eventos
 * nuevos salen traducidos sin tocar nada. Devuelve null si no sabe.
 */
const NOMBRES = {
  "scavs": ["Scavs", "Диких"], "pmc operatives": ["operadores PMC", "бойцов ЧВК"], "pmcs": ["operadores PMC", "бойцов ЧВК"], "enemies": ["enemigos", "врагов"], "enemy players": ["jugadores enemigos", "вражеских игроков"], "targets": ["objetivos", "целей"], "any targets": ["objetivos", "любых целей"], "any target": ["objetivos", "любых целей"],
  "infected": ["infectados", "заражённых"], "rogues": ["Rogues", "Отступников"], "raiders": ["Raiders", "рейдеров"], "bosses": ["jefes", "боссов"], "pillagers": ["saqueadores", "мародёров"], "bloodhounds": ["Bloodhounds", "Ищеек"], "cultists": ["sectarios", "сектантов"], "opponents": ["rivales", "противников"], "players": ["jugadores", "игроков"],
  "\"smugglers\"": ["«contrabandistas»", "«контрабандистов»"], "smugglers": ["contrabandistas", "контрабандистов"], "bear operatives": ["operadores BEAR", "бойцов BEAR"], "usec operatives": ["operadores USEC", "бойцов USEC"], "hooded night people": ["encapuchados nocturnos", "ночных людей в капюшонах"], "sniper scavs": ["Scavs francotiradores", "Диких-снайперов"],
  "celebrating enemies": ["enemigos que celebran", "празднующих врагов"], "black division operatives": ["operadores de Black Division", "бойцов Black Division"], "untar officers": ["oficiales de UNTAR", "офицеров UNTAR"], "guards": ["escoltas", "охранников"],
  "light bleeding": ["hemorragia leve", "лёгкое кровотечение"], "assault rifles": ["fusiles de asalto", "штурмовые винтовки"], "an assault rifle": ["un fusil de asalto", "штурмовая винтовка"], "assault carbines": ["carabinas de asalto", "штурмовые карабины"], "assault carabines": ["carabinas de asalto", "штурмовые карабины"], "an assault carabine": ["una carabina de asalto", "штурмовой карабин"], "an assault carbine": ["una carabina de asalto", "штурмовой карабин"],
  "smgs": ["subfusiles", "пистолеты-пулемёты"], "submachine guns": ["subfusiles", "пистолеты-пулемёты"], "a submachine gun": ["un subfusil", "пистолет-пулемёт"], "pistols": ["pistolas", "пистолеты"], "a pistol": ["una pistola", "пистолет"], "shotguns": ["escopetas", "дробовики"], "a shotgun": ["una escopeta", "дробовик"], "marksman rifles": ["fusiles de tirador", "марксманские винтовки"], "a marksman rifle": ["un fusil de tirador", "марксманская винтовка"],
  "machine guns": ["ametralladoras", "пулемёты"], "light machine guns": ["ametralladoras", "пулемёты"], "a machine gun": ["una ametralladora", "пулемёт"], "bolt-action rifles": ["fusiles de cerrojo", "снайперские винтовки"], "a bolt-action rifle": ["un fusil de cerrojo", "снайперская винтовка"], "sniper rifles": ["fusiles de francotirador", "снайперские винтовки"], "revolvers": ["revólveres", "револьверы"], "a revolver": ["un revólver", "револьвер"], "melee weapons": ["armas cuerpo a cuerpo", "холодное оружие"], "a melee weapon": ["un arma cuerpo a cuerpo", "холодное оружие"], "grenades": ["granadas", "гранаты"], "frag grenades": ["granadas de fragmentación", "осколочные гранаты"], "throwable weapons": ["granadas", "гранаты"], "grenade launchers": ["lanzagranadas", "гранатомёты"],
  "the specified equipment": ["el equipo indicado", "указанное снаряжение"], "the specified weapon": ["el arma indicada", "указанное оружие"], "ruaf gear and weapons": ["equipo y armas de RUAF", "снаряжение и оружие ВС РФ"], "any beret": ["cualquier boina", "любой берет"], "weapons": ["armas", "оружие"], "backpacks": ["mochilas", "рюкзаки"], "helmets": ["cascos", "шлемы"], "medical items": ["objetos médicos", "медицинские предметы"], "barter items": ["objetos de intercambio", "предметы для обмена"],
  "dry food type items": ["objetos de comida seca", "сухие продукты"], "clean water type items": ["objetos de agua limpia", "чистая вода"], "building materials items": ["materiales de construcción", "стройматериалы"], "dogtags": ["chapas", "жетоны"], "pmc dogtags": ["chapas de PMC", "жетоны ЧВК"], "the found item": ["el objeto encontrado", "найденный предмет"], "the items": ["los objetos", "предметы"], "items": ["objetos", "предметы"], "the found intel": ["la información encontrada", "найденные сведения"], "the found clue": ["la pista encontrada", "найденная улика"], "the laptop": ["el portátil", "ноутбук"], "the camera": ["la cámara", "камера"], "the letter": ["la carta", "письмо"], "the phone": ["el teléfono", "телефон"], "the cash": ["el dinero", "деньги"], "the decrypted flash drive": ["la memoria USB descifrada", "расшифрованная флешка"],
  "any untar helmet": ["cualquier casco de UNTAR", "любой шлем UNTAR"], "any untar body armor": ["cualquier blindaje de UNTAR", "любой бронежилет UNTAR"], "any medkits that can remove heavy bleeding": ["cualquier botiquín que cure la hemorragia grave", "любая аптечка от сильного кровотечения"], "any medical balm": ["cualquier bálsamo", "любая мазь"], "any surgical kit": ["cualquier kit quirúrgico", "любой хирургический набор"],
  "the location": ["la ubicación", "локация"], "the gifts": ["los regalos", "подарки"], "the package": ["el paquete", "посылка"], "the evidence": ["las pruebas", "улики"], "the documents": ["los documentos", "документы"], "the information": ["la información", "сведения"], "light or heavy bleeding": ["hemorragia leve o grave", "кровотечение"], "a frostbite status effect": ["congelación", "обморожение"], "the frostbite effect": ["congelación", "обморожение"],
};
const TRADER = { Prapor: ["Прапору", "Прапором"], Therapist: ["Терапевту", "Терапевтом"], Fence: ["Скупщику", "Скупщиком"], Skier: ["Лыжнику", "Лыжником"], Peacekeeper: ["Миротворцу", "Миротворцем"], Mechanic: ["Механику", "Механиком"], Ragman: ["Барахольщику", "Барахольщиком"], Jaeger: ["Егерю", "Егерем"], Ref: ["Рефу", "Рефом"], Lightkeeper: ["Смотрителю", "Смотрителем"], "BTR Driver": ["Водителю БТР", "Водителем БТР"] };
const MODOS = "LastHero|Last Hero|CheckPoint|TeamFight|BlastGang|GunGame|SniperPoint|ShootOut|Shootout|Duel|SBEU HERO|Team Fight|Blast Gang|Check Point|Last Hero Revolvers|LH: Revolvers|Bloodlust|Wildcard";

/** e: lo que hay en cada {n} → { en, n (nombre en el idioma), k: "m" mapa, "t" comerciante, "o" objeto, "" otro }. */
export function traductor(lang, tabla) {
  const L = lang === "es" ? 0 : 1, di = (es, ru) => (L ? ru : es);
  return (frase, e) => {
    if (lang === "en") return frase.replace(/\{(\d+)\}/g, (_, i) => e[i].en);
    const nom = (i) => e[i].n || e[i].en, cifras = [];
    const pon = (s) => { let k = 0; return s.replace(/#/g, () => cifras[k++] ?? "#").replace(/\{(\d+)([dc])?\}/g, (_, i, c) => (c && L ? TRADER[e[i].en]?.[c === "d" ? 0 : 1] : 0) || nom(i)); };
    const molde = frase.replace(/(?<!\{)\d[\d,.]*(?<![.,])(?!\})/g, (x) => (cifras.push(x), "#")), t = tabla.get(molde);
    if (t) return pon(t[L]);
    const es = (i, k) => e[i] && e[i].k === k;
    /** Un complemento: objeto, mapa o expresión conocida. */
    const cosa = (s) => {
      s = s.trim(); let m;
      if ((m = /^(?:an? |the |any |some )?\{(\d+)\}s?$/.exec(s))) { const x = e[m[1]]; return x.n || x.k ? nom(m[1]) : cosa(x.en); }
      if (NOMBRES[s.toLowerCase()]) return NOMBRES[s.toLowerCase()][L];
      if ((m = /^(.+?)(?:, or | or |, and | and |, )(.+)$/.exec(s))) { const a = cosa(m[1]), b = cosa(m[2]); return a && b ? `${a}${/^.+?, (?!or|and)/.test(s) && !/^.+? (or|and) /.test(s.slice(0, m[0].length - m[2].length)) ? ", " : / and /.test(s) ? di(" y ", " и ") : di(" o ", " или ")}${b}` : null; }
      if ((m = /^(?:the |an? |any )(.+)$/i.exec(s)) && NOMBRES[m[1].toLowerCase()]) return NOMBRES[m[1].toLowerCase()][L];
      if (/^#?[\w.-]*\d[\w.-]*$/.test(s)) return s;
      return null;
    };
    const mapas = (s) => { const l = s.split(/, or |, | or | and /); return l.every((x) => /^(?:the )?\{\d+\}$/.test(x) && es(/\d+/.exec(x)[0], "m")) ? l.map((x) => nom(/\d+/.exec(x)[0])).join(di(" o ", " или ")) : null; };
    const usados = [];
    /** Quita del final de la frase los «en tal mapa», «con tal arma»… y los devuelve traducidos. */
    const cola = (s) => {
      const fin = []; let m, x;
      for (let v = 1; v; ) {
        v = 0; const saca = (re, f) => { if ((m = re.exec(s)) && (x = f(m))) { fin.unshift(x); s = s.slice(0, m.index); v = 1; } };
        saca(/ \(?in (?:one|a single|the same) (?:raid|match)\)?$/i, () => di("en una sola partida", "за один рейд"));
        saca(/ without dying$/i, () => di("sin morir", "не умирая"));
        saca(/ (?:on|in|at) ((?:the )?\{\d+\}(?:(?:, or |, | or | and )\{\d+\})*)$/, (m) => { const y = mapas(m[1]); return y && di("en " + y, "на локации " + y); });
        saca(/ on any location$/, () => di("en cualquier mapa", "на любой локации"));
        saca(/ in any game ?mode(?: in \{\d+\})?$/, () => di("en cualquier modo", "в любом режиме"));
        saca(new RegExp(` in ((?:${MODOS})(?:(?:, or |, | or )(?:${MODOS}))*)(?: game)?(?: mode)?$`), (m) => { const y = m[1].replace(/, or | or /g, di(" o ", " или ")); return di("en el modo " + y, "в режиме " + y); });
        saca(/ (?:during|in the time period of|from|between) ([\d:#{}]+) ?(?:-|to|and) ?([\d:#{}]+)$/, (m) => di(`de ${m[1]} a ${m[2]}`, `с ${m[1]} до ${m[2]}`));
        saca(/ in the forest area$/, () => di("en la zona de bosque", "в лесу"));
        saca(/ (?:with|getting) headshots?$/, () => di("con disparos a la cabeza", "выстрелами в голову"));
        saca(/ while aiming down sights$/, () => di("apuntando por la mira", "прицеливаясь"));
        saca(/ while mid-air$/, () => di("en pleno salto", "в прыжке"));
        saca(/ from less than (#) meters away$/, (m) => di("a menos de # metros", "с расстояния менее # м"));
        saca(/ from (?:over|more than|at least) (#) meters(?: away)?$/, (m) => di("a más de # metros", "с расстояния более # м"));
        saca(/ while (?:you are |they are )?(?:under the (?:effect|influence) of) (.+?)(?: stimulant)?$/, (m) => (x = cosa(m[1])) && di("bajo los efectos de " + x, "под действием: " + x));
        saca(/ (?:while|when) suffering from (.+)$/, (m) => (x = cosa(m[1])) && di("con " + x, "имея эффект: " + x));
        saca(/ with (an? .*effect)$/, (m) => (x = cosa(m[1])) && di("con " + x, "имея эффект: " + x));
        saca(/ while (?:wearing|equipped with|dressed in) (?:an? |the |any )?(.+)$/, (m) => (x = cosa(m[1])) && di("llevando " + x, "в экипировке: " + x));
        saca(/ (?:while using|using) (?:an? |the |any )?(.+?)$/, (m) => (x = cosa(m[1]) ?? cosa("a " + m[1])) && di("con " + x, "используя: " + x));
        saca(/ with (?:an? |the |any )?([^ ].*)$/, (m) => (x = cosa(m[1]) ?? cosa("a " + m[1])) && di("con " + x, "используя: " + x));
      }
      return [s, fin.length ? " " + fin.join(" ") : ""];
    };
    const R = [
      [/^Eliminate (?:any )?(#) (.+)$/, (m) => (m.x = cosa(m[2])) && di(`Elimina # ${m.x}`, `Уничтожить # ${m.x}`)],
      [/^(?:Kill) (#) (.+)$/, (m) => (m.x = cosa(m[2])) && di(`Elimina # ${m.x}`, `Уничтожить # ${m.x}`)],
      [/^Eliminate an enemy$/, () => di("Elimina a un enemigo", "Уничтожить врага")],
      [/^(?:Locate and )?(?:eliminate|neutralize|Eliminate) (?:any )?(?:# )?(.+)$/, (m) => (m.x = cosa(m[1]) ?? (/^[A-Z][a-z]+( [A-Z][a-z]+)?$/.test(m[1]) ? m[1] : null)) && di(`Localiza y elimina a ${m.x}`, `Найти и уничтожить: ${m.x}`)],
      [/^Hand over (?:the )?found in raid items?: (?:(#)% |(#) )?(.+)$/, (m) => (m.x = cosa(m[3])) && di(`Entrega encontrado en raid: ${m.x}${m[2] ? " ×#" : ""}`, `Сдать найденное в рейде: ${m.x}${m[2] ? " ×#" : ""}`)],
      [/^Hand over (#) \(# in PvP S\) found in raid items?: (.+)$/, (m) => (m.x = cosa(m[2])) && di(`Entrega encontrado en raid: ${m.x} ×# (# en Season)`, `Сдать найденное в рейде: ${m.x} ×# (# в сезоне)`)],
      [/^Hand over (?:the |any )?(#)? ?found in raid (.+?)(?: to (?:the )?\{(\d+)\})?$/, (m) => (m.x = cosa(m[2])) && di(`Entrega encontrado en raid: ${m.x}${m[1] ? " ×#" : ""}${m[3] ? ` (a ${nom(m[3])})` : ""}`, `Сдать${m[3] ? ` {${m[3]}d}` : ""} найденное в рейде: ${m.x}${m[1] ? " ×#" : ""}`)],
      [/^(Obtain and hand|Find and hand|Hand) over (?:the found |the |any |an? )?(#)? ?(.+?)(?: to (?:the )?\{(\d+)\})?$/, (m) => (m.x = cosa(m[3]) ?? cosa("the " + m[3])) && di(`${m[1] === "Hand" ? "Entrega" : "Consigue y entrega"}: ${m.x}${m[2] ? " ×#" : ""}${m[4] ? ` (a ${nom(m[4])})` : ""}`, `${m[1] === "Hand" ? "Сдать" : "Добыть и сдать"}${m[4] ? ` {${m[4]}d}` : ""}: ${m.x}${m[2] ? " ×#" : ""}`)],
      [/^Find (?:the item in raid: |in raid: )?(?:any |an? |the )?(#)? ?(.+?)(?: +in raid)?$/, (m) => (m.x = cosa(m[2])) && di(`Encuentra en raid: ${m.x}${m[1] ? " ×#" : ""}`, `Найти в рейде: ${m.x}${m[1] ? " ×#" : ""}`)],
      [/^(?:Locate and obtain|Obtain|Locate and pick up|Collect the required) (?:an? |the )?(#)? ?(.+)$/, (m) => (m.x = cosa(m[2])) && di(`Consigue: ${m.x}${m[1] ? " ×#" : ""}`, `Добыть: ${m.x}${m[1] ? " ×#" : ""}`)],
      [/^(?:Locate|Find) (?:an? |the )?(.+)$/, (m) => (m.x = cosa(m[1])) && di(`Localiza: ${m.x}`, `Найти: ${m.x}`)],
      [/^(?:Use the transit|Transit) from \{(\d+)\} to \{(\d+)\}( \(In one raid\))?$/, (m) => di(`Usa el tránsito de ${nom(m[1])} a ${nom(m[2])}`, `Пройти по переходу ${nom(m[1])} → ${nom(m[2])}`)],
      [/^Survive and extract(?: from)?(?: the location)?$/, () => di("Sobrevive y sal del mapa", "Выжить и выйти с локации")],
      [/^Survive and extract from (?:the )?\{(\d+)\}(?: (#) times)?$/, (m) => di(`Sobrevive y sal de ${nom(m[1])}${m[2] ? " # veces" : ""}`, `Выжить и выйти с локации ${nom(m[1])}${m[2] ? " # раз" : ""}`)],
      [/^Survive and extract from \{(\d+)\} or visit \{\d+\} # times$/, (m) => di(`Sobrevive y sal de ${nom(m[1])}, o entra # veces`, `Выжить и выйти с локации ${nom(m[1])} или посетить её # раз`)],
      [/^Talk to (?:the )?\{(\d+)\}$/, (m) => di(`Habla con ${nom(m[1])}`, `Поговорить с {${m[1]}c}`)],
      [/^(?:Report|Report back|Return) to (?:the )?\{(\d+)\}$/, (m) => di(`Vuelve con ${nom(m[1])}`, `Вернуться к торговцу ${nom(m[1])}`)],
      [/^Win (#) matches$/, () => di("Gana # partidas", "Выиграть # матчей")], [/^Win (#) rounds$/, () => di("Gana # rondas", "Выиграть # раундов")], [/^Win a (?:match|round)$/, () => di("Gana una partida", "Выиграть матч")],
      [/^Play (#) match(?:es)?$/, () => di("Juega # partidas", "Сыграть # матчей")], [/^Play a match$/, () => di("Juega una partida", "Сыграть матч")],
      [/^(?:Score|Earn) (#) points$/, () => di("Consigue # puntos", "Набрать # очков")], [/^Earn a Match MVP$/, () => di("Sé el MVP de una partida", "Стать MVP матча")],
      [/^(?:Claim|Take) (?:at least )?#(?:st|nd|rd|th) place$/, () => di("Queda entre los # primeros", "Занять место не ниже #-го")],
      [/^Spread the (.+)$/, (m) => (m.x = cosa(m[1])) && di(`Esparce: ${m.x}`, `Рассыпать: ${m.x}`)],
      [/^Hide (?:an? |the )?(.+) under the Christmas tree$/, (m) => (m.x = cosa(m[1])) && di(`Esconde bajo el árbol de Navidad: ${m.x}`, `Спрятать под ёлкой: ${m.x}`)],
      [/^Reach Loyalty Level (#) with \{(\d+)\}$/, (m) => di(`Llega a lealtad # con ${nom(m[2])}`, `Достичь лояльности # у торговца ${nom(m[2])}`)],
      [/^Gain access to (.+)$/, (m) => (m.x = cosa(m[1])) && di(`Consigue acceso a ${m.x}`, `Получить доступ: ${m.x}`)],
      [/^Ensure access to (?:the )?(.+)$/, (m) => (m.x = cosa(m[1])) && di(`Consigue acceso a ${m.x}`, `Получить доступ: ${m.x}`)],
      [/^(?:Obtain |Reach |Build )?\{(\d+)\} level (#)$/, (m) => di(`${nom(m[1])} a nivel #`, `${nom(m[1])}, уровень #`)],
    ];
    const prueba = (s, c) => { for (const [re, f] of R) { const m = re.exec(s); if (m) { const r = f(m); if (r) return pon(r + c); } } return null; };
    return prueba(molde, "") ?? prueba(...cola(molde));
  };
}
/** «{0}» en lugar de cada enlace, y los enlaces. */
export function molde(t, resuelve) {
  const e = [], f = t.replace(/\[\[([^|\]]+)(?:\|([^\]]*))?\]\]/g, (_, a, b) => { const x = resuelve(a.trim(), (b ?? a).trim()); return x ? `{${e.push(x) - 1}}` : (b ?? a).trim(); });
  return [f.replace(/\s+/g, " ").trim(), e];
}
