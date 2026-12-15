# Kaze chat

A plain Claude chatbot with Kaze in it. It is built for an iPad and also works on a computer. It uses the look of the
Kaze phone app (release 1.3.8): her body, her place on the home screen and in a chat, her projection dock (the closet)
and her moves menu (the animation player). The app has nothing specialised: no survival library, no voice, and no
sounds.

- **Answers come from Claude** through the owner's own Claude API key, entered in Settings. The key is kept only in
  that device's browser storage and is sent only to Anthropic. There is no server.
- **Models:** Opus 5.5 (the default), Sonnet 5.5, Haiku 5.5 and Fable 5.2, chosen under the chat. "Ask another
  model" under the last answer sends the same question to another model, so the answers can be compared side by side.
  Each answer shows its model, how long it took, and roughly what it cost.
- **Thinking:** adaptive thinking. Settings has Quick, Balanced and Deep effort. Claude's summarised thought process
  is folded under each answer.
- **Dictation:** the red mic uses the browser's own speech recognition, which is free. It works in Safari on iPad and
  Mac and in Chrome and Edge, and writes what it hears into the message box. Nothing is ever spoken aloud.
- **Chats** are kept on the device (localStorage) and can be deleted from the menu.
- **Files:** the paperclip (or paste, or drag onto the page) adds pictures, PDFs and text files to a question. They stay
  on the device (the browser's file store) and go to Claude inside the question; deleting a chat deletes its files.
- **Kaze** roams free, only over empty space: at home over the open area above "Meet Kaze"; in a chat over the
  empty strip under the last answer. She steps out while the chat is scrolled up or the screen is short (the
  keyboard is up), so no answer and nothing typed is ever under her. Her moves and her closet (dock) are the two
  icons in the top bar; four quick taps on her also open her moves. The menu's **Hide Kaze** takes her away
  completely (no space, no work for the processor); **Show Kaze** brings her back. Settings has the same switch.

## Run it on this Mac

```bash
python3 -m http.server 8000 --directory web
```

Then open http://localhost:8000. Dictation needs `localhost` or HTTPS.

## Online

The site is published at https://tastybebe.github.io/kaze-chat/ by `.github/workflows/pages.yml` on every push to
`main`. `tools/build_site.py` gives the files the site's folder and stops the publish if anything that looks like a
Claude API key is in them. **No key is ever in this repository or on the site:** each person types their own into the
app's Settings, and it stays in that device's browser. On an iPad, open the address in Safari, then use Share → Add to
Home Screen, and it opens full screen like an app.

## Files

- `web/index.html`: the page. `web/static/app.js`: the chat, Claude, dictation, settings, and her place in the page.
  `web/static/chat.css`: what the chat adds to the phone app's `style.css`.
- From the Kaze repository (`work/phone-138`) and unchanged: `style.css`, `dock.js`, `menu.js`, `life.js`,
  `faces.js`, `her-rest.js`, `not-yet.js`, `frog-trip.js` and `avatar/` (without its sound player and sound files).
  `hands.js` differs in one place: four taps open her moves.
- `web/static/vendor/anthropic.mjs`: Anthropic's official TypeScript SDK bundled for the browser. Rebuild it with
  `npm install && npm run build` in `tools/sdk`.
