/* Page renderers: home, path, module, lesson, review, glossary, certs, resources, science, profile, settings, legal. */
(function () {
  'use strict';
  const CSA = window.CSA;
  const { esc, $, $$ } = CSA;
  const I = CSA.icon;
  const C = CSA.content;

  const key = (m, l) => m + '/' + l;
  const modProgress = (m) => { const st = CSA.state(); const done = m.lessons.filter((l) => st.completed[key(m.id, l.id)]).length; return { done, total: m.lessons.length, pct: m.lessons.length ? Math.round((done / m.lessons.length) * 100) : 0 }; };
  CSA.modProgress = modProgress;
  const nextLesson = () => {
    const st = CSA.state();
    if (st.last) { const m = CSA.moduleById(st.last.m); const l = m && m.lessons.find((x) => x.id === st.last.l); if (m && l && !st.completed[key(m.id, l.id)]) return { m, l }; }
    for (const m of C.modules) for (const l of m.lessons) if (!st.completed[key(m.id, l.id)]) return { m, l };
    return null;
  };
  const tile = (icon, color, cls) => `<span class="tile ${cls || ''}" style="--tc:${color || 'var(--accent)'}">${I(icon)}</span>`;
  const ring = (pct, size) => `<span class="ring" style="--p:${pct}${size ? `;--rs:${size}px` : ''}"><span>${pct}%</span></span>`;
  // Shared page header: icon tile, small label, title, intro.
  const pageHead = (icon, kicker, title, intro) => `<header class="page-head fade-in">${tile(icon, 'var(--accent)', 'tile-lg')}<div><div class="kicker">${kicker}</div><h1>${title}</h1>${intro ? `<p>${intro}</p>` : ''}</div></header>`;
  CSA.pageHead = pageHead;
  CSA.tile = tile;
  const moduleCard = (m, i) => {
    const p = modProgress(m);
    return `<a class="module-card" href="#/m/${m.id}" style="--mc:${m.color}"><div class="mc-top">${tile(m.icon, m.color)}${ring(p.pct)}</div>
      <h3>${i != null ? `<span class="mc-num">Module ${i + 1}</span>` : ''}${esc(m.title)}</h3><p>${esc(m.summary)}</p>
      <div class="mc-foot"><span class="chip">${esc(m.level)}</span><span>${m.lessons.length} lessons · about ${m.lessons.reduce((a, l) => a + l.minutes, 0)} min</span></div></a>`;
  };

  // The home illustration: a shield guarding a small network, drawn in the theme's colours.
  const heroArt = () => `<svg class="hero-art" viewBox="0 0 420 360" role="img" aria-label="Illustration: a shield protecting a network of devices">
    <defs>
      <linearGradient id="ha-shield" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="color-mix(in srgb, var(--accent) 55%, var(--accent2))"/></linearGradient>
      <radialGradient id="ha-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="210" cy="180" r="170" fill="url(#ha-glow)"/>
    <g class="ha-orbit" fill="none" stroke="var(--border-strong)" stroke-width="1.5"><circle cx="210" cy="180" r="140" stroke-dasharray="3 9"/><circle cx="210" cy="180" r="104"/></g>
    <g stroke="var(--border-strong)" stroke-width="2" fill="none" class="ha-links"><path d="M74 96 150 140"/><path d="M350 92 272 138"/><path d="M62 262 150 222"/><path d="M362 244 272 222"/><path d="M210 18v52"/></g>
    <g class="ha-nodes">
      <g transform="translate(46 70)"><rect width="56" height="44" rx="10" fill="var(--panel-solid)" stroke="var(--border-strong)"/><rect x="10" y="10" width="36" height="18" rx="3" fill="var(--bg2)"/><rect x="20" y="32" width="16" height="4" rx="2" fill="var(--muted)"/></g>
      <g transform="translate(326 66)"><rect width="50" height="52" rx="10" fill="var(--panel-solid)" stroke="var(--border-strong)"/><rect x="10" y="10" width="30" height="7" rx="2" fill="var(--bg2)"/><rect x="10" y="22" width="30" height="7" rx="2" fill="var(--bg2)"/><rect x="10" y="34" width="30" height="7" rx="2" fill="var(--bg2)"/><circle cx="36" cy="13.5" r="2" fill="var(--good)"/><circle cx="36" cy="25.5" r="2" fill="var(--good)"/><circle cx="36" cy="37.5" r="2" fill="var(--good)"/></g>
      <g transform="translate(36 244)"><rect width="36" height="56" rx="9" fill="var(--panel-solid)" stroke="var(--border-strong)"/><rect x="6" y="8" width="24" height="34" rx="3" fill="var(--bg2)"/><circle cx="18" cy="48" r="3" fill="var(--muted)"/></g>
      <g transform="translate(352 222)"><rect width="52" height="40" rx="10" fill="var(--panel-solid)" stroke="var(--border-strong)"/><path d="M14 26a12 12 0 0 1 24 0" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/><path d="M20 26a6 6 0 0 1 12 0" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/></g>
      <g transform="translate(186 0)"><circle cx="24" cy="18" r="18" fill="var(--panel-solid)" stroke="var(--border-strong)"/><path d="M14 18h20M24 8c5 5 5 15 0 20M24 8c-5 5-5 15 0 20" fill="none" stroke="var(--muted)" stroke-width="2"/></g>
    </g>
    <g class="ha-shield">
      <path d="M210 70 140 98v58c0 54 30 92 70 106 40-14 70-52 70-106V98l-70-28z" fill="url(#ha-shield)"/>
      <path d="M210 70v192c40-14 70-52 70-106V98l-70-28z" fill="#000" opacity=".18"/>
      <rect x="184" y="150" width="52" height="42" rx="8" fill="var(--on-accent)"/>
      <path d="M194 150v-12a16 16 0 0 1 32 0v12" fill="none" stroke="var(--on-accent)" stroke-width="7"/>
      <circle cx="210" cy="168" r="6" fill="url(#ha-shield)"/><rect x="207" y="170" width="6" height="12" rx="3" fill="url(#ha-shield)"/>
    </g>
    <g class="ha-badge ha-b1" transform="translate(244 300)"><rect width="128" height="38" rx="12" fill="var(--panel-solid)" stroke="var(--border-strong)"/><circle cx="20" cy="19" r="9" fill="var(--good)"/><path d="m16 19 3 3 5-6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="38" y="12" width="70" height="6" rx="3" fill="var(--text)" opacity=".8"/><rect x="38" y="23" width="48" height="5" rx="2.5" fill="var(--muted)" opacity=".7"/></g>
    <g class="ha-badge ha-b2" transform="translate(20 168)"><rect width="112" height="38" rx="12" fill="var(--panel-solid)" stroke="var(--border-strong)"/><circle cx="20" cy="19" r="9" fill="var(--warn)"/><rect x="18.8" y="13" width="2.4" height="7" rx="1.2" fill="#fff"/><circle cx="20" cy="23.5" r="1.4" fill="#fff"/><rect x="38" y="12" width="58" height="6" rx="3" fill="var(--text)" opacity=".8"/><rect x="38" y="23" width="40" height="5" rx="2.5" fill="var(--muted)" opacity=".7"/></g>
  </svg>`;

  // ---------- HOME ----------
  CSA.pages = {};
  CSA.pages.home = function (main) {
    const st = CSA.state(); const lv = CSA.levelFor(st.xp); const nx = nextLesson(); const due = CSA.srs.due().length;
    const totalLessons = C.modules.reduce((a, m) => a + m.lessons.length, 0); const done = Object.keys(st.completed).length;
    const greeting = (() => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; })();
    const stat = (icon, value, label, color) => `<div class="stat">${tile(icon, color)}<div><b>${value}</b><span>${label}</span></div></div>`;
    main.innerHTML = `
      <section class="hero fade-in">
        <div class="hero-copy">
          <div class="kicker">${greeting}${st.name ? ', ' + esc(st.name) : ''}</div>
          <h1>Understand attacks. Build defences. Start from zero.</h1>
          <p>A complete, hands-on path into cybersecurity: ${C.modules.length} modules from Linux and networking to web security, defence and certifications, with labs, games and memory techniques built in.</p>
          <div class="row hero-cta">
            ${nx ? `<a class="btn btn-primary btn-lg" href="#/l/${nx.m.id}/${nx.l.id}">${done ? 'Continue learning' : 'Start the first lesson'}${I('arrow-right')}</a>` : `<a class="btn btn-primary btn-lg" href="#/certs">${I('graduation-cap')}Get your certificate</a>`}
            <a class="btn btn-ghost btn-lg" href="#/learn">${I('map')}View the path</a>
          </div>
          <ul class="hero-points"><li>${I('circle-check')}${totalLessons} lessons</li><li>${I('circle-check')}${C.quizzes.length} quick checks</li><li>${I('circle-check')}Safe simulated labs</li></ul>
        </div>
        ${heroArt()}
      </section>
      <div class="stats-row stagger">
        ${stat('medal', lv.level, 'Level · ' + esc(lv.rank), 'var(--accent)')}
        ${stat('star', st.xp.toLocaleString(), 'XP earned', 'var(--warn)')}
        ${stat('flame', st.streak, 'Day streak', '#f97316')}
        ${stat('book-open-check', `${done}/${totalLessons}`, 'Lessons done', 'var(--good)')}
        ${stat('layers', due, 'Cards to review', 'var(--accent2)')}
      </div>
      ${nx ? `<a class="continue-card fade-in" href="#/l/${nx.m.id}/${nx.l.id}" style="--mc:${nx.m.color}">${tile(nx.m.icon, nx.m.color, 'tile-lg')}
        <div class="cc-body"><div class="kicker">Up next · ${esc(nx.m.title)}</div><h3>${esc(nx.l.title)}</h3><span class="muted small">About ${nx.l.minutes} min · quick checks, flashcards and hands-on practice</span></div>
        <span class="btn btn-primary">Resume${I('arrow-right')}</span></a>` : ''}
      <div class="grid grid-3 quick-row">
        <a class="quick-card" href="#/review">${tile('layers', 'var(--accent2)')}<div><h3>Daily review</h3><p>${due ? `${due} card${due > 1 ? 's' : ''} ready. Five minutes keeps everything fresh.` : 'No cards due. Finish lessons to add flashcards.'}</p></div>${I('chevron-right', 'qc-go')}</a>
        <a class="quick-card" href="#/game/mix">${tile('shuffle', 'var(--good)')}<div><h3>60-second Daily Mix</h3><p>Random questions from every module: the fastest workout.</p></div>${I('chevron-right', 'qc-go')}</a>
        <a class="quick-card" href="#/tools/gen">${tile('key-round', 'var(--warn)')}<div><h3>Password generator</h3><p>Create a strong password or passphrase right now.</p></div>${I('chevron-right', 'qc-go')}</a>
      </div>
      <div class="section-title"><h2>All modules</h2><a href="#/learn">See the learning path${I('arrow-right')}</a></div>
      <div class="grid grid-3 stagger">${C.modules.map((m, i) => moduleCard(m, i)).join('')}</div>
      <div class="disclaimer-strip">${I('scale')}<span><b>Educational content.</b> Practise only on systems you own or have written permission to test. We are not responsible for any unethical or illegal use. <a href="#/legal">Read the full disclaimer</a>.</span></div>`;
  };

  // ---------- LEARNING PATH ----------
  CSA.pages.learn = function (main) {
    const tracks = [
      ['compass', 'Foundations', ['start', 'foundations', 'hats']],
      ['network', 'Linux and networks', ['linux-setup', 'linux-cli', 'networking', 'protocols']],
      ['lock-keyhole', 'Cryptography and identity', ['crypto', 'passwords']],
      ['crosshair', 'How attacks work', ['attacks', 'social', 'web']],
      ['shield-check', 'Defence and hardening', ['defense', 'secure-network', 'secure-apps', 'secure-db']],
      ['briefcase', 'Practice and career', ['ethical-hacking', 'projects', 'careers']],
    ];
    let n = 0;
    main.innerHTML = pageHead('map', 'Your roadmap', 'Learning path', 'Follow the modules in order: each one builds on the last. Finish a module to earn a badge, and finish them all for your completion certificate.')
      + tracks.map(([ic, t, ids]) => `<h2 class="track-title">${I(ic)}${t}</h2><div class="path">${ids.map((id) => { const m = CSA.moduleById(id); if (!m) return ''; n++; const p = modProgress(m);
        return `<div class="path-node ${p.pct === 100 ? 'done' : ''}" style="--mc:${m.color}"><span class="path-dot">${p.pct === 100 ? I('check') : n}</span>${moduleCard(m, n - 1)}</div>`; }).join('')}</div>`).join('');
  };

  // ---------- MODULE ----------
  CSA.pages.module = function (main, id) {
    const m = CSA.moduleById(id); if (!m) return CSA.notFound(main);
    const st = CSA.state(); const p = modProgress(m); const idx = C.modules.indexOf(m);
    main.innerHTML = `<nav class="crumbs fade-in"><a href="#/learn">Learning path</a>${I('chevron-right')}<span>${esc(m.title)}</span></nav>
      <section class="module-hero fade-in" style="--mc:${m.color}"><div class="mh-top">${tile(m.icon, m.color, 'tile-xl')}<div class="mh-text"><div class="kicker">Module ${idx + 1} · ${esc(m.level)}</div><h1>${esc(m.title)}</h1><p class="muted">${esc(m.summary)}</p></div>
        ${ring(p.pct, 78)}</div>
        <div class="prose">${m.intro}</div></section>
      <div class="lesson-list stagger" style="--mc:${m.color}">${m.lessons.map((l, i) => { const d = st.completed[key(m.id, l.id)]; return `<a class="lesson-item ${d ? 'done' : ''}" href="#/l/${m.id}/${l.id}"><span class="li-num">${d ? I('check') : i + 1}</span><span class="li-title">${esc(l.title)}</span><span class="muted small">${I('clock')}${l.minutes} min</span>${I('chevron-right', 'li-go')}</a>`; }).join('')}</div>
      <div class="lesson-nav">${idx > 0 ? `<a class="btn btn-ghost" href="#/m/${C.modules[idx - 1].id}">${I('arrow-left')}${esc(C.modules[idx - 1].title)}</a>` : '<span></span>'}${idx < C.modules.length - 1 ? `<a class="btn btn-ghost" href="#/m/${C.modules[idx + 1].id}">${esc(C.modules[idx + 1].title)}${I('arrow-right')}</a>` : ''}</div>`;
  };

  // ---------- LESSON ----------
  CSA.pages.lesson = function (main, mid, lid) {
    const m = CSA.moduleById(mid); const li = m ? m.lessons.findIndex((l) => l.id === lid) : -1;
    if (li < 0) return CSA.notFound(main);
    const l = m.lessons[li]; const st = CSA.state();
    st.last = { m: m.id, l: l.id }; CSA.save();
    const prev = li > 0 ? { m, l: m.lessons[li - 1] } : (() => { const pm = C.modules[C.modules.indexOf(m) - 1]; return pm ? { m: pm, l: pm.lessons[pm.lessons.length - 1] } : null; })();
    const next = li < m.lessons.length - 1 ? { m, l: m.lessons[li + 1] } : (() => { const nm = C.modules[C.modules.indexOf(m) + 1]; return nm ? { m: nm, l: nm.lessons[0] } : null; })();
    const done = !!st.completed[key(m.id, l.id)];
    main.innerHTML = `<div class="read-progress" id="rp"></div>
      <div class="lesson-layout"><article class="fade-in" style="--mc:${m.color}">
        <nav class="crumbs"><a href="#/learn">Path</a>${I('chevron-right')}<a href="#/m/${m.id}">${esc(m.title)}</a>${I('chevron-right')}<span>Lesson ${li + 1} of ${m.lessons.length}</span></nav>
        <h1>${esc(l.title)}</h1>
        <div class="lesson-meta"><span class="chip accent">${I('clock')}About ${l.minutes} min</span><span class="chip">${I('signal')}${esc(m.level)}</span>${done ? `<span class="chip good">${I('circle-check')}Completed</span>` : ''}<button class="chip chip-btn" id="speak">${I('volume-2')}<span>Listen</span></button></div>
        <div class="prose" id="prose">${l.html}</div>
        <div class="complete-box" id="complete-box"></div>
        <div class="lesson-nav">${prev ? `<a class="btn btn-ghost" href="#/l/${prev.m.id}/${prev.l.id}">${I('arrow-left')}<span>${esc(prev.l.title)}</span></a>` : '<span></span>'}${next ? `<a class="btn btn-ghost" href="#/l/${next.m.id}/${next.l.id}"><span>${esc(next.l.title)}</span>${I('arrow-right')}</a>` : ''}</div>
      </article><aside class="toc" id="toc"></aside></div>`;
    const prose = $('#prose', main);
    CSA.hydrate(prose, m, l);
    // table of contents
    const hs = $$('h2', prose);
    $('#toc', main).innerHTML = hs.length ? `<b>On this page</b>${hs.map((h) => `<a href="#" data-to="${h.id}">${esc(h.textContent)}</a>`).join('')}` : '';
    $$('#toc a', main).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const t = document.getElementById(a.dataset.to); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
    // completion
    const box = $('#complete-box', main);
    const drawBox = () => {
      const isDone = !!CSA.state().completed[key(m.id, l.id)];
      box.classList.toggle('is-done', isDone);
      box.innerHTML = isDone
        ? `<div class="cb-ic">${I('party-popper')}</div><h3>Lesson complete</h3><p class="muted">Flashcards from this lesson are now in your review deck.</p>${next ? `<a class="btn btn-primary" href="#/l/${next.m.id}/${next.l.id}">Next: ${esc(next.l.title)}${I('arrow-right')}</a>` : `<a class="btn btn-primary" href="#/certs">${I('graduation-cap')}Claim your certificate</a>`}`
        : `<div class="cb-ic">${I('flag')}</div><h3>Finished reading?</h3><p class="muted">Try the quick checks above first, then mark the lesson complete to earn XP and add its flashcards to your review deck.</p><button class="btn btn-primary" id="mark">${I('check')}Mark lesson complete (+25 XP)</button>`;
      const mark = $('#mark', box);
      if (mark) mark.addEventListener('click', () => {
        const s = CSA.state(); s.completed[key(m.id, l.id)] = CSA.today();
        C.cards.filter((c) => c.module === m.id && c.lesson === l.id).forEach((c) => CSA.srs.add(c.id));
        CSA.save(); CSA.addXP(25, 'Lesson complete'); CSA.beep('good');
        const mp = modProgress(m);
        if (mp.pct === 100) { CSA.confetti(); CSA.addXP(100, 'Module complete'); CSA.toast(`Module complete: ${m.title}`, 'good', 'medal'); }
        drawBox(); CSA.emit('state');
      });
    };
    drawBox();
    // reading progress + toc highlight
    const onScroll = () => {
      const rp = $('#rp'); if (!rp) return;
      const r = prose.getBoundingClientRect(); const total = r.height - innerHeight * 0.6; const pct = Math.max(0, Math.min(100, ((-r.top) / Math.max(1, total)) * 100));
      rp.style.width = pct + '%';
      let cur = null; for (const h of hs) if (h.getBoundingClientRect().top < 140) cur = h.id;
      $$('#toc a', main).forEach((a) => a.classList.toggle('on', a.dataset.to === cur));
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    // text-to-speech
    const sp = $('#speak', main); const spLabel = $('span', sp);
    if (!('speechSynthesis' in window)) sp.remove();
    else sp.addEventListener('click', () => {
      if (speechSynthesis.speaking) { speechSynthesis.cancel(); spLabel.textContent = 'Listen'; return; }
      const clone = prose.cloneNode(true); $$('pre, .quiz, .flash-grid, .try-box, .code-block, svg', clone).forEach((n) => n.remove());
      const u = new SpeechSynthesisUtterance(clone.textContent.replace(/\s+/g, ' ').slice(0, 12000)); u.rate = 1.02; u.onend = () => { spLabel.textContent = 'Listen'; };
      speechSynthesis.speak(u); spLabel.textContent = 'Stop';
    });
    CSA.onLeave(() => { window.removeEventListener('scroll', onScroll); try { speechSynthesis.cancel(); } catch (e) {} });
  };

  // ---------- hydrate interactive lesson blocks ----------
  CSA.hydrate = function (root, m, l) {
    const st = CSA.state();
    $$('.btn-copy', root).forEach((b) => b.addEventListener('click', async () => {
      const code = b.closest('.code-block').querySelector('code').innerText; const label = $('span', b);
      if (await CSA.copy(code)) { label.textContent = 'Copied'; b.classList.add('ok'); setTimeout(() => { label.textContent = 'Copy'; b.classList.remove('ok'); }, 1500); }
      else CSA.toast('Could not copy. Select the text manually.', 'bad');
    }));
    $$('.btn-play', root).forEach((b) => b.addEventListener('click', () => CSA.playgroundLoad(b.dataset.play, b.closest('.code-block').querySelector('code').innerText)));
    $$('.reveal-btn', root).forEach((b) => b.addEventListener('click', () => { const a = b.nextElementSibling; a.hidden = false; b.remove(); }));
    $$('.quiz', root).forEach((q) => {
      const qid = q.dataset.qid; const ans = +q.dataset.answer; const prev = st.quiz[qid];
      const opts = $$('.quiz-opt', q); const exp = $('.quiz-explain', q);
      const lock = (pick) => { opts.forEach((o, i) => { o.disabled = true; if (i === ans) o.classList.add('right'); else if (i === pick) o.classList.add('wrong'); }); if (exp.innerHTML.trim()) exp.hidden = false; };
      if (prev) { lock(prev.pick); const x = $('.quiz-xp', q); if (x) x.textContent = prev.ok ? 'Answered correctly' : 'Answered'; }
      opts.forEach((o, i) => o.addEventListener('click', () => {
        const ok = i === ans; lock(i); CSA.beep(ok ? 'good' : 'bad');
        if (!ok) { q.classList.remove('shake'); void q.offsetWidth; q.classList.add('shake'); }
        const s = CSA.state(); const first = !s.quiz[qid]; s.quiz[qid] = { ok, pick: i, d: CSA.today() }; CSA.save();
        if (first && ok) CSA.addXP(10, 'Correct answer'); else if (first) CSA.toast('Not quite. Read the explanation: mistakes make memories stronger.', 'bad', 'brain');
        CSA.checkBadges();
      }));
    });
    $$('.flash', root).forEach((f) => f.addEventListener('click', () => f.classList.toggle('flipped')));
    $$('.steps', root).forEach((s) => {
      const sid = s.dataset.sid; const saved = st.steps[sid] || {};
      $$('input[data-step]', s).forEach((c) => {
        c.checked = !!saved[c.dataset.step]; c.closest('.step').classList.toggle('checked', c.checked);
        c.addEventListener('change', () => { const ss = CSA.state(); ss.steps[sid] = ss.steps[sid] || {}; ss.steps[sid][c.dataset.step] = c.checked; CSA.save(); c.closest('.step').classList.toggle('checked', c.checked); });
      });
    });
    $$('.try-cmd', root).forEach((b) => b.addEventListener('click', () => CSA.terminalRun(b.dataset.cmd)));
    $$('.feynman', root).forEach((fy) => {
      const id = fy.dataset.fid; const ta = $('textarea', fy); ta.value = st.notes[id] || '';
      let t; ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { const s = CSA.state(); const first = !s.notes[id] && ta.value.trim().length > 30; s.notes[id] = ta.value; CSA.save(); if (first) CSA.addXP(15, 'Teach-it-back'); }, 600); });
      const btn = $('.feynman-model', fy); if (btn) btn.addEventListener('click', () => { btn.nextElementSibling.hidden = false; btn.remove(); });
    });
  };

  const empty = (icon, title, text, actions, cls) => `<div class="card empty fade-in"><div class="empty-ic ${cls || ''}">${I(icon)}</div><h3>${title}</h3><p class="muted">${text}</p>${actions ? `<div class="row center-row">${actions}</div>` : ''}</div>`;
  CSA.emptyState = empty;

  // ---------- REVIEW (spaced repetition) ----------
  CSA.pages.review = function (main) {
    const st = CSA.state(); const due = CSA.shuffle(CSA.srs.due()); const boxes = CSA.srs.boxes(); const total = Object.keys(st.cards).length;
    const head = pageHead('layers', 'Spaced repetition', 'Review', 'Cards come back just before you would forget them. Be honest: choosing "Again" is how learning happens.')
      + `<div class="boxes">${boxes.map((b, i) => `<div class="box"><b>${b}</b><span>Box ${i + 1} · ${['today', '1 day', '3 days', '7 days', '16 days'][i]}</span></div>`).join('')}</div>`;
    if (!total) {
      main.innerHTML = head + empty('inbox', 'Your deck is empty', 'Complete a lesson and its flashcards are added here automatically.', `<a class="btn btn-primary" href="#/learn">Start a lesson</a><button class="btn btn-ghost" id="addall">Add all ${C.cards.length} cards anyway</button>`);
      $('#addall', main).addEventListener('click', () => { C.cards.forEach((c) => CSA.srs.add(c.id)); CSA.toast('All cards added to box 1', 'good', 'layers'); CSA.pages.review(main); });
      return;
    }
    if (!due.length) {
      const nextDue = Object.values(st.cards).map((c) => c.due).sort()[0];
      main.innerHTML = head + empty('calendar-check', 'All caught up', `No cards due today. Next review: <b>${esc(nextDue)}</b>. Come back tomorrow to keep your streak.`, `<a class="btn btn-primary" href="#/game/mix">Play the Daily Mix instead</a><a class="btn btn-ghost" href="#/glossary">Browse all terms</a>`, 'good');
      return;
    }
    let i = 0; let right = 0;
    main.innerHTML = head + `<div class="row" style="justify-content:space-between;margin-bottom:12px"><span class="chip accent" id="cnt"></span><span class="chip" id="mod"></span></div><div id="srs"></div>`;
    const show = () => {
      if (i >= due.length) {
        CSA.addXP(Math.max(5, right * 2), 'Review session'); CSA.checkBadges();
        $('#srs', main).innerHTML = empty('brain', `Session done: ${right} of ${due.length} remembered`, 'Cards you missed will come back today; the rest are scheduled further out.', '<a class="btn btn-primary" href="#/">Back home</a>', 'good'); return;
      }
      const c = due[i]; const m = CSA.moduleById(c.module);
      $('#cnt', main).textContent = `Card ${i + 1} of ${due.length}`; $('#mod', main).innerHTML = m ? I(m.icon) + esc(m.title) : '';
      $('#srs', main).innerHTML = `<div class="srs-card" id="card" tabindex="0" role="button" aria-label="Flip card"><div class="srs-inner"><div class="srs-face srs-front">${c.term}<small>Say the answer out loud, then tap to flip</small></div><div class="srs-face srs-back">${c.def}</div></div></div>
        <div class="srs-actions" id="acts"><button class="btn btn-ghost" id="flip">${I('refresh-cw')}Show answer <kbd>Space</kbd></button></div>`;
      const card = $('#card', main);
      const flip = () => {
        card.classList.add('flipped');
        $('#acts', main).innerHTML = `<button class="btn btn-bad" id="again">${I('rotate-ccw')}Again <kbd>1</kbd></button><button class="btn btn-good" id="good">${I('check')}Got it <kbd>2</kbd></button>`;
        $('#again', main).addEventListener('click', () => grade(false)); $('#good', main).addEventListener('click', () => grade(true));
      };
      const grade = (ok) => { CSA.srs.grade(c.id, ok); if (ok) right++; CSA.beep(ok ? 'good' : 'bad'); i++; show(); };
      card.addEventListener('click', () => { if (!card.classList.contains('flipped')) flip(); });
      $('#flip', main).addEventListener('click', flip);
      const onKey = (e) => {
        if (!document.contains(card)) { document.removeEventListener('keydown', onKey); return; }
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key === ' ' && !card.classList.contains('flipped')) { e.preventDefault(); flip(); }
        else if (card.classList.contains('flipped') && (e.key === '1' || e.key === '2')) { document.removeEventListener('keydown', onKey); grade(e.key === '2'); }
      };
      document.addEventListener('keydown', onKey);
    };
    show();
  };

  // ---------- GLOSSARY ----------
  CSA.pages.glossary = function (main) {
    const items = C.cards.map((c) => ({ t: c.term, d: c.def, m: CSA.moduleById(c.module) })).sort((a, b) => CSA.strip(a.t).localeCompare(CSA.strip(b.t)));
    main.innerHTML = pageHead('book-a', `${items.length} terms`, 'Glossary', 'Every flashcard term from every module. Filter the list, or open a module to study the topic.')
      + `<div class="filter-box">${I('search')}<input type="search" id="gq" placeholder="Filter terms"></div><div class="glossary-list" id="gl"></div>`;
    const draw = (q) => {
      const ql = (q || '').toLowerCase();
      const f = items.filter((x) => !ql || CSA.strip(x.t + ' ' + x.d).toLowerCase().includes(ql));
      $('#gl', main).innerHTML = f.slice(0, 400).map((x) => `<div class="gl-item"><b>${x.t}</b><span>${x.d}</span>${x.m ? `<a class="chip" href="#/m/${x.m.id}">${I(x.m.icon)}${esc(x.m.title)}</a>` : ''}</div>`).join('') || '<p class="muted">No matches.</p>';
    };
    $('#gq', main).addEventListener('input', (e) => draw(e.target.value)); draw('');
  };

  // ---------- CERTIFICATIONS ----------
  CSA.pages.certs = function (main) {
    const E = CSA.extras; const st = CSA.state();
    const doneMods = C.modules.filter((m) => modProgress(m).pct === 100).length; const allDone = doneMods === C.modules.length;
    main.innerHTML = pageHead('graduation-cap', 'Next steps', 'Certifications', 'This academy covers the fundamentals. Recognised certifications come from the organisations below. Information checked in December 2026: always confirm prices and dates on the official site.') + `
      <h2>Recommended roadmap</h2>
      <div class="roadmap stagger">
        ${[['sprout', 'Finish this academy', 'Complete every module, play the games and finish the Lab Terminal missions.'],
          ['book-open-check', 'Take free fundamentals courses', 'Cisco Introduction to Cybersecurity, Fortinet FCF, Microsoft Learn security paths, Google Cybersecurity (financial aid available).'],
          ['target', 'Pass an entry-level exam', 'CompTIA Security+ (the one employers ask for most) or ISC2 CC. Cisco CCST and Microsoft SC-900 are good alternatives.'],
          ['flask-conical', 'Get hands-on', 'TryHackMe, Hack The Box and PortSwigger labs, your own home lab, and CTF write-ups on GitHub.'],
          ['route', 'Specialise', 'Blue team: CySA+, BTL1, SC-200. Red team: eJPT, then PNPT or PenTest+, then OSCP. Cloud: AWS or Azure security certifications.']].map(([ic, t, d], k) => `<div class="road-step"><span class="road-num">${I(ic)}<em>${k + 1}</em></span><div class="card"><b>${t}</b><p class="muted small">${d}</p></div></div>`).join('')}
      </div>
      <h2>Certifications and courses</h2>
      <div class="grid grid-3 stagger">${E.certs.map((c) => `<a class="res-card" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer"><span class="chip accent">${esc(c.level)}</span><b>${esc(c.name)}${I('arrow-up-right', 'ext-ic')}</b><p>${esc(c.org)} · <strong>${esc(c.cost)}</strong></p><p>${esc(c.note)}</p></a>`).join('')}</div>
      <h2>Where to book exams</h2>
      <div class="grid grid-3">${E.examLinks.map((x) => `<a class="res-card res-link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${I('calendar-check')}<b>${esc(x.name)}</b>${I('arrow-up-right', 'ext-ic')}</a>`).join('')}</div>
      <div class="callout callout-warn"><div class="callout-title"><span class="callout-icon">${I('triangle-alert')}</span>Avoid exam dumps and "guaranteed pass" sellers</div><div class="callout-body"><p>Using leaked exam questions breaks the exam agreement and can get your certification revoked. Use official objectives, Professor Messer's free videos, practice labs and honest practice tests.</p></div></div>
      <h2>Your completion certificate</h2>
      <div class="card">
        <p>Finish every module (${doneMods} of ${C.modules.length} done) to unlock a printable <b>Certificate of Completion</b>. It's a personal motivation certificate, <b>not</b> an accredited certification.</p>
        <div class="xpbar" style="height:10px"><i style="width:${Math.round((doneMods / C.modules.length) * 100)}%"></i></div>
        <div class="row" style="margin-top:14px"><input type="text" id="cname" placeholder="Your name for the certificate" value="${esc(st.name)}" style="max-width:320px"><button class="btn btn-primary" id="cert" ${allDone ? '' : 'disabled'}>${allDone ? `${I('award')}Generate certificate` : `${I('lock')}Complete all modules first`}</button></div>
      </div>`;
    const btn = $('#cert', main);
    if (btn) btn.addEventListener('click', () => {
      const name = $('#cname', main).value.trim() || 'Cyber Learner'; const s = CSA.state(); s.name = name; CSA.save();
      main.innerHTML = `<div class="no-print row" style="margin-bottom:16px"><a class="btn btn-ghost" href="#/certs">${I('arrow-left')}Back</a><button class="btn btn-primary" onclick="window.print()">${I('printer')}Print or save as PDF</button></div>
        <div class="certificate"><div class="cert-seal">${I('shield-check')}</div><p class="cert-kicker">Certificate of Completion</p>
        <p>This certifies that</p><h1>${esc(name)}</h1>
        <p>has completed all ${C.modules.length} modules and ${C.modules.reduce((a, m) => a + m.lessons.length, 0)} lessons of</p><h2>Teach Me Cybersecurity</h2>
        <p>an interactive beginner's course covering security foundations, Linux, networking, cryptography, attacks, defence and secure development.</p>
        <p style="margin-top:30px">Level ${CSA.levelFor(s.xp).level} · ${s.xp.toLocaleString()} XP · Issued ${CSA.today()}</p>
        <p class="cert-note">Self-paced educational course. This is not an accredited industry certification.</p></div>`;
      CSA.confetti();
    });
  };

  // ---------- RESOURCES ----------
  CSA.pages.resources = function (main) {
    main.innerHTML = pageHead('library', 'Hand-picked', 'Free resources', 'The best free (or free-tier) places to keep learning and practising legally. Links open in a new tab.')
      + CSA.extras.resources.map((g) => `<h2>${esc(g.cat)}</h2><div class="grid grid-3">${g.items.map(([n, u, d]) => `<a class="res-card" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><b>${esc(n)}${I('arrow-up-right', 'ext-ic')}</b><p>${esc(d)}</p></a>`).join('')}</div>`).join('');
  };

  // ---------- SCIENCE ----------
  CSA.pages.science = function (main) {
    const items = [
      ['repeat', 'Spaced repetition', 'Flashcards return at growing intervals (today, then 1, 3, 7 and 16 days), right before you would forget. Found on the Review page.'],
      ['target', 'Active recall', 'Every lesson has quick checks. Retrieving an answer strengthens memory much more than re-reading.'],
      ['circle-help', 'Pretesting', '"Predict first" boxes ask you to guess before you learn. Even wrong guesses make the answer stick.'],
      ['presentation', 'Feynman technique', 'Explaining a topic in simple words reveals what you don\'t understand yet. Try the "Teach it back" boxes.'],
      ['landmark', 'Memory palace and mnemonics', 'Vivid images and silly sentences ("Please Do Not Throw Sausage Pizza Away") turn lists into stories.'],
      ['blocks', 'Chunking', 'Big topics are split into small lessons, tables and groups of 3 to 5 items that fit your working memory.'],
      ['shuffle', 'Interleaving', 'The Daily Mix shuffles topics. Mixing feels harder, but builds stronger, more flexible knowledge.'],
      ['trophy', 'Gamification', 'XP, levels, streaks and badges give small rewards that keep motivation high.'],
      ['book-open', 'Stories and emotion', 'Real incidents (WannaCry, Mirai, the deepfake CFO call) attach facts to emotions, which the brain prioritises.'],
      ['hammer', 'Learning by doing', 'The Lab Terminal, Playground and labs make you use knowledge: the deepest form of learning.'],
      ['moon', 'Rest and sleep', 'Memories consolidate during breaks and sleep. Short daily sessions beat one long weekend cram.'],
      ['flame', 'Habit streaks', 'A daily streak uses "don\'t break the chain" psychology. Ten minutes a day is enough to keep it.'],
    ];
    main.innerHTML = pageHead('brain', 'Learning science', 'How you\'ll remember everything', 'This academy is designed around well-researched learning techniques. Here is what each feature does for your memory.')
      + `<div class="grid grid-3 stagger">${items.map(([ic, t, d]) => `<div class="card feature">${tile(ic)}<h3>${t}</h3><p class="muted small">${d}</p></div>`).join('')}</div>
      <div class="callout callout-tip" style="margin-top:24px"><div class="callout-title"><span class="callout-icon">${I('lightbulb')}</span>Your daily 15-minute routine</div><div class="callout-body"><ol><li>5 minutes: <a href="#/review">review</a> due flashcards.</li><li>8 minutes: one new lesson (answer every quick check).</li><li>2 minutes: one game or the <a href="#/game/mix">Daily Mix</a>.</li></ol></div></div>`;
  };

  // ---------- PROFILE ----------
  CSA.pages.profile = function (main) {
    const st = CSA.state(); const lv = CSA.levelFor(st.xp);
    const quizzes = Object.values(st.quiz); const acc = quizzes.length ? Math.round((quizzes.filter((q) => q.ok).length / quizzes.length) * 100) : 0;
    const days = []; for (let k = 83; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); const ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); days.push([ds, st.days[ds] || 0]); }
    const stat = (icon, v, label, color) => `<div class="stat">${tile(icon, color)}<div><b>${v}</b><span>${label}</span></div></div>`;
    main.innerHTML = pageHead('trophy', 'Your progress', 'Profile and badges') + `
      <div class="grid grid-2">
        <div class="card"><div class="player-row">${CSA.avatarHTML(st.avatar, 64)}<div><div class="player-name" style="font-size:1.3rem">${esc(st.name || 'Anonymous learner')}</div><div class="muted">Level ${lv.level} · ${esc(lv.rank)}</div></div></div>
          <div class="xpbar" style="height:10px"><i style="width:${Math.round(lv.progress * 100)}%"></i></div><div class="player-meta"><span>${st.xp.toLocaleString()} XP</span><span>${lv.toNext} XP to level ${lv.level + 1}</span></div>
          <label class="field-label" for="pname">Display name</label><input type="text" id="pname" placeholder="Your name (stays on this device)" value="${esc(st.name)}" maxlength="40">
          <span class="field-label">Avatar</span><div class="avatar-pick">${CSA.AVATARS.map((a) => `<button class="av-btn ${a[0] === st.avatar ? 'on' : ''}" data-av="${a[0]}" aria-label="Avatar ${a[0]}">${CSA.avatarHTML(a[0], 44)}</button>`).join('')}</div></div>
        <div class="card"><div class="stats-row compact">
          ${stat('book-open-check', Object.keys(st.completed).length, 'Lessons', 'var(--good)')}${stat('target', acc + '%', 'Quiz accuracy', 'var(--accent)')}
          ${stat('flame', st.streak, 'Day streak', '#f97316')}${stat('award', `${Object.keys(st.badges).length}/${CSA.BADGES.length}`, 'Badges', 'var(--warn)')}</div>
          <p class="small muted" style="margin-bottom:6px">Activity, last 12 weeks</p>
          <div class="heatmap">${days.map(([d, x]) => `<i title="${d}: ${x} XP" style="background:${x ? `color-mix(in srgb, var(--accent) ${Math.min(100, 25 + x / 3)}%, transparent)` : 'color-mix(in srgb, var(--muted) 15%, transparent)'}"></i>`).join('')}</div></div>
      </div>
      <h2>Badges</h2>
      <div class="badge-grid stagger">${CSA.BADGES.map((b) => `<div class="badge ${st.badges[b.id] ? 'got' : ''}"><span class="b-icon">${I(b.icon)}</span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>`).join('')}</div>
      <h2>Module progress</h2>
      <div class="grid grid-2">${C.modules.map((m) => { const p = modProgress(m); return `<a class="lesson-item" href="#/m/${m.id}" style="--mc:${m.color}">${tile(m.icon, m.color, 'tile-sm')}<span class="li-title">${esc(m.title)}<span class="xpbar" style="margin-top:6px;display:block"><i style="width:${p.pct}%;background:${m.color}"></i></span></span><span class="muted small">${p.done}/${p.total}</span></a>`; }).join('')}</div>`;
    $('#pname', main).addEventListener('change', (e) => { const s = CSA.state(); s.name = e.target.value.trim().slice(0, 40); CSA.save(); CSA.emit('state'); CSA.toast('Name saved', 'good'); });
    $$('[data-av]', main).forEach((b) => b.addEventListener('click', () => { const s = CSA.state(); s.avatar = b.dataset.av; CSA.save(); CSA.emit('state'); CSA.pages.profile(main); }));
  };

  // ---------- SETTINGS ----------
  const THEMES = [
    ['midnight', 'Midnight', ['#0a0f1c', '#3b82f6', '#22d3ee']], ['light', 'Daylight', ['#f6f7fb', '#2563eb', '#0891b2']], ['matrix', 'Emerald', ['#06120d', '#10b981', '#a3e635']],
    ['cyberpunk', 'Neon', ['#120a24', '#ec4899', '#facc15']], ['ocean', 'Ocean', ['#061722', '#14b8a6', '#38bdf8']], ['dracula', 'Violet', ['#1b1a2b', '#a78bfa', '#f472b6']],
    ['sunset', 'Sunset', ['#1a1012', '#f97316', '#f43f5e']], ['paper', 'Paper', ['#f7f3ea', '#b45309', '#0f766e']], ['contrast', 'High contrast', ['#000000', '#ffff00', '#00ffff']],
  ];
  CSA.THEMES = THEMES;
  CSA.applySettings = () => {
    const s = CSA.settings; const h = document.documentElement;
    h.setAttribute('data-theme', s.theme); h.setAttribute('data-font', s.font); h.style.fontSize = s.size + 'px';
    if (s.motion === 'reduce') h.setAttribute('data-motion', 'reduce'); else if (s.motion === 'full') h.setAttribute('data-motion', 'full'); else h.removeAttribute('data-motion');
    if (s.accent) h.style.setProperty('--accent', s.accent); else h.style.removeProperty('--accent');
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = getComputedStyle(h).getPropertyValue('--bg').trim() || '#0a0f1c';
    CSA.saveSettings(); CSA.emit('theme');
  };
  CSA.pages.settings = function (main) {
    const s = CSA.settings;
    main.innerHTML = pageHead('palette', 'Make it yours', 'Appearance and data', 'Choose a look that is comfortable for you. Settings are saved on this device.') + `
      <h2>Theme</h2><div class="theme-grid">${THEMES.map(([id, n, c]) => `<button class="theme-swatch ${s.theme === id ? 'on' : ''}" data-t="${id}"><span class="sw">${c.map((x) => `<i style="background:${x}"></i>`).join('')}</span><b>${n}</b>${s.theme === id ? I('circle-check', 'sw-on') : ''}</button>`).join('')}</div>
      <div class="grid grid-2" style="margin-top:24px">
        <div class="card"><h3>Accent colour</h3><div class="row"><input type="color" id="acc" value="${s.accent || '#3b82f6'}" class="color-input"><button class="btn-mini" id="accr">Reset to theme default</button></div>
          <h3>Font</h3><select id="font">${[['inter', 'Inter (default)'], ['readable', 'Atkinson Hyperlegible (extra readable)'], ['system', 'System font'], ['mono', 'Monospace']].map(([v, n]) => `<option value="${v}" ${s.font === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <h3>Text size: <span id="szv">${s.size}px</span></h3><input type="range" id="sz" min="14" max="20" value="${s.size}"></div>
        <div class="card"><h3>Motion</h3><select id="motion">${[['auto', 'Follow my device setting'], ['full', 'Full animations'], ['reduce', 'Reduce motion']].map(([v, n]) => `<option value="${v}" ${s.motion === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <h3>Sound effects</h3><label class="inline"><input type="checkbox" id="snd" ${s.sound ? 'checked' : ''}> Play small sounds for right and wrong answers</label>
          <h3>Your data</h3><p class="small muted">Progress is stored only in this browser. Export it to move to another device.</p>
          <div class="row"><button class="btn btn-ghost" id="exp">${I('download')}Export progress</button><label class="btn btn-ghost" style="cursor:pointer">${I('upload')}Import<input type="file" id="imp" accept="application/json" hidden></label><button class="btn btn-bad" id="rst">${I('trash-2')}Reset everything</button></div></div>
      </div>`;
    $$('[data-t]', main).forEach((b) => b.addEventListener('click', () => { s.theme = b.dataset.t; s.accent = ''; CSA.applySettings(); CSA.pages.settings(main); }));
    $('#acc', main).addEventListener('input', (e) => { s.accent = e.target.value; CSA.applySettings(); });
    $('#accr', main).addEventListener('click', () => { s.accent = ''; CSA.applySettings(); CSA.pages.settings(main); });
    $('#font', main).addEventListener('change', (e) => { s.font = e.target.value; CSA.applySettings(); });
    $('#sz', main).addEventListener('input', (e) => { s.size = +e.target.value; $('#szv', main).textContent = s.size + 'px'; CSA.applySettings(); });
    $('#motion', main).addEventListener('change', (e) => { s.motion = e.target.value; CSA.applySettings(); });
    $('#snd', main).addEventListener('change', (e) => { s.sound = e.target.checked; CSA.saveSettings(); CSA.beep('good'); });
    $('#exp', main).addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ app: 'teach-me-cybersecurity', v: 1, state: CSA.state(), settings: s }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cybersecurity-progress-' + CSA.today() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    $('#imp', main).addEventListener('change', (e) => {
      const file = e.target.files[0]; if (!file) return;
      const r = new FileReader(); r.onload = () => {
        try { const data = JSON.parse(r.result); if (data.app !== 'teach-me-cybersecurity' || typeof data.state !== 'object') throw new Error('Not a progress file');
          CSA.store.set('state', data.state); if (data.settings) CSA.store.set('settings', data.settings); CSA.toast('Progress imported. Reloading…', 'good'); setTimeout(() => location.reload(), 700);
        } catch (err) { CSA.toast('Import failed: ' + err.message, 'bad'); }
      }; r.readAsText(file);
    });
    $('#rst', main).addEventListener('click', () => {
      const md = CSA.modal(`<div class="modal-hero bad">${I('trash-2')}</div><h2>Reset everything?</h2><p>This deletes all XP, progress, badges and settings on this device. It can't be undone unless you exported a backup.</p><div class="row" style="justify-content:flex-end"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-bad" id="yes">Yes, reset</button></div>`);
      $('#yes', md.el).addEventListener('click', () => { CSA.store.clearAll(); location.hash = '#/'; location.reload(); });
    });
  };

  // ---------- LEGAL ----------
  CSA.pages.legal = function (main) {
    const start = CSA.moduleById('start'); const l = start && start.lessons.find((x) => x.id.includes('disclaimer'));
    const law = start && start.lessons.find((x) => x.id.includes('ethics'));
    main.innerHTML = pageHead('scale', 'Please read', 'Legal and disclaimer') + `<div class="prose" id="lp">${l ? l.html : ''}${law ? '<hr>' + law.html : ''}</div>`;
    CSA.hydrate($('#lp', main), start, l);
  };

  CSA.notFound = function (main) {
    main.innerHTML = empty('search-x', 'Page not found', 'Even good reconnaissance couldn\'t find this page.', '<a class="btn btn-primary" href="#/">Go home</a>');
  };
})();
