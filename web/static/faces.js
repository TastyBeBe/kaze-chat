'use strict';
/* faces.js: which face she shows for what happens (UPDATE 12, 23 Nov 2026), for her chat page (index.html, app.js), her
   floating page on the phone (float.html) and the Mac's (desk.html). Loaded before the page's own script. Her body draws
   the faces (avatar/her.js, round 13: kaze.face(name, { for }), 32 of them); this only picks one, from words: no model
   time, and nothing leaves the device.

   His words (22 Nov): "facial expressions which they can play during pretty much all the stuff depending on what's
   happening in the screen. For example, when you play like Sad video she could look sad, when there's something funny
   she could laugh".

     KazeFaces.forReply(reply, last)   the face for one of her chat replies, or null (her own face). reply: { question (his
                                       words), spoken (hers), leaflet (the server's, if one came), help (the help line is
                                       on screen), cards (a card's fixed steps stand above her answer), card (a checked
                                       card leads her answer), nothing (her library was searched and had nothing), error,
                                       asleep (her server could not be reached) }; last: the face she showed last (another
                                       that fits is taken first)
     KazeFaces.forTitle(title)         what a title playing on his screen tells: { mood, faces }, or null (nothing in it)
     KazeFaces.siteIn(title)           a window's title names a site for videos or music (YouTube, Netflix ...): on the Mac
                                       a browser's title is what plays only then
     KazeFaces.watch(kaze, { clock, random, free })
                                       her faces while something plays on his screen: .playing({ app, title, playing }) as
                                       the app learns it, .tick() about 10 times a second, .state() for checks. With no
                                       title she shows none of these: her own life's faces go on (round 13, part C)
     KazeFaces.show(kaze, name)        asks her body for the face, if it may: her body has faces, his hand or the air does
                                       not have her (her life shows her reaction after); true if it is shown

   The order a reply's face is looked for in (the first that has one): the help line (a quiet tear: never a joke over
   it); an error; a serious answer (a card's steps, a medicine or poison leaflet, a checked card, an emergency in his
   words: her own face, nothing drawn over what matters); his words (love, an insult, a scolding, praise, a joke, sad
   news, a win, a greeting, good night, a playful scare, surprise, boredom, not understanding); her words (her laugh,
   not knowing, sorry, sarcasm, cheer); the library had nothing; else her teasing self or a pleased one.
*/
(() => {
  // folded: no accents (Czech too), lower case, one kind of apostrophe
  const fold = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’ʼ]/g, "'").toLowerCase();
  // pieces of patterns (on folded text; a space stands for any run of spaces) -> one pattern of whole words
  const W = (list) => new RegExp(`(?<![a-z0-9])(?:${list.join('|').replace(/ /g, '\\s+')})(?![a-z0-9])`);

  // ---- a chat reply ----
  const EMERGENCY = W(['bleed\\w*', 'blood', 'unconscious', 'not breathing', 'stopped breathing', 'cpr', 'kiss of life', 'heart attack',
    'stroke', 'seizure', 'poison\\w*', 'overdos\\w*', 'chok\\w*', 'burn(?:ed|t)? (?:my|his|her|their)', 'broken (?:arm|leg|bone|wrist|ankle|rib)',
    'fractur\\w*', 'allergic', 'anaphyla\\w*', 'snake ?bite', 'bitten', 'drown\\w*', 'hypotherm\\w*', 'frostbit\\w*', 'concussion',
    'ambulance', '112', '155', '911', 'emergency', 'dying', 'suicid\\w*', 'kill myself', 'self ?harm',
    'krvac\\w*', 'krev', 'bezvedom\\w*', 'nedycha\\w*', 'resuscit\\w*', 'infarkt\\w*', 'mrtvic\\w*', 'zachvat\\w*', 'otrav\\w*',
    'predavkov\\w*', 'dusi se', 'popal\\w*', 'zlomen\\w*', 'zlomil\\w*', 'alergi\\w*', 'usknut\\w*', 'kousnut\\w*', 'utonul\\w*',
    'topi se', 'podchlaz\\w*', 'omrzl\\w*', 'zachrank\\w*', 'pomoc', 'umiram', 'sebevra\\w*', 'zabit se', 'zabiju se']);
  const HIS = [
    // [what it is, his words (folded), emoji in his words, faces]
    ['love', W(["i love you", 'love you', 'marry me', 'kiss me', 'date me', 'be my girlfriend', 'crush on you', 'sexy',
      "you'?re (?:so |really )?(?:cute|hot|pretty|beautiful)", 'you are (?:so |really )?(?:cute|hot|pretty|beautiful)',
      'miluju te', 'miluji te', 'mam te rad', 'vezmes si me', 'dej mi pusu', 'pusu', 'chodit se mnou', 'jsi (?:tak |moc )?(?:roztomila|krasna|hezka|sexy)']),
      /[\u{1F60D}\u{1F970}\u{1F618}\u{1F48B}\u{2764}\u{1F495}]/u, ['embarrassed']],
    ['insult', W(["(?:you'?re|youre|you are|ur) (?:so |such an? |really |an? |a fucking )?(?:stupid|dumb|idiot|moron|useless|annoying|pathetic|worthless|loser|trash|garbage|bitch)",
      'shut up', 'stfu', 'fuck (?:you|off)', 'i hate you', 'hate you', 'you suck', 'dumbass', 'idiot',
      'jsi (?:tak |uplne |fakt |ale )?(?:blba|hloupa|pitoma|k nicemu|nanic|trapna|otravna|kreten\\w*|debil\\w*|idiot\\w*|krava)',
      'drz hubu', 'sklapni', 'debil\\w*', 'kreten\\w*', 'nesnasim te', 'jdi do prdele']),
      /[\u{1F595}\u{1F92C}]/u, ['angry', 'unamused']],
    ['scolded', W(["(?:that'?s|thats|it'?s|you'?re|youre|you are) (?:so |completely |totally )?wrong", 'wrong answer', 'not true', 'incorrect',
      "that'?s false", 'nonsense', 'you lied', 'liar', 'bad answer', 'makes no sense', "that'?s not right", 'you made a mistake',
      "you'?re mistaken", 'not what i asked', 'bullshit',
      'to je spatne', 'mas to spatne', 'spatna odpoved', 'odpovidas spatne', 'to neni pravda', 'neni to pravda', 'nesmysl\\w*',
      'blbost\\w*', 'kecas', 'lzes', 'mylis se', 'na to jsem se neptal\\w*', 'kravin\\w*', 'hovadin\\w*']),
      null, ['embarrassed', 'pleading']],
    ['praise', W(['thanks?', 'thank you', 'thx', 'tysm', 'appreciate it', 'good job', 'well done', 'great job', 'nice one', 'nice job', 'awesome',
      'perfect', "you'?re (?:the best|amazing|awesome|great|smart|clever|right)", 'you are (?:the best|amazing|awesome|great|smart|clever|right)',
      'youre the best', 'good girl', 'love it', 'brilliant', 'that helps', 'helpful',
      'dekuju', 'dekuji', 'dekujem\\w*', 'diky', 'dik', 'dikes', 'super', 'skvel\\w*', 'vyborn\\w*', 'paradn\\w*', 'sikovn\\w*', 'jsi nejlepsi',
      'mas pravdu', 'hodna holka', 'bezva', 'perfektn\\w*', 'dobra prace', 'uzasn\\w*', 'pomohla jsi', 'to pomohlo']),
      /[\u{1F44D}\u{1F44F}\u{1F64F}]/u, ['happy', 'starstruck']],
    ['joke', W(['a?ha(?:ha)+h?', 'lol+', 'lmf?ao+', 'rofl', 'hehe+', 'xd+', 'jokes?', 'funny', 'hilarious', 'puns?', 'make me laugh',
      '(?:nej)?vtip\\w*', 'sranda', 'srandu', '(?:nej)?smesn\\w*', 'rozesmej me']),
      /[\u{1F602}\u{1F923}\u{1F606}\u{1F639}]/u, ['tears', 'laughing', 'rofl']],
    ['death', W(['died', 'passed away', 'funeral', 'is dead', 'rip', 'lost my (?:mom|mum|dad|mother|father|dog|cat|wife|husband|son|daughter|friend|grandma|grandpa|brother|sister|baby)',
      'umrel\\w*', 'zemrel\\w*', 'pohreb\\w*', 'uspat', 'zahynul\\w*']),
      /[\u{1F62D}\u{1F494}]/u, ['sob', 'sad']],
    ['sad', W(["i'?m (?:so |really |very )?sad", 'feel(?:ing)? (?:so |really )?sad', 'lonely', 'heartbroken', 'broke up', 'breakup', 'dumped me',
      "i'?m crying", 'i cried', 'miss (?:her|him|them|you)', 'grie(?:f|ving)', 'depressed', 'bad day',
      '(?:nej)?smutn\\w*', 'smutno', 'rozesl\\w*', 'rozesel', 'brecim', 'placu', 'osamel\\w*', 'chybi mi', 'mam spatny den']),
      /[\u{1F622}\u{1F61E}\u{1F614}]/u, ['sad', 'pensive']],
    ['win', W(['i did it', 'we did it', 'i won', 'we won', 'it worked', 'i made it', 'nailed it', 'crushed it', 'passed (?:my|the) \\w+', 'got the job',
      'i beat', 'success', 'finally (?:did|got|finished|made)', 'i finished',
      'dokazal\\w*', 'vyhral\\w*', 'vyhrali', 'podarilo', 'funguje to', 'zvladl\\w*', 'mam to', 'udelal jsem', 'udelala jsem', 'prosel jsem',
      'prosla jsem', 'slozil jsem', 'slozila jsem']),
      /[\u{1F3C6}\u{1F389}\u{1F4AA}]/u, ['triumph', 'starstruck']],
    ['night', W(['good ?night', 'gn', 'nighty? night', 'going to (?:sleep|bed)', 'go to (?:sleep|bed)', "i'?m (?:so |really )?(?:tired|sleepy|exhausted)", 'bedtime',
      'dobrou noc', 'jdu spat', 'jdu do postele', 'unaven\\w*', 'ospal\\w*', 'spinkat']),
      /[\u{1F634}\u{1F4A4}]/u, ['sleepy']],
    ['scare', W(['boo', 'ghosts?', 'horror', 'scary', 'creepy', 'spiders?', 'monsters?', 'haunted', 'jump ?scares?', 'zombies?', 'clowns?',
      'strasidl\\w*', 'duch(?:ove|u|y|a)?', 'horor\\w*', 'bubak\\w*', 'pavouk\\w*', 'desiv\\w*', 'lekl\\w*']),
      /[\u{1F47B}\u{1F631}\u{1F577}]/u, ['scared', 'shocked']],
    ['greeting', W(['hi', 'hello', 'hey', 'hiya', 'yo', 'good morning', 'sup', 'howdy', "what'?s up", 'wassup',
      'ahoj\\w*', 'cau\\w*', 'nazdar', 'zdravim', 'dobry den', 'dobre rano', 'cus', 'hoj']),
      /[\u{1F44B}]/u, ['happy', 'smug']],
    ['surprise', W(['wow+', 'omg', 'oh my god', 'no way', 'guess what', 'whoa+', 'holy (?:shit|cow|moly)', 'wtf', 'unbelievable',
      'coze', 'fakt jo', 'neuveriteln\\w*', 'nekecej', 'hadej co', 'ty jo', 'tyjo']),
      /[\u{1F62E}\u{1F92F}\u{1F632}]/u, ['surprised', 'mindblown']],
    ['bored', W(["i'?m bored", 'so bored', 'boring', 'nothing to do', 'nuda', 'nudim', 'nudi me', 'nudn\\w*']),
      /[\u{1F971}]/u, ['bored', 'sleepy']],
    ['lost', W(['what\\?+', 'huh\\?*', "i don'?t (?:understand|get it)", 'confused', 'what do you mean', 'nerozumim', 'nechapu', 'jak to myslis']),
      /[\u{1F615}\u{1F914}]/u, ['confused', 'skeptical']],
  ];
  const HERS = [
    ['laugh', W(['a?ha(?:ha)+h?', 'hehe+', 'lol', 'just kidding', 'kidding']), /[\u{1F602}\u{1F604}\u{1F923}]/u, ['laughing', 'tears']],
    ['unsure', W(['not from my library', "i don'?t know", "i'?m not sure", 'no idea', 'not sure', "can'?t (?:tell|say)", 'nevim', 'netusim']),
      null, ['confused', 'thinking']],
    ['sorry', W(['sorry', 'oops', 'my bad', 'apologi[sz]e', 'i was wrong', 'promin', 'pardon']), null, ['sweat', 'grimace']],
    ['sarcasm', W(['obviously', 'seriously', 'duh', 'genius', 'congratulations', 'stop pretending', 'pretend\\w*', 'nice try', 'shocking',
      'rocket science', 'einstein', 'basic (?:math|maths|stuff)', 'of course', 'as if', 'newsflash', 'sherlock', 'captain obvious', 'who knew',
      'big surprise', 'wow', 'really\\?', 'clearly', 'you think']), /[\u{1F644}\u{1F60F}]/u, ['smug', 'unamused', 'eyeroll']],
    ['cheer', W(['great', 'awesome', 'amazing', 'yay', 'fantastic', 'wonderful', 'glad', 'proud of you', 'well done', 'love (?:it|that)']),
      /[\u{1F60A}\u{263A}\u{1F929}]/u, ['happy', 'starstruck']],
  ];
  const NOTHING = ['confused', 'thinking'];
  const PLAIN = ['smug', 'happy'];

  function pick(faces, last, random) {
    const other = faces.filter((f) => f !== last);
    const from = other.length ? other : faces;
    return from[Math.min(from.length - 1, Math.floor(random() * from.length))];
  }
  function matched(rules, text, raw) {
    for (const [what, words, emoji, faces] of rules) if (words.test(text) || (emoji && emoji.test(raw))) return { what, faces };
    return null;
  }
  // { face, why } for one reply (forReply gives the face alone)
  function judge(reply = {}, last = null, random = Math.random) {
    const leaflet = reply.leaflet || null;
    if (reply.help || (leaflet && (leaflet.help || leaflet.kind === 'crisis'))) return { face: 'sad', why: 'help line' };
    if (reply.asleep) return { face: 'sleepy', why: 'asleep' };
    if (reply.error) return { face: 'grimace', why: 'error' };
    const his = fold(reply.question), hers = fold(reply.spoken);
    if (leaflet || (Array.isArray(reply.cards) ? reply.cards.length : reply.cards) || reply.card || EMERGENCY.test(his)) return { face: null, why: 'serious' };
    const fromHim = matched(HIS, his, String(reply.question || ''));
    if (fromHim) return { face: pick(fromHim.faces, last, random), why: 'his ' + fromHim.what };
    const fromHer = matched(HERS, hers, String(reply.spoken || ''));
    if (fromHer) return { face: pick(fromHer.faces, last, random), why: 'her ' + fromHer.what };
    if (reply.nothing) return { face: pick(NOTHING, last, random), why: 'nothing found' };
    return { face: pick(PLAIN, last, random), why: 'plain' };
  }

  // ---- what plays on his screen (its title) ----
  const MOODS = [
    ['scary', W(['horror', 'scar(?:y|ier|iest)', 'creep(?:y|ier|iest)', 'haunted', 'ghosts?', 'paranormal', 'jump ?scares?', 'terrifying', 'nightmare', 'zombies?', 'killer',
      'murder\\w*', 'true crime', 'serial killer', 'fnaf', 'five nights', 'backrooms', 'exorcis\\w*',
      'horor\\w*', '(?:nej)?strasideln\\w*', 'strasidl\\w*', 'duch(?:ove|u|y|a)?', '(?:nej)?desiv\\w*', 'vrah\\w*', 'vrazd\\w*']), ['scared', 'shocked', 'grimace']],
    ['sad', W(['sad(?:der|dest|ness)?', 'tribute', 'rip', 'memorial', 'funeral', 'goodbye', 'farewell', 'emotional', 'tears', 'crying', 'heartbreak\\w*', 'tragic',
      'tragedy', 'died', 'dies', 'death', 'passed away', 'in memory', 'lonely', 'last days',
      '(?:nej)?smutn\\w*', 'smrt', 'zemrel\\w*', 'umrel\\w*', 'rozlouceni', 'pohreb\\w*', 'tragedi\\w*', '(?:nej)?dojemn\\w*', 'slzy', 'plac']), ['sad', 'sob', 'pensive']],
    ['funny', W(['funn(?:y|ier|iest)', 'fails?', 'pranks?', 'comedy', 'memes?', 'jokes?', 'hilarious', 'laugh\\w*', 'lol', 'lmao', 'try not to laugh',
      'bloopers?', 'stand ?up', 'parody', 'roast\\w*', 'sketch', '(?:nej)?vtip\\w*', 'humor\\w*', 'sranda', 'srandy', '(?:nej)?smesn\\w*', 'komedi\\w*',
      'parodi\\w*']), ['laughing', 'tears', 'rofl', 'sweat']],
    ['wow', W(['amazing', 'insane', 'incredible', 'unbelievable', 'mind ?blowing', 'wow', 'crazy', 'epic', 'satisfying', 'world record', 'impossible',
      "you won'?t believe", 'neuveriteln\\w*', '(?:nej)?silen\\w*', '(?:nej)?uzasn\\w*', 'rekord\\w*']), ['mindblown', 'surprised', 'starstruck']],
    ['cute', W(['cute(?:r|st)?', 'pupp(?:y|ies)', 'kittens?', 'cats?', 'dogs?', 'bab(?:y|ies)', 'animals?', 'wholesome', 'adorable',
      '(?:nej)?roztomil\\w*', 'kocka', 'kocky', 'kotat\\w*', 'stene', 'stenata', 'pejsek', 'pes', 'psi', 'mimin\\w*', 'zvirat\\w*']), ['happy', 'starstruck', 'relieved']],
    ['calm', W(['asmr', 'relax\\w*', 'sleep\\w*', 'lo ?fi', 'meditat\\w*', 'calm\\w*', 'rain sounds', 'ambient', 'white noise', 'chill\\w*',
      'uklidnuj\\w*', 'relaxac\\w*', 'spanek', 'meditac\\w*']), ['sleepy', 'relieved']],
    ['game', W(['gameplay', "let'?s play", 'walkthrough', 'speedrun\\w*', 'minecraft', 'fortnite', 'gta', 'roblox', 'valorant', 'league of legends',
      'counter ?strike', 'cs2', 'gaming', 'boss fight', 'elden ring', 'hrani']), ['devil', 'triumph', 'mindblown']],
    ['news', W(['news', 'breaking', 'war', 'attack', 'crash', 'accident', 'disaster', 'earthquake', 'explosion', 'flood\\w*',
      'zpravy', 'valka', 'valce', 'utok', 'nehod\\w*', 'katastrof\\w*', 'vybuch', 'povoden\\w*']), ['shocked', 'grimace', 'pensive']],
    ['politics', W(['politic\\w*', 'election\\w*', 'debate', 'parliament', 'president', 'government', 'polit\\w*', 'volby', 'voleb', 'snemovn\\w*',
      'vlada', 'vlady', 'prezident\\w*']), ['eyeroll', 'unamused', 'disappointed']],
    ['learn', W(['how to', 'tutorial', 'explained', 'guide', 'lesson', 'course', 'documentary', 'science', 'history', 'review',
      'navod', 'jak na', 'vysvetlen\\w*', 'dokument\\w*', 'vedy', 'veda', 'histori\\w*', 'recenz\\w*']), ['thinking', 'skeptical', 'mindblown']],
    ['food', W(['recipes?', 'cooking', 'food', 'mukbang', 'eating', 'burgers?', 'pizza', 'recept\\w*', 'vareni', 'jidl\\w*']), ['happy', 'starstruck']],
    ['love', W(['love story', 'romance', 'romantic', 'kiss\\w*', 'wedding', 'proposal', 'laska', 'romantick\\w*', 'svatb\\w*']), ['embarrassed', 'happy']],
    ['music', W(['official (?:music )?video', 'music video', 'lyrics?', 'official audio', 'remix', 'live', 'concert', 'feat', 'ft', 'cover', 'playlist',
      'album', 'klip', 'koncert\\w*']), ['happy', 'relieved', 'smug']],
  ];
  const MILD = ['happy', 'thinking', 'relieved', 'skeptical', 'smug'];
  // (the Mac: a window's title tells what plays only in a video or music app, or in a browser on a site for them)
  const SITES = W(['youtube', 'netflix', 'twitch', 'vimeo', 'tiktok', 'crunchyroll', 'spotify', 'soundcloud', 'disney\\+', 'prime video',
    'hbo max', 'apple tv\\+?', 'voyo', 'oneplay', 'ivysilani', 'stream\\.cz']);
  const siteIn = (title) => SITES.test(fold(title));
  function forTitle(title) {
    const t = fold(title);
    if (!t.trim()) return null;
    for (const [mood, words, faces] of MOODS) if (words.test(t)) return { mood, faces };
    return null;
  }

  // ---- her faces while something plays ----
  const WATCH = { first: [4, 9], every: [25, 60], mild: [45, 100], back: [6, 15] };      // seconds
  function watch(kaze, { clock = () => performance.now() / 1000, random = Math.random, free = () => true } = {}) {
    const between = ([a, b]) => a + random() * (b - a);
    const S = { title: '', app: '', playing: false, mood: null, next: Infinity, last: null, shown: 0 };
    return {
      playing({ app = '', title = '', playing = true } = {}) {
        const t = String(title || '').slice(0, 300), now = clock();
        const on = !!playing && !!t.trim();
        if (t !== S.title) { S.title = t; S.mood = forTitle(t); S.next = on ? now + between(WATCH.first) : Infinity; }
        else if (on && !S.playing) S.next = now + between(WATCH.back);
        else if (!on) S.next = Infinity;
        S.app = String(app || ''); S.playing = on;
      },
      tick() {
        const now = clock();
        if (!S.playing || now < S.next) return;
        const up = typeof kaze.faceNow === 'function' ? kaze.faceNow() : null;
        if (!free() || (up && up.by === 'app')) { S.next = now + 2; return; }        // (not now: soon again)
        const name = pick(S.mood ? S.mood.faces : MILD, S.last, random);
        if (show(kaze, name)) { S.last = name; S.shown += 1; }
        S.next = now + between(S.mood ? WATCH.every : WATCH.mild);
      },
      state: () => ({ title: S.title, app: S.app, playing: S.playing, mood: S.mood && S.mood.mood, next: S.next, last: S.last, shown: S.shown }),
    };
  }

  function show(kaze, name) {
    if (!kaze || typeof kaze.face !== 'function' || !name) return false;
    if (kaze.ragdoll && kaze.ragdoll.busy) return false;            // (his hand or the air has her: her life shows her reaction after)
    try { return kaze.face(name) === true; } catch { return false; }
  }

  window.KazeFaces = { forReply: (reply, last, random) => judge(reply, last, random).face, judge, forTitle, siteIn, watch, show, fold };
})();
