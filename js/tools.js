/* Security tools — everything runs locally in the browser. */
(function () {
  'use strict';
  const CSA = window.CSA;
  const I = CSA.icon;
  const { esc, $, $$ } = CSA;

  // ---------- crypto-safe random ----------
  function randInt(max) {
    if (max <= 0) return 0;
    const lim = Math.floor(0x100000000 / max) * max; const buf = new Uint32Array(1);
    for (;;) { crypto.getRandomValues(buf); if (buf[0] < lim) return buf[0] % max; }
  }
  CSA.randInt = randInt;

  const SETS = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', symbols: '!@#$%^&*()-_=+[]{};:,.?/~' };
  const AMBIG = /[Il1O0o]/g;

  function genPassword(o) {
    let pools = []; if (o.lower) pools.push(SETS.lower); if (o.upper) pools.push(SETS.upper); if (o.digits) pools.push(SETS.digits); if (o.symbols) pools.push(SETS.symbols);
    if (!pools.length) pools = [SETS.lower];
    if (o.noAmbig) pools = pools.map((p) => p.replace(AMBIG, '')).filter(Boolean);
    const all = pools.join('');
    const len = Math.max(4, Math.min(128, o.length | 0));
    let out = pools.map((p) => p[randInt(p.length)]); // at least one of each
    while (out.length < len) out.push(all[randInt(all.length)]);
    for (let i = out.length - 1; i > 0; i--) { const j = randInt(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
    out = out.slice(0, len);
    return { pw: out.join(''), bits: Math.round(len * Math.log2(all.length)) };
  }
  function genPassphrase(o) {
    const words = CSA.extras.words || ['alpha', 'bravo', 'charlie'];
    const n = Math.max(3, Math.min(12, o.words | 0));
    let parts = Array.from({ length: n }, () => words[randInt(words.length)]);
    if (o.capital) parts = parts.map((w) => w[0].toUpperCase() + w.slice(1));
    let bits = n * Math.log2(words.length);
    if (o.number) { parts.push(String(randInt(100))); bits += Math.log2(100); }
    return { pw: parts.join(o.sep === undefined ? '-' : o.sep), bits: Math.round(bits) };
  }
  CSA.genPassword = genPassword;

  // ---------- strength estimator (offline, pattern-aware) ----------
  function strength(pw) {
    const res = { bits: 0, score: 0, label: 'Empty', warnings: [], tips: [] };
    if (!pw) return res;
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26; if (/[A-Z]/.test(pw)) pool += 26; if (/[0-9]/.test(pw)) pool += 10; if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
    let bits = pw.length * Math.log2(Math.max(pool, 2));
    const lower = pw.toLowerCase();
    const deleet = lower.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/@/g, 'a').replace(/\$/g, 's').replace(/5/g, 's').replace(/7/g, 't').replace(/!/g, 'i');
    const core = deleet.replace(/[^a-z]+$/g, '').replace(/^[^a-z]+/g, '');
    const common = CSA.extras.common || [];
    if (common.includes(lower) || common.includes(deleet) || common.includes(core)) { bits = Math.min(bits, 8); res.warnings.push('This is (or is based on) one of the most common passwords — it would be guessed instantly.'); }
    else {
      const words = (CSA.extras.words || []).concat(common.filter((w) => w.length >= 4 && /^[a-z]+$/.test(w)));
      const found = words.filter((w) => w.length >= 4 && deleet.includes(w));
      if (found.length) { bits -= found.reduce((a, w) => a + Math.max(0, w.length * 3.3 - 11), 0); res.warnings.push('Contains dictionary word(s): ' + [...new Set(found)].slice(0, 3).join(', ') + '. Attackers try words first.'); }
    }
    if (/(.)\1{2,}/.test(pw)) { bits -= 8; res.warnings.push('Repeated characters (like "aaa") add little strength.'); }
    if (/(0123|1234|2345|3456|4567|5678|6789|abcd|bcde|qwer|wert|asdf|zxcv)/i.test(pw)) { bits -= 10; res.warnings.push('Contains a keyboard or alphabet sequence.'); }
    if (/(19|20)\d{2}/.test(pw)) { bits -= 6; res.warnings.push('Contains a year — very common pattern.'); }
    if (/^[A-Z][a-z]+[0-9]+[!@#$%^&*]?$/.test(pw)) { bits -= 10; res.warnings.push('"Capital + word + numbers + symbol" is the #1 pattern cracking tools try.'); }
    bits = Math.max(0, Math.round(bits));
    if (pw.length < 12) res.tips.push('Use at least 12–16 characters (or 4–6 random words).');
    if (pool < 60 && pw.length < 20) res.tips.push('Longer is better than more symbols — but mixing types helps too.');
    res.tips.push('Use a unique password for every site, stored in a password manager.');
    res.bits = bits;
    res.score = bits < 28 ? 0 : bits < 45 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
    res.label = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'][res.score];
    return res;
  }
  CSA.pwStrength = strength;

  function crackTime(bits, perSec) {
    const secs = Math.pow(2, bits) / 2 / perSec;
    if (secs < 1) return 'instantly';
    const units = [['years', 31557600], ['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]];
    if (secs > 31557600 * 1e6) return 'millions of years+';
    for (const [n, s] of units) if (secs >= s) { const v = secs / s; return (v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(1)) + ' ' + n; }
    return 'instantly';
  }
  CSA.crackTime = crackTime;
  const meterColor = (s) => ['var(--bad)', '#fb923c', 'var(--warn)', '#84cc16', 'var(--good)'][s];

  // ---------- encoders ----------
  const utf8 = (s) => new TextEncoder().encode(s);
  const b64enc = (s) => { let bin = ''; utf8(s).forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin); };
  const b64dec = (s) => { const bin = atob(s.replace(/\s+/g, '')); return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))); };
  const rot = (s, n) => s.replace(/[a-z]/gi, (c) => { const b = c <= 'Z' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + n) % 26 + 26) % 26 + b); });
  const CODECS = {
    base64: { name: 'Base64', enc: b64enc, dec: b64dec },
    hex: { name: 'Hex', enc: (s) => Array.from(utf8(s)).map((b) => b.toString(16).padStart(2, '0')).join(' '), dec: (s) => new TextDecoder().decode(Uint8Array.from((s.replace(/[^0-9a-f]/gi, '').match(/../g) || []).map((h) => parseInt(h, 16)))) },
    binary: { name: 'Binary', enc: (s) => Array.from(utf8(s)).map((b) => b.toString(2).padStart(8, '0')).join(' '), dec: (s) => new TextDecoder().decode(Uint8Array.from((s.replace(/[^01]/g, '').match(/.{8}/g) || []).map((b) => parseInt(b, 2)))) },
    url: { name: 'URL', enc: encodeURIComponent, dec: decodeURIComponent },
    html: { name: 'HTML entities', enc: (s) => esc(s), dec: (s) => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; } },
    rot13: { name: 'ROT13', enc: (s) => rot(s, 13), dec: (s) => rot(s, 13) },
    caesar: { name: 'Caesar', enc: (s, k) => rot(s, k), dec: (s, k) => rot(s, -k) },
    reverse: { name: 'Reverse', enc: (s) => [...s].reverse().join(''), dec: (s) => [...s].reverse().join('') },
  };
  CSA.codecs = CODECS;

  async function digest(algo, text) {
    if (!(window.crypto && crypto.subtle)) throw new Error('Web Crypto not available (needs https or localhost)');
    const buf = await crypto.subtle.digest(algo, utf8(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  CSA.digest = digest;

  // ---------- subnet ----------
  function subnet(input) {
    const m = String(input).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/);
    if (!m) throw new Error('Use the format 192.168.1.10/24');
    const oct = m.slice(1, 5).map(Number); const prefix = m[5] === undefined ? 24 : Number(m[5]);
    if (oct.some((o) => o > 255) || prefix > 32) throw new Error('Octets must be 0–255 and prefix 0–32');
    const ip = ((oct[0] << 24) >>> 0) + (oct[1] << 16) + (oct[2] << 8) + oct[3];
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const net = (ip & mask) >>> 0; const bc = (net | (~mask >>> 0)) >>> 0;
    const toIp = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
    const total = Math.pow(2, 32 - prefix);
    const usable = prefix >= 31 ? (prefix === 32 ? 1 : 2) : total - 2;
    const first = prefix >= 31 ? net : net + 1; const last = prefix >= 31 ? bc : bc - 1;
    const priv = (oct[0] === 10) || (oct[0] === 172 && oct[1] >= 16 && oct[1] <= 31) || (oct[0] === 192 && oct[1] === 168);
    const type = oct[0] === 127 ? 'Loopback' : (oct[0] === 169 && oct[1] === 254) ? 'Link-local' : priv ? 'Private (RFC 1918)' : oct[0] >= 224 && oct[0] <= 239 ? 'Multicast' : 'Public';
    return { 'Address': toIp(ip), 'CIDR': '/' + prefix, 'Subnet mask': toIp(mask), 'Wildcard mask': toIp(~mask >>> 0), 'Network address': toIp(net), 'Broadcast address': toIp(bc), 'First usable host': toIp(first), 'Last usable host': toIp(last), 'Total addresses': total.toLocaleString(), 'Usable hosts': usable.toLocaleString(), 'Type': type, 'Binary mask': toIp(mask).split('.').map((o) => Number(o).toString(2).padStart(8, '0')).join('.') };
  }
  CSA.subnet = subnet;

  // ---------- JWT ----------
  function decodeJwt(token) {
    const parts = token.trim().split('.');
    if (parts.length < 2) throw new Error('A JWT has 3 parts separated by dots: header.payload.signature');
    const dec = (p) => JSON.parse(b64dec(p.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((p.length + 3) % 4)));
    const header = dec(parts[0]); const payload = dec(parts[1]);
    const warn = [];
    if (String(header.alg).toLowerCase() === 'none') warn.push('alg "none" — the token is NOT signed. Servers must reject this!');
    if (payload.exp && payload.exp * 1000 < Date.now()) warn.push('Token is expired (exp is in the past).');
    if (!payload.exp) warn.push('No expiry (exp) — tokens should be short-lived.');
    const sens = Object.keys(payload).filter((k) => /pass|secret|ssn|card|pin/i.test(k));
    if (sens.length) warn.push('Payload contains sensitive-looking fields: ' + sens.join(', ') + '. Remember: anyone can read a JWT payload!');
    return { header, payload, warn, signature: parts[2] || '' };
  }

  // ---------- render ----------
  const TABS = [
    ['gen', 'Password generator', 'key-round'], ['check', 'Strength checker', 'shield-check'], ['hash', 'Hash generator', 'hash'], ['codec', 'Encode / decode', 'arrow-left-right'],
    ['subnet', 'Subnet calculator', 'network'], ['jwt', 'JWT decoder', 'ticket'], ['perm', 'chmod calculator', 'file-lock'],
  ];

  CSA.renderTools = function (main, sub) {
    const tab = TABS.some((t) => t[0] === sub) ? sub : 'gen';
    main.innerHTML = `
      ${CSA.pageHead('toolbox', 'Security toolbox', 'Security tools', 'Real tools you can use every day. Everything runs <b>only on your device</b>: nothing you type is sent anywhere.')}
      <div class="tool-tabs" role="tablist">${TABS.map(([id, n, ic]) => `<button role="tab" data-tab="${id}" class="${id === tab ? 'on' : ''}">${I(ic)}${n}</button>`).join('')}</div>
      <div id="tool-body" class="fade-in"></div>`;
    $$('.tool-tabs button', main).forEach((b) => b.addEventListener('click', () => { location.hash = '#/tools/' + b.dataset.tab; }));
    const body = $('#tool-body', main);
    ({ gen: toolGen, check: toolCheck, hash: toolHash, codec: toolCodec, subnet: toolSubnet, jwt: toolJwt, perm: toolPerm })[tab](body);
  };

  function toolGen(el) {
    const st = CSA.store.get('gen', { mode: 'chars', length: 20, lower: true, upper: true, digits: true, symbols: true, noAmbig: false, words: 5, sep: '-', capital: true, number: true });
    el.innerHTML = `
      <div class="grid grid-2">
        <div class="card">
          <div class="tabs" style="margin-bottom:14px"><button data-mode="chars">Random characters</button><button data-mode="words">Passphrase</button></div>
          <div class="pw-out"><code id="pw">…</code><button class="btn-mini" id="regen" title="New password">↻</button><button class="btn-mini" id="cp">⧉ Copy</button></div>
          <div class="meter"><i id="meter"></i></div>
          <div class="row small"><b id="bits"></b><span class="muted" id="crack"></span></div>
          <div id="opts" style="margin-top:16px"></div>
        </div>
        <div class="card">
          <h3 style="margin-top:0">Why this is safe</h3>
          <ul class="small">
            <li>Uses <code>crypto.getRandomValues()</code> — the browser's cryptographically secure random generator, not <code>Math.random()</code>.</li>
            <li>Rejection sampling avoids "modulo bias", so every character is equally likely.</li>
            <li>The passphrase list has ${CSA.extras.words.length} words (≈${Math.log2(CSA.extras.words.length).toFixed(1)} bits per word). The full EFF Diceware list has 7,776 words (≈12.9 bits per word).</li>
            <li>Nothing is stored or sent. Save passwords in a password manager.</li>
          </ul>
          <div class="callout callout-tip"><div class="callout-title"><span class="callout-icon">${I('lightbulb')}</span>Rule of thumb</div><div class="callout-body"><p>70+ bits = strong for online accounts. Your password manager's master password: a 6-word passphrase.</p></div></div>
        </div>
      </div>`;
    const pwEl = $('#pw', el);
    function opts() {
      $$('.tabs button', el).forEach((b) => b.classList.toggle('on', b.dataset.mode === st.mode));
      const o = $('#opts', el);
      if (st.mode === 'chars') {
        o.innerHTML = `<label>Length: <b id="lenv">${st.length}</b></label><input type="range" min="8" max="64" value="${st.length}" id="len">
          <div class="grid grid-2" style="margin-top:10px;gap:8px">
          ${[['lower', 'a–z'], ['upper', 'A–Z'], ['digits', '0–9'], ['symbols', '!@#$'], ['noAmbig', 'Avoid look-alikes (l, 1, O, 0)']].map(([k, n]) => `<label class="inline"><input type="checkbox" data-k="${k}" ${st[k] ? 'checked' : ''}> ${n}</label>`).join('')}</div>`;
        $('#len', o).addEventListener('input', (e) => { st.length = +e.target.value; $('#lenv', o).textContent = st.length; make(); });
      } else {
        o.innerHTML = `<label>Words: <b id="wv">${st.words}</b></label><input type="range" min="3" max="10" value="${st.words}" id="wn">
          <div class="row" style="margin-top:10px"><label class="inline"><input type="checkbox" data-k="capital" ${st.capital ? 'checked' : ''}> Capitalize</label>
          <label class="inline"><input type="checkbox" data-k="number" ${st.number ? 'checked' : ''}> Add a number</label>
          <label class="inline">Separator <select id="sep" style="width:auto">${['-', ' ', '.', '_', ''].map((s) => `<option value="${s}" ${st.sep === s ? 'selected' : ''}>${s === ' ' ? 'space' : s === '' ? 'none' : s}</option>`).join('')}</select></label></div>`;
        $('#wn', o).addEventListener('input', (e) => { st.words = +e.target.value; $('#wv', o).textContent = st.words; make(); });
        $('#sep', o).addEventListener('change', (e) => { st.sep = e.target.value; make(); });
      }
      $$('input[data-k]', o).forEach((c) => c.addEventListener('change', () => { st[c.dataset.k] = c.checked; make(); }));
    }
    function make() {
      const r = st.mode === 'chars' ? genPassword(st) : genPassphrase(st);
      pwEl.textContent = r.pw;
      const score = r.bits < 28 ? 0 : r.bits < 45 ? 1 : r.bits < 60 ? 2 : r.bits < 80 ? 3 : 4;
      const m = $('#meter', el); m.style.width = Math.min(100, r.bits / 1.28) + '%'; m.style.background = meterColor(score);
      $('#bits', el).textContent = `≈ ${r.bits} bits of entropy`;
      $('#crack', el).textContent = `Time to crack on an offline GPU rig (10¹¹ guesses/s): ${crackTime(r.bits, 1e11)}`;
      CSA.store.set('gen', st);
    }
    $$('.tabs button', el).forEach((b) => b.addEventListener('click', () => { st.mode = b.dataset.mode; opts(); make(); }));
    $('#regen', el).addEventListener('click', make);
    $('#cp', el).addEventListener('click', async () => {
      if (await CSA.copy(pwEl.textContent)) {
        CSA.toast('Copied to clipboard', 'good', 'clipboard-check');
        const s = CSA.state(); if (!s.generated) { s.generated = true; CSA.save(); CSA.addXP(15, 'First strong password'); }
      }
    });
    opts(); make();
  }

  function toolCheck(el) {
    el.innerHTML = `
      <div class="grid grid-2">
        <div class="card">
          <label for="chk"><b>Type a password to test</b> <span class="muted small">(never leaves your device)</span></label>
          <div class="row" style="margin-top:8px;flex-wrap:nowrap"><input type="text" id="chk" autocomplete="off" spellcheck="false" placeholder="e.g. Summer2025!" style="font-family:var(--font-mono)"></div>
          <div class="meter"><i id="cm"></i></div>
          <div class="row"><b id="cl">—</b><span class="muted small" id="cb"></span></div>
          <div id="cw"></div>
        </div>
        <div class="card"><h3 class="card-title">${I('timer')}Time to crack (average)</h3><div id="ct" class="kv"></div>
          <p class="small muted">Assumes the attacker knows your password style. Real crackers use dictionaries and rules first, so patterns are punished here.</p></div>
      </div>`;
    const input = $('#chk', el);
    const upd = () => {
      const r = strength(input.value);
      $('#cm', el).style.width = (input.value ? Math.max(6, Math.min(100, r.bits / 1.28)) : 0) + '%';
      $('#cm', el).style.background = meterColor(r.score);
      $('#cl', el).textContent = input.value ? r.label : '—';
      $('#cl', el).style.color = meterColor(r.score);
      $('#cb', el).textContent = input.value ? `≈ ${r.bits} effective bits` : '';
      $('#cw', el).innerHTML = input.value ? `${r.warnings.map((w) => `<div class="feedback bad small">${I('triangle-alert')}${esc(w)}</div>`).join('')}<ul class="small">${r.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
      $('#ct', el).innerHTML = input.value ? [
        ['Online, rate-limited (10/s)', 10], ['Online, no limits (1,000/s)', 1e3], ['Offline, slow hash like bcrypt (10⁴/s)', 1e4], ['Offline, fast hash on GPUs (10¹¹/s)', 1e11],
      ].map(([n, s]) => `<dt>${n}</dt><dd>${crackTime(r.bits, s)}</dd>`).join('') : '<dt>—</dt><dd>Type something</dd>';
    };
    input.addEventListener('input', upd); upd(); input.focus();
  }

  function toolHash(el) {
    el.innerHTML = `
      <div class="card">
        <label><b>Text to hash</b></label>
        <textarea id="hin" rows="3" style="margin-top:8px">hello</textarea>
        <div id="hout" style="margin-top:12px"></div>
        <p class="small muted">Try changing one letter and watch every hash change completely — the <b>avalanche effect</b>. SHA-1 is shown for learning only: it's broken for security use.</p>
      </div>`;
    const run = async () => {
      const t = $('#hin', el).value; const out = $('#hout', el);
      try {
        const rows = await Promise.all(['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'].map(async (a) => [a, await digest(a, t)]));
        out.innerHTML = rows.map(([a, h]) => `<div class="hash-row"><b>${a}${a === 'SHA-1' ? ' <span class="chip warn">weak</span>' : ''}</b><code>${h}</code><button class="btn-mini" data-h="${h}" aria-label="Copy hash">${I('copy')}</button></div>`).join('');
        $$('[data-h]', out).forEach((b) => b.addEventListener('click', async () => { if (await CSA.copy(b.dataset.h)) CSA.toast('Hash copied', 'good', 'clipboard-check'); }));
      } catch (e) { out.innerHTML = `<div class="feedback bad">${esc(e.message)}</div>`; }
    };
    $('#hin', el).addEventListener('input', run); run();
  }

  function toolCodec(el) {
    el.innerHTML = `
      <div class="card">
        <div class="row"><select id="cdc" style="width:auto">${Object.entries(CODECS).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join('')}</select>
          <label class="inline" id="shiftwrap" hidden>Shift <input type="number" id="shift" value="3" min="1" max="25" style="width:80px"></label>
          <span class="spacer"></span><button class="btn btn-ghost" id="enc">Encode ↓</button><button class="btn btn-ghost" id="dec">Decode ↓</button><button class="btn-mini" id="swap">⇅ Swap</button></div>
        <textarea id="cin" rows="4" style="margin-top:12px" placeholder="Input">Hello, hacker!</textarea>
        <textarea id="cout" rows="4" style="margin-top:12px" placeholder="Output" readonly></textarea>
        <div class="callout callout-danger"><div class="callout-title"><span class="callout-icon">${I('ban')}</span>Encoding is not encryption</div><div class="callout-body"><p>Anyone can decode Base64, hex or ROT13. Never use them to "hide" passwords.</p></div></div>
      </div>`;
    const sel = $('#cdc', el);
    sel.addEventListener('change', () => { $('#shiftwrap', el).hidden = sel.value !== 'caesar'; });
    const go = (dir) => {
      const c = CODECS[sel.value]; const k = Math.max(1, Math.min(25, +$('#shift', el).value || 3));
      try { $('#cout', el).value = c[dir]($('#cin', el).value, k); } catch (e) { $('#cout', el).value = 'Could not ' + (dir === 'enc' ? 'encode' : 'decode') + ': ' + e.message; }
    };
    $('#enc', el).addEventListener('click', () => go('enc'));
    $('#dec', el).addEventListener('click', () => go('dec'));
    $('#swap', el).addEventListener('click', () => { $('#cin', el).value = $('#cout', el).value; $('#cout', el).value = ''; });
    go('enc');
  }

  function toolSubnet(el) {
    el.innerHTML = `
      <div class="grid grid-2">
        <div class="card"><label><b>IP address / CIDR</b></label>
          <input type="text" id="sn" value="192.168.1.77/26" style="margin-top:8px;font-family:var(--font-mono)">
          <div class="row" style="margin-top:10px">${['10.10.10.0/27', '172.16.5.4/20', '192.168.0.1/24', '8.8.8.8/32'].map((x) => `<button class="btn-mini" data-x="${x}">${x}</button>`).join('')}</div>
          <dl class="kv" id="sres" style="margin-top:16px"></dl></div>
        <div class="card"><h3 style="margin-top:0">How it works</h3>
          <p class="small">The prefix (<code>/26</code>) is how many bits belong to the network. The remaining bits identify hosts: 2^(32−26) = 64 addresses. Subtract the network and broadcast addresses → 62 usable hosts.</p>
          <p class="small">Private ranges: <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code>, <code>192.168.0.0/16</code>.</p></div>
      </div>`;
    const run = () => {
      const out = $('#sres', el);
      try { const r = subnet($('#sn', el).value); out.innerHTML = Object.entries(r).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join(''); }
      catch (e) { out.innerHTML = `<dt>Error</dt><dd>${esc(e.message)}</dd>`; }
    };
    $('#sn', el).addEventListener('input', run);
    $$('[data-x]', el).forEach((b) => b.addEventListener('click', () => { $('#sn', el).value = b.dataset.x; run(); }));
    run();
  }

  function toolJwt(el) {
    const sample = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NSIsIm5hbWUiOiJBbGV4Iiwicm9sZSI6InVzZXIiLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMzYwMH0.dGhpcy1pcy1hLWRlbW8tc2lnbmF0dXJl';
    el.innerHTML = `
      <div class="card"><label><b>Paste a JWT</b> <span class="muted small">(demo token pre-filled — never paste real production tokens into websites)</span></label>
        <textarea id="jwt" rows="4" style="margin-top:8px;font-family:var(--font-mono);font-size:.8rem">${sample}</textarea>
        <div id="jout" style="margin-top:12px"></div></div>`;
    const run = () => {
      const out = $('#jout', el);
      try {
        const r = decodeJwt($('#jwt', el).value);
        out.innerHTML = `${r.warn.map((w) => `<div class="feedback bad small">${I('triangle-alert')}${esc(w)}</div>`).join('')}
          <div class="grid grid-2" style="margin-top:10px"><div><b>Header</b><div class="code-block"><pre><code>${esc(JSON.stringify(r.header, null, 2))}</code></pre></div></div>
          <div><b>Payload</b><div class="code-block"><pre><code>${esc(JSON.stringify(r.payload, null, 2))}</code></pre></div></div></div>
          <p class="small muted">The signature is only checked by the server using its secret/key. Decoding ≠ verifying: never trust a JWT you haven't verified.</p>`;
      } catch (e) { out.innerHTML = `<div class="feedback bad">${I('triangle-alert')}${esc(e.message)}</div>`; }
    };
    $('#jwt', el).addEventListener('input', run); run();
  }

  function toolPerm(el) {
    el.innerHTML = `
      <div class="grid grid-2"><div class="card">
        <div class="perm-grid"><span></span><b class="center">Read (4)</b><b class="center">Write (2)</b><b class="center">Execute (1)</b>
        ${['Owner', 'Group', 'Others'].map((w, i) => `<b>${w}</b>${[4, 2, 1].map((v) => `<label><input type="checkbox" data-w="${i}" data-v="${v}"></label>`).join('')}`).join('')}</div>
        <div class="row" style="margin-top:16px"><input type="text" id="oct" maxlength="3" style="width:110px;font-family:var(--font-mono);font-size:1.4rem;text-align:center"><code id="sym" style="font-size:1.2rem"></code></div>
        <div class="pw-out" style="margin-top:12px"><code id="cmd"></code><button class="btn-mini" id="cpc">⧉ Copy</button></div>
        <div class="row" style="margin-top:10px">${['755', '644', '600', '700', '777'].map((x) => `<button class="btn-mini" data-p="${x}">${x}</button>`).join('')}</div>
      </div><div class="card" id="pexp"></div></div>`;
    const boxes = $$('input[type=checkbox]', el);
    const explain = { '777': 'Danger: everyone can read, write and execute. Almost never correct — a big security risk.', '755': 'Typical for programs and folders: owner full control, others can read/run.', '644': 'Typical for normal files: owner edits, others read.', '600': 'Private: only the owner can read/write. Use for SSH keys and secrets.', '700': 'Private folder or script: only the owner.', '400': 'Read-only for owner (e.g. some key files).' };
    const fromBoxes = () => { const d = [0, 0, 0]; boxes.forEach((b) => { if (b.checked) d[+b.dataset.w] += +b.dataset.v; }); return d.join(''); };
    const show = (o) => {
      $('#oct', el).value = o;
      $('#sym', el).textContent = '-' + o.split('').map((d) => ((+d & 4) ? 'r' : '-') + ((+d & 2) ? 'w' : '-') + ((+d & 1) ? 'x' : '-')).join('');
      $('#cmd', el).textContent = `chmod ${o} filename`;
      $('#pexp', el).innerHTML = `<h3 style="margin-top:0">What ${o} means</h3><p>${esc(explain[o] || 'Custom permission set. Check whether "others" really need access.')}</p>
        <p class="small muted">Remember 4-2-1: <b>r</b>ead = 4, <b>w</b>rite = 2, e<b>x</b>ecute = 1. Add them per group.</p>`;
    };
    const setBoxes = (o) => { boxes.forEach((b) => { b.checked = !!((+o[+b.dataset.w] || 0) & +b.dataset.v); }); show(o); };
    boxes.forEach((b) => b.addEventListener('change', () => show(fromBoxes())));
    $('#oct', el).addEventListener('input', (e) => { const v = e.target.value.replace(/[^0-7]/g, '').slice(0, 3); if (v.length === 3) setBoxes(v); });
    $$('[data-p]', el).forEach((b) => b.addEventListener('click', () => setBoxes(b.dataset.p)));
    $('#cpc', el).addEventListener('click', async () => { if (await CSA.copy($('#cmd', el).textContent)) CSA.toast('Copied', 'good', 'clipboard-check'); });
    setBoxes('644');
  }
})();
