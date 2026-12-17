'use strict';
/* life.js: her life on a screen of her own (round 3, 22 Nov 2026), for her floating page on the phone (float.html)
   and on the Mac (desk.html). Loaded before the page's own script.

   His words: "I didn't notice her just doing stuff like all the animations we've created. Like for example, the
   smoking." and "when you open YouTube, she should start watching".

   Her body (avatar/her.js) lives her life by itself: she idles, walks, glitches, goes up the walls. What it does not do
   by itself is the things she does (kaze.setActivity: smoking, music, her phone ...) and her teases (kaze.tease): her
   viewer has buttons for them. This gives her those on her own, in three layers, the first that has something wins:
     1. THE APP IN FRONT: something that goes with it (FRONT by name, then the phone's own category for the app): a
        video app and she watches a video on her tablet, a music app and she puts her headphones on ... for as long as
        that app is in front. (The phone tells it only with his "Usage access"; the Mac always knows its front app.)
     2. WHAT SHE HOLDS from her dock (his Item: a joint, a book ...): she does what goes with it, all the time, as she
        does in the app.
     3. HER OWN CHOOSING: every LIFE.every seconds something of her own: an activity for a while (LIFE.long), or a
        tease. Smoking comes most often.
   Nothing starts while his hand has her or she is not on the screen (the page's `free`); a thing of layer 1 or 2
   waits for that and then begins.

   THE BEHAVIOUR ROUND (26 Nov 2026). His words: "she shouldn't be like restricted to watching the app ... at the bottom of
   the screen, she can even be watching sideways ... like fifty percent or seventy percent of the time, when she's anywhere
   else on the screen, she should go to the bottom. But sometimes she should stay where she is"; "you throw her or touch her
   in any way, she stops watching immediately and never comes back unless I close and open YouTube once again ... after like
   twenty to thirty seconds, if I'm still in that app, she should go back to watching"; "I haven't really noticed her doing
   stuff randomly ... anywhere she is, she can just. Do the actions randomly, like most of the actions".
     - WHERE (item 1): off her floor (a wall, the ceiling), what goes with the app in front or what she holds is done on her
       floor LIFE.down of the times (her glitch takes her down, as before), otherwise where she is (kaze.setActivity's
       how.here); her own doings and teases always where she is.
     - BACK TO IT (item 2): her body is asked what it is doing (kaze.activity). Until now this file only knew what IT had
       asked: his hand taking her set her body's activity to nothing (her.js rag.grab), this file still thought she was
       watching, and asked nothing again until the app in front changed. Now a doing her body has dropped is dropped here
       too; while she is mad at him (her body's kaze.mad(): 20 to 30 s after a hold that took her in the middle of something,
       her.js MAD) nothing of this file begins (she sulks), and then what goes with the app in front, or what she holds,
       begins again by itself, if that app is still in front. A doing of her body's own (her high's munchies) is let be.
     - MORE OFTEN (item 3): her own first doing LIFE.first after the page begins, then LIFE.every after the last one ended.
     - MAD (items 5, 6): once in a while she is mad, one mad gesture of hers half way through it (LIFE.mad).

     const days = KazeLife(kaze, { free: () => true, clock: () => seconds, random: () => 0..1 })
     days.tick()               about 10 times a second (the page's look)
     days.held(name | null)    what she holds (an activity's name)
     days.front(app, category, title, host) the app in front: the phone's package and Android's ApplicationInfo.category (a
                               number, -1: none), or the Mac's bundle id and its LSApplicationCategoryType (a string); '': none.
                               What a browser shows (SITES): title, the title of its window (the Mac, with his Accessibility
                               switch; the phone's when its address bar cannot be read), host, the host its address bar shows
                               (the phone, with his "React to websites")
     days.state()              for checks: { activity, why, until, next, front, want, hold, here, dropped, mad }, and (kaze-app-8,
                               INTERLUDES) interlude (the one under way: an activity's name, 'munchies', a tease's, 'walk' or
                               'teleport'; null), interludeUntil, breakDue (when the next comes, her clock's seconds), followUp (the
                               follow-up drawn for it), interludes (every one: { at, ended, kind, name, chained }, the last thousands)
     days.choose(seconds)      for checks: her own next doing that many seconds from now
     days.seed(n), days.BREAK  for checks and films: her chance seeded from now on (the same film every time); the interludes' numbers
     days.repertoire()         (kaze-app-9, HER MENU) everything she can do just now, read from her body: [{ kind, name, ... }] (menu.js
                               shows them): 'activity' (kaze.activities), 'munchies', 'tease' (kaze.teases), 'gesture' (her made gestures
                               her body has), 'face' (kaze.faces: emoji, group), 'walk', 'teleport', 'surface' (wall, ceiling, floor),
                               'high', 'moment' (her high's: giggle, stare, doze, slip), 'mad', 'rage' (her gaming's rage clips)
     days.ask(kind, name)      his choice from her menu: she stops what she does at once and does it as if she had chosen it herself
                               (ASK below); true if she can; state().ask is it while it lasts, state().asks every one (for checks)
*/
(() => {
  // seconds; act: the share of her own doings that are activities (the rest are teases); weights: how often each
  // activity and tease comes (a name her body has that is not here: 1; 0: never by herself); down: the share of the
  // times that what goes with the app in front (or what she holds) is done on her floor when she is somewhere else;
  // mad: while she is mad at him, with the chance `tease`, one of `teases` `at` seconds after it began; hush: seconds nothing
  // begins after her body has dropped what this file asked (her body marks her mad a picture or two after she stands again).
  // (Until the behaviour round: first [10, 24], every [24, 70], act 0.62: he had not seen her do anything by herself.)
  const LIFE = {
    first: [4, 10], every: [12, 32], heldTease: [30, 80], act: 0.72, down: 0.6, hush: 1.5,
    long: { default: [14, 32], smoking: [20, 42], sleep: [28, 60], doze: [20, 40], dancing: [12, 24], stretch: [8, 14], nails: [10, 18], gum: [18, 36],
      frog: [75, 75] },      // (frog, kaze-player-138, 12 Dec 2026: her LSD trip from her menu; its page ends it when she is back from her frog, about 35 s in)
    weights: { smoking: 4, music: 2, phone: 2, nails: 1.4, stretch: 1.4, thinking: 1.4, reading: 1.2, gaming: 1.2, coding: 1, dancing: 1.2,
      video: 1, lounge: 1, lounge2: 0.5, video2: 0.5, sleep: 0.5, doze: 0.5, gum: 1.2, frog: 0 },      // (gum, kaze-behaviour-9, 1 Dec 2026: her bubble gum, as often as her reading or her gaming; long enough for her chewing and two or three bubbles. frog: her LSD trip never by these weights: from her menu, and by herself on her trip clock below, 17 Dec 2026)
    floor: ['frog'],      // (kaze-player-138: done only on her floor (her frog sits and hops there): off it, her glitch brings her down first)
    teases: { eyeroll: 1.4, shrug: 1.2, clap: 1, point: 1, beckon: 1, kiss: 1, wag: 1, shoulder: 1, tap: 1, lean: 1, shoulder2: 0.4, lean2: 0.4,
      finger: 0.8, finger2: 0.5 },
    mad: { tease: 0.6, at: [7, 13], teases: { finger: 1, finger2: 0.8, wag: 0.6, tap: 0.5 } },
  };
  // INTERLUDES (kaze-app-8, 1 Dec 2026). Albert: "she should be doing the tasks which match ... what you're doing ... but she shouldn't
  // have to do it like hundred percent of the time ... she can just randomly stop typing and walk around, or fire up a joint ... or
  // start listening to music ... And she should like finish the random stuff, and then she can go back to doing the app-specific
  // animations ... most of the time it should be between the three and five minute mark ... it shouldn't be more than ten minutes
  // ... make sure that she's not performing the same randomized task like multiple times in a row ... if she smokes, she should then
  // have like ninety percent or like sixty percent likeliness that the next randomized animation is eating the food ... for like
  // thirty seconds, and then she should be very likely to do the munchies". While an app (or a site) is in front, its doing is her
  // base; now and then an interlude of her own, from her whole repertoire, finished, and back to the app's doing (tick: breaks).
  //   gap      minutes back at the app before the next interlude: `wide` of the times anywhere between `least` and `most`, else a
  //            bell about `mode` (three of her chances added up: about 70 % of all gaps between 3 and 5 min, the median about 4);
  //            then `scale` times that; never under `least` or over `most`. The clock goes on across an app switch.
  //            (kaze-app-9, 2 Dec 2026: Albert, of the time-lapse with Claude in front: "her breaks feel great, but maybe make them
  //            like ten percent more frequent". So every gap is 1/1.12 as long (Kaze main: 10 % more interludes an hour, as he said;
  //            each interlude itself takes half a minute, so 1/1.1 gave 8.6 %), the median about 3.65 min instead of 4.1; his bounds,
  //            at least a minute and never more than ten, stay.)
  //   kinds    what an interlude is: one of her activities (LIFE.weights; her three foods together as her munchies, `eat`), a tease
  //            (LIFE.teases), a walk to somewhere on her floor, a teleport; never the app's own doing; never three times in a row
  //   walk, teleport, tease, eatFor   seconds each lasts before she goes back to the app's doing (an activity: LIFE.long)
  //   munch    seconds her high is given to begin its munchies (her body's own, her.js HIGH: her own eating faces) when they are
  //            asked of it; she is high after her joint, so her munchies after it are her high's
  //   follow   after an interlude, the next one that makes sense, `next` (its chance), `at` seconds after she is back at the app
  //            (`soon` of the times; else `later`): her joint and then her munchies (her high's own giggles come anyway); music and
  //            then dancing; sleep or a doze and then a stretch; eating and then lying back or a doze; dancing and then a stretch or
  //            lying back; her nails and then a kiss. Her high's own munchies since her joint: no second helping.
  const BREAK = {
    gap: { mode: 4, spread: 0.8, wide: 0.15, least: 1, most: 10, scale: 1 / 1.12 },
    kinds: { activity: 0.62, tease: 0.16, walk: 0.13, teleport: 0.09 }, eat: 1.6,
    walk: [6, 12], teleport: [3, 5], tease: [4, 6.5], eatFor: [20, 35], munch: 60,
    follow: {
      smoking: { next: { munchies: 0.75 }, soon: 0.7, at: [18, 40], later: [60, 300] },
      music: { next: { dancing: 0.4 }, at: [20, 90] },
      sleep: { next: { stretch: 0.5 }, at: [15, 60] },
      doze: { next: { stretch: 0.4 }, at: [15, 60] },
      munchies: { next: { lounge: 0.2, lounge2: 0.1, doze: 0.12 }, at: [30, 120] },
      dancing: { next: { stretch: 0.25, lounge: 0.15 }, at: [20, 90] },
      nails: { next: { kiss: 0.25 }, at: [10, 40] },
      high: { next: { munchies: 0.75 }, soon: 0.7, at: [18, 40], later: [60, 300] },      // (kaze-app-9: her high from her menu, as after her joint)
    },
  };
  // HER MENU (kaze-app-9, 2 Dec 2026). Albert: "When I quadruple click on her, it could be a shortcut which would allow me to open like
  // a menu which has all the possible animations or stuff she can do ... if I click, for example, the joint, the menu should close and
  // she should smoke like a full joint. And then she can also have the munchies ... It should essentially be exactly like if she chose
  // to do this animation randomly, and make sure that when I click on it, she just stops doing everything ... after she finishes with
  // everything, she should go back to her normal state. And like continue doing what she would normally do." menu.js (her pages) shows
  // what repertoire() lists, and his choice is ask(kind, name): she stops what she does at once (an interlude under way ends there,
  // without its follow-up; her body goes out of what it is doing its own way, CHAIN.cross), does the chosen thing for as long as it
  // lasts when she chooses it herself (an activity LIFE.long, her munchies BREAK.eatFor or her high's own, a tease, a walk and a
  // teleport BREAK's, a face its own hold), and then her life goes on as after one of her own: with an app in front, the follow-up that
  // makes sense (BREAK.follow: after her joint her munchies 75 % of the times, most often half a minute later), else the app's doing
  // after a gap; with none, her own next doing after LIFE.every (and after her joint her high, which brings its own munchies). An app
  // switch while she does it does not cut it (he chose it); his hand does (her body drops it, as it drops her own).
  //   gestures her made gestures besides her teases (her.js play(): "One gesture, once"), where her body has them
  //   stay     seconds a wall or the ceiling, her high coming on, or one of its moments is hers before her life goes on
  //   high     seconds she is high (her.js HIGH.length, as after her joint); moments: her high's (her.js HIGH_KINDS but its munchies)
  //   mad      seconds she is mad at him (her.js MAD.long); ways: her mad reactions (her.js MAD.ways), one of them at once
  //   rage     her gaming's rage clips (her.js ACTIVITIES.gaming.rage): gaming until after her rage, which comes after a lost round
  //            (kaze.rage), at most rageFor seconds
  const ASK = { gestures: ['greet_01', 'wave_goodbye_01', 'agree', 'laugh_01', 'complain_01'], surfaces: ['wall', 'ceiling', 'floor'], stay: [6, 12],
    high: [285, 315], moments: ['giggle', 'stare', 'doze', 'slip'], mad: [20, 30],
    ways: { fume: [null, 'furious'], cross: ['complain_01', 'angry'], finger: ['finger', null], finger2: ['finger2', null], wag: ['wag', null] },
    rage: ['game_throw', 'game_stomp', 'game_stomp_b'], rageFor: 75, after: [2, 4], face: { cut: 0.12, out: 0.3 } };      // (face: her.js FACE.cut and FACE.out)
  const FOODS = ['nachos', 'icecream', 'mango'];      // (her foods: her.js HIGH.munchies.names, ACTIVITIES nachos, icecream, mango)
  // (kaze-mask-fix-138, HAT OVER MUSIC: her doings with her headphones on (her.js ACTIVITIES props), and the hats that end them when he
  // puts one on her: her.js HATS_OVER_MUSIC. Once it has, what put that music on (the app in front, what she holds) does not again
  // until that is gone (another app, or none, in front; another thing held), or the hat and the beanie are off her, or he asks for music
  // from her menu; meanwhile she lives her own life, without music)
  const HEADPHONES = ['music', 'dancing'], HATS = ['hat', 'beanie'];
  // The app in front -> what she does: the phone's packages and the Mac's bundle ids (a name ending in '*': every
  // name that begins so). Then the app's category: Android's ApplicationInfo.category, and the Mac's
  // LSApplicationCategoryType.
  const FRONT = {
    video: ['com.google.android.youtube', 'com.google.android.apps.youtube.kids', 'com.netflix.mediaclient', 'com.disney.disneyplus',
      'com.amazon.avod.thirdpartyclient', 'com.hbo.hbonow', 'com.wbd.stream', 'tv.twitch.android.app', 'com.zhiliaoapp.musically',
      'com.ss.android.ugc.trill', 'org.videolan.vlc', 'com.mxtech.videoplayer.ad', 'com.google.android.videos', 'com.plexapp.android',
      'com.crunchyroll.crunchyroid', 'com.vimeo.android.videoapp', 'com.apple.atve.androidtv.appletv',
      'com.apple.TV', 'com.colliderli.iina', 'com.apple.QuickTimePlayerX', 'tv.plex.desktop', 'com.firecore.infuse', 'com.netflix.Netflix'],
    music: ['com.spotify.music', 'com.google.android.apps.youtube.music', 'com.apple.android.music', 'deezer.android.app', 'com.soundcloud.android',
      'com.aspiro.tidal', 'com.amazon.mp3', 'com.shazam.android', 'com.audible.application', 'au.com.shiftyjelly.pocketcasts',
      'com.google.android.apps.podcasts', 'com.apple.Music', 'com.spotify.client', 'com.apple.podcasts', 'com.tidal.desktop', 'com.deezer.deezer-desktop'],
    reading: ['com.amazon.kindle', 'com.google.android.apps.books', 'com.medium.reader', 'org.readera', 'com.wattpad', 'com.adobe.reader',
      'com.google.android.apps.magazines', 'flipboard.app', 'com.apple.iBooksX', 'com.apple.Preview', 'com.amazon.Lassen', 'com.adobe.Reader',
      'com.readdle.PDFExpert-Mac'],
    phone: ['com.instagram.android', 'com.instagram.barcelona', 'com.facebook.katana', 'com.facebook.orca', 'com.twitter.android', 'com.reddit.frontpage',
      'com.snapchat.android', 'org.telegram.messenger', 'com.whatsapp', 'com.discord', 'com.pinterest', 'com.linkedin.android',
      'com.google.android.apps.messaging', 'com.bereal.ft', 'com.apple.MobileSMS', 'net.whatsapp.WhatsApp', 'com.hnc.Discord',
      'ru.keepcoder.Telegram', 'com.tinyspeck.slackmacgap', 'com.facebook.archon'],
    coding: ['com.termux', 'com.github.android', 'com.apple.dt.Xcode', 'com.microsoft.VSCode', 'com.apple.Terminal', 'com.googlecode.iterm2',
      'com.todesktop.230313mzl4w4u92', 'dev.zed.Zed', 'com.sublimetext.4', 'com.jetbrains.*', 'com.unity3d.UnityEditor*', 'org.godotengine.godot',
      'net.kovidgoyal.kitty', 'com.github.wez.wezterm', 'dev.warp.Warp-Stable'],
    thinking: ['com.openai.chatgpt', 'com.anthropic.claude', 'com.google.android.apps.bard', 'com.google.android.calculator', 'com.microsoft.copilot',
      'ai.perplexity.app.android', 'com.anthropic.claudefordesktop', 'com.openai.chat', 'ai.perplexity.mac', 'com.apple.calculator'],
    gaming: ['com.valvesoftware.steam', 'com.blizzard.*', 'com.epicgames.*', 'com.supercell.*'],
  };
  const CATEGORY = { 0: 'gaming', 1: 'music', 2: 'video', 4: 'phone', 5: 'reading' };      // (Android: GAME, AUDIO, VIDEO, SOCIAL, NEWS)
  const macCategory = (c) => (/games/.test(c) ? 'gaming' : /music/.test(c) ? 'music' : /video|entertainment/.test(c) ? 'video'
    : /developer-tools/.test(c) ? 'coding' : /social-networking/.test(c) ? 'phone' : /books|reference|news|magazines/.test(c) ? 'reading' : null);
  // HIS MAC (28 Nov 2026; Albert: "depending on what I'm doing, she acts on it ... I'm not sure if we need like AI to recognize
  // that, or if you can set it up without AI"). No AI is needed: the Mac says which app is in front (NSWorkspace, no permission),
  // and this list says what she does with it. Looked at before FRONT. Her body has no drawing or typing of its own, so his
  // making apps (Blender, Aseprite, Photopea, Unity) are her coding (she works at her floating screen), and his mail and
  // calls are her phone. Then FRONT (the apps he may also have), then the app's own kind (LSApplicationCategoryType).
  // BROWSERS (kaze-app-8, 1 Dec 2026; Albert: "if I open, for example, YouTube in the browser, she should be watching. Or if I open
  // Facebook or Instagram, just make sure that the browser stuff also works"): a browser in front, she does what goes with the site
  // it shows (SITES); any other site, or none known, she reads her book. The Mac's browsers by bundle id, the phone's by package
  // (the same packages as the phone app's SiteHost.java, whose address bars it reads).
  const MAC_BROWSERS = ['com.apple.Safari', 'com.apple.SafariTechnologyPreview', 'com.google.Chrome', 'com.google.Chrome.beta', 'com.google.Chrome.dev',
    'com.google.Chrome.canary', 'org.chromium.Chromium', 'org.mozilla.firefox', 'org.mozilla.firefoxdeveloperedition', 'org.mozilla.nightly',
    'company.thebrowser.Browser', 'company.thebrowser.dia', 'com.microsoft.edgemac', 'com.microsoft.edgemac.Beta', 'com.microsoft.edgemac.Dev',
    'com.microsoft.edgemac.Canary', 'com.brave.Browser', 'com.brave.Browser.beta', 'com.brave.Browser.nightly', 'com.operasoftware.Opera',
    'com.operasoftware.OperaGX', 'com.vivaldi.Vivaldi', 'app.zen-browser.zen', 'com.kagi.kagimacOS'];
  const PHONE_BROWSERS = ['com.android.chrome', 'com.chrome.beta', 'com.chrome.dev', 'com.chrome.canary', 'org.mozilla.firefox', 'org.mozilla.firefox_beta',
    'org.mozilla.fenix', 'com.sec.android.app.sbrowser', 'com.sec.android.app.sbrowser.beta', 'com.microsoft.emmx', 'com.brave.browser', 'com.brave.browser_beta',
    'com.opera.browser', 'com.opera.browser.beta', 'com.duckduckgo.mobile.android', 'com.vivaldi.browser'];
  const BROWSERS = [...new Set([...MAC_BROWSERS, ...PHONE_BROWSERS])];
  const MAC = {
    coding: ['com.anthropic.claudefordesktop', 'com.openai.codex', 'com.openai.chat', 'com.apple.dt.Xcode', 'com.microsoft.VSCode', 'com.apple.Terminal',
      'com.github.GitHubClient', 'com.unity3d.unityhub', 'com.unity3d.UnityEditor*', 'org.blenderfoundation.blender', 'org.aseprite.Aseprite',
      'com.google.Chrome.app.jdklklfpinionkgpmghaghehojplfjio', 'com.figma.Desktop', 'com.adobe.Photoshop', 'com.seriflabs.affinityphoto2',
      'com.seriflabs.affinitydesigner2', 'org.inkscape.Inkscape', 'com.pixelmatorteam.pixelmator.x', 'org.hammerspoon.Hammerspoon', 'com.apple.ScriptEditor2'],
    reading: ['asc.onlyoffice.ONLYOFFICE', 'com.apple.iWork.Pages', 'com.apple.iWork.Numbers', 'com.apple.iWork.Keynote', 'com.microsoft.Word',
      'com.microsoft.Excel', 'com.microsoft.Powerpoint', 'com.apple.Dictionary', 'com.apple.news', 'developer.apple.wwdc-Release', 'com.apple.helpviewer'],
    phone: ['com.apple.mail', 'com.microsoft.Outlook', 'com.readdle.smartemail-Mac', 'org.whispersystems.signal-desktop', 'com.apple.FaceTime', 'us.zoom.xos',
      'com.microsoft.teams2', 'com.apple.PhotoBooth'],
    music: ['com.apple.garageband10', 'com.apple.logic10', 'com.ableton.live', 'com.image-line.flstudio'],
    video: ['com.apple.Photos'],
    thinking: ['com.apple.Notes', 'com.apple.TextEdit', 'com.apple.reminders', 'com.apple.iCal', 'com.apple.Stickies', 'com.apple.freeform', 'com.apple.grapher'],
  };
  // SITES (kaze-app-8, 1 Dec 2026): ONE list of the websites she knows, for both apps. A site's hosts are what the phone reads in its
  // browser's address bar ("m.youtube.com": a host counts with any part in front of it, after a dot); its names are what the Mac
  // reads in the title of the browser's window in front (a site puts its name in its pages' titles: "Never Gonna Give You Up -
  // YouTube"; a name counts only as a whole part of the title: titleParts). The first that fits wins (YouTube Music before
  // YouTube). The same doings as for the apps, no new ones: her tablet (video), her phone (phone: scrolling, laughing, a selfie;
  // and his messages, as for Mail and WhatsApp), her headphones (music), her floating keyboard and screen (coding). Any other site:
  // her book, as for a browser before (forApp).
  const SITES = [
    // her headphones (before her tablet: YouTube Music is not YouTube)
    { kind: 'music', hosts: ['music.youtube.com'], names: ['youtube music'] },
    { kind: 'music', hosts: ['spotify.com'], names: ['spotify', 'spotify web player'] },
    { kind: 'music', hosts: ['soundcloud.com'], names: ['soundcloud'] },
    { kind: 'music', hosts: ['music.apple.com'], names: ['apple music'] },
    { kind: 'music', hosts: ['bandcamp.com'], names: ['bandcamp'] },
    { kind: 'music', hosts: ['deezer.com'], names: ['deezer'] },
    { kind: 'music', hosts: ['tidal.com'], names: ['tidal'] },
    { kind: 'music', hosts: ['mixcloud.com'], names: ['mixcloud'] },
    // her tablet
    { kind: 'video', hosts: ['youtube.com', 'youtu.be', 'youtube-nocookie.com'], names: ['youtube'] },
    { kind: 'video', hosts: ['netflix.com'], names: ['netflix', 'netflix official site'] },
    { kind: 'video', hosts: ['twitch.tv'], names: ['twitch'] },
    { kind: 'video', hosts: ['disneyplus.com'], names: ['disney+', 'disney plus'] },
    { kind: 'video', hosts: ['primevideo.com'], names: ['prime video', 'amazon prime video'] },
    { kind: 'video', hosts: ['max.com', 'hbomax.com'], names: ['max', 'hbo max'] },
    { kind: 'video', hosts: ['vimeo.com'], names: ['vimeo'] },
    { kind: 'video', hosts: ['kick.com'], names: ['kick'] },
    { kind: 'video', hosts: ['crunchyroll.com'], names: ['crunchyroll'] },
    { kind: 'video', hosts: ['dailymotion.com'], names: ['dailymotion'] },
    { kind: 'video', hosts: ['nebula.tv'], names: ['nebula'] },
    // her phone: what people scroll
    { kind: 'phone', hosts: ['instagram.com'], names: ['instagram', 'instagram photos and videos'] },
    { kind: 'phone', hosts: ['facebook.com', 'fb.com', 'fb.watch'], names: ['facebook'] },
    { kind: 'phone', hosts: ['tiktok.com'], names: ['tiktok'] },
    { kind: 'phone', hosts: ['x.com', 'twitter.com'], names: ['x', 'twitter'] },
    { kind: 'phone', hosts: ['reddit.com', 'redd.it'], names: ['reddit'] },
    { kind: 'phone', hosts: ['pinterest.com', 'pinterest.co.uk', 'pinterest.de', 'pinterest.fr', 'pinterest.es', 'pinterest.it', 'pinterest.ca', 'pinterest.com.au'],
      names: ['pinterest'] },
    { kind: 'phone', hosts: ['snapchat.com'], names: ['snapchat'] },
    { kind: 'phone', hosts: ['linkedin.com'], names: ['linkedin'] },
    { kind: 'phone', hosts: ['threads.net', 'threads.com'], names: ['threads'] },
    // her phone: his messages
    { kind: 'phone', hosts: ['mail.google.com', 'gmail.com'], names: ['gmail'] },
    { kind: 'phone', hosts: ['outlook.live.com', 'outlook.office.com', 'outlook.office365.com', 'outlook.com'], names: ['outlook'] },
    { kind: 'phone', hosts: ['whatsapp.com'], names: ['whatsapp', 'whatsapp web'] },
    { kind: 'phone', hosts: ['messenger.com'], names: ['messenger'] },
    { kind: 'phone', hosts: ['discord.com', 'discordapp.com'], names: ['discord'] },
    { kind: 'phone', hosts: ['telegram.org'], names: ['telegram', 'telegram web'] },
    // she codes
    { kind: 'coding', hosts: ['github.com'], names: ['github'] },
    { kind: 'coding', hosts: ['stackoverflow.com'], names: ['stack overflow', 'stackoverflow'] },
    { kind: 'coding', hosts: ['chatgpt.com', 'chat.openai.com'], names: ['chatgpt'] },
    { kind: 'coding', hosts: ['claude.ai'], names: ['claude'] },
    { kind: 'coding', hosts: ['gitlab.com'], names: ['gitlab'] },
    { kind: 'coding', hosts: ['codepen.io'], names: ['codepen'] },
    { kind: 'coding', hosts: ['localhost', '127.0.0.1'], names: ['localhost'] },
  ];
  const NAMES = new Map(SITES.flatMap((s) => s.names.map((n) => [n, s])));
  // a part of a title that is ANOTHER site's name (a search for her site's name, an article about it, a document): the title is that
  // site's, none of hers ("youtube - Google Search", "Netflix - Wikipedia")
  const OTHER = new Set(['google', 'google search', 'hledat googlem', 'bing', 'search', 'duckduckgo', 'seznam', 'seznam.cz', 'yahoo search', 'ecosia',
    'startpage', 'brave search', 'kagi search', 'wikipedia', 'wikipedie', 'wikiwand', 'fandom', 'imdb', 'google docs', 'google sheets', 'google slides',
    'google drive', 'google maps', 'dokumenty google', 'tabulky google', 'prezentace google']);
  const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const named = (names, app) => names.some((n) => (n.endsWith('*') ? app.startsWith(n.slice(0, -1)) : app === n));
  const HOSTISH = /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/\S*)?$|^localhost(?::\d+)?(?:\/\S*)?$/;
  // a host as an address bar may show it (a scheme, a port, a path or a last dot about it) -> her doing for its site, or null
  function forSite(host) {
    const h = String(host || '').trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/[/?#].*$/, '').replace(/^.*@/, '')
      .replace(/:\d+$/, '').replace(/\.$/, '');
    if (!h || !/^[a-z0-9.-]+$/.test(h)) return null;
    for (const s of SITES) if (s.hosts.some((d) => h === d || h.endsWith(`.${d}`))) return s.kind;
    return null;
  }
  // a window's title in its parts, folded: invisible marks and counters ("(3) ") left out, cut where sites and browsers join their
  // words (" - ", " | ", " · ", " • ", " / ", ": "), Edge's " and 3 more pages" left out. A site puts its name last in its titles and
  // a browser its own words after that ("Audio playing", "Mozilla Firefox", "Private Browsing", a profile's name: no site's), so
  // forTitle reads the parts from the end; of each part also what follows its last " on " ("Night Drive by Kavinsky on Apple
  // Music") and what comes before its first ", " ("Threads, Say more").
  function titleParts(title) {
    const t = fold(title).replace(/[​-‏‪-‮⁠﻿]/g, '').replace(/\s+/g, ' ').trim();
    return t.split(/\s[-–—|·•/]\s|:\s/).map((p) => p.replace(/^\(\d+\+?\)\s*/, '').replace(/^[^\p{L}\p{N}#@+]+|[^\p{L}\p{N}+)]+$/gu, '')
      .replace(/\s+(?:and|a)\s+\d+\s+(?:more\s+(?:pages?|tabs?)|dalsi\s+strank[ay]|dalsich\s+stranek)$/, '').trim()).filter(Boolean);
  }
  const after = (part, word) => { const i = part.lastIndexOf(word); return i > 0 ? part.slice(i + word.length).trim() : ''; };
  const before = (part, word) => { const i = part.indexOf(word); return i > 0 ? part.slice(0, i).trim() : ''; };
  // a browser window's title -> her doing for the site it shows, or null (another site's, or none known)
  function forTitle(title) {
    const parts = titleParts(title);
    for (let i = parts.length - 1; i >= 0; i--) {
      for (const part of [parts[i], after(parts[i], ' on '), before(parts[i], ', ')]) {
        if (!part) continue;
        if (OTHER.has(part)) return null;
        if (NAMES.has(part)) return NAMES.get(part).kind;
        if (HOSTISH.test(part)) return forSite(part);       // (a site's address as its title: hers, or another's)
      }
      if (OTHER.has(after(parts[i], ' at '))) return null;  // ("netflix at DuckDuckGo")
    }
    return null;
  }
  function forApp(app, category, title, host) {
    if (!app) return null;
    if (BROWSERS.includes(app)) return (host ? forSite(host) : title ? forTitle(title) : null) || 'reading';
    for (const [what, names] of [...Object.entries(MAC), ...Object.entries(FRONT)]) if (named(names, app)) return what;
    if (typeof category === 'number' && Object.hasOwn(CATEGORY, category)) return CATEGORY[category];
    if (typeof category === 'string' && category) return macCategory(category);
    return null;
  }

  window.KazeLife = function KazeLife(kaze, { free = () => true, clock = () => performance.now() / 1000, random = Math.random, shown = null } = {}) {
    const has = (name) => Array.isArray(kaze.activities) && kaze.activities.includes(name);
    const between = ([a, b]) => a + random() * (b - a);
    const S = { activity: null, why: null, until: 0, next: clock() + between(LIFE.first), front: '', want: null, hold: null, last: null,
      here: false, dropped: null, wasMad: false, madTease: null, hush: -Infinity,
      // (kaze-app-8, INTERLUDES: the one under way, when the next is due, the follow-up drawn for it, the last two, all of them for
      // checks (the last few thousand), whether an app was in front at the last look, when the last ended, what her high had done when
      // her joint was put away)
      brk: null, brkDue: null, brkNext: null, brkLast: [], brkLog: [], brkFront: false, brkEnded: null, brkHigh: undefined,
      // (kaze-app-9, HER MENU: his choice under way, and every one of them for checks)
      ask: null, askLog: [],
      // (kaze-mask-fix-138, HAT OVER MUSIC: how many times his hat had ended her music at the last look, and what puts it on not again)
      musicSeen: (() => { try { return typeof kaze.musicEnds === 'function' ? kaze.musicEnds().n : 0; } catch { return 0; } })(), musicHold: null };
    // her body, asked: what it is doing (an older body that cannot say: what this file asked), whether she is mad at him, where
    const body = () => { try { const a = kaze.activity; return a === undefined ? S.activity : a; } catch { return S.activity; } };
    const mad = () => { try { const m = typeof kaze.mad === 'function' ? kaze.mad() : null; return !!(m && m.on); } catch { return false; } };
    const where = () => { try { return typeof kaze.surface === 'function' ? kaze.surface() : 'floor'; } catch { return 'floor'; } };
    // (kaze-gum, 2 Dec 2026: while a gum is in her mouth and its two minutes are not over (her.js gumBusy), nothing of her own that needs her
    // mouth, nor a second piece: Albert, "if she puts it in, she should be chewing it for at least like two minutes")
    const MOUTH = new Set(['smoking', 'nachos', 'icecream', 'mango', 'munchies', 'frog', 'sleep', 'doze', 'gum']);
    const chewing = () => { try { return typeof kaze.gumBusy === 'function' && kaze.gumBusy(); } catch { return false; } };
    function pick(weights, names, not) {
      const busy = chewing();
      const list = names.filter((n) => n !== not && !(busy && MOUTH.has(n))).map((n) => [n, Object.hasOwn(weights, n) ? weights[n] : 1]).filter(([, w]) => w > 0);
      let r = random() * list.reduce((s, [, w]) => s + w, 0);
      for (const [n, w] of list) { r -= w; if (r <= 0) return n; }
      return list.length ? list[list.length - 1][0] : null;
    }
    function set(name, why, until = Infinity, here = false) {
      if (S.activity !== name || body() !== name) { try { kaze.setActivity(name, { here }); } catch { /* her body keeps what it had */ } }
      S.activity = name; S.why = name ? why : null; S.until = until; S.here = !!(name && here);
    }
    // to begin one: off her floor, what goes with the app in front or what she holds is done on her floor LIFE.down of the times,
    // her own doings where she is (item 1)
    function start(name, why, until = Infinity) {
      const up = where() !== 'floor' && !LIFE.floor.includes(name);      // (LIFE.floor: on her floor whatever else is asked)
      set(name, why, until, up && (why === 'own' || why === 'break' || why === 'ask' || random() >= LIFE.down));      // (an interlude, his choice: where she is, as her own)
    }
    const tease = (name) => { try { return kaze.tease(name, { here: true }); } catch { return false; } };
    // ---- (trip clock, 17 Dec 2026) HER LSD TRIP BY HERSELF. Albert: "it should happen every let's say about half an hour"; "a bit
    // more rare than the other ones, but it shouldn't be like a unicorn where it only happens like after two hours". After she first
    // shows, and after each trip (her own or one from her menu: her body's activity 'frog'), the next is due after TRIP.every (20 to
    // 40 minutes) of her being on screen: only time while the page says she is shown (the option `shown`, else `free`) counts, never
    // a gap between two looks longer than TRIP.gap (the app in the background or asleep), never the trip itself. What is left is kept
    // on the device (TRIP.key, every TRIP.save seconds and at each trip), so short visits add up. Once due, her next doing of her
    // own (own(): never in the middle of something chosen from her menu, nor while her gum has her mouth) is her trip; LIFE.weights
    // frog stays 0 (only this clock decides) and LIFE.floor still has it done on her floor. A page check may run the clock N times as
    // fast with ?tripclock=N; nothing shipped does.
    const TRIP = { every: [20 * 60, 40 * 60], gap: 2, save: 15, key: 'kaze.tripClock' };
    const tripFast = (() => { try { const n = Number(new URLSearchParams(location.search).get('tripclock')); return n > 1 ? n : 1; } catch { return 1; } })();
    const tripKept = (left) => { try { if (left === undefined) { const v = JSON.parse(localStorage.getItem(TRIP.key)); return v && v.left > 0 ? v.left : null; } localStorage.setItem(TRIP.key, JSON.stringify({ left: Math.round(left) })); } catch { /* no storage: this visit only */ } return null; };
    const onScreen = typeof shown === 'function' ? shown : free;
    const T = { left: tripKept() ?? between(TRIP.every), last: null, unsaved: 0, was: false, trips: [] };
    function tripTick(now) {
      const gap = T.last === null ? 0 : now - T.last, tripping = body() === 'frog';
      T.last = now;
      if (tripping && !T.was) { T.left = between(TRIP.every); tripKept(T.left); T.trips.push({ at: now, own: S.activity === 'frog' && S.why === 'own' }); }
      T.was = tripping;
      if (tripping || !(gap > 0 && gap <= TRIP.gap) || !onScreen()) return;
      T.left -= gap * tripFast;
      if ((T.unsaved += gap) >= TRIP.save) { T.unsaved = 0; tripKept(T.left); }
    }
    const tripDue = () => T.left <= 0 && has('frog') && !chewing();
    // ---- (end of the trip clock)
    // her own next doing (an activity for a while, or a tease)
    function own(now) {
      if (S.hold) {                                  // (holding something: only a tease now and then)
        const teases = (kaze.teases || []);
        const t = pick(LIFE.teases, teases, null);
        if (t) tease(t);
        S.next = now + between(LIFE.heldTease);
        return;
      }
      if (tripDue()) { S.last = 'frog'; start('frog', 'own', now + between(LIFE.long.frog)); S.next = now + between(LIFE.every); return; }      // (trip clock, 17 Dec 2026)
      if (random() < LIFE.act) {
        const a = pick(LIFE.weights, (kaze.activities || []).filter((n) => !(S.musicHold && HEADPHONES.includes(n))), S.last);      // (HAT OVER MUSIC)
        if (a) { S.last = a; start(a, 'own', now + between(LIFE.long[a] || LIFE.long.default)); }
      } else {
        const t = pick(LIFE.teases, kaze.teases || [], null);
        if (t) tease(t);
      }
      S.next = now + between(LIFE.every);
    }
    // ---- INTERLUDES (kaze-app-8; BREAK above): with an app or a site in front, its doing is her base; now and then one of her own ----
    const foods = () => FOODS.filter(has);
    const highInfo = () => { try { return typeof kaze.high === 'function' ? kaze.high() : null; } catch { return null; } };
    const highNow = () => { const h = highInfo(); return !!(h && h.now); };
    const highLast = () => { const h = highInfo(); return h && h.last ? JSON.stringify(h.last) : ''; };
    const askHigh = (kind) => { try { return typeof kaze.highNext === 'function' ? kaze.highNext(kind) : null; } catch { return null; } };
    const room = () => { try { const w = typeof kaze.where === 'function' ? kaze.where() : null; return w && w.room && Array.isArray(w.room.x) ? w.room.x[1] : 0; } catch { return 0; } };
    // (kaze-app-12, 2 Dec 2026: a walk of hers is a walk. A place anywhere on her floor was sometimes within half her stride of where
    // she stood (98 px of 556 on his phone: 0.245 of her units, half a stride 0.32), and her body rightly stands then: "she is
    // there", and the walk interlude passed with her still. Now toward the side of her floor with more room, 60 to 100 % of it:
    // at least 30 % of her floor away, 167 px of 556 on his phone, half a stride and more.)
    const walkSomewhere = () => {
      try {
        const r = room(), w = typeof kaze.where === 'function' ? kaze.where() : null, at = w && Number.isFinite(w.x) ? Math.max(0, Math.min(r, w.x)) : r / 2;
        if (r > 0 && typeof kaze.walkTo === 'function') kaze.walkTo(at < r / 2 ? at + (0.6 + 0.4 * random()) * (r - at) : at - (0.6 + 0.4 * random()) * at);
      } catch { /* she stands */ }
    };
    const jumpSomewhere = () => { try { if (room() > 0 && typeof kaze.teleport === 'function') kaze.teleport(random() * room(), false); } catch { /* she stands */ } };
    const kindOf = (name) => (name === 'walk' || name === 'teleport' || name === 'munchies' ? name : (kaze.teases || []).includes(name) ? 'tease' : 'activity');
    const thirdOf = () => (S.brkLast.length === 2 && S.brkLast[0] === S.brkLast[1] ? S.brkLast[1] : null);      // (twice in a row: not a third time)
    // the time back at the app before the next interlude (seconds): BREAK.gap
    function gapOf() {
      const G = BREAK.gap;
      const m = random() < G.wide ? G.least + random() * (G.most - G.least) : G.mode + G.spread * 2 * (random() + random() + random() - 1.5);
      return 60 * Math.min(G.most, Math.max(G.least, m * (G.scale || 1)));
    }
    // the next interlude by chance: what it is (BREAK.kinds), then which (her activities by LIFE.weights, her foods together as her munchies,
    // her teases by LIFE.teases); never the app's own doing (nor its other way: video2 with video), never a third time in a row
    function pickBreak(app) {
      const third = thirdOf();
      const kinds = Object.entries(BREAK.kinds).filter(([k]) => k !== third);
      let r = random() * kinds.reduce((s, [, w]) => s + w, 0), kind = kinds.length ? kinds[kinds.length - 1][0] : 'activity';
      for (const [k, w] of kinds) { r -= w; if (r <= 0) { kind = k; break; } }
      if (kind === 'walk' || kind === 'teleport') return kind;
      if (kind === 'tease') { const t = pick(LIFE.teases, kaze.teases || [], third); if (t) return t; }
      const eat = foods().length > 0 && third !== 'munchies';
      const names = (kaze.activities || []).filter((n) => n !== app && n !== `${app}2` && !FOODS.includes(n));
      return pick(eat ? { ...LIFE.weights, munchies: BREAK.eat } : LIFE.weights, eat ? [...names, 'munchies'] : names, third);
    }
    // after an interlude: the follow-up that makes sense (BREAK.follow), and when; null: none (the next one by chance, after a gap)
    function followOf(name, now) {
      const F = BREAK.follow[FOODS.includes(name) ? 'munchies' : name];
      if (!F) return null;
      let r = random();
      for (const [next, p] of Object.entries(F.next)) {
        if (r < p) {
          const can = next === 'munchies' ? foods().length > 0 : kindOf(next) === 'tease' || has(next);
          return can ? { name: next, at: now + between(F.later && random() >= F.soon ? F.later : F.at) } : null;
        }
        r -= p;
      }
      return null;
    }
    function beginBreak(now, app) {
      const follow = S.brkNext;
      S.brkNext = null;
      // (a follow-up that cannot be now: a third time in a row, the app's own doing, or her munchies when her high has made her eat by
      // herself since her joint, no second helping: then the next by chance, after a gap from the end of the last)
      if (follow && (follow === thirdOf() || follow === app || (follow === 'munchies' && S.brkHigh !== undefined && highLast() !== S.brkHigh && /munchies/.test(highLast())))) {
        S.brkDue = Math.max(now, (S.brkEnded ?? now) + gapOf());
        return;
      }
      const name = follow || pickBreak(app);
      if (!name) { S.brkDue = now + gapOf(); return; }
      const kind = kindOf(name);
      const B = { kind, name, app, at: now, until: now, act: null, ate: null, asked: false, rec: { at: now, kind, name, chained: !!follow, ended: undefined } };
      if (kind === 'activity') { B.act = name; B.until = now + between(LIFE.long[name] || LIFE.long.default); start(name, 'break', B.until); }
      else if (kind === 'munchies' && highNow()) { set(null, null); askHigh('munchies'); B.asked = true; B.until = now + BREAK.munch; }      // (her high's munchies, her own eating faces)
      else if (kind === 'munchies') { const list = foods(); B.act = list[Math.floor(random() * list.length)]; B.until = now + between(BREAK.eatFor); start(B.act, 'break', B.until); }
      else {
        set(null, null);
        if (kind === 'walk') { walkSomewhere(); B.until = now + between(BREAK.walk); }
        else if (kind === 'teleport') { jumpSomewhere(); B.until = now + between(BREAK.teleport); }
        else { tease(name); B.until = now + between(BREAK.tease); }
      }
      S.brk = B;
      S.brkLast = [...S.brkLast, name].slice(-2);
      S.brkLog.push(B.rec);
      if (S.brkLog.length > 6000) S.brkLog.splice(0, 1000);
    }
    // an interlude over: its follow-up (same: the same app still in front) or, after an app switch, none; the next gap from now
    function endBreak(now, same) {
      const B = S.brk;
      S.brk = null;
      if (!B) return;
      B.rec.ended = now;
      S.brkEnded = now;
      if (B.name === 'smoking') S.brkHigh = highLast();       // (what her high had done as her joint was put away)
      const f = same ? followOf(B.name, now) : null;
      S.brkNext = f ? f.name : null;
      S.brkDue = f ? f.at : now + gapOf();
    }
    // a look while an app is in front: the interlude under way goes on until its time is up (or her body has let it go, or her high's
    // munchies are eaten), then back to the app's doing; an app switch ends it at once; with no interlude, the app's doing, and when
    // the next one is due, it begins. The clock begins when an app comes to the front after none, and goes on across app switches.
    function breaks(now, app, real) {
      if (!S.brkFront || S.brkDue === null) { S.brkFront = true; S.brkDue = now + gapOf(); S.brkNext = null; }
      const B = S.brk;
      if (B) {
        if (B.asked && !B.ate && real && FOODS.includes(real)) B.ate = real;
        const over = B.asked ? (B.ate ? real !== B.ate : now >= B.until)
          : B.act ? now >= B.until || S.why !== 'break' || S.activity !== B.act
          : now >= B.until;
        if (B.app === app && !over) return;
        endBreak(now, B.app === app);
        start(app, 'front');
        return;
      }
      if (S.activity !== app || S.why !== 'front') {
        if (real && real !== S.activity) return;              // (a doing of her body's own goes on: then this begins)
        start(app, 'front');
        return;
      }
      if (now >= S.brkDue) beginBreak(now, app);
    }
    // ---- HER MENU (kaze-app-9; ASK above): everything she can do, and his choice of one ----
    const call = (fn, ...a) => { try { return typeof kaze[fn] === 'function' ? kaze[fn](...a) : undefined; } catch { return undefined; } };
    const clipsOf = () => { try { return Array.isArray(kaze.clips) ? kaze.clips : []; } catch { return []; } };
    function repertoire() {
      const acts = Array.isArray(kaze.activities) ? kaze.activities : [], teases = Array.isArray(kaze.teases) ? kaze.teases : [], clips = clipsOf();
      let faces = [];
      try { faces = Array.isArray(kaze.faces) ? kaze.faces : []; } catch { faces = []; }
      const fn = (name) => typeof kaze[name] === 'function';
      const items = acts.map((name) => ({ kind: 'activity', name, food: FOODS.includes(name) }));
      if (foods().length) items.push({ kind: 'munchies', name: 'munchies', food: true });
      for (const name of teases) items.push({ kind: 'tease', name });
      if (fn('play')) for (const name of ASK.gestures) if (clips.includes(name)) items.push({ kind: 'gesture', name });
      for (const f of faces) if (f && f.name) items.push({ kind: 'face', name: f.name, emoji: f.emoji || '', group: f.group || '', hold: f.hold || 0 });
      if (fn('walkTo')) items.push({ kind: 'walk', name: 'walk' });
      if (fn('teleport')) items.push({ kind: 'teleport', name: 'teleport' });
      if (fn('surface')) for (const name of ASK.surfaces) items.push({ kind: 'surface', name });
      if (fn('setHigh')) { items.push({ kind: 'high', name: 'high' }); if (fn('highNext')) for (const name of ASK.moments) items.push({ kind: 'moment', name }); }
      if (fn('mad')) items.push({ kind: 'mad', name: 'mad' });
      if (fn('rage') && acts.includes('gaming')) for (const name of ASK.rage) if (clips.includes(name)) items.push({ kind: 'rage', name });
      return items;
    }
    // where a wall is nearer (her place along her floor against its middle) and whether that place is hers already
    const nearWall = () => { try { const w = kaze.where(); return w && w.room && w.x < w.room.x[1] / 2 ? 'left' : 'right'; } catch { return 'left'; } };
    function ask(kind, name) {
      if (kind === null) { if (S.ask) askEnd(clock(), true); return true; }      // (for checks: his choice under way ends now, nothing after it)
      const item = repertoire().find((it) => it.kind === kind && it.name === name);
      if (!item || !free()) return false;
      const now = clock();
      if (S.ask) askEnd(now, true);                 // (one he chose before, still under way: over now, nothing after it)
      if (S.brk) endBreak(now, false);              // (an interlude under way ends here, without its follow-up)
      S.hush = -Infinity;
      const A = { kind, name, at: now, until: now, act: null, ate: null, asked: false, rage: null, raged: null, rec: { at: now, kind, name, ended: undefined, app: S.want || '' } };
      if (kind === 'activity' && HEADPHONES.includes(name)) S.musicHold = null;      // (HAT OVER MUSIC: music he asks for is his new choice)
      const stay = () => now + between(ASK.stay);
      if (kind === 'activity') { A.act = name; A.until = now + between(LIFE.long[name] || LIFE.long.default); start(name, 'ask', A.until); }
      else if (kind === 'munchies' && highNow()) { set(null, null); askHigh('munchies'); A.asked = true; A.until = now + BREAK.munch; }      // (her high's munchies, her own eating faces)
      else if (kind === 'munchies') { const list = foods(); A.act = list[Math.floor(random() * list.length)]; A.until = now + between(BREAK.eatFor); start(A.act, 'ask', A.until); }
      else if (kind === 'rage') { A.act = 'gaming'; A.rage = name; A.until = now + ASK.rageFor; start('gaming', 'ask', A.until); call('rage', name); }
      else {
        set(null, null);                            // (she stops what she does: her body goes out of it its own way)
        if (kind === 'tease') { tease(name); A.until = now + between(BREAK.tease); }
        else if (kind === 'gesture') { call('play', name); A.until = now + between(BREAK.tease); }
        else if (kind === 'face') { call('face', name); A.until = now + ASK.face.cut + (item.hold || 3) + ASK.face.out; }
        else if (kind === 'walk') { walkSomewhere(); A.until = now + between(BREAK.walk); }
        else if (kind === 'teleport') { jumpSomewhere(); A.until = now + between(BREAK.teleport); }
        else if (kind === 'surface') { call('surface', name === 'wall' ? nearWall() : name); A.until = stay(); }
        else if (kind === 'high') { call('setHigh', between(ASK.high)); A.until = stay(); }
        else if (kind === 'moment') {                // (her high's doze and slip come only up on a wall or the ceiling, her.js highCan: up she goes first)
          if (!highNow()) call('setHigh', between(ASK.high));
          if ((name === 'doze' || name === 'slip') && where() === 'floor') call('surface', nearWall());
          askHigh(name); A.until = stay() + (name === 'doze' || name === 'slip' ? 4 : 0);
        }
        else if (kind === 'mad') {
          const long = between(ASK.mad), ways = Object.keys(ASK.ways), [gesture, face] = ASK.ways[ways[Math.floor(random() * ways.length)]];
          call('mad', long);
          if (gesture && (kaze.teases || []).includes(gesture)) tease(gesture); else if (gesture) call('play', gesture);
          if (face) call('face', face);
          A.until = now + long;
        }
      }
      S.ask = A;
      S.brkLast = [...S.brkLast, name].slice(-2);    // (his choice counts for "never three times in a row" as one of hers)
      S.askLog.push(A.rec);
      if (S.askLog.length > 600) S.askLog.splice(0, 100);
      return true;
    }
    // a look while his choice is under way: true while it lasts (nothing else of her life begins), false once it is over
    function askStep(now, real) {
      const A = S.ask;
      if (A.asked && !A.ate && real && FOODS.includes(real)) A.ate = real;
      if (A.rage) {
        const d = call('doing'), clip = d && d.clip;
        if (!A.raged && clip === A.rage) A.raged = now;
        else if (A.raged && clip !== A.rage && A.until > now + ASK.after[1]) A.until = now + between(ASK.after);      // (her rage over: a moment more of her game)
      }
      const over = A.asked ? (A.ate ? real !== A.ate : now >= A.until)
        : A.act ? now >= A.until || S.why !== 'ask' || S.activity !== A.act
        : now >= A.until;
      if (!over) return true;
      askEnd(now, false);
      return false;
    }
    // his choice over: her life goes on as after one of her own (cut: another choice of his comes at once: nothing after this one)
    function askEnd(now, cut) {
      const A = S.ask;
      S.ask = null;
      if (!A) return;
      A.rec.ended = now;
      if (S.why === 'ask') set(null, null);
      if (cut) return;
      const app = S.want && has(S.want) ? S.want : null;
      if (app) {                                    // (an app in front: as after an interlude, its follow-up or the next gap)
        S.brkFront = true; S.brkEnded = now;
        if (A.name === 'smoking' || A.kind === 'high') S.brkHigh = highLast();
        const key = A.kind === 'munchies' ? 'munchies' : A.kind === 'activity' ? A.act : A.kind === 'high' ? 'high' : null;
        const f = key ? followOf(key, now) : null;
        S.brkNext = f ? f.name : null;
        S.brkDue = f ? f.at : now + gapOf();
      } else S.next = now + between(LIFE.every);    // (none: her own next doing, as after one of hers)
    }
    // (kaze-mask-fix-138, HAT OVER MUSIC: her body has ended her music for his hat (kaze.musicEnds): what put it on, the app in front or what
    // she holds, is held off it until that is gone, or the hat and the beanie are off her)
    function musicHold() {
      const ended = call('musicEnds');
      if (ended && Number.isFinite(ended.n) && ended.n !== S.musicSeen) {
        S.musicSeen = ended.n;
        const why = S.want && HEADPHONES.includes(S.want) ? 'front' : S.hold && HEADPHONES.includes(S.hold) ? 'held' : null;
        S.musicHold = why ? { why, front: S.front, want: S.want, hold: S.hold, at: clock() } : null;
        if (why) S.next = Math.max(S.next, clock() + between(LIFE.first));      // (her own next doing, in a while: as when an app goes)
      }
      const H = S.musicHold;
      if (!H) return;
      let hat = true;
      try { const on = kaze.wearing(); hat = !Array.isArray(on) || on.some((name) => HATS.includes(name)); } catch { hat = true; }
      if (!hat || (H.why === 'front' && (S.front !== H.front || S.want !== H.want)) || (H.why === 'held' && S.hold !== H.hold)) S.musicHold = null;
    }
    function tick() {
      const now = clock();
      tripTick(now);      // (trip clock, 17 Dec 2026)
      if (!free()) { S.taken = true; return; }      // (his hand has her, or she is not on the screen)
      const real = body();
      // (item 2: her body has dropped what this file asked (his hand took her: her.js rag.grab), or does something else now)
      if (S.activity && real !== S.activity) {
        S.dropped = { what: S.activity, why: S.why, at: now };
        if (S.why === 'own') S.next = Math.max(S.next, now + between(LIFE.every));
        S.activity = null; S.why = null; S.until = 0; S.here = false;
        if (S.taken) S.hush = now + LIFE.hush;          // (his hand had her: her body says she is mad a picture or two after she stands again: wait for it)
      }
      S.taken = false;
      musicHold();
      if (now < S.hush) return;
      // (while she is mad at him nothing of this file begins: she sulks; once in a while one mad gesture half way through it)
      const angry = mad();
      if (angry && !S.wasMad) S.madTease = random() < LIFE.mad.tease ? now + between(LIFE.mad.at) : null;
      S.wasMad = angry;
      if (angry) {
        if (S.madTease !== null && now >= S.madTease && !real) {
          S.madTease = null;
          const t = pick(LIFE.mad.teases, kaze.teases || [], null);
          if (t) tease(t);
        }
        S.next = Math.max(S.next, now + between(LIFE.first));
        return;
      }
      // (kaze-app-9) his choice from her menu, while it lasts; then her life goes on (askEnd has said how)
      if (S.ask && askStep(now, real)) return;
      // 1. the app in front (with her interludes: breaks); 2. what she holds (not music his hat has ended: HAT OVER MUSIC)
      let want = S.want && has(S.want) ? [S.want, 'front'] : S.hold && has(S.hold) ? [S.hold, 'held'] : null;
      if (want && S.musicHold && S.musicHold.why === want[1] && HEADPHONES.includes(want[0])) want = null;
      if (want && want[1] === 'front') { breaks(now, want[0], real); return; }
      if (S.brk) { endBreak(now, false); set(null, null); S.next = Math.max(S.next, now + between(LIFE.first)); }      // (the app gone in the middle of an interlude: it ends)
      S.brkFront = false;
      if (want) {
        if (S.activity === want[0] && S.why === want[1]) { if (want[1] === 'held' && now >= S.next) own(now); return; }
        if (real && real !== S.activity) return;        // (a doing of her body's own goes on: then this begins)
        start(want[0], want[1]);
        return;
      }
      if (S.why === 'front' || S.why === 'held') { set(null, null); S.next = Math.max(S.next, now + between(LIFE.first)); return; }
      // 3. her own: an activity of hers ends; then, in time, the next
      if (S.why === 'own' && now >= S.until) { set(null, null); S.next = now + between(LIFE.every); return; }
      if (!S.activity && !real && now >= S.next) own(now);
    }
    return {
      tick,
      held(name) { S.hold = name && has(name) ? name : null; },
      front(app, category, title, host) { S.front = app || ''; S.want = forApp(S.front, category, title, host); },
      state: () => ({ activity: S.activity, why: S.why, until: S.until, next: S.next, front: S.front, want: S.want, hold: S.hold, here: S.here,
        dropped: S.dropped, mad: mad(), body: body(),
        // (kaze-app-8: the interlude under way, when the next is due, the follow-up drawn for it, every interlude (the last few thousand))
        interlude: S.brk ? S.brk.name : null, interludeUntil: S.brk ? S.brk.until : null, breakDue: S.brkDue, followUp: S.brkNext, interludes: S.brkLog,
        // (kaze-app-9: his choice from her menu while it lasts, and every one)
        ask: S.ask ? { kind: S.ask.kind, name: S.ask.name, at: S.ask.at, until: S.ask.until, act: S.ask.act, raged: S.ask.raged } : null, asks: S.askLog,
        musicHold: S.musicHold ? { ...S.musicHold } : null,      // (kaze-mask-fix-138: HAT OVER MUSIC)
        trip: { left: T.left, fast: tripFast, trips: T.trips.slice(-50) } }),      // (trip clock, 17 Dec 2026: on-screen seconds to her next trip, and the last trips)
      choose(seconds = 0) { S.next = clock() + seconds; },
      // (kaze-app-9, HER MENU) everything she can do, and his choice of one (ASK)
      repertoire,
      ask,
      // (kaze-app-8, for checks and films: her chance from now on a seeded one, the same every time; and BREAK, which a page check may
      // make quicker. Nothing calls these in her own pages.)
      seed(n) { let x = n | 0; random = () => { x = (x + 0x6D2B79F5) | 0; let y = Math.imul(x ^ (x >>> 15), 1 | x); y = (y + Math.imul(y ^ (y >>> 7), 61 | y)) ^ y; return ((y ^ (y >>> 14)) >>> 0) / 4294967296; }; },
      forApp,
      LIFE,
      BREAK,
      ASK,
    };
  };
  window.KazeLife.forApp = forApp;      // (UPDATE 12: what kind an app is, for her faces for what plays, also with her own life off)
  // (kaze-app-8: the websites she knows, for her pages and their checks: tools/overlay/sites_check.mjs)
  Object.assign(window.KazeLife, { forSite, forTitle, SITES, BROWSERS, MAC_BROWSERS, PHONE_BROWSERS, BREAK, ASK });
})();
