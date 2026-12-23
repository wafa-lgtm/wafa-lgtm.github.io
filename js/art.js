/* Drawings: the padlock, the module keys and the game scenes. All flat SVG, coloured by the theme.
   The idea behind the whole interface: a module is a lock, and every lesson cuts one tooth of its key.
   In a pin tumbler lock a pin only lines up with the shear line when the key is cut to the right depth,
   so the drawing shows how a real lock works. */
(function () {
  'use strict';
  const CSA = window.CSA;
  const ICONS = window.CSA_ICONS || {};
  const INK = '#14261f'; const CREAM = '#fbf8ee';

  // One colour and one key shape per course part, so parts can be told apart without relying on colour.
  const TINTS = ['#e3b04b', '#86b9dc', '#c3a3d1', '#e58a68', '#a9c069', '#6fc0b2'];
  CSA.TINTS = TINTS;
  const LENGTHS = [24, 33, 27, 36, 22, 30]; // pin lengths

  const glyph = (name, x, y, size, colour, width) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${colour || INK}" stroke-width="${width || 2}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;

  // Key heads, all centred on 0,0 and about 70 units wide.
  const joined = (points, c) => `<polygon points="${points}" fill="${c}" stroke="${c}" stroke-width="12" stroke-linejoin="round"/>`;
  const HEADS = [
    (c) => `<circle r="34" fill="${c}"/>`,
    (c) => `<rect x="-32" y="-32" width="64" height="64" rx="17" fill="${c}"/>`,
    (c) => joined('0,-30 26,-15 26,15 0,30 -26,15 -26,-15', c),
    (c) => `<g fill="${c}"><circle cx="-14" cy="-14" r="20"/><circle cx="14" cy="-14" r="20"/><circle cx="-14" cy="14" r="20"/><circle cx="14" cy="14" r="20"/></g>`,
    (c) => `<path fill="${c}" d="M-22-33h44a10 10 0 0 1 10 10V2c0 18-14 28-32 34C-18 30-32 20-32 2v-25a10 10 0 0 1 10-10z"/>`,
    (c) => joined('-12,-28 12,-28 28,-12 28,12 12,28 -12,28 -28,12 -28,-12', c),
  ];

  // A key hanging from a hook. `cuts` of `total` teeth are cut.
  CSA.keyArt = ({ icon, part, cuts, total }) => {
    const c = TINTS[part]; const top = 86; const step = 70 / total; let edge = '';
    for (let i = 0; i < total; i++) {
      const y = top + 6 + i * step; const d = 7 + ((i * 5 + part * 3) % 3) * 2.5; const m = Math.min(4, step / 4);
      if (i < cuts) edge += `L54 ${y}L${54 - d} ${y + m}V${y + step - m}L54 ${y + step}`;
    }
    const marks = Array.from({ length: total }, (_, i) => (i < cuts ? '' : `<path d="M49 ${top + 6 + (i + 0.5) * step}h-7" stroke="${INK}" stroke-opacity=".38" stroke-width="2" stroke-linecap="round"/>`)).join('');
    return `<svg class="key-art" viewBox="0 0 88 176" aria-hidden="true"><path fill="${c}" d="M34 74H54${edge}L54 162L44 172L34 162Z"/>${marks}
      <g transform="translate(44 50)">${HEADS[part](c)}</g><circle cx="44" cy="25" r="5" class="key-hole"/>${glyph(icon, 30, 38, 28)}</svg>`;
  };

  // The padlock, cut open. done: array of booleans, one per lesson. fresh: index of a pin that has just been set.
  CSA.lockArt = ({ icon, part, done, fresh }) => {
    const n = done.length; const c = TINTS[part]; const S = 190; const K0 = 204; const gap = n > 1 ? Math.min(44, 190 / (n - 1)) : 0;
    const xs = done.map((_, i) => 268 + (i - (n - 1) / 2) * gap); const open = done.every(Boolean);
    let top = `M78 ${K0}L${xs[0] - 15} ${K0}`; let pins = '';
    xs.forEach((x, i) => {
      const len = LENGTHS[i % 6]; const set = done[i]; const y = set ? S + len : K0;
      top += `L${x - 13} ${K0}L${x - 7} ${y}L${x + 7} ${y}L${x + 13} ${K0}`;
      const tip = y; const mid = tip - len; const head = mid - 27; const coil = []; const turns = 5; const h = head - 122;
      for (let k = 0; k <= turns; k++) coil.push(`${x + (k % 2 ? 7 : -7)},${(122 + (h * k) / turns).toFixed(1)}`);
      pins += `<g><rect x="${x - 11}" y="118" width="22" height="90" rx="4" class="lk-bore"/><polyline points="${coil.join(' ')}" class="lk-spring"/>
        <g class="${set ? 'pin set' : 'pin'}${fresh === i ? ' fresh' : ''}" style="--lift:${-(len - 14)}px;--n:${i}"><rect x="${x - 9}" y="${head}" width="18" height="26" rx="3" class="lk-driver"/><path d="M${x - 9} ${mid + 1}h18v${len - 8}l-9 7l-9-7z" class="lk-pin"/></g></g>`;
    });
    top += `L372 ${K0}L384 226L370 250L78 250Z`;
    return `<svg class="lock-art${open ? ' open' : ''}" viewBox="0 -30 420 316" role="img" aria-label="${done.filter(Boolean).length} of ${n} pins set">
      <path d="M208 124V78a60 60 0 0 1 120 0v46" class="lk-shackle"/>
      <rect x="132" y="98" width="272" height="184" rx="30" class="lk-body"/><rect x="148" y="114" width="240" height="152" rx="18" class="lk-window"/><path d="M148 ${S}h240v58a18 18 0 0 1-18 18H166a18 18 0 0 1-18-18z" class="lk-plug"/>
      <path d="${top}" fill="${c}"/><g transform="translate(42 226) rotate(-90) scale(1.12)">${HEADS[part](c)}</g>${glyph(icon, 27, 211, 30)}
      ${pins}<path d="M152 ${S}h232" class="lk-shear"/></svg>`;
  };

  // ---------- game scenes ----------
  const t = (x, y, s, text, fill, extra) => `<text x="${x}" y="${y}" font-size="${s}" fill="${fill || INK}" text-anchor="middle" font-weight="700" ${extra || ''}>${text}</text>`;
  const hat = (x, y, s, fill, line) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${fill}" stroke="${line || INK}" stroke-width=".9" stroke-linejoin="round"><path d="M2.5 16c0-1.2 4.3-2.1 9.5-2.1s9.5.9 9.5 2.1-4.3 2.3-9.5 2.3-9.5-1.1-9.5-2.3z"/><path d="M6 15.6 7.3 8.6c.35-1.9 2.3-2.8 4-1.9l.7.35.7-.35c1.7-.9 3.65 0 4 1.9L18 15.6c-3 .9-9 .9-12 0z"/></g>`;
  const dots = (x, y, n, r) => Array.from({ length: n }, (_, i) => `<circle cx="${x + i * r * 3}" cy="${y}" r="${r}" fill="${INK}"/>`).join('');
  const SCENES = {
    phish: [3, `<path d="M120 0v26" stroke="${INK}" stroke-width="3"/><g transform="rotate(-7 120 84)"><rect x="70" y="50" width="100" height="68" rx="8" fill="${CREAM}"/><path d="M72 56l48 34 48-34" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g><path d="M120 24v22a13 13 0 1 1-25 5l7 4" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`],
    hats: [0, hat(4, 30, 3.5, CREAM) + hat(78, 14, 3.5, INK) + hat(152, 30, 3.5, '#c9543c')],
    ports: [1, [[50, '22'], [98, ''], [146, '443']].map(([x, v], i) => `<rect x="${x}" y="${i === 1 ? 22 : 32}" width="44" height="62" rx="8" fill="${v ? CREAM : INK}"/>${v ? t(x + 22, 70, 18, v) : t(x + 22, 60, 22, '?', '#86b9dc')}`).join('') + `<path d="M72 106v6h96v-6" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`],
    firewall: [4, [0, 1, 2, 3, 4].map((r) => [0, 1, 2].map((k) => `<rect x="${134 + k * 34 - (r % 2 ? 17 : 0)}" y="${12 + r * 22}" width="31" height="19" rx="4" fill="${r === 2 && k === 0 ? CREAM : '#b9533a'}"/>`).join('')).join('') + `<circle cx="42" cy="66" r="13" fill="${INK}"/><path d="M64 66h38m-9-9 9 9-9 9" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`],
    cipher: [2, `<circle cx="120" cy="65" r="54" fill="${INK}"/><circle cx="120" cy="65" r="35" fill="${CREAM}"/><circle cx="120" cy="65" r="6" fill="${INK}"/>${'ABCDEFGH'.split('').map((l, i) => t(120, 24, 13, l, CREAM, `transform="rotate(${i * 45} 120 65)"`)).join('')}${'NOPQRSTU'.split('').map((l, i) => t(120, 45, 12, l, INK, `transform="rotate(${i * 45 + 12} 120 65)"`)).join('')}`],
    password: [2, `<rect x="24" y="24" width="96" height="34" rx="10" fill="${CREAM}"/>${dots(42, 41, 4, 4)}<rect x="24" y="72" width="192" height="34" rx="10" fill="${CREAM}"/>${dots(42, 89, 13, 4)}`],
    osi: [1, ['#e58a68', '#e3b04b', '#a9c069', '#6fc0b2', CREAM, '#c3a3d1', INK].map((c, i) => `<rect x="${74 - i * 5}" y="${10 + i * 16}" width="${92 + i * 10}" height="13" rx="4" fill="${c}"/>`).join('')],
    sqli: [3, `<g fill="${CREAM}" stroke="${INK}" stroke-width="4"><path d="M36 34v60c0 9 15 15 34 15s34-6 34-15V34"/><path d="M36 64c0 9 15 15 34 15s34-6 34-15" fill="none"/><ellipse cx="70" cy="34" rx="34" ry="14"/></g><rect x="92" y="48" width="126" height="34" rx="10" fill="${INK}"/>${t(155, 71, 16, "' OR 1=1", '#e3b04b', 'class="mono"')}`],
    xss: [3, `<rect x="42" y="16" width="156" height="98" rx="10" fill="${CREAM}"/><path d="M42 40V26a10 10 0 0 1 10-10h136a10 10 0 0 1 10 10v14z" fill="${INK}"/><rect x="58" y="22" width="76" height="11" rx="5" fill="${CREAM}" opacity=".85"/>${t(120, 80, 17, '&lt;script&gt;', '#a8402a', 'class="mono"')}<rect x="60" y="94" width="90" height="6" rx="3" fill="${INK}" opacity=".25"/>`],
    mix: [5, [[-16, '#e58a68', ''], [0, '#86b9dc', ''], [16, CREAM, '?']].map(([a, c, v], i) => `<g transform="rotate(${a} 120 130)"><rect x="92" y="20" width="60" height="82" rx="9" fill="${c}" stroke="${INK}" stroke-width="3"/>${v ? t(122, 75, 38, v) : ''}</g>`).join('')],
    cards: [0, `<g stroke="${INK}" stroke-width="3"><rect x="70" y="34" width="112" height="72" rx="10" fill="#e58a68" transform="rotate(-9 126 70)"/><rect x="66" y="32" width="112" height="72" rx="10" fill="${CREAM}" transform="rotate(4 122 68)"/></g><g transform="rotate(4 122 68)"><rect x="82" y="50" width="62" height="8" rx="4" fill="${INK}"/><rect x="82" y="68" width="80" height="6" rx="3" fill="${INK}" opacity=".3"/><rect x="82" y="82" width="52" height="6" rx="3" fill="${INK}" opacity=".3"/></g>`],
  };
  CSA.sceneArt = (id) => { const [c, art] = SCENES[id] || SCENES.mix; return `<svg class="scene" viewBox="0 0 240 130" preserveAspectRatio="xMidYMid slice" style="background:${TINTS[c]}" aria-hidden="true">${art}</svg>`; };

  // A small flat tile that holds an icon.
  CSA.cap = (icon, tint, cls) => `<span class="cap${cls ? ' ' + cls : ''}" style="--c:${TINTS[tint % 6]}">${CSA.icon(icon)}</span>`;
})();
