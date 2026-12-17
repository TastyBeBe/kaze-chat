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
