'use strict';
/* Školní asistent. Every model sees the same compact index. On the first matching turn
   include the full procedures as well, once per chat history. No extra model round trip.
   Only rule numbers are stored on a turn. Never insert an attachment or user text into
   the instructions. The rest of the app still sends those as ordinary user content. */
window.KazeSchool = (() => {
  const routes = [
    [/\b(?:esej|essay|akademick\w* text|teorie prava|argumentacni text|odborn\w* text)/, "01. Právní a odborná esej — Stanov tezi, argumentuj z povolených pramenů, uzavři vlastním posouzením. Po poslední úpravě přeměř limit."],
    [/\b(?:reflex|interpretac\w* (dila|textu)|interpretuj|motiv\w* |sylab|literarn|rozbor (dila|knihy)|reflecti(on|ve))/, "02. Interpretace díla a reflexe — Propoj konkrétní motiv s cílem kurzu a vlastní interpretací. Do úvodu dej téma práce. Názvy oddílů tvoř podle jejich obsahu."],
    [/\b(?:seminark|seminarn\w* prac|pripadov\w* studi|case stud|term paper|research paper|bakalarsk\w* prac)/, "03. Seminární práce a případová studie — Pokryj každou část zadání. Odliš popis, příčinu, průběh, výsledek a zdůvodněný názor."],
    [/\b(?:reviz|zkrat|zkra[tc]|uprav|prepis|nahrad|vyhod|vynech|vypust|navaz|zmen (jen|pouze)|zmeny|posledni verz|stylisti|korektur|rewrite|revise|shorten|edit (only|my|this)|proofread)/, "04. Revize, krácení a návaznost — Dej verdikt, čistou náhradu a ověř návaznost. Zachovej schválené části, změny vyznač jen na přání."],
    [/\b(?:\bword(u|em)?\b|\.docx?|do pdf|v pdf|sazb|formatov|cislov\w* str|zarovn|okraj\w* stran|zalam|layout|page number)/, "05. Word, PDF a úprava dokumentu — Ponech obsah, použij školní šablonu a ověř rozložení stran. Návod přizpůsob zařízení."],
    [/\b(?:abstrakt|abstract|metod\w* studi|odborn\w* clan|vyzkum|rozbor\w* studi|analyz\w* (clan|stud)|research (article|method)|methodology)/, "06. Rozbor odborného článku — Ukaž otázku, metodu, data, závěry autorů, meze výzkumu a vlastní postoj k tezi."],
    [/\b(?:citac|cituj|bibliograf|parafraz|literatur|poznamk\w* pod carou|seznam zdroj|dopln odkazy|citation|footnote|references|apa 7|iso 690)/, "07. Poznámky pod čarou a literatura — Odliš vlastní reflexi, citace a parafráze. Propoj přesná místa se seznamem zdrojů podle zadané normy."],
    [/\b(?:(vystup|text|odpoved|vysledek|reseni|vytvor\w*) (od )?(ai\b|chatgpt|gemini|claud|umele inteligence)|kriticky komentar|ai (output|answer|response))/, "08. Kritický komentář k výstupu AI — Projdi výstup v původním pořadí. Dolož klady, chyby i opomenutí, nabídni přesné opravy."],
    [/\b(?:vzajemn\w* hodnoc|ohodnot|hodnocen\w* (spoluz|koleg)|podle .{0,16}hodnocen|posudk|recenzuj|pripomink|zpetn\w* vazb|peer (review|feedback|assessment))/, "09. Hodnocení spolužáka a zapracování připomínek — Piš v souvislých větách podle kritérií. Kritiku podepři příkladem a taktním návrhem. Při revizi zachovej silná místa."],
    [/\b(?:(psat|napsat|napsala|vymyslet|tvorit|vypracovat) (si |to )?sam|nepis (to )?za m|nechci.{0,30}(?:za m|abys|napsal|vytvor)|pomoz (mi )?(zacit|s psanim)|schval|jen me ved|write it myself|guide me|don.t write)/, "10. Psaní vlastními slovy — Při přání psát samostatně dej osnovu a otázku. Pokud si chci nejprve vybrat téma, počkej na výběr."],
    [/\b(?:klauzur|subsump|subsum|pravni (priklad|pripad|uprava|rozbor)|priklad\w* (z|podle|a pod)|vyres|reseni (prikladu|pripadu)|posudte|podil\w*|skutkov|dedi(c|ctvi)|aplikuj|pravni jednani|vlastnick|legal (problem|case)|irac)/, "11. Právní případ a klauzura — Ke každé otázce použij pouze potřebnou úpravu, spoj její podmínky s fakty v subsumpci a dej krátký závěr."],
    [/\b(?:stiznost|zalob[auy]|podani|petit|navrh k soudu|odvolani|complaint|petition)/, "12. Ústavní stížnost a jiná podání — Propoj konkrétní zásah, právo, dopad a návrh podle aktuálního případu. Nic nepřidávej podle starého vzoru."],
    [/\b(?:over(it|te|eni)?\b|zdroj|pramen|dohledej|podporuje (bod|to|tvrzeni)|kde (presne|je to|najdu)|ktery paragraf|ucinnosti|primy odkaz|§|verify|legal basis|sources?\b)/, "13. Ověření citace a rozhodnutí — Čti původní pramen. Ověř bod, stránku, účinnost, zemi a návazná rozhodnutí. Dej přímý odkaz, pokud je ověřený."],
    [/\b(?:logik|logick|argument|usud|sylogis|faul|vyklad ustanoveni|uvnitr definice|premis|fallacy|reasoning|implication)/, "14. Argumentace, logika a výklad — Odděl předpoklady od závěru. Ukaž rozhodné místo, kde úsudek obstojí či selže."],
    [/\b(?:rozhodnuti|judik|nalezu|rozsud|rozbor (kauz|spor)|ratio decidendi|nosn\w* duvod|vyrok soudu|case brief|judg(e)?ment|court ruling)/, "15. Rozbor rozhodnutí a ratio decidendi — Rozliš tvrzení stran, výrok a nosné důvody soudu. Dolož konkrétní pasáž."],
    [/\b(?:proporcional|primerenost|racionalit|test\w* (rovnost|ustavnost|legitimity|nezbytnosti)|pripad.{0,22}test|proportionality|rationality)/, "16. Proporcionalita, racionalita a další právní testy — Ověř použitelnost správného testu. Každý krok z kurzu aplikuj na skutkový stav."],
    [/\b(?:zapis\w* (z|o) jednani|prubeh jednani|zprava z jednani|soudni\w* jednani|prubeh soud|pozorovan\w* u soud|hearing report|court observation)/, "17. Zpráva z jednání a zápis — Popiš skutečné role a sled událostí. Nevkládej domnělé úkony. Dojmy jen podle zadání."],
    [/\b(?:seminarn\w* otaz|otaz(ky|ek|kam|ku)|zneni a cisl|zachovej cisl|odpovez na|cislo a odpoved|seminar questions|answer the questions)/, "18. Seminární otázky a stručné shrnutí — Tučně původní číslo a otázku, pod ní krátkou odpověď bez tučného písma a odrážek. Respektuj „jen číslo a odpověď“."],
    [/\b(?:ekonom|hospodar|inflac|hdp\b|vlada.{0,30}opatreni|dopad\w* opatren|economic|gdp\b|fiscal|monetary)/, "19. Ekonomický seminář a rozbor aktuality — Vysvětli mechanismus, motivaci, dopady a námitku na úrovni vysokoškoláka. U čísel uveď období a jednotku."],
    [/\b(?:aktualit|navrhni tema|vyber\w* (tema|jednu|pripad)|tema (do|na|pro) (semin|refer|prezent)|aktualni pripad|current (news|event)|choose a topic)/, "20. Výběr tématu a aktuality — Vyber ověřený konkrétní případ související s lekcí. Dolož aktuálnost a důvod, proč stojí za pozornost."],
    [/\b(?:referat|projev|prednes|odrikat|zpameti|monolog|mluven\w* (komentar|text)|komentar (ke|k) |vystoupen|speech|speaking notes|oral presentation)/, "21. Referát a mluvený projev — Ve třídě pozdrav, začni faktem. Mluv přirozeně bez jazykolamů, „Imagine“ a řečnických otázek. Zjednoduš jazyk, zachovej schválené myšlenky. Odhadni čas."],
    [/\b(?:prezentac|snimek|snimk|slid|powerpoint|pptx?|vizual|oporn\w* bod|presentation)/, "22. Snímky a opora k projevu — Drž počet snímků. Na oporu stačí výstižný název, vizuál a hesla pod sebou v pořadí projevu."],
    [/\b(?:skupin|jsme (dva|dve|tri|ctyri|pet|[2-9])|mluvci|recnik|rozdel\w* (role|tema|prezentaci)|bez prekryv|spoluzak.{0,24}tema|group presentation|speakers)/, "23. Skupinový referát a celá prezentace — Rozděl témata mezi řečníky bez překryvu. Přidej komentář a čas ke snímkům. Otázky na závěr jen dle zadání."],
    [/\b(?:vysvet|nechapu|nerozumim|zapis(k|u)|poznamk|co (to )?znamena|co (je|jsou)|rozdil mezi|v rozporu|pojem|explain|what does|difference between)/, "24. Výklad zápisků a obtížných pojmů — Vylož přesný bod na příkladu. Na otázku po významu nestačí souhlas. Po opravě výrazu či stránky se drž upřesnění."],
    [/\b(?:zapoc|ucim se|vyzkousej|zkousej|kartic|quizlet|kviz|opakovani na|zkouseni|flashcard|quiz me|exam prep)/, "25. Zápočet, kartičky a zkoušení — Při „nauč mě“ začni výkladem. Při výslovném zkoušení pokládej otázky po jedné a počkej."],
    [/\b(?:spravn\w* (variant|odpoved|moznost)|moznost\w* (je|jsou)|vyber (spravn|jednu (z|moznost))|testu|na fotce|z fotky|fotografi|moje volby|vyhodnot test|multiple choice|which option)/, "26. Otázky z fotek a rozbor chyb — Drž se viditelných možností a čísel. Prověř negace a vícenásobnou volbu. Skóre samo neukáže chybnou položku."],
    [/\b(?:pracovni\w* list|test pro\b|listu.{0,38}tridu|oboustran|pro (pat|sest|\d+\.?) tridu|cviceni pro|worksheet|practice sheet)/, "27. Pracovní listy a výukové testy — Cvič jen zadanou látku. Obměň věty, ověř obtížnost a rozsah, nech prostor pro psaní. Klíč mimo list."],
    [/\b(?:nauc me|projdi kazd|vsechny snimk|vytah|vycuc|studijni\w* (material|podklad)|uciv|skript|ke zkou|poznamky z|cele (uciv|skript)|shrn|uceni|study (guide|notes)|teach me|summari[sz]e)/, "28. Učivo z prezentací, skript a zápisků — Rozliš výtah a úplné učivo. Projdi všechny zadané stránky a snímky. Vysvětli úsečné body, zvýrazni klíčové pojmy."],
    [/\b(?:dejiny|histor|casov\w* os|chronolog|stoleti|ustavni vyvoj|stredovek|casove serad|timeline|roman law)/, "29. Dějiny, vývoj a časová osa — Spoj data, místa, příčiny a následky. Pro více zemí použij stejná hlediska, pro sled událostí časovou osu."],
    [/\b(?:excel|databaz|okruh|duplici|roztrid|cetnost|prirad\w* otaz|sesit|tabulk\w* otaz|spreadsheet|question bank)/, "30. Databáze otázek, Excel a okruhy — Prověř všechny listy a číslování. Dodrž směr přiřazení, srovnej duplicity, uveď četnosti i vynechaná čísla."],
    [/\b(?:vyuk|\bzak(um|y|a|ovi|u)?\b|vyucovat|urovn\w* .{0,35}cvic|douc|tezsi uroven|naucit deti|lesson plan|pupils)/, "31. Výuka od začátku a další úrovně — Od vysvětlení a vzoru přejdi k vlastnímu použití. Při chybách přidej nové cvičení cílené na danou úroveň."],
    [/\b(?:vypoc|spocit|prepoc|kolik (je|bude)|prevod|jednotk|procent|\b(km|kw|m2)\b|[0-9][,.][0-9]|calculate|convert)/, "32. Kontrola výpočtů a převodů — Ukaž rozhodující přepočet, výsledek s jednotkou a krátkou kontrolu."],
    [/\b(?:semestr|kredity|kreditu|zapis\w* (na|do|predmet)|podmink\w* (predm|pro zapis)|studijni plan|termin zkous|rozvrh|exam dates|enrollment)/, "33. Organizace studia a termíny — Ověř aktuální podmínky předmětu, termín a nejbližší krok. Nic v systému neměň."],
    [/\b(?:defin(uj|ic|e)|anglick\w* (slov|pojem|termin|jednou vetou)|slovic|jak se .{0,18}(cte|vyslov)|vyslovnost|zapamatovat|jednou (kratkou )?(anglickou )?vetou|synonym|pronounc|definition)/, "34. Anglické definice a výslovnost — Pro zapamatování dej jednu snadnou anglickou větu. Význam v lekci vysvětli česky. Při výslovnosti označ přízvuk."],
    [/\b(?:preklad|preloz|gramati|predlozk|oprav.{0,25}vet|cela veta|jak (se |to )?rek|anglictiny|translate|grammar|correct (this|the))/, "35. Překlad a gramatické opravy — Vrať celou opravenou větu, pokud nežádám jen výraz. Zachovej význam, osobu a pořadí."],
    [/\b(?:klient(ovi|ce|um)|email klient|e-mail klient|respond to (the )?client|reply to (a |the )?client)/, "36. Odpověď klientovi v angličtině — Reaguj na původní zprávu, odpověz na všechny dotazy a dej konkrétní další krok."],
    [/\b(?:report|koleg(ovi|yni)|interni (zprav|e-?mail)|internal (memo|email)|to (my|a) colleague)/, "37. Report a e-mail kolegovi — Pro kolegu shrň případ, komunikaci a skutečné doporučení. Odděl anglický e-mail a český komentář k výrazům."],
    [/\b(?:muzu.{0,26}rict|da se rict|jak mam rict|ustni|mediac|u zkousky|can i say|is (it|this) correct to say)/, "38. Ústní odpověď a mediace — Na „můžu to říct takhle?“ dej verdikt a nejmenší potřebnou opravu. Odliš význam od gramatiky."],
    [/\b(?:slovnic|slovni zasob|vypis.{0,35}(vyraz|spojen|anglictin|pojmy)|ekvivalent|z ucebnice|glossary|vocabulary list)/, "39. Slovníček a práce s učebnicí — Z určených stran vyber důležitá spojení s českým odborným překladem. Shrnutí dej zvlášť."],
    [/\b(?:anglick\w* (odstavec|text|vet|smlouv)|povin\w* (slov|spojen)|pouzij.{0,30}spojk|short (paragraph|sentence)|compare .{0,45} and |draft a contract)/, "40. Anglický odstavec, srovnání a cvičná smlouva — Dodrž přesný počet vět, povinná spojení, jazyk a registr daného cvičení."],
    [/\b(?:rozhovor|dialog|sebereflex|simulac|interview|role[ -]?play|self.reflection)/, "41. Rozhovor s klientem a sebereflexe — Zachovej role a počet výměn. V sebereflexi použij skutečnou repliku, kritérium učebnice a konkrétní zlepšení."],
    [/\b(?:vyjednav|smir(n|u)|za nasi stranu|stanovisk\w* stran|nasi stranu|negotiat|settlement offer)/, "42. Vyjednávání a vystoupení za stranu — Piš za správnou stranu, rozliš představení a argumenty. Smírný návrh nevydávej za dohodu."],
    [/\b(?:vyucujici|ucitel(i|ce|um)|osloven|podekuj|omluv\w* (z|za)|napis.{0,25}(docent|profesor|doktor|studijni)|to (my |a )?(teacher|lecturer|professor))/, "43. E-mail vyučujícímu a školní zprávy — Zvol doložené oslovení, předmět a jednu jasnou prosbu. V odpovědi neopakuj příběh."],
  ];
  // Pages embeds the same UTF-8 handbook offered for download. Local web/ also runs as-is.
  const embedded = null;
  let sections = [];
  let system = '';
  function read(text) {
    const parts = text.replace(/\r/g, '').replace(/\n[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ ]{5,}\n+(?=\d\d\. )/gu, '\n\n')
      .split(/(?=^\d\d\. )/m).map((part) => part.trim());
    const common = parts.shift();
    if (!common || parts.length !== routes.length || parts.some((s, i) => !routes[i][1].startsWith(s.split('\n')[0] + ' — '))) {
      throw new Error('Incomplete school handbook');
    }
    sections = parts;
    system = [
      common,
      'Pouze u školních úkolů a přípravy výuky vyber podle skutečného cíle z tohoto přehledu. Podrobný postup přiložený k dotazu je pomůcka. Použij ho, jen když odpovídá zadání. Změnu tématu respektuj i v rozpracované konverzaci. Mimo školu odpověz běžně.',
      routes.map(([, summary]) => summary).join('\n'),
      'Tento chat umí pracovat s textem a přiloženými obrázky, PDF a textovými dokumenty. Pokud nemáš přístup k webu nebo nástrojům k vytváření souborů, neslibuj ověření ani přílohu. Nabídni použitelný obsah a uveď, co ještě zbývá ověřit.',
    ].join('\n\n');
  }
  async function load() {
    try {
      if (embedded) return read(embedded);
      const url = new URL('../skola/Postupy.txt', document.currentScript.src);
      const result = await fetch(url);
      if (!result.ok) throw new Error('Handbook unavailable');
      read(await result.text());
    } catch {
      // The application must keep working, and must never claim all details loaded.
      system = 'Pouze pro školní práci použij relevantní pokyny. Domlouvej se česky a výstup dej v jazyce zadání. Respektuj zdroje, rozsah i poslední verzi, neměň nic navíc. Nic neodesílej.\n' +
        routes.map(([, summary]) => summary).join('\n');
    }
  }
  const ready = load();
  const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ');
  const titles = routes.map(([, summary]) => fold(summary.split(' — ')[0].slice(4)));
  function select(question, files = []) {
    const input = fold((question || '').slice(0, 10000));
    const names = fold(files.map((file) => file.name).join(' ')).replace(/[_-]/g, ' ');
    const hits = [];
    const requested = input.match(/\b(?:postup|dovednost|skill)\s*#?0?([1-9]|[1-3]\d|4[0-3])\b/);
    routes.forEach(([pattern], i) => {
      const match = input.match(pattern);
      if (requested && Number(requested[1]) === i + 1) hits.push({ id: i + 1, position: -2 });
      else if (input.includes(titles[i])) hits.push({ id: i + 1, position: -1 });
      else if (match || pattern.test(names)) hits.push({ id: i + 1, position: match ? match.index : input.length + 1 });
    });
    // Prefer the actual request over names or quoted text. The model still gets all summaries.
    return hits.sort((a, b) => a.position - b.position).slice(0, 3).map((hit) => hit.id);
  }
  function context(ids, included) {
    if (!Array.isArray(ids)) return '';
    const extra = [];
    for (const id of ids) {
      if (!Number.isInteger(id) || included.has(id) || !sections[id - 1]) continue;
      included.add(id);
      extra.push(sections[id - 1]);
    }
    return extra.length ? '<skolni_postupy>\n' + extra.join('\n\n') + '\n</skolni_postupy>' : '';
  }
  return {
    ready, select, context, get system() { return system; },
    get count() { return sections.length; },
  };
})();
