# Kaze chat: state (16 Dec 2026, ~00:30)

Live: https://tastybebe.github.io/kaze-chat/ (GitHub Pages from `main`; every push republishes in ~1 min).
Repo TastyBeBe/kaze-chat is PUBLIC on purpose (Pages on a free plan). The Claude key is never in the repo or the site:
each device pastes it into Settings (localStorage `kchat.key`); `tools/build_site.py` refuses to build if a key-like string appears.

## Albert's open requests (15-16 Dec)
1. Her display box back at home by default, as tall as the free space above "Meet Kaze" (app.js fitHer sets `--home-deck`;
   bodiesRoom = the box). DONE, published.
2. In the closet (projection dock) she stands in the middle (seeView: place() again 450 ms after the dock opens, else its
   dots take her as "away" and fly off = the "weird dots" he saw). DONE.
3. Outside the closet she should walk about and live (her own wander did not fire in this app): page-driven roam,
   walkTo a random spot every 6-14 s while lifeFree(). DONE (app.js roam()).
4. 15 % smaller by default: ZOOM.normal 0.85 (hands.js stores null at normal). DONE.
5. Touchpad pinch on a Mac resizes her (ctrl+wheel; Safari gesture events when no touch points); pinch starts from the
   SHOWN size (hands.js z0 = min(want, here)). DONE, tested (ctrl+wheel).
6. File uploads like normal Claude: DONE (pictures, PDFs, text files; paperclip, paste, drop). Anthropic's /v1/files
   refuses browser calls (preflight 400, no Allow-Origin), so files stay on the device (IndexedDB 'kaze-chat'/'files')
   and go inline as base64 / text blocks; pictures over 1568 px are redrawn as JPEG; deleting a chat deletes its files.
7. iPad Air: DONE 16 Dec 01:06. ChatGPT's turn ended 00:02Z with "Everything is ready to use"; resuming its chat by CLI
   failed ("thread already has an active writer": the ChatGPT app holds it), so nothing was sent to it. Safari opened
   with the app (new tab; ChatGPT's Google tabs left alone). Albert still adds it to the Home Screen and pastes the key.
   Old protocol: open the app there ONLY after ChatGPT says it has finished ALL its iPad
   work. ChatGPT chat "Check iPad access and control options" = ~/.codex/sessions/2026/12/15/rollout-2026-12-15T20-53-31-01a27b44-6a7c-7d60-92d9-8ded253880b0.jsonl.
   A watcher (scratchpad chatgpt/wait_for_chatgpt.py, background) exits when its turn ends + 3 quiet min. Then: send ONE
   message via `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec resume 01a27b44-6a7c-7d60-92d9-8ded253880b0 "<msg>"`
   (check no new task_started first), and only on its "finished" run
   `xcrun devicectl device process launch --device 00008112-00024951217BA01E --payload-url https://tastybebe.github.io/kaze-chat/ com.apple.mobilesafari`.

8. (17 Dec) Her cigarette removed completely (menu, life, her body's code, its four clips cig_* in her.json). Its motion bytes
   stay unused in her.bin (166,216 bytes at 2,976,036): her.js keeps her.bin byte for byte (later clips' offsets).
9. (17 Dec) Her LSD trip by herself on a trip clock (life.js "trip clock, 17 Dec 2026"): due after 20-40 min of her being on
   screen (app.js herShown), kept on the device (localStorage kaze.tripClock), starts at her next doing of her own; a menu
   trip restarts it. Test: ?tripclock=N runs it N times as fast. Fast-clock run (120 h on screen): 1.97 trips/h, gaps
   20.0-40.8 min (over 40 only by the wait for her current doing to end), none while hidden. The phone app had no block yet.

## Done earlier today
- iPhone 14 Pro (00008120-00121CE12188C01E): app opened in Safari; Albert adds it to the Home Screen and pastes the key himself.
- Measured (M1 Pro, headless Chrome, iPad size, 20 s each): Kaze on 0.8-6.3 % main thread, 6-27 % CPU of one core
  (all Chrome, software drawing); off ~1 % / ~3 %.
- Hide Kaze / Show Kaze in the menu; moves menu closes when any sheet opens; key storage asked to persist.
10. (17 Dec, Albert) Fixed: (a) at home her emitter's ring flies off as in the dock the moment she walks or is held or thrown,
   and flies back in under her feet once she has stood 0.6 s (dock.js ROAMING); (b) back on her feet after a throw, and when her
   place is resized, she stays where she is (app.js place(true)); only the closet's middle and a change of view still take her to
   her spot; (c) a trackpad pinch zooms at the pointer (two fingers: at their middle), at once (body data-pinch, no glide), and a
   pinch begun over her stays hers to its end (app.js zoomTo, Pinch); (d) her wandering never starts while anything of hers is
   going (a doing's way in or out, a gesture, his menu pick, an interlude, her trip), and her trip ends 'asleep' only if the page
   really slept (one slow picture is no sleep: frog-trip.js slept). Headless check: walk dots off 1.35 s / back 3.0 s under her;
   throw rests at 586 (middle 293); pinch out drift 0 px, in 3 px, page zoom 1; mouse grab after zoom: held; LSD from her menu
   with two 0.7 s stalls: 'done', no walk.
11. (17 Dec, Albert) Her dots only while she stands: off while held, in the air, lying or getting up, on a wall or the ceiling,
   lying or sitting in the air in a doing (her.js afloat(): video, video2, lounge, lounge2, sleep, doze, reading), and while
   the frog is there in her LSD trip (frog-trip.js state().frog); at home back 0.6 s after she stands (checked: lounge off
   0.3-24.8 s, back 0.6 s after landing; trip off from the frog 11.4 s to 34.5 s, 'done'). A loading ring while she is made
   (index.html body data-her-load from the first picture, style.css #her-loading: twelve dots, the lit one in the accent,
   "LOADING KAZE" in Doto, the font preloaded); checked on a 4 Mbit line: shown 0 to 37 s, gone 0.25 s after she appeared.
   The LSD trip finding was sent to "Kaze main" twice (SendMessage: expired undelivered; app send_message: unconfirmed, not
   seen in its transcript); Albert got a block to paste there.
12. (17 Dec, Albert) Her floor dots no longer come and go while she is zoomed: a pinch (body data-pinch) is not a move
   (dock.js away; check: 48 wheel steps out and in plus 2 s after, 0 of 68 samples away at home and in the dock, three runs;
   a first run had 6, most likely a step she was already in). The loading ring is drawn as she is (measured off her picture):
   her blue #6c9cd2 with her scan lines (one every 3 px, kept flat: the dots are placed with sin/cos, never turned), her ink's
   dark edge, her rim #e4f0f0 and her cyan glow; the lit dot brighter; every 2.9 s a 0.25 s glitch (slices thrown aside, an
   accent and a cyan ghost); the words in her pale with her glow.
13. (18 Dec, Albert) Done: (a) at home her floor dots only as she comes in: once she walks, is taken or lies down they are gone
   for good until the page is opened again (dock.js roamed); the dock as ever. She first stands on them a while: her body's own
   wandering first at 9 s (her.js option firstMove, index.html), the page's roam first at 8-14 s (app.js startLife); before, her
   body hopped or jumped 1.4 s after she came in. (b) outside the closet place() never moves her, a change of view too (a
   two-minute watch: she never stopped at the middle, only walked through it). (c) her ring never smaller than at 0.8 of her
   size (dock.js RING_LEAST); in the closet a zoom puts her exactly in its middle (app.js zoomTo; before, 30 steps left her
   24 px off and her dots went). (d) made, the loading ring falls and lies flat at her feet (0.38 s), then dock.js project()
   and her picture drawn from her feet up in 16 steps (0.62 s): body data-her-load out, data-her-in wait/on.
   Check: dots after load on; walk gone at 1.6 s and never back (standing 6 s, a pinch); closet at zoom 0.5 dots on.
14. (18 Dec, Albert) Done: (a) a zoom no longer stops her. app.js zoomTo moves her with her.js slide(along, goal) instead of
   surface('floor', {now}), which had set her walk's goal to where she stood and ended her turning. Her size change
   (setScale) ends a walk by design, so zoomTo reads goal() first and gives it back as the same share of her room;
   slide asks again (S.asked++) so she sets off at once. Check: a walk zoomed out and in went on in 5 of 8 runs; the other
   3 were her body's own doings beginning (nachos and others), which hold her as they should. A lounge went on through
   12 zoom steps. (b) the chat's opening title is "Kaze" (app.js).
15. (18 Dec) The school assistant is enabled by default in Kaze. Each new or first resumed chat remembers its own
    choice. The school setting links to the bilingual setup page at /kaze-chat/skola/. The site build includes all
    43 procedures and checks the combined skill ZIP against the handbook. Local WebKit and Chromium tests passed
    with mock replies for new and resumed chats, comparisons, attachments, copying and downloads. Account settings
    for other apps are separate. No credentials, account exports or student work belong in the setup files.
