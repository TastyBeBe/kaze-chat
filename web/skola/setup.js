'use strict';
// A separate public guide. No account data, app storage or third party scripts.
(() => {
  const language = document.getElementById('language');
  const status = document.getElementById('status');
  const labels = Array.from(document.querySelectorAll('[data-cs]'), el => [el, el.textContent]);
  let cs = (navigator.language || '').startsWith('cs');
  let timer;
  function paint() {
    document.documentElement.lang = cs ? 'cs' : 'en';
    document.title = (cs ? 'Školní asistent' : 'School assistant') + ' · Kaze';
    for (const [el, en] of labels) el.textContent = cs ? el.dataset.cs : en;
    language.textContent = cs ? 'English' : 'Česky';
    language.lang = cs ? 'en' : 'cs';
    language.hidden = false;
    status.textContent = '';
  }
  language.onclick = () => { cs = !cs; paint(); };
  paint();
  function note(message) {
    status.textContent = message;
    clearTimeout(timer);
    timer = setTimeout(() => { status.textContent = ''; }, 4500);
  }
  // Preload so that Safari sees a direct user gesture when copy is tapped.
  for (const button of document.querySelectorAll('[data-copy]')) {
    fetch(button.dataset.copy).then(response => {
      if (!response.ok) throw new Error('Use download');
      return response.text();
    }).then(text => {
      const value = text.trim();
      if (!value || value.startsWith('<')) return;
      button.hidden = false;
      button.onclick = async () => {
        try {
          await navigator.clipboard.writeText(value);
          note(cs ? 'Zkopírováno. Vlož celý text do aplikace.' : 'Copied. Paste the full text in the app.');
        } catch {
          const actions = button.parentElement;
          let box = actions.parentElement.querySelector('textarea[aria-label="' + button.dataset.copy + '"]');
          if (!box) {
            box = document.createElement('textarea');
            box.rows = 7;
            box.readOnly = true;
            box.value = value;
            box.setAttribute('aria-label', button.dataset.copy);
            actions.after(box);
          }
          box.focus();
          box.select();
          box.setSelectionRange(0, value.length);
          note(cs ? 'Text je vybraný. Použij Kopírovat.' : 'The text is selected. Tap Copy.');
        }
      };
    }).catch(() => { /* The adjacent file link works without clipboard support. */ });
  }
})();
