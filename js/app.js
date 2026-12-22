/* App shell: router, navigation, search, background animation, first-run oath, offline support. */
(function () {
  'use strict';
  const CSA = window.CSA;
  const { esc, $, $$ } = CSA;
  const I = CSA.icon;
  const main = document.getElementById('main');

  // ---------- leave handlers (cleanup timers/workers when navigating) ----------
  let leaveFns = [];
  CSA.onLeave = (fn) => leaveFns.push(fn);
  const runLeave = () => { const fns = leaveFns; leaveFns = []; fns.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); };

  // ---------- routes ----------
  const ROUTES = [
    [/^\/?$/, 'home', () => CSA.pages.home(main)],
    [/^\/learn$/, 'learn', () => CSA.pages.learn(main)],
    [/^\/m\/([\w-]+)$/, 'learn', (m) => CSA.pages.module(main, m[1])],
    [/^\/l\/([\w-]+)\/([\w-]+)$/, 'learn', (m) => CSA.pages.lesson(main, m[1], m[2])],
    [/^\/review$/, 'review', () => CSA.pages.review(main)],
    [/^\/games$/, 'games', () => CSA.renderGames(main)],
    [/^\/game\/([\w-]+)$/, 'games', (m) => CSA.renderGame(main, m[1])],
    [/^\/lab$/, 'lab', () => CSA.renderLab(main)],
    [/^\/playground$/, 'playground', () => CSA.renderPlayground(main)],
    [/^\/tools(?:\/([\w-]+))?$/, 'tools', (m) => CSA.renderTools(main, m[1])],
    [/^\/certs$/, 'certs', () => CSA.pages.certs(main)],
    [/^\/resources$/, 'resources', () => CSA.pages.resources(main)],
    [/^\/glossary$/, 'glossary', () => CSA.pages.glossary(main)],
    [/^\/science$/, 'science', () => CSA.pages.science(main)],
    [/^\/profile$/, 'profile', () => CSA.pages.profile(main)],
    [/^\/settings$/, 'settings', () => CSA.pages.settings(main)],
    [/^\/legal$/, 'legal', () => CSA.pages.legal(main)],
  ];

  function route() {
    runLeave();
    const path = decodeURIComponent((location.hash || '#/').slice(1).split('?')[0]);
    let found = null;
    for (const [re, name, fn] of ROUTES) { const m = path.match(re); if (m) { found = [name, fn, m]; break; } }
    closeSidebar(); hideSearch();
    try {
      if (found) { found[1](found[2]); setActive(found[0]); } else { CSA.notFound(main); setActive(''); }
    } catch (e) {
      console.error(e);
      main.innerHTML = `<div class="card fade-in" style="max-width:620px;margin:40px auto"><div class="empty-ic bad">${I('triangle-alert')}</div><h2>Something went wrong on this page</h2>
        <p class="muted">The rest of the academy still works. You can go home, or reset this page's saved data if the problem continues.</p>
        <pre class="sql-view">${esc(e && e.message)}</pre><div class="row"><a class="btn btn-primary" href="#/">Go home</a><button class="btn btn-ghost" onclick="location.reload()">Reload</button></div></div>`;
    }
    window.scrollTo(0, 0);
    try { main.focus({ preventScroll: true }); } catch (e) {}
    const titles = { home: 'Home', learn: 'Learn', review: 'Review', games: 'Games', lab: 'Lab Terminal', playground: 'Playground', tools: 'Tools', certs: 'Certifications', resources: 'Resources', glossary: 'Glossary', science: 'Learning science', profile: 'Profile', settings: 'Settings', legal: 'Legal' };
    const h1 = main.querySelector('h1');
    document.title = (h1 ? h1.textContent.replace(/^[^\w]+/, '').trim() : titles[found && found[0]] || 'Teach Me') + ' · Teach Me Cybersecurity';
  }
  CSA.rerender = route;
  function setActive(name) { $$('[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === name)); }

  // ---------- player card & stats ----------
  function renderPlayer() {
    const st = CSA.state(); const lv = CSA.levelFor(st.xp);
    $('#player-card').innerHTML = `<div class="player-row">${CSA.avatarHTML(st.avatar)}<div><div class="player-name">${esc(st.name || 'Cyber Learner')}</div><div class="player-level">Lv ${lv.level} · ${esc(lv.rank)}</div></div></div>
      <div class="xpbar"><i style="width:${Math.round(lv.progress * 100)}%"></i></div><div class="player-meta"><span>${st.xp.toLocaleString()} XP</span><span class="streak">${I('flame')}${st.streak} day${st.streak === 1 ? '' : 's'}</span></div>`;
    $('#topbar-stats').innerHTML = `<span class="stat-pill fire" title="Day streak">${I('flame')}${st.streak}</span><span class="stat-pill" title="Experience points">${I('star')}${st.xp.toLocaleString()} XP</span><span class="stat-pill" title="Level">${I('medal')}Level ${lv.level}</span>`;
    const due = CSA.srs.due().length; const badge = $('#due-badge');
    badge.hidden = !due; badge.textContent = due > 99 ? '99+' : due;
  }

  // ---------- sidebar (mobile) ----------
  const sidebar = $('#sidebar'); const scrim = $('#scrim');
  function openSidebar() { sidebar.classList.add('open'); scrim.hidden = false; }
  function closeSidebar() { sidebar.classList.remove('open'); scrim.hidden = true; }
  $('#menu-btn').addEventListener('click', () => (sidebar.classList.contains('open') ? closeSidebar() : openSidebar()));
  scrim.addEventListener('click', closeSidebar);

  // ---------- search ----------
  const sInput = $('#search-input'); const sRes = $('#search-results');
  let index = null; let sel = -1;
  function buildIndex() {
    index = [];
    CSA.content.modules.forEach((m) => {
      index.push({ t: m.title, s: m.summary, h: '#/m/' + m.id, i: m.icon, k: 'Module' });
      m.lessons.forEach((l) => index.push({ t: l.title, s: m.title, body: l.text.toLowerCase(), h: `#/l/${m.id}/${l.id}`, i: m.icon, k: 'Lesson' }));
    });
    CSA.content.cards.forEach((c) => index.push({ t: CSA.strip(c.term), s: CSA.strip(c.def), h: '#/glossary', i: 'book-a', k: 'Term' }));
    (CSA.GAMES || []).forEach((g) => index.push({ t: g.name, s: g.desc, h: '#/game/' + g.id, i: g.icon, k: 'Game' }));
    [['Password generator', 'gen'], ['Password strength checker', 'check'], ['Hash generator (SHA-256)', 'hash'], ['Base64 / hex / URL encoder', 'codec'], ['Subnet calculator', 'subnet'], ['JWT decoder', 'jwt'], ['chmod permission calculator', 'perm']]
      .forEach(([t, id]) => index.push({ t, s: 'Security tool', h: '#/tools/' + id, i: 'toolbox', k: 'Tool' }));
    [['Lab Terminal', '#/lab', 'square-terminal'], ['Code Playground', '#/playground', 'code-xml'], ['Certifications', '#/certs', 'graduation-cap'], ['Free resources', '#/resources', 'library'], ['Themes and appearance', '#/settings', 'palette']]
      .forEach(([t, h, i]) => index.push({ t, s: 'Page', h, i, k: 'Page' }));
  }
  function hideSearch() { sRes.hidden = true; sel = -1; }
  function doSearch() {
    const q = sInput.value.trim().toLowerCase();
    if (q.length < 2) { hideSearch(); return; }
    if (!index) buildIndex();
    const words = q.split(/\s+/);
    const scored = [];
    for (const it of index) {
      const t = it.t.toLowerCase(); const s = (it.s || '').toLowerCase();
      let score = 0;
      for (const w of words) {
        if (t.includes(w)) score += t.startsWith(w) ? 12 : 8;
        else if (s.includes(w)) score += 3;
        else if (it.body && it.body.includes(w)) score += 1;
        else { score = 0; break; }
      }
      if (score) scored.push([score + (it.k === 'Lesson' ? 1 : 0), it]);
    }
    scored.sort((a, b) => b[0] - a[0]);
    const top = scored.slice(0, 12).map((x) => x[1]);
    const hl = (s) => { let e = esc(s); words.forEach((w) => { if (w.length > 1) e = e.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); }); return e; };
    sRes.innerHTML = top.length ? top.map((it, i) => `<a href="${it.h}" class="${i === sel ? 'sel' : ''}"><span class="sr-ic">${I(it.i)}</span><span class="sr-t">${hl(it.t)}<small>${it.k} · ${hl((it.s || '').slice(0, 90))}</small></span></a>`).join('') : '<div class="muted small" style="padding:10px">No results. Try "nmap", "XSS", "chmod" or "phishing".</div>';
    sRes.hidden = false;
    $$('a', sRes).forEach((a) => a.addEventListener('click', () => { sInput.value = ''; hideSearch(); }));
  }
  sInput.addEventListener('input', () => { sel = -1; doSearch(); });
  sInput.addEventListener('focus', doSearch);
  sInput.addEventListener('keydown', (e) => {
    const links = $$('a', sRes);
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(links.length - 1, sel + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); }
    else if (e.key === 'Enter') { const l = links[Math.max(0, sel)]; if (l) { location.hash = l.getAttribute('href'); sInput.value = ''; sInput.blur(); hideSearch(); } return; }
    else if (e.key === 'Escape') { sInput.blur(); hideSearch(); return; }
    else return;
    links.forEach((l, i) => l.classList.toggle('sel', i === sel));
    if (links[sel]) links[sel].scrollIntoView({ block: 'nearest' });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.search')) hideSearch(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); sInput.focus(); }
  });

  // ---------- quick theme cycle ----------
  $('#theme-quick').addEventListener('click', () => {
    const ids = CSA.THEMES.map((t) => t[0]); const i = ids.indexOf(CSA.settings.theme);
    CSA.settings.theme = ids[(i + 1) % ids.length]; CSA.settings.accent = ''; CSA.applySettings();
    CSA.toast('Theme: ' + CSA.THEMES[(i + 1) % ids.length][1], '', 'palette');
  });

  // ---------- first-run oath / disclaimer ----------
  function oath() {
    const st = CSA.state(); if (st.agreed) return;
    const md = CSA.modal(`<div class="modal-hero">${I('shield-check')}</div><h2>Welcome to Teach Me Cybersecurity</h2>
      <p>This academy teaches how attacks work <b>so you can defend against them</b> and practise ethical hacking legally.</p>
      <div class="callout callout-legal"><div class="callout-title"><span class="callout-icon">${I('scale')}</span>Educational content only</div><div class="callout-body">
        <p>Only test systems you <b>own</b> or have <b>written permission</b> to test. Unauthorized hacking is illegal. The creators are <b>not responsible</b> for any unethical or illegal use of this material.</p></div></div>
      <label class="inline" style="margin:8px 0 16px"><input type="checkbox" id="agree-cb"> I agree to use what I learn ethically and legally.</label>
      <div class="row"><input type="text" id="agree-name" placeholder="Your first name (optional)" maxlength="40" style="flex:1;min-width:160px"><button class="btn btn-primary" id="agree-btn" disabled>Start learning${I('arrow-right')}</button></div>
      <p class="small muted" style="margin-bottom:0">Your progress is saved only in this browser. <a href="#/legal" data-close>Read the full disclaimer</a></p>`, { locked: true });
    const cb = $('#agree-cb', md.el); const btn = $('#agree-btn', md.el);
    cb.addEventListener('change', () => { btn.disabled = !cb.checked; });
    btn.addEventListener('click', () => {
      const s = CSA.state(); s.agreed = true; s.name = $('#agree-name', md.el).value.trim().slice(0, 40); CSA.save(); md.close();
      CSA.addXP(20, 'Took the hacker\'s oath'); CSA.confetti(); renderPlayer(); route();
    });
  }

  // ---------- offline support ----------
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  // ---------- boot ----------
  CSA.paintIcons(document);
  CSA.applySettings();
  CSA.touchDay();
  CSA.on('state', renderPlayer);
  CSA.on('missions', renderPlayer);
  addEventListener('hashchange', route);
  renderPlayer();
  route();
  CSA.checkBadges();
  setTimeout(oath, 300);
})();
