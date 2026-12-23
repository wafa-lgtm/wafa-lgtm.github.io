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
  const minutes = (m) => m.lessons.reduce((a, l) => a + l.minutes, 0);
  const bar = (done, total) => `<span class="bar" aria-hidden="true"><i style="width:${total ? (done / total) * 100 : 0}%"></i></span>`;
  // Every page opens the same way: a title and, when it helps, one sentence.
  const pageHead = (title, intro) => `<header class="page-head"><h1>${title}</h1>${intro ? `<p>${intro}</p>` : ''}</header>`;
  CSA.pageHead = pageHead;
  // Every list in the app uses the same row: title and description on the left, status on the right.
  const listRow = (href, title, desc, meta, ext) => `<${href ? `a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}` : 'div'} class="list-row"><span class="lr-main"><b>${title}</b>${desc ? `<span>${desc}</span>` : ''}</span><span class="lr-meta">${meta || ''}${ext ? I('arrow-up-right') : ''}</span></${href ? 'a' : 'div'}>`;

  // Six course parts. The order also decides each part's colour and key shape (js/art.js).
  const PARTS = [
    ['Foundations', 'Core ideas, ethics and who does what in security', 'shield', ['start', 'foundations', 'hats']],
    ['Linux and networks', 'Install Linux, use the command line, see how data travels', 'network', ['linux-setup', 'linux-cli', 'networking', 'protocols']],
    ['Cryptography and identity', 'Encryption, hashing, passwords and sign-in', 'key-round', ['crypto', 'passwords']],
    ['How attacks work', 'Attack stages, social engineering and web vulnerabilities', 'crosshair', ['attacks', 'social', 'web']],
    ['Defence and hardening', 'Protect networks, applications, websites and databases', 'shield-check', ['defense', 'secure-network', 'secure-apps', 'secure-db']],
    ['Practice and career', 'Build a lab, complete projects, plan certifications', 'flask-conical', ['ethical-hacking', 'projects', 'careers']],
  ].map(([title, desc, icon, ids]) => ({ title, desc, icon, modules: ids.map((id) => CSA.moduleById(id)).filter(Boolean) }));
  const partOf = (m) => Math.max(0, PARTS.findIndex((p) => p.modules.includes(m)));
  CSA.partOf = partOf;
  const lockFor = (m, fresh) => { const st = CSA.state(); return CSA.lockArt({ icon: m.icon, part: partOf(m), done: m.lessons.map((l) => !!st.completed[key(m.id, l.id)]), fresh }); };
  const pinsLine = (m) => { const p = modProgress(m); return p.pct === 100 ? 'Every pin is set. This lock is open.' : p.done ? `${p.done} of ${p.total} pins set. Each lesson sets one more.` : `${p.total} lessons, ${p.total} pins. Finish them all to open the lock.`; };

  // ---------- HOME: the lock you are working on, two things for today, and your keys ----------
  CSA.pages = {};
  CSA.pages.home = function (main) {
    const st = CSA.state(); const nx = nextLesson(); const due = CSA.srs.due().length;
    const total = CSA.allLessons().length; const done = Object.keys(st.completed).length;
    const game = (nx && CSA.GAMES.find((g) => g.module === nx.m.id)) || CSA.GAMES.find((g) => g.id === 'mix');
    main.innerHTML = `<header class="page-head">${done ? `<h1>${st.name ? `Welcome back, ${esc(st.name)}` : 'Welcome back'}</h1>` : '<h1>Learn how locks get picked, then build better ones</h1><p>Cybersecurity from the ground up. No security experience needed.</p>'}</header>
      <section class="hero" aria-label="Next lesson">
        ${nx ? `<div class="hero-text"><p class="hero-kicker">${esc(nx.m.title)}, lesson ${nx.m.lessons.indexOf(nx.l) + 1} of ${nx.m.lessons.length}</p><h2>${esc(nx.l.title)}</h2>
            <a class="btn btn-brass" href="#/l/${nx.m.id}/${nx.l.id}">${done ? 'Continue' : 'Start first lesson'}${I('arrow-right')}</a><p class="hero-note">${nx.l.minutes} minute read</p></div>
          <figure class="hero-art">${lockFor(nx.m)}<figcaption>${pinsLine(nx.m)}</figcaption></figure>`
          : `<div class="hero-text"><p class="hero-kicker">Course complete</p><h2>You opened every lock</h2><a class="btn btn-brass" href="#/certs">Get your certificate${I('arrow-right')}</a></div><figure class="hero-art">${lockFor(C.modules[C.modules.length - 1])}</figure>`}
      </section>
      <section class="today"><h2>Also for today</h2><div class="duo">
        <a class="tile" href="#/review">${CSA.sceneArt('cards')}<span><b>${due ? `Review ${due} flashcard${due > 1 ? 's' : ''}` : 'Your review deck'}</b><small>${due ? 'They come back just before you would forget them.' : 'Nothing is due. Finish a lesson to add its cards.'}</small></span></a>
        <a class="tile" href="#/game/${game.id}">${CSA.sceneArt(game.id)}<span><b>Play ${esc(game.name)}</b><small>${esc(game.desc)}</small></span></a>
      </div></section>
      <section><div class="section-head"><h2>Your keys</h2><span class="muted">${done ? `${done} of ${total} lessons done` : `${total} lessons in six parts`}</span></div>
      <div class="rack rack-6">${PARTS.map((p, i) => { const d = p.modules.reduce((a, m) => a + modProgress(m).done, 0); const t = p.modules.reduce((a, m) => a + m.lessons.length, 0);
        return `<a class="hook" href="#/learn?part=${i + 1}">${CSA.keyArt({ icon: p.icon, part: i, cuts: Math.floor((d / t) * 5), total: 5 })}<b>${p.title}</b><small>${d === t ? `${I('check')}Done` : d ? `${d} of ${t}` : `${t} lessons`}</small></a>`; }).join('')}</div></section>`;
  };

  // ---------- LEARNING PATH: a key rack, one row of hooks per part ----------
  CSA.pages.learn = function (main) {
    const nx = nextLesson();
    main.innerHTML = pageHead('Learning path', 'Every module is a key. Each lesson you finish cuts one tooth. Take them in order: each one builds on the last.')
      + PARTS.map((p, i) => `<section class="part" id="part-${i + 1}"><h2>${p.title}</h2><p class="part-desc">${p.desc}</p><div class="rack">${p.modules.map((m) => { const g = modProgress(m);
        return `<a class="hook${nx && nx.m === m ? ' now' : ''}" href="#/m/${m.id}">${CSA.keyArt({ icon: m.icon, part: i, cuts: g.done, total: g.total })}<b>${C.modules.indexOf(m) + 1}. ${esc(m.title)}</b><small>${g.pct === 100 ? `${I('check')}Done` : g.done ? `${g.done} of ${g.total} lessons` : `${g.total} lessons`}</small></a>`; }).join('')}</div></section>`).join('');
    const want = (location.hash.match(/part=(\d)/) || [])[1];
    if (want) requestAnimationFrame(() => { const el = $('#part-' + want, main); if (el) el.scrollIntoView(); });
  };

  // ---------- MODULE ----------
  CSA.pages.module = function (main, id) {
    const m = CSA.moduleById(id); if (!m) return CSA.notFound(main);
    const st = CSA.state(); const p = modProgress(m); const idx = C.modules.indexOf(m);
    const nx = m.lessons.find((l) => !st.completed[key(m.id, l.id)]);
    main.innerHTML = `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/learn">Learning path</a><span>Module ${idx + 1}</span></nav>
      <section class="hero"><div class="hero-text"><h1>${esc(m.title)}</h1><p class="hero-sum">${esc(m.summary)}</p>
        ${nx ? `<a class="btn btn-brass" href="#/l/${m.id}/${nx.id}">${p.done ? 'Continue module' : 'Start module'}${I('arrow-right')}</a>` : ''}<p class="hero-note">${esc(m.level)}, about ${minutes(m)} minutes</p></div>
        <figure class="hero-art">${lockFor(m)}<figcaption>${pinsLine(m)}</figcaption></figure></section>
      <div class="list module-lessons">${m.lessons.map((l, i) => `<a class="list-row numbered" href="#/l/${m.id}/${l.id}"><span class="lr-num${st.completed[key(m.id, l.id)] ? ' done' : nx === l ? ' now' : ''}" style="--c:${CSA.TINTS[partOf(m)]}">${st.completed[key(m.id, l.id)] ? I('check') : i + 1}</span><span class="lr-main"><b>${esc(l.title)}</b></span><span class="lr-meta">${l.minutes} min</span></a>`).join('')}</div>
      <div class="prose">${m.intro}</div>
      <div class="lesson-nav">${idx > 0 ? `<a href="#/m/${C.modules[idx - 1].id}"><small>Previous module</small>${esc(C.modules[idx - 1].title)}</a>` : '<span></span>'}${idx < C.modules.length - 1 ? `<a class="to-next" href="#/m/${C.modules[idx + 1].id}"><small>Next module</small>${esc(C.modules[idx + 1].title)}</a>` : ''}</div>`;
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
      <div class="lesson-layout"><article>
        <nav class="crumbs" aria-label="Breadcrumb"><a href="#/learn">Learning path</a><a href="#/m/${m.id}">${esc(m.title)}</a><span>Lesson ${li + 1} of ${m.lessons.length}</span></nav>
        <h1>${esc(l.title)}</h1>
        <p class="meta-line">${l.minutes} min${done ? ', completed' : ''}<button class="link-btn" id="speak">${I('volume-2')}<span>Listen</span></button></p>
        <div class="prose" id="prose">${l.html}</div>
        <div class="complete-box" id="complete-box"></div>
        <div class="lesson-nav">${prev ? `<a href="#/l/${prev.m.id}/${prev.l.id}"><small>Previous</small>${esc(prev.l.title)}</a>` : '<span></span>'}${next ? `<a class="to-next" href="#/l/${next.m.id}/${next.l.id}"><small>Next</small>${esc(next.l.title)}</a>` : ''}</div>
      </article><aside class="toc" id="toc"></aside></div>`;
    const prose = $('#prose', main);
    CSA.hydrate(prose, m, l);
    // table of contents
    const hs = $$('h2', prose);
    $('#toc', main).innerHTML = hs.length ? `<b>On this page</b>${hs.map((h) => `<a href="#" data-to="${h.id}">${esc(h.textContent)}</a>`).join('')}` : '';
    $$('#toc a', main).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const t = document.getElementById(a.dataset.to); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
    // completion
    const box = $('#complete-box', main);
    const drawBox = (fresh) => {
      const isDone = !!CSA.state().completed[key(m.id, l.id)]; const mp = modProgress(m);
      box.classList.toggle('is-done', isDone);
      box.innerHTML = `<div class="hero-text">${isDone
        ? `<h2>${mp.pct === 100 ? 'Lock open' : 'Pin set'}</h2><p>${mp.pct === 100 ? `You finished ${esc(m.title)}.` : `${mp.done} of ${mp.total} done in this module.`} The flashcards are in your review deck.</p>${next ? `<a class="btn btn-brass" href="#/l/${next.m.id}/${next.l.id}">Next lesson${I('arrow-right')}</a>` : '<a class="btn btn-brass" href="#/certs">Get certificate</a>'}`
        : '<h2>Finished reading?</h2><p>Set this lesson\'s pin and add its flashcards to your review deck.</p><button class="btn btn-brass" id="mark">Mark as complete</button>'}</div><div class="hero-art">${lockFor(m, fresh)}</div>`;
      const mark = $('#mark', box);
      if (mark) mark.addEventListener('click', () => {
        const s = CSA.state(); s.completed[key(m.id, l.id)] = CSA.today();
        C.cards.filter((c) => c.module === m.id && c.lesson === l.id).forEach((c) => CSA.srs.add(c.id));
        CSA.save(); CSA.addXP(25); CSA.beep('good');
        const mp = modProgress(m);
        if (mp.pct === 100) { CSA.addXP(100); CSA.toast(`Module complete: ${m.title}`, 'good'); }
        drawBox(li); CSA.emit('state'); $('.btn', box).focus({ preventScroll: true });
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
        if (first && ok) CSA.addXP(10);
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
      let t; ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { const s = CSA.state(); const first = !s.notes[id] && ta.value.trim().length > 30; s.notes[id] = ta.value; CSA.save(); if (first) CSA.addXP(15); }, 600); });
      const btn = $('.feynman-model', fy); if (btn) btn.addEventListener('click', () => { btn.nextElementSibling.hidden = false; btn.remove(); });
    });
  };

  const empty = (title, text, actions) => `<div class="empty"><h2>${title}</h2><p class="muted">${text}</p>${actions ? `<div class="row">${actions}</div>` : ''}</div>`;

  // ---------- REVIEW (spaced repetition) ----------
  CSA.pages.review = function (main) {
    const st = CSA.state(); const due = CSA.shuffle(CSA.srs.due()); const boxes = CSA.srs.boxes(); const total = Object.keys(st.cards).length;
    const head = pageHead('Review', 'Cards come back just before you would forget them.')
      + `<div class="boxes">${boxes.map((b, i) => `<div class="box"><b>${b}</b><span>Box ${i + 1} · ${['today', '1 day', '3 days', '7 days', '16 days'][i]}</span></div>`).join('')}</div>`;
    if (!total) {
      main.innerHTML = head + empty('Your deck is empty', 'Complete a lesson and its flashcards are added here automatically.', `<a class="btn btn-primary" href="#/learn">Start a lesson</a><button class="btn btn-ghost" id="addall">Add all ${C.cards.length} cards anyway</button>`);
      $('#addall', main).addEventListener('click', () => { C.cards.forEach((c) => CSA.srs.add(c.id)); CSA.toast('All cards added to box 1', 'good', 'layers'); CSA.pages.review(main); });
      return;
    }
    if (!due.length) {
      const nextDue = Object.values(st.cards).map((c) => c.due).sort()[0];
      main.innerHTML = head + empty('All caught up', `No cards due today. Next review: <b>${esc(nextDue)}</b>. Come back tomorrow to keep your streak.`, `<a class="btn btn-primary" href="#/game/mix">Play the Daily Mix</a><a class="btn btn-ghost" href="#/glossary">Browse all terms</a>`);
      return;
    }
    let i = 0; let right = 0;
    main.innerHTML = head + `<div class="srs-head"><span id="cnt"></span><span id="mod"></span></div><div id="srs"></div>`;
    const show = () => {
      if (i >= due.length) {
        CSA.addXP(Math.max(5, right * 2)); CSA.checkBadges();
        $('#srs', main).innerHTML = empty(`Session done: ${right} of ${due.length} remembered`, 'Cards you missed will come back today; the rest are scheduled further out.', '<a class="btn btn-primary" href="#/">Back home</a>'); return;
      }
      const c = due[i]; const m = CSA.moduleById(c.module);
      $('#cnt', main).textContent = `Card ${i + 1} of ${due.length}`; $('#mod', main).innerHTML = m ? esc(m.title) : '';
      $('#srs', main).innerHTML = `<div class="srs-card" id="card" tabindex="0" role="button" aria-label="Flip card"><div class="srs-inner"><div class="srs-face srs-front">${c.term}</div><div class="srs-face srs-back">${c.def}</div></div></div>
        <div class="srs-actions" id="acts"><button class="btn btn-primary" id="flip">Show answer <kbd>Space</kbd></button></div>`;
      const card = $('#card', main);
      const flip = () => {
        card.classList.add('flipped');
        $('#acts', main).innerHTML = `<button class="btn btn-ghost" id="again">Again <kbd>1</kbd></button><button class="btn btn-primary" id="good">Got it <kbd>2</kbd></button>`;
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
    main.innerHTML = pageHead('Glossary', `${items.length} terms from every module.`)
      + `<div class="filter-box">${I('search')}<input type="search" id="gq" placeholder="Filter terms"></div><div class="glossary-list" id="gl"></div>`;
    const draw = (q) => {
      const ql = (q || '').toLowerCase();
      const f = items.filter((x) => !ql || CSA.strip(x.t + ' ' + x.d).toLowerCase().includes(ql));
      $('#gl', main).innerHTML = f.slice(0, 400).map((x) => `<div class="gl-item"><b>${x.t}</b><span>${x.d}</span>${x.m ? `<a href="#/m/${x.m.id}">${esc(x.m.title)}</a>` : ''}</div>`).join('') || '<p class="muted">No matches.</p>';
    };
    $('#gq', main).addEventListener('input', (e) => draw(e.target.value)); draw('');
  };

  // ---------- CERTIFICATIONS ----------
  CSA.pages.certs = function (main) {
    const E = CSA.extras; const st = CSA.state();
    const doneMods = C.modules.filter((m) => modProgress(m).pct === 100).length; const allDone = doneMods === C.modules.length;
    main.innerHTML = pageHead('Certifications', 'A sensible order, the main exams and where to book them. Checked in December 2026: confirm prices and dates on the official sites.') + `
      <h2>Suggested order</h2>
      <ol class="road">
        ${[['shield', 'Finish this course', 'Complete every module and the Terminal missions.'],
          ['library', 'Take free fundamentals courses', 'Cisco Introduction to Cybersecurity, Fortinet FCF, Microsoft Learn security paths, Google Cybersecurity (financial aid available).'],
          ['award', 'Pass an entry-level exam', 'CompTIA Security+ (the one employers ask for most) or ISC2 CC. Cisco CCST and Microsoft SC-900 are good alternatives.'],
          ['flask-conical', 'Get hands-on', 'TryHackMe, Hack The Box and PortSwigger labs, your own home lab, and CTF write-ups on GitHub.'],
          ['route', 'Specialise', 'Blue team: CySA+, BTL1, SC-200. Red team: eJPT, then PNPT or PenTest+, then OSCP. Cloud: AWS or Azure security certifications.']].map(([ic, t, d], i) => `<li>${CSA.cap(ic, i)}<div><b>${t}</b><span>${d}</span></div></li>`).join('')}
      </ol>
      <h2>Certifications and courses</h2>
      <div class="list">${E.certs.map((c) => listRow(c.url, esc(c.name), `${esc(c.org)}. ${esc(c.note)}`, `<span>${esc(c.level)}<br>${esc(c.cost)}</span>`, true)).join('')}</div>
      <h2>Where to book exams</h2>
      <div class="list">${E.examLinks.map((x) => listRow(x.url, esc(x.name), '', '', true)).join('')}</div>
      <p class="muted">Avoid exam dumps and "guaranteed pass" sellers. Using leaked questions breaks the exam agreement and can get your certification revoked.</p>
      <h2>Your completion certificate</h2>
      <p>${allDone ? 'You finished every module.' : `Finish every module to unlock a printable certificate: ${doneMods} of ${C.modules.length} done.`} It is a personal record, not an accredited certification.</p>
      ${bar(doneMods, C.modules.length)}
      <div class="row cert-row"><input type="text" id="cname" aria-label="Your name for the certificate" placeholder="Your name" value="${esc(st.name)}"><button class="btn ${allDone ? 'btn-primary' : 'btn-ghost'}" id="cert" ${allDone ? '' : 'disabled'}>Create certificate</button></div>`;
    const btn = $('#cert', main);
    if (btn) btn.addEventListener('click', () => {
      const name = $('#cname', main).value.trim() || 'Cyber Learner'; const s = CSA.state(); s.name = name; CSA.save();
      main.innerHTML = `<div class="no-print row" style="margin-bottom:16px"><a class="btn btn-ghost" href="#/certs">Back</a><button class="btn btn-primary" onclick="window.print()">Print or save as PDF</button></div>
        <div class="certificate"><p class="cert-kicker">Certificate of Completion</p>
        <p>This certifies that</p><h1>${esc(name)}</h1>
        <p>has completed all ${C.modules.length} modules and ${C.modules.reduce((a, m) => a + m.lessons.length, 0)} lessons of</p><h2>Teach Me Cybersecurity</h2>
        <p>an interactive beginner's course covering security foundations, Linux, networking, cryptography, attacks, defence and secure development.</p>
        <p style="margin-top:30px">Level ${CSA.levelFor(s.xp).level} · ${s.xp.toLocaleString()} XP · Issued ${CSA.today()}</p>
        <p class="cert-note">Self-paced educational course. This is not an accredited industry certification.</p></div>`;
    });
  };

  // ---------- RESOURCES ----------
  CSA.pages.resources = function (main) {
    main.innerHTML = pageHead('Free resources', 'Free places to keep learning and practising legally. Links open in a new tab.')
      + CSA.extras.resources.map((g, i) => `<h2 class="cap-head">${CSA.cap(['book-open', 'flask-conical', 'app-window', 'library', 'toolbox', 'play', 'landmark', 'radio-tower'][i % 8], i)}${esc(g.cat)}</h2><div class="list">${g.items.map(([n, u, d]) => listRow(u, esc(n), esc(d), '', true)).join('')}</div>`).join('');
  };

  // ---------- SCIENCE ----------
  CSA.pages.science = function (main) {
    const items = [
      ['calendar-days', 'Spaced repetition', 'Flashcards return at growing intervals (today, then 1, 3, 7 and 16 days), right before you would forget. Found on the Review page.'],
      ['zap', 'Active recall', 'Every lesson has quick checks. Retrieving an answer strengthens memory much more than re-reading.'],
      ['lightbulb', 'Pretesting', '"Predict first" boxes ask you to guess before you learn. Even wrong guesses make the answer stick.'],
      ['presentation', 'Feynman technique', 'Explaining a topic in simple words reveals what you don\'t understand yet. Try the "Teach it back" boxes.'],
      ['castle', 'Memory palace and mnemonics', 'Vivid images and silly sentences ("Please Do Not Throw Sausage Pizza Away") turn lists into stories.'],
      ['layers', 'Chunking', 'Big topics are split into small lessons, tables and groups of 3 to 5 items that fit your working memory.'],
      ['shuffle', 'Interleaving', 'The Daily Mix shuffles topics. Mixing feels harder, but builds stronger, more flexible knowledge.'],
      ['trophy', 'Gamification', 'XP, levels, streaks and badges give small rewards that keep motivation high.'],
      ['book-open', 'Stories and emotion', 'Real incidents (WannaCry, Mirai, the deepfake CFO call) attach facts to emotions, which the brain prioritises.'],
      ['square-terminal', 'Learning by doing', 'The Lab Terminal, Playground and labs make you use knowledge: the deepest form of learning.'],
      ['moon', 'Rest and sleep', 'Memories consolidate during breaks and sleep. Short daily sessions beat one long weekend cram.'],
      ['flame', 'Habit streaks', 'A daily streak uses "don\'t break the chain" psychology. Ten minutes a day is enough to keep it.'],
    ];
    main.innerHTML = pageHead('How you\'ll remember', 'The learning techniques behind this course, and where you meet each one.') + `
      <h2>A 15-minute daily routine</h2>
      <ol class="road"><li>${CSA.cap('layers', 0)}<div><b>5 minutes</b><span><a href="#/review">Review</a> the flashcards that are due.</span></div></li><li>${CSA.cap('book-open', 1)}<div><b>8 minutes</b><span>Read one new lesson and answer every quick check.</span></div></li><li>${CSA.cap('gamepad-2', 3)}<div><b>2 minutes</b><span>Play one game, or the <a href="#/game/mix">Daily Mix</a>.</span></div></li></ol>
      <h2>The techniques</h2>
      <div class="tech">${items.map(([ic, t, d], i) => `<div>${CSA.cap(ic, i)}<div><b>${t}</b><p>${d}</p></div></div>`).join('')}</div>`;
  };

  // ---------- PROFILE ----------
  CSA.pages.profile = function (main) {
    const st = CSA.state(); const lv = CSA.levelFor(st.xp);
    const quizzes = Object.values(st.quiz); const acc = quizzes.length ? Math.round((quizzes.filter((q) => q.ok).length / quizzes.length) * 100) : 0;
    const days = []; for (let k = 83; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); const ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); days.push([ds, st.days[ds] || 0]); }
    const stat = (v, label) => `<div><dt>${label}</dt><dd>${v}</dd></div>`;
    const got = CSA.BADGES.filter((b) => st.badges[b.id]); const left = CSA.BADGES.filter((b) => !st.badges[b.id]);
    main.innerHTML = pageHead('Profile and badges') + `
      <dl class="figures">${stat(`${Object.keys(st.completed).length}<small> of ${CSA.allLessons().length}</small>`, 'Lessons done')}${stat(acc + '%', 'Quiz accuracy')}${stat(st.streak, 'Day streak')}${stat(lv.level, `Level, ${esc(lv.rank)}`)}</dl>
      <p class="muted small level-line">${st.xp.toLocaleString()} XP. ${lv.toNext} more to reach level ${lv.level + 1}.</p>${bar(lv.progress, 1)}
      <h2>Activity, last 12 weeks</h2>
      <div class="heatmap">${days.map(([d, x]) => `<i title="${d}: ${x} XP"${x ? ` style="background:color-mix(in srgb, var(--accent) ${Math.min(100, 30 + x / 3)}%, var(--raised))"` : ''}></i>`).join('')}</div>
      <h2>Badges <small>${got.length} of ${CSA.BADGES.length}</small></h2>
      <div class="badges">${got.concat(left).map((b) => `<div class="badge${st.badges[b.id] ? '' : ' off'}">${CSA.cap(b.icon, CSA.BADGES.indexOf(b), 'round')}<b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>`).join('')}</div>
      <h2>Your name</h2><input type="text" id="pname" aria-label="Your name" placeholder="Stays on this device" value="${esc(st.name)}" maxlength="40">`;
    $('#pname', main).addEventListener('change', (e) => { const s = CSA.state(); s.name = e.target.value.trim().slice(0, 40); CSA.save(); CSA.emit('state'); CSA.toast('Name saved', 'good'); });
  };

  // ---------- SETTINGS ----------
  CSA.THEMES = [['light', 'Light'], ['dark', 'Dark'], ['paper', 'Paper'], ['contrast', 'High contrast']];
  CSA.ACCENTS = [['pine', 'Pine'], ['harbour', 'Harbour'], ['plum', 'Plum'], ['clay', 'Clay'], ['graphite', 'Graphite']];
  CSA.applySettings = () => {
    const s = CSA.settings; const h = document.documentElement;
    h.setAttribute('data-theme', s.theme); h.setAttribute('data-accent', s.accentName); h.setAttribute('data-font', s.font); h.style.fontSize = s.size + 'px';
    if (s.motion === 'reduce') h.setAttribute('data-motion', 'reduce'); else if (s.motion === 'full') h.setAttribute('data-motion', 'full'); else h.removeAttribute('data-motion');
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = getComputedStyle(h).getPropertyValue('--hero').trim() || '#173a30';
    CSA.saveSettings(); CSA.emit('theme');
  };
  CSA.pages.settings = function (main) {
    const s = CSA.settings;
    const pick = (id, opts, val) => `<select id="${id}">${opts.map(([v, n]) => `<option value="${v}" ${val === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    const swatch = (id, opts, val) => `<div class="swatches" id="${id}" role="radiogroup" aria-label="${id === 'theme' ? 'Theme' : 'Colour scheme'}">${opts.map(([v, n]) => `<label class="swatch" data-${id}="${v}"${id === 'accent' ? ` data-theme="${s.theme}"` : ` data-accent="${s.accentName}"`}><input type="radio" name="${id}" value="${v}" ${val === v ? 'checked' : ''}><span class="sw-art" aria-hidden="true"><i></i><i></i><i></i></span>${n}</label>`).join('')}</div>`;
    const row = (id, label, hint, control) => `<div class="set-row"><div><label for="${id}">${label}</label>${hint ? `<p>${hint}</p>` : ''}</div>${control}</div>`;
    main.innerHTML = pageHead('Settings', 'Saved on this device.') + `
      <h2>Theme</h2>
      ${swatch('theme', CSA.THEMES, s.theme)}
      <h2>Colour scheme</h2>
      ${swatch('accent', CSA.ACCENTS, s.accentName)}
      <h2>Reading and sound</h2>
      <div class="settings">
        ${row('font', 'Font', '', pick('font', [['default', 'Figtree (default)'], ['readable', 'Atkinson Hyperlegible, easier to read'], ['system', 'System font'], ['mono', 'Monospace']], s.font))}
        ${row('sz', 'Text size', `<span id="szv">${s.size}px</span>`, `<input type="range" id="sz" min="14" max="20" value="${s.size}">`)}
        ${row('motion', 'Motion', '', pick('motion', [['auto', 'Follow my device'], ['full', 'Full'], ['reduce', 'Reduced']], s.motion))}
        ${row('snd', 'Sounds', 'A short tone for right and wrong answers.', `<input type="checkbox" id="snd" ${s.sound ? 'checked' : ''}>`)}
      </div>
      <h2>Your data</h2>
      <p class="muted">Progress is stored only in this browser. Export it to move to another device.</p>
      <div class="row"><button class="btn btn-ghost" id="exp">Export progress</button><button class="btn btn-ghost" id="impb">Import progress</button><input type="file" id="imp" accept="application/json" hidden><span class="spacer"></span><button class="btn btn-danger" id="rst">Delete all progress</button></div>`;
    $('#theme', main).addEventListener('change', (e) => { s.theme = e.target.value; CSA.applySettings(); $$('#accent .swatch', main).forEach((x) => x.setAttribute('data-theme', s.theme)); });
    $('#accent', main).addEventListener('change', (e) => { s.accentName = e.target.value; CSA.applySettings(); $$('#theme .swatch', main).forEach((x) => x.setAttribute('data-accent', s.accentName)); });
    $('#font', main).addEventListener('change', (e) => { s.font = e.target.value; CSA.applySettings(); });
    $('#impb', main).addEventListener('click', () => $('#imp', main).click());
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
      const md = CSA.modal(`<h2>Delete all progress?</h2><p>This removes your completed lessons, review deck, badges and settings from this device. It can't be undone unless you exported a backup.</p><div class="row"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-danger" id="yes">Delete all progress</button></div>`);
      $('#yes', md.el).addEventListener('click', () => { CSA.store.clearAll(); location.hash = '#/'; location.reload(); });
    });
  };

  // ---------- LEGAL ----------
  CSA.pages.legal = function (main) {
    const start = CSA.moduleById('start'); const l = start && start.lessons.find((x) => x.id.includes('disclaimer'));
    const law = start && start.lessons.find((x) => x.id.includes('ethics'));
    main.innerHTML = pageHead('Disclaimer') + `<div class="prose" id="lp">${l ? l.html : ''}${law ? '<hr>' + law.html : ''}</div>`;
    CSA.hydrate($('#lp', main), start, l);
  };

  CSA.notFound = function (main) {
    main.innerHTML = empty('Page not found', 'The link may be old or mistyped.', '<a class="btn btn-primary" href="#/">Go home</a>');
  };
})();
