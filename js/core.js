/* Core runtime: safe storage, state, XP/levels, badges, UI helpers. */
(function () {
  'use strict';
  const CSA = (window.CSA = window.CSA || {});

  // ---------- icons ----------
  // CSA.icon(iconName) returns an inline SVG string (icons bundled by tools/build.mjs into js/icons.js).
  // Static markup can use an <i> element with a data-icon attribute; those are filled in automatically.
  const ICONS = window.CSA_ICONS || {};
  CSA.icon = (name, cls) => {
    let inner = ICONS[name];
    if (!inner) { console.error('[CSA] missing icon: ' + name); inner = ICONS.circle || ''; }
    return `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  };
  const I = CSA.icon;
  const paintIcons = (root) => {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('i[data-icon]:not([data-painted])').forEach((el) => { el.setAttribute('data-painted', ''); el.innerHTML = I(el.getAttribute('data-icon')); });
  };
  CSA.paintIcons = paintIcons;
  if (window.MutationObserver) {
    new MutationObserver((muts) => { for (const m of muts) m.addedNodes.forEach((n) => { if (n.nodeType === 1) { if (n.matches && n.matches('i[data-icon]')) paintIcons(n.parentNode); else paintIcons(n); } }); })
      .observe(document.documentElement, { childList: true, subtree: true });
  }
  document.addEventListener('DOMContentLoaded', () => paintIcons(document));

  // ---------- safe storage (falls back to memory if localStorage is blocked/full) ----------
  const mem = {};
  const store = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem('csa:' + key);
        return raw == null ? (key in mem ? mem[key] : fallback) : JSON.parse(raw);
      } catch (e) { return key in mem ? mem[key] : fallback; }
    },
    set(key, value) {
      mem[key] = value;
      try { window.localStorage.setItem('csa:' + key, JSON.stringify(value)); } catch (e) { /* memory only */ }
    },
    remove(key) { delete mem[key]; try { window.localStorage.removeItem('csa:' + key); } catch (e) {} },
    clearAll() {
      Object.keys(mem).forEach((k) => delete mem[k]);
      try { Object.keys(localStorage).filter((k) => k.startsWith('csa:')).forEach((k) => localStorage.removeItem(k)); } catch (e) {}
    },
  };
  CSA.store = store;

  // ---------- helpers ----------
  CSA.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  CSA.$ = (sel, root) => (root || document).querySelector(sel);
  CSA.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  CSA.shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  CSA.today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  CSA.daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  CSA.strip = (html) => String(html || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  CSA.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      try {
        const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
      } catch (e2) { return false; }
    }
  };

  const content = window.CSA_CONTENT || { modules: [], quizzes: [], cards: [] };
  CSA.content = content;
  CSA.extras = window.CSA_EXTRAS || {};
  CSA.moduleById = (id) => content.modules.find((m) => m.id === id);
  CSA.allLessons = () => content.modules.flatMap((m) => m.lessons.map((l) => ({ m, l })));

  // ---------- state ----------
  const defaults = {
    name: '', xp: 0, completed: {}, quiz: {}, games: {}, badges: {}, streak: 0, lastDay: '',
    days: {}, cards: {}, last: null, terminal: { missions: {} }, notes: {}, steps: {}, agreed: false, createdAt: CSA.today(),
  };
  let state = Object.assign({}, defaults, store.get('state', {}));
  CSA.state = () => state;
  CSA.save = () => store.set('state', state);
  CSA.settings = Object.assign({ theme: 'light', accentName: 'pine', font: 'default', size: 16, motion: 'auto', sound: false }, store.get('settings', {}));
  // Saves from an older design start on the new default look once; other settings are kept.
  if (CSA.settings.look !== 5) { if (CSA.settings.theme !== 'contrast') CSA.settings.theme = 'light'; CSA.settings.accentName = 'pine'; CSA.settings.look = 5; }
  if (!['light', 'dark', 'paper', 'contrast'].includes(CSA.settings.theme)) CSA.settings.theme = 'light';
  if (!['pine', 'harbour', 'plum', 'clay', 'graphite'].includes(CSA.settings.accentName)) CSA.settings.accentName = 'pine';
  if (!['default', 'readable', 'system', 'mono'].includes(CSA.settings.font)) CSA.settings.font = 'default';
  delete CSA.settings.accent;
  CSA.saveSettings = () => store.set('settings', CSA.settings);

  // ---------- levels ----------
  const RANKS = ['Green Hat', 'Curious Clicker', 'Packet Peeker', 'Terminal Tamer', 'Port Scanner', 'Log Reader', 'Hash Hunter',
    'Firewall Builder', 'Threat Hunter', 'Bug Finder', 'Blue Team Pro', 'Red Team Pro', 'Purple Wizard', 'Security Architect', 'Cyber Legend'];
  CSA.levelFor = (xp) => {
    // level n starts at 60 * n * (n - 1) XP: 0, 120, 360, 720, 1200 ...
    let lvl = 1; while (60 * (lvl + 1) * lvl <= xp) lvl++;
    const start = 60 * lvl * (lvl - 1); const next = 60 * (lvl + 1) * lvl;
    return { level: lvl, rank: RANKS[Math.min(lvl - 1, RANKS.length - 1)], progress: (xp - start) / (next - start), toNext: next - xp };
  };

  // ---------- streaks ----------
  CSA.touchDay = () => {
    const t = CSA.today();
    if (state.lastDay === t) return;
    if (state.lastDay && CSA.daysBetween(state.lastDay, t) === 1) state.streak += 1;
    else state.streak = 1;
    state.lastDay = t;
    state.days[t] = (state.days[t] || 0);
    CSA.save();
  };

  // ---------- XP ----------
  CSA.addXP = (n) => { // points are recorded quietly and shown on the Progress page
    if (!n) return;
    const before = CSA.levelFor(state.xp).level;
    state.xp += n;
    const t = CSA.today(); state.days[t] = (state.days[t] || 0) + n;
    CSA.save();
    const after = CSA.levelFor(state.xp);
    if (after.level > before) {
      setTimeout(() => CSA.toast(`Level ${after.level} reached: ${after.rank}`, 'good'), 400);
    }
    CSA.checkBadges();
    CSA.emit('state');
  };

  // ---------- tiny event bus ----------
  const listeners = {};
  CSA.on = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };
  CSA.emit = (ev, data) => { (listeners[ev] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } }); };

  // ---------- badges ----------
  const lessonsDone = () => Object.keys(state.completed).length;
  const modulesDone = () => content.modules.filter((m) => m.lessons.length && m.lessons.every((l) => state.completed[m.id + '/' + l.id])).length;
  const quizRight = () => Object.values(state.quiz).filter((q) => q.ok).length;
  const gamesPlayed = () => Object.keys(state.games).length;
  const cardsLearned = () => Object.values(state.cards).filter((c) => c.box >= 3).length;
  CSA.BADGES = [
    { id: 'agree', icon: 'handshake', name: 'Oath Taker', desc: 'Accepted the ethical hacker oath', test: () => state.agreed },
    { id: 'first', icon: 'footprints', name: 'First Steps', desc: 'Complete your first lesson', test: () => lessonsDone() >= 1 },
    { id: 'ten', icon: 'book-open', name: 'Bookworm', desc: 'Complete 10 lessons', test: () => lessonsDone() >= 10 },
    { id: 'thirty', icon: 'library', name: 'Scholar', desc: 'Complete 30 lessons', test: () => lessonsDone() >= 30 },
    { id: 'module', icon: 'medal', name: 'Module Master', desc: 'Finish a whole module', test: () => modulesDone() >= 1 },
    { id: 'five-mods', icon: 'award', name: 'Specialist', desc: 'Finish 5 modules', test: () => modulesDone() >= 5 },
    { id: 'all', icon: 'crown', name: 'Graduate', desc: 'Finish every module', test: () => modulesDone() >= content.modules.length },
    { id: 'quiz10', icon: 'zap', name: 'Quick Thinker', desc: 'Answer 10 quiz questions correctly', test: () => quizRight() >= 10 },
    { id: 'quiz50', icon: 'brain', name: 'Big Brain', desc: 'Answer 50 quiz questions correctly', test: () => quizRight() >= 50 },
    { id: 'streak3', icon: 'flame', name: 'On Fire', desc: '3-day learning streak', test: () => state.streak >= 3 },
    { id: 'streak7', icon: 'mountain', name: 'Unstoppable', desc: '7-day learning streak', test: () => state.streak >= 7 },
    { id: 'cards20', icon: 'layers', name: 'Memory Palace', desc: 'Move 20 flashcards to box 3+', test: () => cardsLearned() >= 20 },
    { id: 'gamer', icon: 'gamepad-2', name: 'Gamer', desc: 'Play 3 different games', test: () => gamesPlayed() >= 3 },
    { id: 'allgames', icon: 'joystick', name: 'Arcade Champion', desc: 'Play every game', test: () => gamesPlayed() >= (CSA.GAME_COUNT || 99) },
    { id: 'terminal', icon: 'square-terminal', name: 'Shell Shocked', desc: 'Complete 3 terminal missions', test: () => Object.keys(state.terminal.missions || {}).length >= 3 },
    { id: 'rooted', icon: 'flag', name: 'Mission Complete', desc: 'Complete every terminal mission', test: () => Object.keys(state.terminal.missions || {}).length >= (CSA.MISSION_COUNT || 99) },
    { id: 'coder', icon: 'code-xml', name: 'Coder', desc: 'Run code in the playground', test: () => !!state.ranCode },
    { id: 'toolsmith', icon: 'toolbox', name: 'Toolsmith', desc: 'Generate a strong password', test: () => !!state.generated },
    { id: 'lvl5', icon: 'rocket', name: 'Rising Star', desc: 'Reach level 5', test: () => CSA.levelFor(state.xp).level >= 5 },
    { id: 'lvl10', icon: 'sparkles', name: 'Cyber Pro', desc: 'Reach level 10', test: () => CSA.levelFor(state.xp).level >= 10 },
  ];
  CSA.checkBadges = () => {
    for (const b of CSA.BADGES) {
      if (!state.badges[b.id]) {
        let ok = false; try { ok = b.test(); } catch (e) {}
        if (ok) {
          state.badges[b.id] = CSA.today(); CSA.save();
          setTimeout(() => CSA.toast(`Badge earned: ${b.name}`, 'good'), 700);
        }
      }
    }
  };

  // ---------- toasts ----------
  CSA.toast = (msg, kind, icon) => {
    const root = document.getElementById('toasts'); if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = `${I(icon || (kind === 'bad' ? 'circle-alert' : kind === 'good' ? 'circle-check' : 'info'))}<span>${CSA.esc(msg)}</span>`;
    root.appendChild(el);
    while (root.children.length > 2) root.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, 2800);
  };

  // ---------- modal ----------
  CSA.modal = (html, opts = {}) => {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-back"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
    const back = root.firstChild;
    const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); };
    const onKey = (e) => { if (e.key === 'Escape' && !opts.locked) close(); };
    document.addEventListener('keydown', onKey);
    if (!opts.locked) back.addEventListener('click', (e) => { if (e.target === back) close(); });
    CSA.$$('[data-close]', back).forEach((b) => b.addEventListener('click', close));
    const first = back.querySelector('button, input, a'); if (first) setTimeout(() => first.focus(), 50);
    return { el: back, close };
  };

  // ---------- small sound effects (off by default) ----------
  let actx = null;
  CSA.beep = (kind) => {
    if (!CSA.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(); const g = actx.createGain();
      o.type = 'sine'; o.frequency.value = kind === 'good' ? 880 : kind === 'bad' ? 220 : 520;
      g.gain.setValueAtTime(0.08, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.25);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.25);
    } catch (e) {}
  };

  // ---------- spaced repetition (Leitner) ----------
  const INTERVALS = [0, 0, 1, 3, 7, 16]; // index = box (1..5)
  CSA.srs = {
    card(id) { return state.cards[id]; },
    add(id) { if (!state.cards[id]) { state.cards[id] = { box: 1, due: CSA.today(), seen: 0 }; CSA.save(); } },
    grade(id, ok) {
      const c = state.cards[id] || { box: 1, due: CSA.today(), seen: 0 };
      c.box = ok ? Math.min(5, c.box + 1) : 1; c.seen++;
      const d = new Date(); d.setDate(d.getDate() + INTERVALS[c.box]);
      c.due = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      state.cards[id] = c; CSA.save();
    },
    due() { const t = CSA.today(); return content.cards.filter((c) => state.cards[c.id] && state.cards[c.id].due <= t); },
    boxes() { const b = [0, 0, 0, 0, 0]; Object.values(state.cards).forEach((c) => { b[Math.max(1, Math.min(5, c.box)) - 1]++; }); return b; },
  };

  // ---------- global error safety net ----------
  window.addEventListener('error', (e) => { console.error('[CSA]', e.error || e.message); });
  window.addEventListener('unhandledrejection', (e) => { console.error('[CSA] promise', e.reason); });
})();
