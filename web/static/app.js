'use strict';
/* Kaze chat: a plain Claude chatbot in the Kaze phone app's look (its app.js, release 1.3.8, cut down).
   - Answers come from Claude (Anthropic's official SDK, vendor/anthropic.mjs) through the owner's own API key, kept on
     this device only (Settings). The models can be switched at any time, and the last question can be asked of another
     model to compare the answers.
   - Chats are kept on this device (localStorage), never anywhere else.
   - Dictation is the browser's own speech recognition (free): it writes into the message box. Nothing here speaks and
     her body never makes a sound.
   - Her place, her hands (hands.js), her dock (dock.js, her closet) and her moves (menu.js) are the phone app's. */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const chatEl = $('#chat'), input = $('#input'), sendBtn = $('#send-btn'), micBtn = $('#mic-btn');
const pageEl = document.documentElement, bodyEl = document.body;
const deckEl = $('#deck'), herEl = $('.her', deckEl), stageEl = $('#kaze-stage');
const plateEl = $('#plate');
const S = { chatId: null, model: 'claude-opus-5-5', busy: false, stream: null, stopping: false, turn: null, phase: '' };

/* What is chosen on this device, kept in the page's own storage. */
const Kept = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { toast('This device has no room left to keep that.'); } },
};
const bodyOn = () => Kept.get('kaze.her') !== 'off';
const schoolOn = () => Kept.get('kchat.school') !== 'off';
const school = window.KazeSchool;
const overlayOn = () => false;      // (the phone app's Kaze over the home screen: not in this app)
bodyEl.dataset.body = bodyOn() ? 'on' : 'off';
bodyEl.dataset.her = 'in';

const icon = (name) => `<svg><use href="#i-${name}"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function el(tag, cls, html) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html != null) node.innerHTML = html;
  return node;
}
function toast(text) {
  $('.toast')?.remove();
  const node = el('div', 'toast');
  node.textContent = text;
  document.body.append(node);
  setTimeout(() => node.remove(), 3500);
}

/* ---------- Claude ---------- */
/* The models to pick from (Claude API model ids; prices in dollars per million tokens: input, output, cache read,
   cache write, for the cost shown under each answer). fallbacks: the server-side refusal fallback is sent (the API
   answers on another model when this one declines); binding: the model checks replayed thinking blocks, and is asked
   to drop a block that no longer fits instead of failing (a model switch, an answer compared). */
const MODELS = [
  { id: 'claude-opus-5-5', name: 'Opus 5.5', key: 'Opus', price: [4, 20, 0.20, 5], fallbacks: true, binding: true },
  { id: 'claude-sonnet-5-5', name: 'Sonnet 5.5', key: 'Sonnet', price: [2, 10, 0.10, 2.5], fallbacks: true, binding: true },
  { id: 'claude-haiku-5-5', name: 'Haiku 5.5', key: 'Haiku', price: [0.10, 0.50, 0.01, 0.125], fallbacks: false, binding: false },
  { id: 'claude-fable-5-2', name: 'Fable 5.2', key: 'Fable', price: [8, 40, 0.20, 10], fallbacks: true, binding: true },
];
const modelOf = (id) => MODELS.find((m) => m.id === id) || { id, name: String(id || 'Claude').replace(/^claude-/, ''), key: 'Claude', price: null };
const EFFORTS = ['low', 'medium', 'high'];
const effortNow = () => (EFFORTS.includes(Kept.get('kchat.effort')) ? Kept.get('kchat.effort') : 'medium');
const keyNow = () => (Kept.get('kchat.key') || '').trim();
{ const m = Kept.get('kchat.model'); if (MODELS.some((x) => x.id === m)) S.model = m; }

const Claude = { lib: null, client: null, key: '' };
async function claude() {
  const key = keyNow();
  if (!key) throw Object.assign(new Error('no key'), { noKey: true });
  if (!Claude.lib) Claude.lib = (await import('/static/vendor/anthropic.mjs')).Anthropic;
  if (!Claude.client || Claude.key !== key) {
    // (the key is this device's owner's own, typed into this page and kept on this device: the page talks to Anthropic itself)
    Claude.client = new Claude.lib({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 2 });
    Claude.key = key;
  }
  return Claude.client;
}
function costOf(model, usage) {
  const p = modelOf(model).price;
  if (!p || !usage) return null;
  const n = (v) => (Number.isFinite(v) ? v : 0);
  return (n(usage.input_tokens) * p[0] + n(usage.output_tokens) * p[1] + n(usage.cache_read_input_tokens) * p[2] + n(usage.cache_creation_input_tokens) * p[3]) / 1e6;
}
const money = (d) => (d == null ? '' : d < 0.001 ? '< $0.001' : d < 0.1 ? `$${d.toFixed(3)}` : `$${d.toFixed(2)}`);

/* ---------- chats, kept on this device ---------- */
const Store = {
  list() { try { const l = JSON.parse(Kept.get('kchat.index') || '[]'); return Array.isArray(l) ? l.sort((a, b) => b.at - a.at) : []; } catch { return []; } },
  get(id) { try { return JSON.parse(Kept.get(`kchat.c.${id}`) || 'null'); } catch { return null; } },
  put(chat) {
    chat.at = Date.now();
    try {
      localStorage.setItem(`kchat.c.${chat.id}`, JSON.stringify(chat));
      const list = Store.list().filter((c) => c.id !== chat.id);
      list.unshift({ id: chat.id, title: chat.title, at: chat.at });
      localStorage.setItem('kchat.index', JSON.stringify(list));
    } catch { toast('This device is out of room for chats. Delete some old ones in the menu.'); }
  },
  remove(ids) {
    const gone = new Set(ids);
    for (const id of gone) Kept.set(`kchat.c.${id}`, null);
    Kept.set('kchat.index', JSON.stringify(Store.list().filter((c) => !gone.has(c.id))));
  },
};
function newChatData(firstQuestion) {
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    title: firstQuestion.replace(/\s+/g, ' ').trim().slice(0, 70),
    created: Date.now(),
    school: schoolOn(),
    // (the system prompt is fixed when the chat begins and never changed: Claude's thinking in earlier answers is tied to it)
    system: `The current date is ${today}. Your replies are shown as text in a chat app that renders Markdown.`,
    turns: [],
  };
}
let chat = null;      // the chat on screen (null: a new one, nothing asked yet)

/* ---------- text ---------- */
/* A small Markdown reader for Claude's answers: paragraphs, headings, lists, quotes, code, tables, rules, bold, italic,
   inline code, links. Everything is escaped first; links only to http(s) and mailto. Safe on half-written text. */
function inline(text) {
  const codes = [];
  let s = esc(text).replace(/`([^`\n]+)`/g, (m, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g, (m, t, u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?!\s)(.+?)(?<!\s)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/(^|[^_\w])_(?!\s)(.+?)(?<!\s)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~(.+?)~~/g, '<s>$1</s>');
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[Number(i)]}</code>`);
}
function md(text) {
  const out = [], lines = String(text || '').replace(/\r/g, '').split('\n');
  let para = [], list = null, quote = [];
  const endPara = () => { if (para.length) { out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; } };
  const endList = () => {
    if (!list) return;
    const start = list.tag === 'ol' && list.start > 1 ? ` start="${list.start}"` : '';
    out.push(`<${list.tag}${start}>${list.items.map((item) => `<li>${inline(item)}</li>`).join('')}</${list.tag}>`);
    list = null;
  };
  const endQuote = () => { if (quote.length) { out.push(`<blockquote>${md(quote.join('\n'))}</blockquote>`); quote = []; } };
  const endAll = () => { endPara(); endList(); endQuote(); };
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i], line = raw.trim();
    let m;
    if ((m = raw.match(/^\s*(```|~~~)\s*([\w+#.-]*)\s*$/))) {             // a code block, to its closing fence (or the end so far)
      endAll();
      const fence = m[1], body = [];
      for (i += 1; i < lines.length && !lines[i].trim().startsWith(fence); i++) body.push(lines[i]);
      out.push(`<pre class="code"${m[2] ? ` data-lang="${esc(m[2])}"` : ''}><code>${esc(body.join('\n'))}</code></pre>`);
      continue;
    }
    if (!line) { endAll(); continue; }
    if ((m = line.match(/^>\s?(.*)$/))) { endPara(); endList(); quote.push(m[1]); continue; }
    endQuote();
    if (/^\|.*\|$/.test(line) && i + 1 < lines.length && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(lines[i + 1].trim())) {
      endAll();
      const cells = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(line), rows = [];
      for (i += 2; i < lines.length && /^\|.*\|$/.test(lines[i].trim()); i++) rows.push(cells(lines[i]));
      i -= 1;
      out.push(`<div class="table"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${
        rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if ((m = line.match(/^#{1,6}\s+(.*?)\s*#*$/))) { endAll(); out.push(`<h3>${inline(m[1])}</h3>`); continue; }
    if (/^(\*\s*){3,}$|^(-\s*){3,}$|^(_\s*){3,}$/.test(line)) { endAll(); out.push('<hr>'); continue; }
    if ((m = line.match(/^(\d+)[.)]\s+(.*)$/))) {
      endPara();
      if (!list || list.tag !== 'ol') { endList(); list = { tag: 'ol', start: Number(m[1]), items: [] }; }
      list.items.push(m[2]); continue;
    }
    if ((m = line.match(/^[-*+•]\s+(.*)$/))) {
      endPara();
      if (!list || list.tag !== 'ul') { endList(); list = { tag: 'ul', items: [] }; }
      list.items.push(m[1]); continue;
    }
    if (list && /^\s{2,}/.test(raw)) { list.items[list.items.length - 1] += ` ${line}`; continue; }      // (a list item's next line)
    endList(); para.push(line);
  }
  endAll();
  return out.join('');
}
const answerText = (content) => (content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
const thoughtText = (content) => (content || []).filter((b) => b.type === 'thinking' && b.thinking).map((b) => b.thinking).join('\n\n');

/* ---------- conversation ---------- */
function nearBottom() { return chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight < 160; }
function scrollDown(force) { if (force || nearBottom()) chatEl.scrollTop = chatEl.scrollHeight; }
const STARTERS = ['Make me a study plan for this week', 'Explain photosynthesis like I’m twelve', 'Give me five tips for a good essay'];
function showEmpty() {
  chatEl.innerHTML = '';
  const hasKey = !!keyNow();
  const box = el('div', 'empty', `<h2>${bodyOn() ? 'Kaze' : 'Ask Claude'}</h2><p>${hasKey
    ? 'Ask anything, by typing or with the mic. Claude answers. Switch between Opus, Sonnet, Haiku and Fable below to compare them.'
    : 'One step first: add your Claude API key in Settings. Then ask anything, by typing or with the mic.'}</p><div class="starters"></div>`);
  if (hasKey) {
    for (const q of STARTERS) {
      const b = el('button', null, `<span></span>${icon('go')}`);
      $('span', b).textContent = q;
      b.onclick = () => submit(q);
      $('.starters', box).append(b);
    }
  } else {
    const b = el('button', 'plan', `<span>Add your Claude API key</span>${icon('sliders')}`);
    b.onclick = openSettings;
    $('.starters', box).append(b);
  }
  chatEl.append(box);
}
function addQuestion(text, files) {
  const q = el('div', 'question');
  if (files && files.length) {
    const row = el('div', 'files');
    for (const file of files) { const chip = el('span', 'att', icon('clip')); chip.append(document.createTextNode(file.name)); row.append(chip); }
    q.append(row);
  }
  if (text) q.append(document.createTextNode(text));
  chatEl.append(q);
  return q;
}
/* An answer on screen: its status line while Claude thinks, then its words as they come, its thought process (folded),
   the line under it (model, seconds, cost, copy) and, under the chat's last answer, the keys to ask another model. */
function addAnswer(model, alt = false) {
  const root = el('div', `answer${alt ? ' alt' : ''}`);
  root.dataset.model = model;
  if (alt) root.append(el('p', 'alt-head', `${esc(modelOf(model).name)}, the same question`));
  const status = el('div', 'status thinking');
  status.textContent = 'Thinking…';
  root.append(status);
  chatEl.append(root);
  return { root, status, reply: null, thoughts: null, text: '', thinking: '', drawn: 0 };
}
function drawReply(a) {
  a.drawn = 0;
  if (a.text) {
    if (!a.reply) { a.reply = el('div', 'details prose reply'); a.root.append(a.reply); }
    const near = nearBottom();
    a.reply.innerHTML = md(a.text);
    if (near) scrollDown(true);
  }
  if (a.thinking) {
    if (!a.thoughts) {
      a.thoughts = el('details', 'thoughts', '<summary>Thought process</summary><div class="prose"></div>');
      if (a.reply) a.reply.before(a.thoughts); else a.root.append(a.thoughts);
    }
    $('.prose', a.thoughts).innerHTML = md(a.thinking);
  }
}
function drawSoon(a) { if (!a.drawn) a.drawn = requestAnimationFrame(() => drawReply(a)); }
function setMeta(a, ans) {
  $('.meta', a.root)?.remove();
  const bits = [modelOf(ans.served || ans.model).name];
  if (ans.served && ans.served !== ans.model) bits[0] = `${modelOf(ans.served).name} (for ${modelOf(ans.model).name})`;
  if (ans.seconds != null) bits.push(`${Math.max(1, Math.round(ans.seconds))} s`);
  const cost = costOf(ans.served || ans.model, ans.usage);
  if (cost != null) bits.push(cost < 0.001 ? '< $0.001' : `≈ ${money(cost)}`);
  const m = el('div', 'meta');
  m.append(el('span', null, esc(bits.join(' · '))));
  if (ans.text) {
    const copy = el('button', 'icon-btn small copy', icon('copy'));
    copy.setAttribute('aria-label', 'Copy the answer');
    copy.onclick = async () => { try { await navigator.clipboard.writeText(ans.text); toast('Copied.'); } catch { toast('Could not copy here.'); } };
    m.append(copy);
  }
  a.root.append(m);
}
function showError(a, text, fix) {
  a.status.remove();
  const box = el('div', 'error');
  box.append(el('span', null, esc(text)));
  if (fix) { const b = el('button', 'key warn'); b.textContent = fix.label; b.onclick = fix.run; box.append(b); }
  a.root.append(box);
  return box;
}
/* Puts something at the top of the chat's window (a question, so that what follows it is read from its start). */
function keepTop(node) {
  const put = () => { chatEl.scrollTop += node.getBoundingClientRect().top - chatEl.getBoundingClientRect().top - 16; };
  put();
  requestAnimationFrame(put);
}

/* The keys under the chat's last answer: the same question to another model, side by side. */
function drawCompare() {
  $$('.compare', chatEl).forEach((n) => n.remove());
  if (!chat || !chat.turns.length || S.busy) return;
  const last = chat.turns[chat.turns.length - 1];
  const asked = new Set(last.answers.map((x) => x.model));
  const row = el('div', 'compare');
  row.append(el('span', 'compare-label', 'Ask another model'));
  for (const m of MODELS) {
    if (asked.has(m.id)) continue;
    const b = el('button', 'compare-key');
    b.textContent = m.key;
    b.onclick = () => askAgain(m.id);
    row.append(b);
  }
  if (row.children.length > 1) chatEl.append(row);
}

/* What is sent: the chat's turns before this one, each question with the answer last given to it, word for word as
   Claude wrote it (its thinking blocks too), then this question. A turn without a usable answer is left out whole. */
const usable = (ans) => ans && !ans.error && ans.stop !== 'refusal' && (ans.content || []).some((b) => b.type === 'text' && b.text.trim());
// Resolve the setting once, even for an older chat. Keep its saved messages intact.
// The same question always gets the same procedure numbers on retry and comparison.
function prepareSchool(c, upto) {
  if (c.school == null) c.school = schoolOn();
  const turn = c.turns[upto];
  if (c.school && school && !turn.study) turn.study = school.select(turn.q, turn.files);
}
function messagesFor(c, upto, plain = false, withFallbacks = true) {
  const messages = [];
  const included = new Set();
  function question(turn) {
    const original = userContent(turn);
    const details = c.school && school && school.context(turn.study, included);
    if (!details) return original;
    const blocks = typeof original === 'string' ? [{ type: 'text', text: original }] : original;
    return [{ type: 'text', text: details }, ...blocks];
  }
  for (let i = 0; i < upto; i++) {
    const t = c.turns[i], ans = t.answers[t.pick];
    if (!usable(ans)) continue;
    let content = ans.content.filter((b) => !(b.type === 'text' && !b.text));
    // (after a refusal fallback the answer holds a 'fallback' block: the thinking before it is left out, the block stays
    // where it was; a request without the fallback beta, or the plainest form, sends the words only)
    const cut = content.map((b) => b.type).lastIndexOf('fallback');
    if (cut > 0) content = content.filter((b, n) => n >= cut || (b.type !== 'thinking' && b.type !== 'redacted_thinking'));
    // Thinking from before the school update belongs to the old prompt. Its visible answer still counts.
    const textOnly = plain || (c.school && !t.study);
    if (textOnly || !withFallbacks) content = content.filter((b) => b.type === 'text' || (!textOnly && b.type !== 'fallback' && cut < 0));
    messages.push({ role: 'user', content: question(t) }, { role: 'assistant', content });
  }
  messages.push({ role: 'user', content: question(c.turns[upto]) });
  return messages;
}
/* A question with files: each file as read from this device (loadFiles), then the words. */
function userContent(t) {
  if (!t.files || !t.files.length) return t.q;
  const blocks = t.files.map((file) => {
    const source = FileData.get(file.id);
    if (!source) return { type: 'text', text: `[${file.name}: this file is not on this device any more]` };
    return file.kind === 'image' ? { type: 'image', source } : { type: 'document', source, title: file.name };
  });
  if (t.q) blocks.push({ type: 'text', text: t.q });
  return blocks;
}
function paramsFor(c, upto, modelId, plain = false) {
  const m = modelOf(modelId);
  const fancy = !plain && m.price;      // (a known model: its own extras)
  const betas = [];
  if (fancy && m.fallbacks) betas.push('server-side-fallback-2026-07-01');
  if (fancy && m.binding) betas.push('thinking-binding-controls-2026-08-01');
  const thinking = { type: 'adaptive', display: 'summarized' };
  if (fancy && m.binding) thinking.block_binding = { prefix_mismatch_behavior: 'drop_block' };
  const params = {
    model: modelId, max_tokens: 64000,
    system: c.school && school ? school.system + '\n\n' + c.system : c.system,
    messages: messagesFor(c, upto, plain, !!(fancy && m.fallbacks)),
    thinking, output_config: { effort: effortNow() }, cache_control: { type: 'ephemeral' },
  };
  if (fancy && m.fallbacks) params.fallbacks = 'default';
  if (betas.length) params.betas = betas;
  return params;
}

/* One answer from Claude, written out as it comes. Returns the answer kept in the chat. */
async function runAnswer(c, upto, modelId, a) {
  await loadFiles(c, upto);
  if (school) await school.ready;
  prepareSchool(c, upto);
  if (c.school && !school?.count) toast('School guide incomplete. Reload Kaze while online.');
  const t0 = performance.now();
  const ans = { model: modelId, at: Date.now(), content: [], text: '' };
  let tries = 0;
  for (;;) {
    let gotText = false;
    try {
      const client = await claude();
      const params = paramsFor(c, upto, modelId, tries > 0);
      const stream = client.beta.messages.stream(params);
      S.stream = stream;
      for await (const ev of stream) {
        if (ev.type === 'content_block_start') {
          if (ev.content_block.type === 'thinking' && !gotText) { a.status.textContent = 'Thinking…'; S.phase = 'thinking'; }
        } else if (ev.type === 'content_block_delta') {
          if (ev.delta.type === 'text_delta') {
            if (!gotText) { gotText = true; a.status.remove(); a.root.classList.add('writing'); S.phase = 'writing'; }
            a.text += ev.delta.text;
            drawSoon(a);
          } else if (ev.delta.type === 'thinking_delta') {
            a.thinking += ev.delta.thinking;
            drawSoon(a);
          }
        }
      }
      const msg = await stream.finalMessage();
      ans.content = msg.content;
      ans.text = answerText(msg.content);
      ans.thinking = thoughtText(msg.content);
      ans.usage = msg.usage;
      ans.stop = msg.stop_reason;
      if (msg.model && msg.model !== modelId) ans.served = msg.model;
      break;
    } catch (error) {
      const lib = Claude.lib;
      if (S.stopping || (lib && error instanceof lib.APIUserAbortError)) {
        ans.stop = 'stopped';
        ans.text = a.text;
        ans.content = a.text.trim() ? [{ type: 'text', text: a.text.trimEnd() }] : [];
        break;
      }
      // (a request the API turned down as it was put: asked once more in its plainest form, earlier answers without
      // their thinking blocks: that is what an edited history or an older model needs)
      if (lib && error instanceof lib.BadRequestError && tries === 0 && !gotText) { tries += 1; continue; }
      ans.error = errorText(error);
      ans.errorKind = error && error.noKey ? 'key' : lib && error instanceof lib.AuthenticationError ? 'key' : '';
      ans.text = a.text;
      break;
    }
  }
  S.stream = null;
  ans.seconds = (performance.now() - t0) / 1000;
  a.text = ans.text || a.text;
  a.thinking = ans.thinking || a.thinking;
  if (a.drawn) { cancelAnimationFrame(a.drawn); a.drawn = 0; }
  drawReply(a);
  a.root.classList.remove('writing');
  if (ans.error) {
    showError(a, ans.error, ans.errorKind === 'key' ? { label: 'Open Settings', run: openSettings } : { label: 'Try again', run: () => retryLast() });
  } else {
    if (a.status.isConnected) a.status.remove();
    if (ans.stop === 'refusal') a.root.append(el('p', 'status stopped', 'Claude declined to answer this one.'));
    else if (ans.stop === 'stopped') a.root.append(el('p', 'status stopped', ans.text ? 'Stopped.' : 'Stopped before Claude wrote anything.'));
    else if (ans.stop === 'max_tokens') a.root.append(el('p', 'status stopped', 'The answer hit its length limit here.'));
    setMeta(a, ans);
    herFace(c.turns[upto].q, ans.text);
  }
  return ans;
}
function errorText(error) {
  const lib = Claude.lib;
  if (error && error.noKey) return 'There is no Claude API key on this device yet. Add it in Settings.';
  if (!lib) return 'Claude could not be reached. Check the internet connection and try again.';
  if (error instanceof lib.AuthenticationError) return 'Your Claude API key was not accepted. Check it in Settings.';
  if (error instanceof lib.PermissionDeniedError) return 'This API key is not allowed to use this model.';
  if (error instanceof lib.NotFoundError) return 'This model is not available to this API key. Pick another one below.';
  if (error instanceof lib.RateLimitError) return 'Too many requests at once, or the account’s limit is reached. Wait a moment and try again.';
  if (error instanceof lib.APIConnectionError) return 'Claude could not be reached. Check the internet connection and try again.';
  if (error instanceof lib.InternalServerError) return 'Claude is busy right now. Try again in a moment.';
  if (error instanceof lib.APIError) {
    const said = error.error && error.error.error && error.error.error.message;
    if (/credit balance/i.test(String(said))) return 'The Claude account has run out of credit. Top it up in the Claude Console, then try again.';
    return `Claude said no: ${said || error.message}`;
  }
  return `Something went wrong: ${error && error.message ? error.message : error}`;
}

/* A new question: shown at once, answered by the model chosen below the chat. */
/* ---------- files (Albert, 16 Dec 2026: "You should be able to upload files the same way you can to normal Claude") ----------
   The paperclip, a paste or a drop: pictures (JPEG, PNG, GIF, WebP), PDFs and text files (code, notes, tables as text).
   Anthropic's Files API does not take calls from a web page (its /v1/files answers a browser's preflight without
   Access-Control-Allow-Origin, checked 16 Dec 2026), so each file stays ON THIS DEVICE, in the browser's file store
   (IndexedDB, far roomier than the chats' localStorage), and goes to Claude inside the question as the Messages API
   takes it: a picture or a PDF as base64, a text file as text. A large picture is made at most 1568 px on its long side
   first (as Claude sees it anyway). The chat keeps only each file's id and name; deleting a chat deletes its files.
   Word, Excel and the like Claude cannot read here: they are turned down with a word on saving them as a PDF. */
const Att = { list: [] };
const ATT = { picture: 30, pdf: 20, text: 2, edge: 1568, images: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  text: /\.(txt|md|markdown|csv|tsv|json|xml|ya?ml|toml|ini|py|js|mjs|ts|tsx|jsx|java|c|cc|cpp|h|hpp|cs|go|rb|php|swift|kt|rs|sql|html?|css|scss|tex|log|sh)$/i };
function kindOf(file) {
  if (ATT.images.includes(file.type)) return 'image';
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return 'pdf';
  if (file.type.startsWith('text/') || ATT.text.test(file.name)) return 'text';
  return null;
}
const Files = {
  db: null,
  open() {
    if (!this.db) this.db = new Promise((done, fail) => {
      const req = indexedDB.open('kaze-chat', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onsuccess = () => done(req.result);
      req.onerror = () => fail(req.error);
    });
    return this.db;
  },
  async run(mode, work) {
    const db = await this.open();
    return new Promise((done, fail) => {
      const tx = db.transaction('files', mode), req = work(tx.objectStore('files'));
      tx.oncomplete = () => done(req && req.result);
      tx.onerror = () => fail(tx.error);
      tx.onabort = () => fail(tx.error);
    });
  },
  put(id, value) { return this.run('readwrite', (st) => st.put(value, id)); },
  get(id) { return this.run('readonly', (st) => st.get(id)); },
  del(id) { return this.run('readwrite', (st) => st.delete(id)); },
};
const FileData = new Map();      // (what the next question sends: id -> its content block's source, read once a question)
function asBase64(blob) {
  return new Promise((done, fail) => {
    const r = new FileReader();
    r.onload = () => done(String(r.result).split(',')[1] || '');
    r.onerror = () => fail(r.error);
    r.readAsDataURL(blob);
  });
}
async function smaller(file) {      // (a picture over 1568 px on its long side, or over 3.5 MB: redrawn as a JPEG)
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, ATT.edge / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= 3.5 * 1024 * 1024) { bitmap.close(); return file; }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((done) => canvas.toBlob((b) => done(b || file), 'image/jpeg', 0.86));
}
function paintAtt() {
  const box = $('#attachments');
  box.innerHTML = '';
  for (const a of Att.list) {
    const chip = el('span', `att ${a.state}`, icon('clip'));
    const name = el('span', 'name');
    name.textContent = a.state === 'up' ? `${a.name} (getting it ready…)` : a.name;
    const x = el('button', 'x', icon('close'));
    x.setAttribute('aria-label', `Remove ${a.name}`);
    x.onclick = () => { Att.list = Att.list.filter((b) => b !== a); paintAtt(); if (a.id) forgetFile(a.id); };
    chip.append(name, x);
    box.append(chip);
  }
  box.hidden = !Att.list.length;
  measureStrip();
}
async function addFiles(files) {
  for (const file of files) {
    const kind = kindOf(file);
    if (!kind) { toast(`${file.name}: Claude reads pictures, PDFs and text files here. Save it as a PDF first.`); continue; }
    const most = ATT[kind === 'image' ? 'picture' : kind];
    if (file.size > most * 1024 * 1024) { toast(`${file.name} is larger than ${most} MB.`); continue; }
    const a = { name: file.name, kind, state: 'up', id: null };
    Att.list.push(a);
    paintAtt();
    try {
      const id = `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
      if (kind === 'text') await Files.put(id, { mime: 'text/plain', text: await file.text() });
      else if (kind === 'pdf') await Files.put(id, { mime: 'application/pdf', blob: file });
      else { const pic = await smaller(file); await Files.put(id, { mime: pic.type || file.type, blob: pic }); }
      a.id = id; a.state = 'ok';
      if (!Att.list.includes(a)) forgetFile(id);      // (taken off while it was made ready)
    } catch (error) {
      Att.list = Att.list.filter((b) => b !== a);
      toast(`${file.name} could not be read on this device.`);
    }
    paintAtt();
  }
}
/* Before a question goes: every file of the chat up to it, read from this device's file store into FileData. */
async function loadFiles(c, upto) {
  FileData.clear();
  for (let i = 0; i <= upto && i < c.turns.length; i++) {
    for (const file of c.turns[i].files || []) {
      try {
        const kept = await Files.get(file.id);
        if (!kept) continue;
        FileData.set(file.id, kept.text !== undefined ? { type: 'text', media_type: 'text/plain', data: kept.text }
          : { type: 'base64', media_type: kept.mime, data: await asBase64(kept.blob) });
      } catch { /* not on this device: told in its place (userContent) */ }
    }
  }
}
function forgetFile(id) { Files.del(id).catch(() => {}); }
function dropFiles(chatIds) {
  for (const id of chatIds) {
    const c = Store.get(id);
    for (const t of (c && c.turns) || []) for (const file of t.files || []) forgetFile(file.id);
  }
}
async function submit(text) {
  text = (text ?? input.value).trim();
  const files = Att.list.filter((a) => a.id).map(({ id, name, kind }) => ({ id, name, kind }));
  if ((!text && !files.length) || S.busy) return;
  if (Att.list.some((a) => a.state === 'up')) { toast('A file is still uploading. Send again in a moment.'); return; }
  Dict.stop();
  if (!keyNow()) { toast('Add your Claude API key in Settings first.'); openSettings(); return; }
  input.value = '';
  grow();
  Att.list = [];
  paintAtt();
  if (!chat) { chat = newChatData(text || files.map((x) => x.name).join(', ')); S.chatId = chat.id; chatEl.innerHTML = ''; }
  const turn = { q: text, at: Date.now(), answers: [], pick: 0 };
  if (files.length) turn.files = files;
  chat.turns.push(turn);
  prepareSchool(chat, chat.turns.length - 1);
  Store.put(chat);
  $$('.compare', chatEl).forEach((n) => n.remove());
  const q = addQuestion(text, files);
  keepTop(q);
  await answerTurn(chat.turns.length - 1, S.model, false);
}
/* The last question again, to another model: its answer goes beside the others, and the chat goes on from it. */
async function askAgain(modelId) {
  if (S.busy || !chat || !chat.turns.length) return;
  await answerTurn(chat.turns.length - 1, modelId, true);
}
async function retryLast() {
  if (S.busy || !chat || !chat.turns.length) return;
  const i = chat.turns.length - 1, turn = chat.turns[i];
  const failed = turn.answers[turn.answers.length - 1];
  if (failed && failed.error) { turn.answers.pop(); const nodes = $$('.answer', chatEl); nodes[nodes.length - 1]?.remove(); }
  await answerTurn(i, failed ? failed.model : S.model, turn.answers.length > 0);
}
async function answerTurn(i, modelId, alt) {
  const c = chat;
  setBusy(true);
  const a = addAnswer(modelId, alt);
  if (alt) keepTop(a.root);      // (the other model's answer is read from its start)
  S.turn = a;
  const ans = await runAnswer(c, i, modelId, a);
  const turn = c.turns[i];
  turn.answers.push(ans);
  if (usable(ans) || !usable(turn.answers[turn.pick])) turn.pick = turn.answers.length - 1;      // (the chat goes on from the newest usable answer)
  if (c === chat) Store.put(c);
  S.turn = null;
  setBusy(false);
  drawCompare();
  // (the answer's last line and keys came after its words: a chat that was at its end goes back to it, so her strip
  // under the last answer is in view again and she comes back)
  if (fromEnd() < 260) requestAnimationFrame(() => { chatEl.scrollTop = chatEl.scrollHeight; });
}
function stop() {
  if (!S.busy || !S.stream) return;
  S.stopping = true;
  try { S.stream.abort(); } catch { /* over already */ }
}
function setBusy(on) {
  S.busy = on;
  if (!on) { S.stopping = false; S.phase = ''; }
  else S.phase = 'thinking';
  sendBtn.setAttribute('aria-label', on ? 'Stop' : 'Send');
  sendBtn.innerHTML = icon(on ? 'stop' : 'send');
  sendBtn.classList.toggle('stop', on);
  refresh();
}
function drawChat(c) {
  chatEl.innerHTML = '';
  c.turns.forEach((turn) => {
    addQuestion(turn.q, turn.files);
    turn.answers.forEach((ans, n) => {
      const a = addAnswer(ans.model, n > 0);
      a.text = ans.text || '';
      a.thinking = ans.thinking || '';
      drawReply(a);
      if (ans.error) { showError(a, ans.error); return; }
      a.status.remove();
      if (ans.stop === 'refusal') a.root.append(el('p', 'status stopped', 'Claude declined to answer this one.'));
      else if (ans.stop === 'stopped') a.root.append(el('p', 'status stopped', ans.text ? 'Stopped.' : 'Stopped before Claude wrote anything.'));
      setMeta(a, ans);
    });
  });
  drawCompare();
  requestAnimationFrame(() => scrollDown(true));
}
function openChat(id) {
  if (S.busy) stop();
  const c = Store.get(id);
  if (!c) { toast('That chat is gone.'); refreshChats(); return; }
  chat = c;
  S.chatId = c.id;
  drawChat(c);
}
function newChat() {
  if (S.busy) stop();
  chat = null;
  S.chatId = null;
  showEmpty();
  input.focus({ preventScroll: true });
}

/* Her face for each reply, from its tone (faces.js, as in the phone app). */
const Faced = { last: null };
function herFace(question, text) {
  if (!window.KazeFaces || !window.KazeAvatar) return;
  try {
    const face = window.KazeFaces.forReply({ question, spoken: String(text || '').slice(0, 400), leaflet: null, help: false, cards: null, card: false, nothing: false, error: false, asleep: false }, Faced.last);
    if (!face) return;
    Faced.last = face;
    window.KazeFaces.show(window.KazeAvatar, face);
  } catch { /* her own face */ }
}
function glitch() {
  const w = $('#wordmark');
  w.classList.remove('glitch');
  void w.offsetWidth;
  w.classList.add('glitch');
  setTimeout(() => w.classList.remove('glitch'), 500);
}

/* ---------- dictation ----------
   The browser's own speech recognition (Safari on iPad and Mac, Chrome, Edge): free, no key. What is heard is written
   into the message box as it comes; a tap on the mic again, or Send, ends it. Nothing is ever spoken back. */
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const Dict = {
  rec: null, on: false, base: '',
  start() {
    if (!Recognition || Dict.on) return;
    const rec = new Recognition();
    rec.lang = Kept.get('kchat.lang') || navigator.language || 'en-US';
    rec.interimResults = true;
    rec.continuous = true;
    Dict.base = input.value ? input.value.replace(/\s*$/, ' ') : '';
    rec.onresult = (e) => {
      let done = '', now = '';
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) done += r[0].transcript; else now += r[0].transcript;
      }
      input.value = (Dict.base + done + now).replace(/\s+/g, ' ').replace(/^\s/, '');
      grow();
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('The microphone is not allowed for this page. Allow it in the browser’s settings.');
      else if (e.error === 'no-speech') toast('Nothing heard. Tap the mic and speak.');
      else if (e.error !== 'aborted') toast('Dictation stopped.');
    };
    rec.onend = () => { Dict.on = false; Dict.rec = null; micBtn.classList.remove('recording'); input.placeholder = 'Ask Claude anything'; refresh(); };
    try { rec.start(); } catch { toast('Dictation could not start.'); return; }
    Dict.rec = rec; Dict.on = true;
    micBtn.classList.add('recording');
    input.placeholder = 'Listening…';
    refresh();
  },
  stop() { if (Dict.rec) { try { Dict.rec.stop(); } catch { /* over already */ } } },
  toggle() { if (Dict.on) Dict.stop(); else Dict.start(); },
};

/* ---------- status ---------- */
const hasNet = () => navigator.onLine !== false;
function stateWord() {
  if (!keyNow()) return ['offline', 'no key'];
  if (!hasNet()) return ['offline', 'offline'];
  if (Dict.on) return ['working', 'listening'];
  if (S.busy) return ['working', S.phase === 'writing' ? 'writing' : 'thinking'];
  return ['ready', 'ready'];
}
/* Her line: one sentence that says what is going on. */
function plateText() {
  if (!keyNow()) return 'Add your Claude API key in Settings.';
  if (!hasNet()) return 'No internet. Claude needs it.';
  if (Dict.on) return 'Listening.';
  if (S.busy) return S.phase === 'writing' ? 'Writing.' : 'Thinking.';
  return `Claude ${modelOf(S.model).name} answers.`;
}

/* ---------- her place (the phone app's, as it is) ----------
   The page says where it is (body data-view: home or chat; data-sheet: what is open over it) and the sheet of styles
   draws her place from that. She stands in the middle of her display at home and in the dock, and at the right of the
   message strip's edge in a chat, as large as at home. She goes there her own way: she glitches out and in. */
// (17 Dec 2026, Albert: "she shouldn't always be returning to the center spot") place(true): where she stands stays hers (back on her
// feet after a throw, her place resized): she is only brought inside it if she is off it, or onto her floor; only the closet's middle
// and a change of view (home, a chat) still take her to her spot
function place(stay) {
  const canvas = stageEl.firstElementChild, kaze = window.KazeAvatar;
  if (!canvas || !kaze || !kaze.teleport) return;
  if (kaze.ragdoll && kaze.ragdoll.busy) return;
  const span = Math.max(0, stageEl.clientWidth - canvas.offsetWidth);
  // (18 Dec 2026, Albert: "she doesn't need to always go to the center. That's kind of annoying"): outside the closet every place()
  // keeps her where she is, a change of view too; only the closet takes her to its middle
  if (bodyEl.dataset.sheet !== 'dock') {
    const at = kaze.at ? kaze.at() : null, floor = !kaze.surface || kaze.surface() === 'floor';
    if (at && floor && at[0] >= -1 && at[0] <= span + 1) return;
    if (at && Number.isFinite(at[0])) { const x = Math.min(span, Math.max(0, at[0])); if (kaze.surface) kaze.surface('floor', { along: x }); else kaze.teleport(x); return; }
  }
  const wide = bodyEl.dataset.view === 'home' || bodyEl.dataset.sheet === 'dock';
  const narrow = Math.max(0, (HER.scale * 270 - canvas.offsetWidth) / 2);
  const x = wide ? span / 2 : span - 22 - narrow;      // (in a chat her tail's tip stays inside the screen)
  const at = kaze.at ? kaze.at() : null;
  if (at && Math.abs(at[0] - Math.min(x, span)) < 3 && (!kaze.surface || kaze.surface() === 'floor')) return;
  if (kaze.surface) kaze.surface('floor', { along: x }); else kaze.teleport(x);
}
let seenView = '';
function seeView() {
  bodyEl.dataset.view = $('.empty', chatEl) ? 'home' : 'chat';
  bodyEl.dataset.sheet = open.filter((id) => id !== 'confirm').pop() || '';
  herWhere();
  const now = `${bodyEl.dataset.view} ${bodyEl.dataset.sheet === 'dock'}`;
  if (now !== seenView) {
    seenView = now; requestAnimationFrame(place); requestAnimationFrame(refresh);
    // (in the closet she stands in the middle, on her dots: once more when its display has grown to its size, since a
    // step she was taking can carry her off the middle; else its dots take her as moved away and fly off)
    if (bodyEl.dataset.sheet === 'dock') setTimeout(place, 450);
  }
  fitHer();
  layFoot();
  seeHer();
}
/* In a chat she is as large as at home, and no word is ever under her: she stands at the right of the message strip's
   edge while the conversation is at its end, and steps out while the chat is scrolled up into the words. */
const HER = { scale: parseFloat(getComputedStyle(pageEl).getPropertyValue('--her-scale')) || 2, tall: 175, soles: 24, head: 24, hat: 48 };
const Her = { in: true, hat: false };
/* Two fingers on her make HER smaller or larger (hands.js), kept on this device ('kaze.zoom'); the page never zooms. */
// (Albert, 15 Dec 2026: "by default, she should be like fifteen percent smaller, so she has more leeway of what she can do
// on the screen") normal: her size before anybody resizes her
const ZOOM = { least: 0.5, most: 1.4, normal: 0.85 };
const Zoom = { want: ZOOM.normal, here: 1 };
{ const kept = parseFloat(Kept.get('kaze.zoom')); if (kept > 0) Zoom.want = Math.min(ZOOM.most, Math.max(ZOOM.least, kept)); }
function zoomRoom() {
  const css = getComputedStyle(pageEl), num = (name, or) => parseFloat(css.getPropertyValue(name)) || or;
  const rem = parseFloat(css.fontSize) || 16, fit = num('--fit', 1), sheet = bodyEl.dataset.sheet, view = bodyEl.dataset.view;
  const figure = HER.scale * HER.tall + (Her.hat ? HER.hat : 0);
  let room, base;
  if (sheet === 'dock') { room = num('--dock-deck', 25.5) * rem - 4.25 * rem - 7; base = num('--dock-k', 0.8); }
  else if (view === 'home') { room = (parseFloat(pageEl.style.getPropertyValue('--home-deck')) || num('--home-full', 31) * rem * fit) - 4.25 * rem - 7; base = fit; }
  else { room = deckEl.clientHeight - 1.5 * rem - HER.head; base = 1; }
  return Math.max(ZOOM.least, room / (base * figure));
}
/* (Albert, 15 Dec 2026: "I can't zoom out on her when I'm on the computer, if I use just the touchpad") a pinch on a
   Mac's touchpad comes as a wheel turn with ctrl held (Chrome, Edge, Firefox) or as Safari's own gesture events. Over her
   or her display it makes her smaller or larger as two fingers do on a phone (hands.js), from the size she is shown at;
   the page itself never zooms there. */
function overHer(x, y) {
  const wide = bodyEl.dataset.view === 'home' || bodyEl.dataset.sheet === 'dock';
  return [stageEl.firstElementChild, wide ? $('#emitter') : null].some((n) => {
    if (!n) return false;
    const r = n.getBoundingClientRect();
    return r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  });
}
/* (17 Dec 2026, Albert: "it should be zooming at your pointer, but currently just zooms out to the side") her stage grows from its
   lower left corner (style.css #deck .her), so alone she would shrink off to the left: the point of her under the pointer (two
   fingers: their middle) stays under it, in every view; in the closet she stays in its middle, on her dots. Never while she is in
   the air or off her floor. */
function zoomTo(want, px) {
  const k = window.KazeAvatar, canvas = stageEl.firstElementChild;
  if (!k || (want === Zoom.want && want === Zoom.here)) return false;
  const was = canvas ? canvas.getBoundingClientRect() : null;
  // (her walk: her size change ends it where she is; it goes on to the same place in her room, kept as a share of it)
  const span0 = canvas ? Math.max(1, stageEl.clientWidth - canvas.offsetWidth) : 1, x0 = k.at ? k.at()[0] : NaN, g0 = typeof k.goal === 'function' ? k.goal() : null;
  const walking = Number.isFinite(g0) && Math.abs(g0 - x0) > 2;
  // (her stage's size change would glide for half a second (style.css #deck .her), and she would be put by the size she had: a
  // pinch's change is at once, as under two fingers on a phone, body data-pinch, until a moment after the last)
  bodyEl.dataset.pinch = 'on';
  clearTimeout(zoomTo.off);
  zoomTo.off = setTimeout(() => { if (!(window.KazeHands && window.KazeHands.pinching())) delete bodyEl.dataset.pinch; }, 400);
  Zoom.want = want;
  zoomHere(true);
  if (!was || !was.width || !k.surface || !k.stagePoint || (k.ragdoll && k.ragdoll.busy) || k.surface() !== 'floor') return true;
  const now = canvas.getBoundingClientRect(), r = now.width / was.width;
  const span = Math.max(0, stageEl.clientWidth - canvas.offsetWidth);
  // (in the closet: exactly its middle, on her dots, at every step; kept by her picture's middle it drifted off a little each step)
  // (18 Dec 2026, Albert: a zoom "when she was walking or turning around, it just stopped her"): slide, which keeps her doing
  const to = (along, goal) => (typeof k.slide === 'function' ? k.slide(along, goal) : k.surface('floor', { along, now: true }));
  if (bodyEl.dataset.sheet === 'dock') { to(span / 2); return true; }
  const left = !Number.isFinite(px) ? was.left + (was.width - now.width) / 2 : px - (px - was.left) * r;
  to(Math.min(span, Math.max(0, k.stagePoint(left, was.top)[0])), walking ? g0 / span0 * span : undefined);
  return true;
}
let zoomKeep = 0;
function zoomBy(factor, px) {
  const want = Math.round(Math.min(ZOOM.most, zoomRoom(), Math.max(ZOOM.least, Zoom.here * factor)) * 1000) / 1000;
  if (want === Zoom.here || !zoomTo(want, px)) return;
  clearTimeout(zoomKeep);
  zoomKeep = setTimeout(() => Kept.set('kaze.zoom', Zoom.want === ZOOM.normal ? null : String(Zoom.want)), 400);
}
// (a pinch that began over her stays hers to its end, though she grows smaller from under the fingers: the page never zooms halfway)
const Pinch = { till: 0 };
addEventListener('wheel', (e) => {
  if (!e.ctrlKey || bodyEl.dataset.body !== 'on' || !window.KazeAvatar) return;
  if (performance.now() > Pinch.till && !overHer(e.clientX, e.clientY)) return;
  e.preventDefault();
  Pinch.till = performance.now() + 350;
  zoomBy(Math.exp(-e.deltaY * 0.01), e.clientX);
}, { passive: false });
const Gesture = { at: 0 };
if (!navigator.maxTouchPoints) {      // (a Mac's Safari; on an iPad two fingers are hands.js's)
  addEventListener('gesturestart', (e) => { if (bodyEl.dataset.body === 'on' && window.KazeAvatar && overHer(e.clientX, e.clientY)) { e.preventDefault(); Gesture.at = Zoom.here; } });
  addEventListener('gesturechange', (e) => { if (Gesture.at) { e.preventDefault(); zoomBy(Gesture.at * e.scale / Zoom.here, e.clientX); } });
  addEventListener('gestureend', (e) => { if (Gesture.at) { e.preventDefault(); Gesture.at = 0; } });
}
function zoomHere(quiet) {
  const here = Math.round(Math.min(Zoom.want, zoomRoom()) * 1000) / 1000;
  if (here === Zoom.here && pageEl.style.getPropertyValue('--zoom') === String(here)) return here;
  Zoom.here = here;
  pageEl.style.setProperty('--zoom', String(here));
  if (!quiet) requestAnimationFrame(() => place(true));
  if (window.kazeDock) requestAnimationFrame(() => window.kazeDock.draw());
  footSoon();
  return here;
}
/* The room her bodies have when she is grabbed or thrown (her.js options.room): her stage across, and from her stage's
   upper edge down to where she is seen to end, in her stage's own pixels. Worked out at most four times a second. */
const Room = { w: 0, h: 0, at: -1 };
function bodiesRoom() {
  if (Room.w && performance.now() - Room.at < 250) return Room;
  const box = stageEl.getBoundingClientRect(), deck = deckEl.getBoundingClientRect(), k = box.height / (stageEl.offsetHeight || 1) || 1;
  // (her display, drawn at home and in the dock, is her room; at home it now reaches down to the words over the message
  // strip, app.js fitHer. In a chat her bodies have the whole space down to the message strip)
  const sheet = bodyEl.dataset.sheet, inDisplay = sheet === 'dock' || bodyEl.dataset.view === 'home';
  const rem = parseFloat(getComputedStyle(pageEl).fontSize) || 16;
  const display = parseFloat(getComputedStyle(deckEl).getPropertyValue('--home-deck')) || 31 * rem;
  const end = inDisplay ? deck.top + display - 0.625 * rem - 1 : deck.bottom;
  Room.w = stageEl.clientWidth || 1;
  Room.h = Math.max(1, (end - box.top) / k);
  Room.at = performance.now();
  return Room;
}
window.bodiesRoom = bodiesRoom;
const short = window.matchMedia ? matchMedia('(max-height: 43rem)') : { matches: false };
const fromEnd = () => chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight;
function herRoom() {
  if (bodyEl.dataset.view !== 'chat' || bodyEl.dataset.sheet === 'dock') return true;
  // (Albert, 15 Dec 2026: "she never covers ... any of the like responses or stuff which the person using this might be
  // typing ... roaming around in the places where there's nothing she could accidentally cover") in a chat her room is
  // the empty strip under the last answer (layFoot): she is there only while the chat is at its end and the screen is
  // tall enough to keep that strip (not while the keyboard is up); scrolled up, she steps out until it is back at its end
  if (short.matches || bodyEl.dataset.clear === 'on') return false;
  return fromEnd() <= 6;
}
/* Her life (life.js): now and then something of her own, an activity or a tease; her body walks, idles and glitches by
   itself. As in the phone app's chat, and at home in her display too, while nothing is open over it and nothing has her.
   Her moves (below) ask it for what is chosen. */
const Life = { days: null, timer: 0 };
const lifeFree = () => {
  const kaze = window.KazeAvatar;
  return !!kaze && !bodyEl.dataset.sheet && Her.in && !document.hidden
    && !(kaze.ragdoll && (kaze.ragdoll.busy || (kaze.ragdoll.state && kaze.ragdoll.state() !== 'rest')));
};
// (trip clock, 17 Dec 2026: life.js counts time to her next LSD trip only while she is on screen: in her place, the page in front,
// not under Settings, where she sleeps)
const herShown = () => !!window.KazeAvatar && Her.in && !document.hidden && bodyEl.dataset.sheet !== 'settings';
window.kazeTripFree = () => !document.hidden && bodyEl.dataset.sheet !== 'dock' && !(window.KazeHands && window.KazeHands.pinching());
function startLife() {
  const kaze = window.KazeAvatar;
  clearInterval(Life.timer);
  Life.timer = 0;
  Life.days = null;
  // (18 Dec 2026: she comes in and stands on her dots a while, 8 to 14 s, before the page first sends her walking)
  Roam.next = performance.now() + 8000 + Math.random() * 6000;
  if (!kaze || !window.KazeLife) return;
  try { Life.days = window.KazeLife(kaze, { free: lifeFree, shown: herShown }); } catch { Life.days = null; return; }
  Life.timer = setInterval(() => { if (window.KazeAvatar !== kaze) { clearInterval(Life.timer); return; } try { Life.days.tick(); } catch { /* a doing her body has not: skipped */ } roam(); }, 100);
}
/* (Albert, 15 Dec 2026: "she should be interacting like on a normal screen. So she should be walking around and doing all
   of the stuff she's normally doing instead of just standing there. And only if you go into the closet, she should like
   stand in the center") her body's own wandering does not start in this page, so the page sends her: every 6 to 14 s,
   while her life is free (nothing open over her, nobody has her, she is in her place) and she is doing nothing of her
   own, she walks to another spot of her floor, at home in her display and in a chat along the strip under the answer. */
const Roam = { next: 0 };
function roam() {
  const k = window.KazeAvatar, canvas = stageEl.firstElementChild, now = performance.now();
  if (!k || !canvas || typeof k.walkTo !== 'function' || now < Roam.next) return;
  Roam.next = now + 6000 + Math.random() * 8000;
  if (!lifeFree() || k.activity || (k.surface && k.surface() !== 'floor')) return;
  // (17 Dec 2026, Albert: "it shouldn't get randomly interrupted, and stop because she wants to walk") nor in the middle of anything:
  // a doing's way in or out, a gesture or a tease, his pick from her menu, an interlude of her own, her trip
  if ((k.doing && k.doing()) || (k.gesture && k.gesture())) return;
  const life = Life.days && Life.days.state ? Life.days.state() : null;
  if (life && (life.activity || life.ask || life.interlude)) return;
  if (window.KazeTrip && window.KazeTrip.state && window.KazeTrip.state().on) return;
  k.walkTo(Math.random() * Math.max(0, stageEl.clientWidth - canvas.offsetWidth));
}
function seeHer() {
  const on = herRoom();
  if (on !== Her.in) {
    Her.in = on;
    bodyEl.dataset.her = on ? 'in' : 'out';
    if (on && bodyEl.dataset.view !== 'chat') requestAnimationFrame(() => place(true));
  }
  const sheet = bodyEl.dataset.sheet;
  if (window.KazeRest) window.KazeRest.sleep(!Her.in || sheet === 'settings');
}
function layFoot() {
  let foot = '';
  if (bodyEl.dataset.view === 'chat' && bodyEl.dataset.body === 'on' && bodyEl.dataset.clear !== 'on' && !short.matches) {
    // (the whole strip under the last answer, across the whole width, is hers: she roams it, so nothing stands beside her)
    const zone = HER.soles + Zoom.here * (HER.scale * HER.tall + (Her.hat ? HER.hat : 0)) + HER.head;
    foot = `${Math.max(40, Math.round(zone))}px`;
  }
  if (chatEl.style.getPropertyValue('--foot') === foot) return;
  const atEnd = fromEnd() <= 28;
  if (foot) chatEl.style.setProperty('--foot', foot); else chatEl.style.removeProperty('--foot');
  if (atEnd) chatEl.scrollTop = chatEl.scrollHeight;
}
let footFrame = 0;
function footSoon() {
  if (footFrame) return;
  footFrame = requestAnimationFrame(() => { footFrame = 0; layFoot(); seeHer(); });
}
/* Where the screen is short (the keyboard is up) her display at home is as low as the screen allows, and she as much
   smaller (--fit). */
function fitHer() {
  const box = $('.empty', chatEl), rem = parseFloat(getComputedStyle(pageEl).fontSize) || 16;
  const full = (parseFloat(getComputedStyle(pageEl).getPropertyValue('--home-full')) || 31) * rem;
  const text = box ? box.getBoundingClientRect().height - parseFloat(getComputedStyle(box).paddingTop) : 0;
  let fit = Math.max(0.35, Math.min(1, (chatEl.clientHeight - text - (short.matches ? 4.5 : 3) * rem) / full));
  if (fit > 0.97) fit = 1;
  fit = Math.round(fit * 100) / 100;
  if (pageEl.style.getPropertyValue('--fit') !== String(fit)) { pageEl.style.setProperty('--fit', String(fit)); requestAnimationFrame(() => place(true)); }
  // (Albert, 15 Dec 2026: "by default, bring back the dock for her so it's clear what are her restrictions", after "there's
  // quite a bit of empty space there, where the constraint box could still extend to") her display at home is as tall as
  // the screen leaves above the words under it, never less than it was: the words sit right over the message strip
  const deck = `${Math.round(Math.max(full * fit, chatEl.clientHeight - text - (short.matches ? 4.5 : 3) * rem))}px`;
  if (pageEl.style.getPropertyValue('--home-deck') !== deck) pageEl.style.setProperty('--home-deck', deck);
  zoomHere();
}
/* Her place ends where the message strip begins (the strip grows with what is typed). */
function measureStrip() { pageEl.style.setProperty('--composer', `${$('#app').clientHeight - $('.composer').offsetTop}px`); }
/* Where her feet are, across her place, in the screen's own pixels (her emitter reads it: dock.js). */
let herAt = '';
function followHer() {
  const canvas = stageEl.firstElementChild, kaze = window.KazeAvatar;
  if (canvas && !(kaze && kaze.ragdoll && kaze.ragdoll.busy)) {
    const now = `${canvas.style.transform} ${stageEl.offsetLeft} ${getComputedStyle(herEl).getPropertyValue('--k')}`;
    if (now !== herAt) {
      herAt = now;
      const m = /translate3d\((-?[\d.]+)px/.exec(canvas.style.transform);
      const k = parseFloat(getComputedStyle(herEl).getPropertyValue('--k')) || 1;
      if (m) deckEl.dataset.x = String(Math.round((stageEl.offsetLeft + parseFloat(m[1]) + canvas.offsetWidth / 2) * k * 10) / 10);
    }
  }
  requestAnimationFrame(followHer);
}
/* What the page shows of its state, brought up to date: her line, the model and state in the bar, the switches. */
function refresh() {
  const text = plateText();
  if (plateEl.textContent !== text) plateEl.textContent = text;
  const [state, word] = stateWord();
  $('#state').dataset.state = state;
  $('#state-text').textContent = word;
  $('#state-model').textContent = modelOf(S.model).key;
  $('#state-model').hidden = S.busy || Dict.on || !keyNow();
  const kaze = window.KazeAvatar, hat = !!(kaze && typeof kaze.wearing === 'function' && kaze.wearing().includes('hat'));
  if (hat !== Her.hat) { Her.hat = hat; zoomHere(); footSoon(); }
  seeHer();
}

/* ---------- menu, sheets, chats ---------- */
/* What is open over the chat, in order (the drawer, a sheet, the question before a delete), each with its own step in
   the page's history, so that the back key (or a swipe back) closes the top one. */
const open = [];
function show(id) {
  if (Moves.menu && Moves.menu.isOpen) Moves.menu.close('sheet');
  const node = $('#' + id);
  node.hidden = false;
  if (id === 'drawer') $('#scrim').hidden = false;
  open.push(id);
  history.pushState({ kaze: id, depth: open.length }, '');
  seeView();
}
function hideTop(fromHistory) {
  const id = open.pop();
  if (!id) return;
  $('#' + id).hidden = true;
  if (id === 'drawer') { $('#scrim').hidden = true; if (Sel.on) endSelect(); }
  if (id === 'confirm') answerAsk(false, true);
  if (!fromHistory) history.back();
  seeView();
}
function closeThen(then) {
  if (!open.length) { then(); return; }
  addEventListener('popstate', () => then(), { once: true });
  hideTop();
}
window.addEventListener('popstate', (e) => {
  const depth = e.state && Number.isInteger(e.state.depth) ? e.state.depth : 0;
  if (open.length <= depth) return;
  while (open.length > depth) hideTop(true);
});

/* Deleting chats: never on one tap. A chat's bin, or "Select" (or a long press on a chat) and then the chats, or
   "Select all", and Delete; first a question that says what goes and that it cannot be undone. */
const Sel = { on: false, ids: new Set(), chats: [] };
function refreshChats() {
  const chats = Store.list();
  Sel.chats = chats;
  const listed = new Set(chats.map((c) => c.id));
  for (const id of [...Sel.ids]) if (!listed.has(id)) Sel.ids.delete(id);
  if (!chats.length) Sel.on = false;
  drawChats();
}
function chatTools() {
  const list = $('#chat-list');
  if (list._tools) return list._tools;
  const head = el('div', 'chats-head');
  const title = list.previousElementSibling?.classList.contains('drawer-title') ? list.previousElementSibling : null;
  list.before(head);
  if (title) head.append(title);
  const pick = el('button', 'chats-pick', 'Select');
  pick.onclick = () => startSelect();
  const cancel = el('button', 'chats-cancel', 'Cancel');
  cancel.setAttribute('aria-label', 'Stop selecting');
  cancel.onclick = () => endSelect();
  const count = el('span', 'chats-count');
  count.setAttribute('aria-live', 'polite');
  const all = el('button', 'chats-all');
  all.onclick = () => {
    const every = Sel.chats.length > 0 && Sel.ids.size === Sel.chats.length;
    Sel.ids = new Set(every ? [] : Sel.chats.map((c) => c.id));
    drawChats();
  };
  head.append(cancel, count, pick, all);
  const bar = el('div', 'chats-bar');
  const del = el('button', 'danger chats-delete');
  del.onclick = () => askDelete([...Sel.ids]);
  bar.append(del);
  list.after(bar);
  list._tools = { head, title, pick, cancel, count, all, bar, del };
  return list._tools;
}
function drawChats() {
  const t = chatTools(), list = $('#chat-list'), chats = Sel.chats;
  list.innerHTML = chats.length ? '' : '<li class="empty-list">Nothing yet.</li>';
  list.classList.toggle('selecting', Sel.on);
  $('#drawer').classList.toggle('selecting', Sel.on);
  for (const c of chats) {
    const li = el('li');
    li.dataset.id = c.id;
    const name = esc(c.title || 'Untitled');
    const openBtn = el('button', 'open', Sel.on ? `<span class="tick" aria-hidden="true">${icon('check')}</span>${name}` : name);
    if (Sel.on) {
      openBtn.setAttribute('role', 'checkbox');
      openBtn.setAttribute('aria-checked', String(Sel.ids.has(c.id)));
      openBtn.onclick = () => toggleSelect(c.id, li);
      li.classList.toggle('picked', Sel.ids.has(c.id));
      li.append(openBtn);
    } else {
      openBtn.onclick = () => { hideTop(); openChat(c.id); };
      const del = el('button', 'icon-btn small', icon('trash'));
      del.setAttribute('aria-label', 'Delete this chat');
      del.onclick = () => askDelete([c.id]);
      li.append(openBtn, del);
    }
    li.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!Sel.on) startSelect(c.id); });
    list.append(li);
  }
  t.title?.toggleAttribute('hidden', Sel.on);
  t.pick.hidden = Sel.on || !chats.length;
  t.cancel.hidden = t.count.hidden = t.all.hidden = t.bar.hidden = !Sel.on;
  paintTools();
}
function paintTools() {
  const t = chatTools(), n = Sel.ids.size, every = n > 0 && n === Sel.chats.length;
  t.count.textContent = n ? `${n} selected` : 'Tap the chats to delete';
  t.all.textContent = every ? 'Select none' : 'Select all';
  t.del.disabled = !n;
  t.del.textContent = !n ? 'Delete' : every && n > 1 ? `Delete all ${n} chats` : n === 1 ? 'Delete 1 chat' : `Delete ${n} chats`;
}
function startSelect(first) { Sel.on = true; Sel.ids = new Set(first ? [first] : []); drawChats(); }
function endSelect() { Sel.on = false; Sel.ids.clear(); drawChats(); }
function toggleSelect(id, li) {
  if (Sel.ids.has(id)) Sel.ids.delete(id); else Sel.ids.add(id);
  li.classList.toggle('picked', Sel.ids.has(id));
  $('button.open', li).setAttribute('aria-checked', String(Sel.ids.has(id)));
  paintTools();
}
async function askDelete(ids) {
  if (!ids.length) return false;
  const n = ids.length, every = n === Sel.chats.length && Sel.chats.every((c) => ids.includes(c.id));
  const one = n === 1 ? Sel.chats.find((c) => c.id === ids[0]) : null;
  const yes = await ask(n === 1 ? 'Delete this chat?' : every ? `Delete all ${n} chats?` : `Delete ${n} chats?`,
    n === 1 ? 'It cannot be undone.' : 'They cannot be undone.', one ? one.title || 'Untitled' : '');
  if (!yes) return false;
  dropFiles(ids);
  Store.remove(ids);
  if (ids.includes(S.chatId)) newChat();
  Sel.on = false;
  Sel.ids.clear();
  refreshChats();
  toast(n === 1 ? 'Chat deleted.' : `${n} chats deleted.`);
  return true;
}
/* The question before a delete. Cancel has the focus; the back key, a tap beside the box and Escape say no too. */
const Ask = { resolve: null, at: 0 };
function askBox() {
  let box = $('#confirm');
  if (box) return box;
  box = el('div', 'confirm', '<div class="confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text">'
    + '<h2 id="confirm-title"></h2><p id="confirm-text"></p><p class="confirm-what" id="confirm-what"></p>'
    + '<div class="confirm-buttons"><button class="ghost" data-answer="no">Cancel</button><button class="danger" data-answer="yes">Delete</button></div></div>');
  box.id = 'confirm';
  box.hidden = true;
  box.onclick = (e) => {
    const b = e.target.closest('[data-answer]');
    if (b) answerAsk(b.dataset.answer === 'yes');
    else if (!e.target.closest('.confirm-box') && performance.now() - Ask.at > 400) answerAsk(false);
  };
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') answerAsk(false); });
  document.body.append(box);
  return box;
}
function ask(title, text, what) {
  const box = askBox();
  answerAsk(false, true);
  $('#confirm-title').textContent = title;
  $('#confirm-text').textContent = text;
  $('#confirm-what').textContent = what ? `“${what}”` : '';
  $('#confirm-what').hidden = !what;
  show('confirm');
  Ask.at = performance.now();
  $('[data-answer="no"]', box).focus();
  return new Promise((resolve) => { Ask.resolve = resolve; });
}
function answerAsk(yes, closed) {
  const resolve = Ask.resolve;
  if (!resolve) return;
  Ask.resolve = null;
  if (!closed && open[open.length - 1] === 'confirm') hideTop();
  resolve(yes);
}

/* ---------- settings ---------- */
function openSettings() {
  if (open.length) { closeThen(openSettings); return; }
  paintSettings();
  show('settings');
}
function paintSettings() {
  const key = keyNow();
  $('#key-input').value = '';
  $('#key-input').placeholder = key ? `Saved: ${key.slice(0, 10)}…${key.slice(-4)}` : 'Paste the key here';
  $('#key-forget').hidden = !key;
  for (const b of $$('#set-effort button')) b.setAttribute('aria-checked', String(b.dataset.way === effortNow()));
  const lang = Kept.get('kchat.lang') || '';
  for (const b of $$('#set-lang button')) b.setAttribute('aria-checked', String(b.dataset.way === lang));
  $('#set-lang-row').hidden = !Recognition;
  $('#set-body').setAttribute('aria-checked', String(bodyOn()));
  paintSchool();
}
function paintSchool() {
  const enabled = schoolOn();
  $('#set-school').setAttribute('aria-checked', String(enabled));
  const label = school?.count === 43
    ? (enabled ? 'On · 43 skills ready' : 'Off for new chats')
    : 'Reload while online to get all 43 skills.';
  const differs = chat && chat.school != null && chat.school !== enabled;
  $('#school-status').textContent = label + (differs ? (chat.school ? ' · On in this chat' : ' · Off in this chat') : '');
}
function keyNote(text, quiet = false) {
  const note = $('#key-note');
  note.textContent = text || '';
  note.classList.toggle('quiet', quiet);
  note.hidden = !text;
}
// (the browser is asked to keep this app's storage, the key and the chats, and never clear it to free space: Safari
// grants it to an app opened from the Home Screen, which keeps its storage anyway; a plain Safari tab unused for seven
// days may otherwise lose it)
function keepStorage() {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
async function saveKey(e) {
  e.preventDefault();
  const value = $('#key-input').value.trim();
  if (!value) { keyNote(keyNow() ? 'The saved key stays. Paste a new one to change it.' : 'Paste the key first.', true); return; }
  if (!/^sk-ant-/.test(value)) { keyNote('That does not look like a Claude API key: they start with “sk-ant-”.'); return; }
  const before = keyNow();
  Kept.set('kchat.key', value);
  Claude.client = null;
  keyNote('Checking the key with Anthropic…', true);
  paintSettings();
  try {
    const client = await claude();
    await client.models.retrieve(S.model);
    keyNote('The key works. Saved on this device.', true);
    keepStorage();
  } catch (error) {
    const lib = Claude.lib;
    if (lib && error instanceof lib.AuthenticationError) {
      Kept.set('kchat.key', before || null);      // (a key Anthropic turns down is not kept: the one before stays)
      Claude.client = null;
      keyNote(before ? 'Anthropic did not accept this key, so the saved one stays. Copy the key again from the Claude Console.'
        : 'Anthropic did not accept this key, so it was not saved. Copy it again from the Claude Console.');
      paintSettings();
    } else keyNote('Saved. It could not be checked just now (no connection?), but it will be used for the next question.', true);
  }
  if (!chat) showEmpty();
  refresh();
}
function forgetKey() {
  Kept.set('kchat.key', null);
  Claude.client = null;
  keyNote('The key is removed from this device.', true);
  paintSettings();
  if (!chat) showEmpty();
  refresh();
}
function setBody(on) {
  Kept.set('kaze.her', on ? null : 'off');
  if (!on && Moves.menu && Moves.menu.isOpen) Moves.menu.close('off');
  herWhere();
  paintBody();
  if (!chat) showEmpty();
}
function paintBody() {
  const on = bodyOn();
  $('#set-body').setAttribute('aria-checked', String(on));
  $('#open-dock').toggleAttribute('hidden', !on || !window.kazeDock);
  $('#open-moves').toggleAttribute('hidden', !on || !Moves.menu);
  $('#bar-dock').toggleAttribute('hidden', !on || !window.kazeDock);
  $('#bar-moves').toggleAttribute('hidden', !on || !Moves.menu);
  $('#toggle-kaze span').textContent = on ? 'Hide Kaze' : 'Show Kaze';
}
/* Where she is drawn just now: 'on' (her visual on) or 'off' (nowhere). */
function herWhere() {
  const want = bodyOn() ? 'on' : 'off';
  if (bodyEl.dataset.body !== want) {
    const was = bodyEl.dataset.body;
    bodyEl.dataset.body = want;
    if (window.KazeBody) { if (want === 'on') window.KazeBody.on(); else if (was === 'on') window.KazeBody.off(); }
    fitHer();
    layFoot();
    seeHer();
  }
}

/* ---------- her moves (menu.js, the animation menu of her floating page and her Mac app) ----------
   Everything she can do: her doings, her teases, her faces and more, read from her each time it opens. A choice closes
   it and she does it (her life's ask, life.js). Opened from the menu, from the MOVES key in her display at home, or by
   four quick taps on her. */
const Moves = { menu: null };
function makeMoves() {
  if (Moves.menu || !window.KazeMenu) return;
  const coarse = matchMedia('(pointer: coarse)').matches;
  Moves.menu = window.KazeMenu.make({
    kaze: () => window.KazeAvatar, days: () => Life.days, touch: false,
    hint: coarse ? 'Tap outside it to close it' : 'Esc or a click outside closes it',
    where: () => {
      const canvas = stageEl.firstElementChild, app = $('#app').getBoundingClientRect();
      const r = (canvas || deckEl).getBoundingClientRect();
      return { her: [r.left, r.top, r.width, r.height], room: [app.left, app.top + 56, app.right, app.bottom] };
    },
  });
  paintBody();
}
function openMoves() {
  if (!Moves.menu || !window.KazeAvatar) return;
  if (open.length) { closeThen(openMoves); return; }
  if (bodyEl.dataset.her !== 'in') { chatEl.scrollTop = chatEl.scrollHeight; }
  requestAnimationFrame(() => Moves.menu.open());
}
window.KazeMovesOpen = openMoves;      // (hands.js: four quick taps on her)

/* ---------- wiring ---------- */
function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 168) + 'px'; }
function paintModels() {
  const box = $('#models');
  if (!box.children.length) {
    for (const m of MODELS) {
      const b = el('button');
      b.setAttribute('role', 'radio');
      b.dataset.model = m.id;
      b.textContent = m.key;
      b.title = `Claude ${m.name}`;
      b.onclick = () => { S.model = m.id; Kept.set('kchat.model', m.id); paintModels(); };
      box.append(b);
    }
  }
  $$('#models button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.model === S.model)));
  refresh();
}
function init() {
  showEmpty();
  new MutationObserver(seeView).observe(chatEl, { childList: true });
  seeView();
  new ResizeObserver(measureStrip).observe($('.composer'));
  measureStrip();
  new MutationObserver(footSoon).observe(chatEl, { childList: true, subtree: true });
  new ResizeObserver(() => { fitHer(); footSoon(); }).observe(chatEl);
  chatEl.addEventListener('scroll', seeHer, { passive: true });
  addEventListener('kaze', () => {
    const k = window.KazeAvatar;
    if (k && typeof k.setSound === 'function') { try { k.setSound(false); } catch { /* none */ } }
    requestAnimationFrame(place); paintBody(); footSoon(); startLife(); makeMoves();
  });
  requestAnimationFrame(followHer);
  setInterval(refresh, 300);
  addEventListener('online', refresh);
  addEventListener('offline', refresh);
  input.addEventListener('input', grow);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); } });
  sendBtn.onclick = () => (S.busy ? stop() : submit());
  if (Recognition) micBtn.onclick = () => Dict.toggle();
  else { micBtn.hidden = true; $('.input-row').classList.add('no-mic'); }
  $('#menu-btn').onclick = () => { refreshChats(); show('drawer'); $('#chat-list').scrollTop = 0; };
  $('#scrim').onclick = () => hideTop();
  $$('[data-close]').forEach((b) => (b.onclick = () => hideTop()));
  $('#new-chat').onclick = () => { hideTop(); newChat(); };
  $('#new-btn').onclick = () => newChat();
  $('#open-settings').onclick = openSettings;
  $('#attach-btn').onclick = () => $('#file-input').click();
  $('#file-input').onchange = (e) => { const list = [...e.target.files]; e.target.value = ''; addFiles(list); };
  input.addEventListener('paste', (e) => { const list = [...((e.clipboardData && e.clipboardData.files) || [])]; if (list.length) { e.preventDefault(); addFiles(list); } });
  addEventListener('dragover', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  addEventListener('drop', (e) => { const list = [...((e.dataTransfer && e.dataTransfer.files) || [])]; if (list.length) { e.preventDefault(); addFiles(list); } });
  $('#toggle-kaze').onclick = () => closeThen(() => setBody(!bodyOn()));
  $('#open-moves').onclick = () => closeThen(openMoves);
  $('#moves-key').onclick = openMoves;
  $('#bar-moves').onclick = openMoves;
  $('#bar-dock').onclick = () => { if (window.kazeDock) closeThen(window.kazeDock.open); };
  $('#state').onclick = () => { if (!keyNow()) openSettings(); };
  $('#key-form').addEventListener('submit', saveKey);
  $('#key-show').onclick = () => { const k = $('#key-input'); const shown = k.type === 'text'; k.type = shown ? 'password' : 'text'; $('#key-show').textContent = shown ? 'Show' : 'Hide'; };
  $('#key-forget').onclick = forgetKey;
  $$('#set-effort button').forEach((b) => (b.onclick = () => { Kept.set('kchat.effort', b.dataset.way); paintSettings(); }));
  $$('#set-lang button').forEach((b) => (b.onclick = () => { Kept.set('kchat.lang', b.dataset.way || null); paintSettings(); }));
  $('#set-body').onclick = () => setBody(!bodyOn());
  $('#set-school').onclick = () => { Kept.set('kchat.school', schoolOn() ? 'off' : null); paintSchool(); };
  if (school) school.ready.then(paintSchool);
  $('#wordmark').onclick = glitch;
  paintModels();
  paintBody();
  refreshChats();
  // (the address with #settings opens Settings at once: where the key is typed, never anywhere else)
  if (location.hash === '#settings') { history.replaceState(null, '', location.pathname + location.search); openSettings(); setTimeout(() => $('#key-input').focus(), 400); }
  if (keyNow()) keepStorage();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
}
init();
