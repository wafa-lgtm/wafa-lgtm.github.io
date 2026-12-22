/* Code Playground — JavaScript and Python run inside Web Workers with timeouts,
   so a bad loop can never freeze or crash the page. */
(function () {
  'use strict';
  const CSA = window.CSA;
  const I = CSA.icon;
  const { esc, $, $$ } = CSA;

  const PYODIDE_LOCAL = new URL('vendor/pyodide/', location.href).href;
  const PYODIDE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';
  const JS_TIMEOUT = 8000; const PY_TIMEOUT = 30000;

  const JS_WORKER = `
    const send = (type, data) => postMessage({ type, data });
    const fmt = (v) => { try { if (typeof v === 'string') return v; if (v instanceof Error) return v.name + ': ' + v.message; return JSON.stringify(v, (k, x) => typeof x === 'bigint' ? x.toString() + 'n' : x, 2) ?? String(v); } catch (e) { return String(v); } };
    const con = { log: (...a) => send('out', a.map(fmt).join(' ')), info: (...a) => send('out', a.map(fmt).join(' ')), warn: (...a) => send('warn', a.map(fmt).join(' ')), error: (...a) => send('err', a.map(fmt).join(' ')), table: (t) => send('out', fmt(t)), clear: () => send('clear') };
    self.console = Object.assign(self.console || {}, con);
    self.alert = (m) => send('warn', '[alert] ' + fmt(m));
    self.prompt = () => null;
    onmessage = async (e) => {
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      try { const fn = new AsyncFunction(e.data.code); const r = await fn(); if (r !== undefined) send('out', '=> ' + fmt(r)); send('done'); }
      catch (err) { send('err', (err && err.name ? err.name + ': ' : '') + (err && err.message ? err.message : String(err))); send('done', { error: true }); }
    };`;

  const PY_WORKER = `
    let py = null;
    const send = (type, data) => postMessage({ type, data });
    async function boot(urls) {
      let lastErr = null;
      for (const url of urls) {
        try {
          send('sys', 'Loading Python from ' + (url.startsWith('http') && !url.includes(location.host || '###') ? url.split('/')[2] : 'this site') + '…');
          importScripts(url + 'pyodide.js');
          py = await loadPyodide({ indexURL: url, stdout: (s) => send('out', s), stderr: (s) => send('err', s) });
          send('ready'); return;
        } catch (e) { lastErr = e; }
      }
      send('fail', String(lastErr && lastErr.message || lastErr));
    }
    onmessage = async (e) => {
      const m = e.data;
      if (m.type === 'boot') return boot(m.urls);
      if (m.type === 'run') {
        const lines = (m.stdin || '').split('\\n');
        try {
          py.setStdin({ stdin: () => (lines.length ? lines.shift() + '\\n' : undefined), autoEOF: true });
          const ns = py.globals.get('dict')(); ns.set('__name__', '__main__');
          const r = await py.runPythonAsync(m.code, { globals: ns });
          if (r !== undefined && r !== null) send('out', '=> ' + String(r));
          ns.destroy(); send('done');
        } catch (err) {
          let msg = String(err && err.message || err);
          const i = msg.indexOf('File "<exec>"'); if (i > 0) msg = 'Traceback (most recent call last):\\n  ' + msg.slice(i);
          send('err', msg.trim()); send('done', { error: true });
        }
      }
    };`;

  function makeWorker(src) {
    const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    const w = new Worker(url); setTimeout(() => URL.revokeObjectURL(url), 10000); return w;
  }

  // ---------- Python runtime manager ----------
  const py = { worker: null, state: 'idle', waiters: [], handlers: null };
  function pyBoot(log) {
    if (py.state === 'ready') return Promise.resolve();
    if (py.state === 'loading') return new Promise((res, rej) => py.waiters.push({ res, rej }));
    py.state = 'loading';
    return new Promise((res, rej) => {
      py.waiters.push({ res, rej });
      try { py.worker = makeWorker(PY_WORKER); } catch (e) { py.state = 'idle'; py.waiters.splice(0).forEach((w) => w.rej(e)); return; }
      py.worker.onmessage = (ev) => {
        const { type, data } = ev.data;
        if (type === 'ready') { py.state = 'ready'; py.waiters.splice(0).forEach((w) => w.res()); }
        else if (type === 'fail') { py.state = 'idle'; try { py.worker.terminate(); } catch (e) {} py.worker = null; py.waiters.splice(0).forEach((w) => w.rej(new Error(data))); }
        else if (py.handlers) py.handlers(type, data); else if (type === 'sys' && log) log('sys', data);
      };
      py.worker.onerror = (e) => { e.preventDefault(); if (py.state === 'loading') { py.state = 'idle'; py.waiters.splice(0).forEach((w) => w.rej(new Error(e.message || 'Worker error'))); } };
      const urls = location.protocol === 'file:' ? [PYODIDE_CDN] : [PYODIDE_LOCAL, PYODIDE_CDN];
      py.worker.postMessage({ type: 'boot', urls });
    });
  }
  function pyKill() { if (py.worker) { try { py.worker.terminate(); } catch (e) {} } py.worker = null; py.state = 'idle'; py.handlers = null; }

  // ---------- examples ----------
  const EX = {
    javascript: {
      'Hello, hacker': `// Welcome! Press Run (or Ctrl+Enter)\nconst name = "future defender";\nconsole.log(\`Hello, \${name}!\`);\n\nfor (let i = 3; i > 0; i--) console.log(i + "…");\nconsole.log("Access granted (legally).");`,
      'Password generator': `const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";\nfunction secureRandomInt(max) {\n  const buf = new Uint32Array(1);\n  const limit = Math.floor(2 ** 32 / max) * max;\n  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);\n  return buf[0] % max;\n}\nfunction password(len = 20) {\n  return Array.from({ length: len }, () => chars[secureRandomInt(chars.length)]).join("");\n}\nfor (let i = 0; i < 5; i++) console.log(password());\nconsole.log("Entropy ≈", Math.round(20 * Math.log2(chars.length)), "bits");`,
      'SHA-256 hashing': `async function sha256(text) {\n  const data = new TextEncoder().encode(text);\n  const hash = await crypto.subtle.digest("SHA-256", data);\n  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");\n}\nconsole.log("hello  →", await sha256("hello"));\nconsole.log("hellp  →", await sha256("hellp"));\nconsole.log("One letter changed, totally different hash: the avalanche effect!");`,
      'XSS: escape output': `function escapeHTML(s) {\n  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));\n}\nconst comment = '<img src=x onerror="alert(document.cookie)">';\nconsole.log("Unsafe:", "<p>" + comment + "</p>");\nconsole.log("Safe:  ", "<p>" + escapeHTML(comment) + "</p>");`,
      'SQL injection demo': `// How string-building creates SQL injection\nfunction buildQuery(user, pass) {\n  return "SELECT * FROM users WHERE username = '" + user + "' AND password = '" + pass + "'";\n}\nconsole.log(buildQuery("alice", "secret"));\nconsole.log(buildQuery("' OR '1'='1' -- ", "anything"));\nconsole.log("\\nFix: parameterized queries → db.execute('... WHERE username = ?', [user])");`,
      'Port-risk auditor': `const risky = { 21: "FTP (plain text)", 23: "Telnet (plain text)", 445: "SMB", 3306: "MySQL", 3389: "RDP", 6379: "Redis" };\nconst open = [22, 80, 443, 3306, 3389];\nfor (const p of open) console.log(p, risky[p] ? "RISK: " + risky[p] + ", should not be public" : "ok, expected");`,
      'Infinite loop (safe!)': `// Try it: this loop never ends, but the playground stops it after ${JS_TIMEOUT / 1000} seconds.\nlet i = 0;\nwhile (true) { i++; }`,
    },
    python: {
      'Hello, hacker': `# Welcome! Press Run (or Ctrl+Enter). Python loads the first time (a few seconds).\nname = "future defender"\nprint(f"Hello, {name}!")\nfor i in range(3, 0, -1):\n    print(f"{i}…")\nprint("Access granted (legally).")`,
      'Caesar cipher + brute force': `def caesar(text, shift):\n    out = ""\n    for ch in text:\n        if ch.isalpha():\n            base = ord('A') if ch.isupper() else ord('a')\n            out += chr((ord(ch) - base + shift) % 26 + base)\n        else:\n            out += ch\n    return out\n\nsecret = caesar("Meet me at the server room", 7)\nprint("Encrypted:", secret)\nfor key in range(1, 26):\n    print(f"{key:2}: {caesar(secret, -key)}")`,
      'Password strength': `import math, re\n\ndef entropy(pw):\n    pool = 0\n    if re.search(r"[a-z]", pw): pool += 26\n    if re.search(r"[A-Z]", pw): pool += 26\n    if re.search(r"[0-9]", pw): pool += 10\n    if re.search(r"[^a-zA-Z0-9]", pw): pool += 33\n    return round(len(pw) * math.log2(pool)) if pool else 0\n\npw = input("Password to test: ") or "Summer2025!"\nprint(pw, "→", entropy(pw), "bits (before pattern penalties!)")`,
      'Hashing & salting': `import hashlib, os\nprint("SHA-256('hello') =", hashlib.sha256(b"hello").hexdigest())\nsalt = os.urandom(16)\nprint("Salt:", salt.hex())\nprint("Salted hash:", hashlib.sha256(salt + b"hello").hexdigest())\nprint("PBKDF2:", hashlib.pbkdf2_hmac("sha256", b"hello", salt, 100_000).hex())`,
      'Log analyzer': `import re\nfrom collections import Counter\nlog = """Failed password for root from 185.220.101.4 port 51234\nFailed password for admin from 185.220.101.4 port 51240\nFailed password for root from 45.155.205.99 port 40100\nAccepted password for deploy from 185.220.101.4 port 51262\nFailed password for test from 185.220.101.4 port 51250"""\nfails = Counter(re.findall(r"Failed password for \\S+ from (\\S+)", log))\nfor ip, n in fails.most_common():\n    print(ip, n, "<-- brute force?" if n >= 3 else "")`,
      'Base64 is not encryption': `import base64\nhidden = base64.b64encode(b"admin:SuperSecret123").decode()\nprint("'Hidden':", hidden)\nprint("Decoded by anyone:", base64.b64decode(hidden).decode())`,
      'Phishing URL check': `from urllib.parse import urlparse\nfor url in ["https://www.paypal.com/signin", "https://paypal.com.secure-verify.io/login", "https://paypa1.com"]:\n    host = urlparse(url).hostname\n    real = ".".join(host.split(".")[-2:])\n    print(f"{url}\\n   real domain: {real} {'OK' if real == 'paypal.com' else 'SUSPICIOUS'}")`,
      'Infinite loop (safe!)': `# This never ends, but the playground stops it after ${PY_TIMEOUT / 1000} seconds\n# (Python then reloads, which takes a moment).\nwhile True:\n    pass`,
    },
  };

  CSA.playgroundLoad = (lang, code) => {
    CSA.store.set('pg:pending', { lang, code });
    if (location.hash === '#/playground') CSA.rerender(); else location.hash = '#/playground';
  };

  CSA.renderPlayground = function (main) {
    const pending = CSA.store.get('pg:pending', null); CSA.store.remove('pg:pending');
    let lang = pending ? pending.lang : CSA.store.get('pg:lang', 'python');
    const codes = CSA.store.get('pg:code', {});
    if (pending) codes[lang] = pending.code;

    main.innerHTML = `
      ${CSA.pageHead('code-xml', 'Learn by doing', 'Code playground', 'Write and run real <b>Python</b> and <b>JavaScript</b> in your browser. Code runs in an isolated sandbox with a time limit, so nothing can freeze the page.')}
      <div class="pg-toolbar">
        <div class="tabs" id="pg-tabs"><button data-l="python">Python</button><button data-l="javascript">JavaScript</button></div>
        <select id="pg-ex" style="width:auto;max-width:240px" aria-label="Examples"></select>
        <span class="spacer"></span>
        <button class="btn btn-ghost" id="pg-copy" title="Copy code">${I('copy')}Copy</button>
        <button class="btn btn-ghost" id="pg-stop" disabled>${I('square')}Stop</button>
        <button class="btn btn-primary" id="pg-run">${I('play')}Run <kbd class="kbd-on-accent">Ctrl+Enter</kbd></button>
      </div>
      <div class="pg-layout">
        <div><div class="editor"><div class="gutter" id="pg-gutter">1</div><textarea id="pg-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Code editor"></textarea></div>
          <details class="stdin-box" style="margin-top:10px"><summary class="small muted" style="cursor:pointer">Input for <code>input()</code> (one line per call)</summary><textarea id="pg-stdin" rows="3" placeholder="Type input lines here" style="margin-top:8px"></textarea></details></div>
        <div class="console"><div class="console-head">${I('panel-bottom')}<span>Output</span><span class="spacer"></span><span id="pg-status"></span><button class="btn-mini" id="pg-clear">${I('eraser')}Clear</button></div><div class="console-out" id="pg-out"></div></div>
      </div>
      <div class="callout callout-info"><div class="callout-title"><span class="callout-icon">${I('info')}</span>Sandbox notes</div><div class="callout-body"><p>The sandbox has no network or file access (that's a security feature!). Network tools like port scanners must run on your own machine. Python loads from this site, or from the jsDelivr CDN if the local copy isn't reachable (for example when the page is opened as a local file).</p></div></div>`;

    const ta = $('#pg-code', main); const gutter = $('#pg-gutter', main); const out = $('#pg-out', main);
    const runBtn = $('#pg-run', main); const stopBtn = $('#pg-stop', main); const status = $('#pg-status', main);
    let jsWorker = null; let timer = null; let running = false;

    const log = (type, text) => {
      if (type === 'clear') { out.innerHTML = ''; return; }
      const cls = { err: 'err', warn: 'warn', sys: 'sys', ok: 'ok' }[type] || '';
      out.insertAdjacentHTML('beforeend', `<div class="${cls}">${esc(text)}</div>`);
      if (out.childElementCount > 2000) out.firstElementChild.remove();
      out.scrollTop = out.scrollHeight;
    };
    const updGutter = () => { const n = ta.value.split('\n').length; let s = ''; for (let i = 1; i <= n; i++) s += i + '\n'; gutter.textContent = s; gutter.scrollTop = ta.scrollTop; };
    const fillExamples = () => {
      const sel = $('#pg-ex', main);
      sel.innerHTML = `<option value="">Load an example…</option>` + Object.keys(EX[lang]).map((k) => `<option>${esc(k)}</option>`).join('');
    };
    const setLang = (l) => {
      codes[lang] = ta.value; lang = l; CSA.store.set('pg:lang', l);
      $$('#pg-tabs button', main).forEach((b) => b.classList.toggle('on', b.dataset.l === l));
      ta.value = codes[l] || Object.values(EX[l])[0]; updGutter(); fillExamples();
      status.textContent = l === 'python' ? (py.state === 'ready' ? 'Python ready' : 'Python loads on first run') : 'JavaScript ready';
    };
    const save = () => { codes[lang] = ta.value; CSA.store.set('pg:code', codes); };

    const finish = (ok) => {
      running = false; clearTimeout(timer); runBtn.disabled = false; stopBtn.disabled = true;
      status.textContent = ok === false ? 'Error' : ok === 'stopped' ? 'Stopped' : 'Done';
      const st = CSA.state(); if (!st.ranCode) { st.ranCode = true; CSA.save(); CSA.addXP(10, 'First code run'); }
    };

    async function run() {
      if (running) return; save();
      running = true; runBtn.disabled = true; stopBtn.disabled = false; out.innerHTML = '';
      const code = ta.value;
      if (lang === 'javascript') {
        status.textContent = 'Running…';
        try { jsWorker = makeWorker(JS_WORKER); } catch (e) { log('err', 'Could not start the sandbox: ' + e.message); return finish(false); }
        jsWorker.onmessage = (ev) => { const { type, data } = ev.data; if (type === 'done') { jsWorker.terminate(); jsWorker = null; finish(!(data && data.error)); } else log(type, data); };
        jsWorker.onerror = (e) => { e.preventDefault(); log('err', e.message || 'Error'); jsWorker.terminate(); jsWorker = null; finish(false); };
        timer = setTimeout(() => { if (jsWorker) { jsWorker.terminate(); jsWorker = null; log('err', `Stopped after ${JS_TIMEOUT / 1000}s: infinite loop? The page is safe.`); finish(false); } }, JS_TIMEOUT);
        jsWorker.postMessage({ code });
      } else {
        status.innerHTML = '<span class="spinner"></span> loading Python';
        try { await pyBoot(log); } catch (e) {
          log('err', 'Python could not load: ' + e.message);
          log('sys', 'Python needs either this site served over http(s), or an internet connection to the jsDelivr CDN. JavaScript works everywhere.');
          return finish(false);
        }
        if (!running) return;
        status.textContent = 'Running…';
        py.handlers = (type, data) => { if (type === 'done') { py.handlers = null; finish(!(data && data.error)); } else log(type, data); };
        timer = setTimeout(() => { if (running) { pyKill(); log('err', `Stopped after ${PY_TIMEOUT / 1000}s: infinite loop? Python will reload on the next run.`); finish(false); } }, PY_TIMEOUT);
        py.worker.postMessage({ type: 'run', code, stdin: $('#pg-stdin', main).value });
      }
    }
    function stop() {
      if (!running) return;
      if (lang === 'javascript' && jsWorker) { jsWorker.terminate(); jsWorker = null; }
      if (lang === 'python') pyKill();
      log('warn', 'Stopped by you.'); finish('stopped');
    }

    ta.addEventListener('input', () => { updGutter(); save(); });
    ta.addEventListener('scroll', () => { gutter.scrollTop = ta.scrollTop; });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); return; }
      if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); updGutter(); }
      if (e.key === 'Enter' && !e.ctrlKey) {
        const s = ta.selectionStart; const lineStart = ta.value.lastIndexOf('\n', s - 1) + 1; const line = ta.value.slice(lineStart, s);
        let indent = (line.match(/^\s*/) || [''])[0]; if (/[:{[(]\s*$/.test(line)) indent += '    ';
        e.preventDefault(); ta.setRangeText('\n' + indent, s, ta.selectionEnd, 'end'); updGutter();
      }
    });
    $$('#pg-tabs button', main).forEach((b) => b.addEventListener('click', () => { if (!running) setLang(b.dataset.l); }));
    $('#pg-ex', main).addEventListener('change', (e) => { if (e.target.value) { ta.value = EX[lang][e.target.value]; updGutter(); save(); e.target.value = ''; } });
    runBtn.addEventListener('click', run); stopBtn.addEventListener('click', stop);
    $('#pg-clear', main).addEventListener('click', () => { out.innerHTML = ''; });
    $('#pg-copy', main).addEventListener('click', async () => { if (await CSA.copy(ta.value)) CSA.toast('Code copied', 'good', 'clipboard-check'); });

    $$('#pg-tabs button', main).forEach((b) => b.classList.toggle('on', b.dataset.l === lang));
    ta.value = codes[lang] || Object.values(EX[lang])[0]; updGutter(); fillExamples();
    status.textContent = lang === 'python' ? (py.state === 'ready' ? 'Python ready' : 'Python loads on first run') : 'JavaScript ready';
    log('sys', 'Ready. Press Run, or pick an example from the menu.');
    if (pending) setTimeout(run, 50);
    CSA.onLeave(() => { if (jsWorker) { jsWorker.terminate(); jsWorker = null; } clearTimeout(timer); if (running && lang === 'python') pyKill(); });
  };
})();
