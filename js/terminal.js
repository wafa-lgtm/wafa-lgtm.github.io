/* Lab Terminal — a safe, simulated Linux shell with a virtual file system and missions.
   Nothing here touches your real computer or any network. */
(function () {
  'use strict';
  const CSA = window.CSA;
  const I = CSA.icon;
  const { esc, $, $$ } = CSA;

  const HOME = '/home/student';
  const b64 = (s) => btoa(s);

  const AUTH_LOG = [
    'Jan 14 02:58:11 webserver sshd[1001]: Accepted publickey for alice from 192.168.1.20 port 50022 ssh2',
    ...Array.from({ length: 14 }, (_, i) => `Jan 14 03:${String(10 + i).padStart(2, '0')}:0${i % 10} webserver sshd[${1100 + i}]: Failed password for ${['root', 'admin', 'root', 'test', 'oracle', 'root', 'ubuntu'][i % 7]} from 185.220.101.4 port ${51000 + i * 7} ssh2`),
    ...Array.from({ length: 5 }, (_, i) => `Jan 14 03:${String(30 + i).padStart(2, '0')}:1${i} webserver sshd[${1200 + i}]: Failed password for root from 45.155.205.99 port ${40100 + i * 3} ssh2`),
    'Jan 14 03:41:52 webserver sshd[1301]: Accepted password for deploy from 185.220.101.4 port 51262 ssh2',
    'Jan 14 03:42:10 webserver sudo:   deploy : TTY=pts/1 ; PWD=/home/deploy ; USER=root ; COMMAND=/usr/bin/cat /etc/shadow',
    ...Array.from({ length: 2 }, (_, i) => `Jan 14 09:0${i}:44 webserver sshd[${2010 + i}]: Failed password for bob from 192.168.1.33 port ${50100 + i} ssh2`),
    'Jan 14 09:03:02 webserver sshd[2020]: Accepted password for bob from 192.168.1.33 port 50110 ssh2',
  ].join('\n');

  function f(content, mode, owner) { return { type: 'file', content, mode: mode || '644', owner: owner || 'student' }; }
  function d(children, mode, owner) { return { type: 'dir', children: children || {}, mode: mode || '755', owner: owner || 'root' }; }

  function freshFS() {
    return d({
      home: d({
        student: d({
          'notes.txt': f('Welcome to the lab, student!\n\nType "missions" to see your challenges.\nType "help" for commands.\nRemember: only hack what you own or have permission to test.\n'),
          '.secret_flag': f('Nice! Hidden files start with a dot.\nFLAG{hidden_files_are_not_safe}\n'),
          '.bash_history': f('ls\ncd /var/www/html\ncat config.php\nsudo systemctl restart apache2\n'),
          'secret.key': f('-----BEGIN OPENSSH PRIVATE KEY-----\n(demo key material — not real)\n-----END OPENSSH PRIVATE KEY-----\n', '644'),
          'message.b64': f(b64('FLAG{base64_is_not_encryption}') + '\n'),
          downloads: d({ 'tool.iso': f('pretend this is a big ISO file\n'), 'tool.iso.sha256': f('Official SHA-256 published by the vendor:\n(use: sha256sum tool.iso and compare)\n') }, '755', 'student'),
          scripts: d({ 'hello.sh': f('#!/bin/bash\necho "Hello from your first script!"\n', '755'), 'backup.sh': f('#!/bin/bash\ntar -czf ~/backup.tar.gz ~/Documents\necho "Backup done"\n', '755') }, '755', 'student'),
        }, '750', 'student'),
      }),
      etc: d({
        passwd: f('root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nalice:x:1000:1000:Alice:/home/alice:/bin/bash\nbob:x:1001:1001:Bob:/home/bob:/bin/bash\ndeploy:x:1002:1002::/home/deploy:/bin/bash\nstudent:x:1003:1003:Student:/home/student:/bin/bash\n', '644', 'root'),
        shadow: f('root:$y$j9T$demo$hashedrootpassword:19700:0:99999:7:::\nalice:$y$j9T$demo$alicehash:19700:0:99999:7:::\ndeploy:$y$j9T$demo$weakdeployhash:19700:0:99999:7:::\nstudent:$y$j9T$demo$studenthash:19700:0:99999:7:::\n', '640', 'root'),
        hostname: f('webserver\n', '644', 'root'),
        crontab: f('# m h dom mon dow user command\n17 *  * * *  root  cd / && run-parts --report /etc/cron.hourly\n*/5 * * * * root  /opt/scripts/cleanup.sh\n', '644', 'root'),
        'os-release': f('PRETTY_NAME="LabOS 24.04 (simulated)"\nNAME="LabOS"\nVERSION_ID="24.04"\nID=labos\n', '644', 'root'),
        ssh: d({ sshd_config: f('#PermitRootLogin prohibit-password\nPasswordAuthentication yes\nX11Forwarding yes\n', '644', 'root') }),
      }),
      var: d({
        log: d({ 'auth.log': f(AUTH_LOG + '\n', '644', 'root'), syslog: f('Jan 14 00:00:01 webserver systemd[1]: Started Daily apt download activities.\nJan 14 03:41:53 webserver systemd-logind[512]: New session 42 of user deploy.\n', '644', 'root') }),
        www: d({ html: d({
          'index.html': f('<!DOCTYPE html><html><body><h1>Welcome to ShopLab</h1></body></html>\n', '644', 'www-data'),
          'config.php': f("<?php\n// TODO: move secrets to environment variables!\n$DB_HOST = 'localhost';\n$DB_USER = 'shop';\n$DB_PASS = 'FLAG{never_hardcode_secrets}';\n", '644', 'www-data'),
          '.git': d({ HEAD: f('ref: refs/heads/main\n', '644', 'www-data') }, '755', 'www-data'),
        }) }),
      }),
      opt: d({ scripts: d({ 'cleanup.sh': f('#!/bin/bash\nrm -rf /tmp/*\n', '777', 'root') }) }),
      tmp: d({}, '777'),
      root: d({ 'root_flag.txt': f('FLAG{least_privilege_matters}\n', '600', 'root') }, '700', 'root'),
      usr: d({ bin: d({ find: f('(binary)', '4755', 'root'), passwd: f('(binary)', '4755', 'root'), sudo: f('(binary)', '4755', 'root'), python3: f('(binary)', '755', 'root') }) }),
    });
  }

  const MISSIONS = [
    { id: 'hidden', title: 'Hidden in plain sight', task: 'Find the hidden file in your home folder and submit its flag.', hint: 'Hidden files start with a dot. Try: ls -a  then  cat .secret_flag', answer: 'FLAG{hidden_files_are_not_safe}' },
    { id: 'brute', title: 'Catch the brute-forcer', task: 'Which IP address has the MOST failed SSH logins in /var/log/auth.log? Submit the IP.', hint: 'grep "Failed password" /var/log/auth.log | cut -d" " -f11 | sort | uniq -c | sort -nr', answer: '185.220.101.4' },
    { id: 'breach', title: 'Did they get in?', task: 'The attacker eventually logged in. Which username did they use? Submit the username.', hint: 'grep "Accepted" /var/log/auth.log — look for the attacker\'s IP.', answer: 'deploy' },
    { id: 'chmod', title: 'Lock down the key', task: 'Your private key ~/secret.key is readable by everyone. Make it readable/writable by you only.', hint: 'chmod 600 secret.key  (then ls -l to check)', auto: (s) => { const n = s.node(HOME + '/secret.key'); return n && n.mode === '600'; } },
    { id: 'b64', title: 'Secret message', task: 'Decode ~/message.b64 and submit the flag inside.', hint: 'cat message.b64 | base64 -d', answer: 'FLAG{base64_is_not_encryption}' },
    { id: 'leak', title: 'Leaked credentials', task: 'A developer hard-coded a database password somewhere in /var/www. Find it and submit it.', hint: 'grep -r "PASS" /var/www', answer: 'FLAG{never_hardcode_secrets}' },
    { id: 'scan', title: 'Scan the lab target', task: 'Scan the lab machine 10.10.10.5 with nmap. How many ports are open? Submit the number.', hint: 'nmap 10.10.10.5 and count the lines that say "open".', answer: '4' },
    { id: 'ufw', title: 'Raise the shields', task: 'Turn on the firewall with a default-deny incoming policy, while still allowing SSH (port 22).', hint: 'sudo ufw default deny incoming → sudo ufw allow 22/tcp → sudo ufw enable', auto: (s) => s.ufw.enabled && s.ufw.defIn === 'deny' && s.ufw.rules.some((r) => r.action !== 'deny' && /^(22|ssh|openssh)(\/tcp)?$/i.test(r.target)) },
    { id: 'root', title: 'Root access (with permission!)', task: 'You are an admin on this lab box. Use sudo to read the flag in /root.', hint: 'sudo ls /root  then  sudo cat /root/root_flag.txt', answer: 'FLAG{least_privilege_matters}' },
  ];
  CSA.MISSION_COUNT = MISSIONS.length;

  const NMAP = {
    '10.10.10.5': { host: 'target.lab', ports: [['22/tcp', 'open', 'ssh', 'OpenSSH 8.9p1 Ubuntu'], ['80/tcp', 'open', 'http', 'Apache httpd 2.4.52'], ['3306/tcp', 'open', 'mysql', 'MySQL 8.0.36'], ['8080/tcp', 'open', 'http-proxy', 'Jetty 9.4 (admin console)'], ['443/tcp', 'closed', 'https', '']] },
    '10.10.10.7': { host: 'printer.lab', ports: [['80/tcp', 'open', 'http', 'Printer web UI'], ['9100/tcp', 'open', 'jetdirect', '']] },
    '127.0.0.1': { host: 'localhost', ports: [['22/tcp', 'open', 'ssh', 'OpenSSH 9.6']] },
    'scanme.nmap.org': { host: 'scanme.nmap.org', ports: [['22/tcp', 'open', 'ssh', 'OpenSSH'], ['80/tcp', 'open', 'http', 'Apache httpd']] },
  };
  NMAP.localhost = NMAP['127.0.0.1'];

  // ---------- shell state ----------
  function Shell(out) {
    this.fs = freshFS(); this.cwd = HOME; this.user = 'student'; this.out = out; this.history = CSA.store.get('termhist', []); this.hi = this.history.length;
    this.ufw = { enabled: false, defIn: 'allow', rules: [] }; this.env = { HOME, USER: 'student', SHELL: '/bin/bash', PATH: '/usr/local/bin:/usr/bin:/bin' };
  }
  const P = Shell.prototype;

  P.abs = function (p) {
    if (!p || p === '~') return HOME;
    if (p.startsWith('~/')) p = HOME + p.slice(1);
    const parts = (p.startsWith('/') ? p : this.cwd + '/' + p).split('/');
    const st = [];
    for (const x of parts) { if (!x || x === '.') continue; if (x === '..') st.pop(); else st.push(x); }
    return '/' + st.join('/');
  };
  P.node = function (p) {
    const a = this.abs(p); if (a === '/') return this.fs;
    let n = this.fs;
    for (const part of a.split('/').filter(Boolean)) { if (!n || n.type !== 'dir') return null; n = n.children[part]; }
    return n || null;
  };
  P.parent = function (p) { const a = this.abs(p); const i = a.lastIndexOf('/'); return { dir: this.node(a.slice(0, i) || '/'), name: a.slice(i + 1), path: a }; };
  P.canRead = function (n, root) {
    if (root || this.user === 'root') return true;
    const m = n.mode.slice(-3); const digit = n.owner === this.user ? m[0] : m[2];
    return (+digit & 4) !== 0;
  };
  P.canWrite = function (n, root) {
    if (root || this.user === 'root') return true;
    const m = n.mode.slice(-3); const digit = n.owner === this.user ? m[0] : m[2];
    return (+digit & 2) !== 0;
  };
  P.prompt = function () {
    const p = this.cwd === HOME ? '~' : this.cwd.startsWith(HOME + '/') ? '~' + this.cwd.slice(HOME.length) : this.cwd;
    return `<span class="${this.user === 'root' ? 't-root' : 't-prompt'}">${this.user}@webserver</span>:<span class="t-path">${esc(p)}</span>${this.user === 'root' ? '#' : '$'} `;
  };
  P.print = function (html) { this.out.insertAdjacentHTML('beforeend', html + '\n'); this.out.scrollTop = this.out.scrollHeight; };
  P.text = function (t, cls) { this.print(cls ? `<span class="${cls}">${esc(t)}</span>` : esc(t)); };

  // ---------- tokenizer ----------
  function tokenize(line) {
    const toks = []; let cur = ''; let q = null; let has = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) { if (c === q) q = null; else if (c === '\\' && q === '"' && i + 1 < line.length) cur += line[++i]; else cur += c; continue; }
      if (c === '"' || c === "'") { q = c; has = true; continue; }
      if (c === '\\' && i + 1 < line.length) { cur += line[++i]; has = true; continue; }
      if (/\s/.test(c)) { if (cur || has) { toks.push(cur); cur = ''; has = false; } continue; }
      if (c === '|' || c === ';' || c === '>' || c === '&') {
        if (cur || has) { toks.push(cur); cur = ''; has = false; }
        if ((c === '>' || c === '&' || c === '|') && line[i + 1] === c) { toks.push({ op: c + c }); i++; } else toks.push({ op: c });
        continue;
      }
      cur += c; has = true;
    }
    if (q) throw new Error('unexpected end of input: missing closing quote');
    if (cur || has) toks.push(cur);
    return toks;
  }

  // ---------- run a full line ----------
  P.run = async function (line) {
    const raw = line;
    line = line.trim();
    this.print(this.prompt() + esc(raw));
    if (!line) return;
    if (this.history[this.history.length - 1] !== line) { this.history.push(line); if (this.history.length > 200) this.history.shift(); CSA.store.set('termhist', this.history); }
    this.hi = this.history.length;
    let toks;
    try { toks = tokenize(line); } catch (e) { this.text('bash: ' + e.message, 't-err'); return; }
    // split into chains by ; and &&
    const chains = []; let curr = []; let joiner = ';';
    for (const t of toks) {
      if (typeof t === 'object' && (t.op === ';' || t.op === '&&' || t.op === '||')) { chains.push({ toks: curr, join: joiner }); curr = []; joiner = t.op; }
      else curr.push(t);
    }
    chains.push({ toks: curr, join: joiner });
    let lastOk = true;
    for (const ch of chains) {
      if (!ch.toks.length) continue;
      if (ch.join === '&&' && !lastOk) continue;
      if (ch.join === '||' && lastOk) continue;
      lastOk = await this.pipeline(ch.toks);
    }
    this.checkMissions();
  };

  P.pipeline = async function (toks) {
    // redirection
    let redirect = null;
    const ri = toks.findIndex((t) => typeof t === 'object' && (t.op === '>' || t.op === '>>'));
    if (ri >= 0) { redirect = { mode: toks[ri].op, file: toks[ri + 1] }; toks = toks.slice(0, ri); if (typeof redirect.file !== 'string') { this.text('bash: syntax error near redirect', 't-err'); return false; } }
    // drop 2>/dev/null style tokens: "2" followed by ">" handled above; strip trailing "2"
    if (toks.length && toks[toks.length - 1] === '2' && redirect && redirect.file === '/dev/null') { toks = toks.slice(0, -1); redirect = null; }
    const segs = [[]];
    for (const t of toks) { if (typeof t === 'object' && t.op === '|') segs.push([]); else if (typeof t === 'object') { /* ignore & */ } else segs[segs.length - 1].push(t); }
    let input = null; let ok = true; let output = '';
    for (let i = 0; i < segs.length; i++) {
      const args = segs[i]; if (!args.length) { this.text('bash: syntax error near unexpected token `|\'', 't-err'); return false; }
      const res = await this.exec(args, input, i < segs.length - 1 || !!redirect);
      ok = res.ok; input = res.out; output = res.out;
    }
    if (redirect) {
      if (redirect.file === '/dev/null') return ok;
      const { dir, name } = this.parent(redirect.file);
      if (!dir || dir.type !== 'dir') { this.text(`bash: ${redirect.file}: No such file or directory`, 't-err'); return false; }
      if (!this.canWrite(dir) && !dir.children[name]) { this.text(`bash: ${redirect.file}: Permission denied`, 't-err'); return false; }
      const ex = dir.children[name];
      if (ex && ex.type === 'dir') { this.text(`bash: ${redirect.file}: Is a directory`, 't-err'); return false; }
      const text = (output || '') + (output && !output.endsWith('\n') ? '\n' : '');
      if (ex && redirect.mode === '>>') ex.content += text; else dir.children[name] = f(text, '644', this.user);
    } else if (output != null && output !== '') {
      this.print(output.__html ? output.__html : esc(output.replace(/\n$/, '')));
    }
    return ok;
  };

  // returns {ok, out}; when piped, out is plain text
  P.exec = async function (args, stdin, piped) {
    let [cmd, ...rest] = args;
    let root = false;
    if (cmd === 'sudo') {
      if (!rest.length) return this.err('usage: sudo command');
      if (rest[0] === '-l') return { ok: true, out: 'Matching Defaults entries for student on webserver:\n    env_reset, secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\n\nUser student may run the following commands on webserver:\n    (ALL : ALL) ALL\n\n(Lab note: full sudo is fine for YOUR lab account. On real servers, an entry like\n "(root) NOPASSWD: /usr/bin/find" would let anyone become root — check GTFOBins.)' };
      if (rest[0] === '-i' || rest[0] === 'su' || (rest[0] === 'su' && rest[1] === '-')) { this.user = 'root'; this.cwd = '/root'; return { ok: true, out: '' }; }
      root = true; [cmd, ...rest] = rest;
    }
    const fn = CMDS[cmd];
    if (!fn) {
      if (cmd && (cmd.startsWith('./') || cmd.startsWith('/') || cmd.startsWith('~'))) return this.runScript(cmd, rest, root);
      return this.err(`${cmd}: command not found. Type "help" to see available commands.`);
    }
    try {
      const r = await fn.call(this, rest, { stdin, piped, root });
      if (r == null) return { ok: true, out: '' };
      if (typeof r === 'string') return { ok: true, out: r };
      return r;
    } catch (e) { return this.err(`${cmd}: ${e.message}`); }
  };
  P.err = function (msg) { this.text(msg, 't-err'); return { ok: false, out: '' }; };

  P.runScript = function (path, args, root) {
    const n = this.node(path);
    if (!n) return this.err(`bash: ${path}: No such file or directory`);
    if (n.type === 'dir') return this.err(`bash: ${path}: Is a directory`);
    if (!/[1357]/.test(n.mode.slice(-3)[n.owner === this.user ? 0 : 2]) && !root && this.user !== 'root') return this.err(`bash: ${path}: Permission denied   (hint: chmod +x ${path})`);
    const lines = n.content.split('\n').filter((l) => /^\s*echo\s/.test(l));
    return { ok: true, out: lines.map((l) => l.replace(/^\s*echo\s+/, '').replace(/^["']|["']$/g, '')).join('\n') || '(script ran — simulated)' };
  };

  function flags(args) { const fl = new Set(); const pos = []; for (const a of args) { if (/^-[a-zA-Z]+$/.test(a)) a.slice(1).split('').forEach((c) => fl.add(c)); else pos.push(a); } return { fl, pos }; }
  function readInput(sh, files, stdin, root) {
    if (!files.length) return stdin == null ? '' : stdin;
    let out = '';
    for (const p of files) {
      const n = sh.node(p);
      if (!n) throw new Error(`${p}: No such file or directory`);
      if (n.type === 'dir') throw new Error(`${p}: Is a directory`);
      if (!sh.canRead(n, root)) throw new Error(`${p}: Permission denied  (hint: this file belongs to ${n.owner} — try sudo)`);
      out += n.content;
    }
    return out;
  }
  function modeStr(n) {
    const m = n.mode.padStart(4, '0'); const suid = m[0] === '4';
    let s = (n.type === 'dir' ? 'd' : '-') + m.slice(1).split('').map((dg) => ((+dg & 4) ? 'r' : '-') + ((+dg & 2) ? 'w' : '-') + ((+dg & 1) ? 'x' : '-')).join('');
    if (suid) s = s.slice(0, 3) + (s[3] === 'x' ? 's' : 'S') + s.slice(4);
    return s;
  }
  const html = (h) => ({ ok: true, out: Object.assign(new String(CSA.strip(h)), { __html: h }) });

  const CMDS = {
    help() {
      return html(`<span class="t-acc">Lab Terminal — simulated, safe, offline.</span>
<span class="t-warn">Navigation</span>   pwd  ls [-la]  cd  tree  find
<span class="t-warn">Files</span>        cat  head  tail  touch  mkdir  rm  cp  mv  echo  nano(simulated)
<span class="t-warn">Text</span>         grep [-i -n -c -v -r]  wc [-l]  sort [-n -r]  uniq [-c]  cut -d -f
<span class="t-warn">Users</span>        whoami  id  sudo  su  passwd  exit
<span class="t-warn">Permissions</span>  chmod  chown  ls -l
<span class="t-warn">System</span>       ps  top  kill  uname  hostname  date  uptime  df  free  history  neofetch  systemctl
<span class="t-warn">Network</span>      ip a  ifconfig  ping  ss -tulpn  nmap  dig  nslookup  curl -I  whois
<span class="t-warn">Security</span>     base64 [-d]  sha256sum  sha1sum  ufw  apt
<span class="t-warn">Lab</span>          <span class="t-ok">missions</span>  <span class="t-ok">submit &lt;answer&gt;</span>  <span class="t-ok">hint</span>  reset  clear  man &lt;cmd&gt;
Pipes (|), redirects (&gt; &gt;&gt;), chaining (; &amp;&amp;) and quotes work. ↑/↓ = history, Tab = autocomplete.`);
    },
    pwd() { return this.cwd; },
    whoami() { return this.user; },
    id() { return this.user === 'root' ? 'uid=0(root) gid=0(root) groups=0(root)' : 'uid=1003(student) gid=1003(student) groups=1003(student),27(sudo)'; },
    hostname() { return 'webserver'; },
    uname(a) { return a.includes('-a') ? 'Linux webserver 6.8.0-lab #1 SMP x86_64 GNU/Linux (simulated)' : 'Linux'; },
    date() { return new Date().toString(); },
    uptime() { return ' ' + new Date().toTimeString().slice(0, 8) + ' up 12 days,  3:04,  2 users,  load average: 0.08, 0.05, 0.01'; },
    clear() { this.out.innerHTML = ''; return ''; },
    exit() { if (this.user === 'root') { this.user = 'student'; this.cwd = HOME; return 'logout (back to student)'; } return 'There is no escape from learning (this terminal stays open)'; },
    su(a, o) { if (!o.root && this.user !== 'root') return this.err('su: Authentication failure  (hint: use sudo su, or sudo -i)'); this.user = 'root'; this.cwd = '/root'; return ''; },
    passwd() { return 'Changing password for student.\n(simulated) passwd: password updated successfully'; },
    history() { return this.history.map((h, i) => String(i + 1).padStart(4) + '  ' + h).join('\n'); },
    echo(a) { return a.join(' ').replace(/\$(\w+)/g, (_, v) => this.env[v] || ''); },
    cd(a) {
      const target = a[0] === '-' ? (this.prev || HOME) : a[0];
      const p = this.abs(target); const n = this.node(p);
      if (!n) return this.err(`cd: ${a[0]}: No such file or directory`);
      if (n.type !== 'dir') return this.err(`cd: ${a[0]}: Not a directory`);
      if (!this.canRead(n)) return this.err(`cd: ${a[0]}: Permission denied`);
      this.prev = this.cwd; this.cwd = p; return '';
    },
    ls(args, o) {
      const { fl, pos } = flags(args);
      const targets = pos.length ? pos : ['.'];
      const parts = [];
      for (const t of targets) {
        const n = this.node(t);
        if (!n) { this.text(`ls: cannot access '${t}': No such file or directory`, 't-err'); continue; }
        if (!this.canRead(n, o.root)) { this.text(`ls: cannot open directory '${t}': Permission denied`, 't-err'); continue; }
        let entries = n.type === 'dir' ? Object.entries(n.children) : [[t.split('/').pop(), n]];
        if (!fl.has('a')) entries = entries.filter(([k]) => !k.startsWith('.'));
        else if (n.type === 'dir') entries = [['.', n], ['..', n]].concat(entries);
        entries.sort((x, y) => x[0].localeCompare(y[0]));
        if (targets.length > 1) parts.push(esc(t) + ':');
        if (fl.has('l')) {
          parts.push('total ' + entries.length * 4);
          for (const [k, c] of entries) {
            const size = c.type === 'dir' ? 4096 : c.content.length;
            const cls = c.type === 'dir' ? 't-dir' : /[1357]/.test(c.mode.slice(-3)[0]) ? 't-exe' : '';
            parts.push(`${modeStr(c)} 1 ${c.owner.padEnd(8)} ${c.owner.padEnd(8)} ${String(size).padStart(5)} Jan 14 09:00 <span class="${cls}">${esc(k)}</span>`);
          }
        } else {
          parts.push(entries.map(([k, c]) => `<span class="${c.type === 'dir' ? 't-dir' : /[1357]/.test(c.mode.slice(-3)[0]) ? 't-exe' : ''}">${esc(k)}</span>`).join('  '));
        }
      }
      return html(parts.join('\n'));
    },
    tree(args) {
      const start = this.node(args[0] || '.'); if (!start || start.type !== 'dir') return this.err('tree: not a directory');
      const lines = [args[0] || '.'];
      const walk = (n, pre, depth) => {
        if (depth > 3) return;
        const ents = Object.entries(n.children).filter(([k]) => !k.startsWith('.'));
        ents.forEach(([k, c], i) => { const last = i === ents.length - 1; lines.push(pre + (last ? '└── ' : '├── ') + k); if (c.type === 'dir' && this.canRead(c)) walk(c, pre + (last ? '    ' : '│   '), depth + 1); });
      };
      walk(start, '', 0); return lines.join('\n');
    },
    cat(args, o) { return readInput(this, args.filter((a) => !a.startsWith('-')), o.stdin, o.root); },
    head(args, o) { const { n, files } = nArg(args, 10); return readInput(this, files, o.stdin, o.root).split('\n').filter((l, i, arr) => !(i === arr.length - 1 && l === '')).slice(0, n).join('\n'); },
    tail(args, o) { const { n, files } = nArg(args, 10); const ls = readInput(this, files, o.stdin, o.root).split('\n'); if (ls[ls.length - 1] === '') ls.pop(); return ls.slice(-n).join('\n'); },
    touch(args) { for (const p of args) { const { dir, name } = this.parent(p); if (!dir) return this.err(`touch: cannot touch '${p}': No such file or directory`); if (!dir.children[name]) { if (!this.canWrite(dir)) return this.err(`touch: cannot touch '${p}': Permission denied`); dir.children[name] = f('', '644', this.user); } } return ''; },
    mkdir(args, o) {
      const { fl, pos } = flags(args);
      for (const p of pos) {
        const a = this.abs(p); const parts = a.split('/').filter(Boolean); let n = this.fs;
        for (let i = 0; i < parts.length; i++) {
          if (!n.children[parts[i]]) { if (i < parts.length - 1 && !fl.has('p')) return this.err(`mkdir: cannot create directory '${p}': No such file or directory`); if (!this.canWrite(n, o.root)) return this.err(`mkdir: cannot create directory '${p}': Permission denied`); n.children[parts[i]] = d({}, '755', this.user); }
          else if (i === parts.length - 1 && !fl.has('p')) return this.err(`mkdir: cannot create directory '${p}': File exists`);
          n = n.children[parts[i]];
        }
      }
      return '';
    },
    rm(args, o) {
      const { fl, pos } = flags(args);
      for (const p of pos) {
        const a = this.abs(p);
        if (a === '/' || a === '/home' || a === HOME) { this.text(`rm: refusing to remove '${p}' — in real life this could destroy your system!`, 't-err'); continue; }
        const { dir, name } = this.parent(p); const n = dir && dir.children[name];
        if (!n) { if (!fl.has('f')) this.text(`rm: cannot remove '${p}': No such file or directory`, 't-err'); continue; }
        if (n.type === 'dir' && !fl.has('r')) { this.text(`rm: cannot remove '${p}': Is a directory (use -r)`, 't-err'); continue; }
        if (!this.canWrite(dir, o.root)) { this.text(`rm: cannot remove '${p}': Permission denied`, 't-err'); continue; }
        delete dir.children[name];
      }
      return '';
    },
    cp(args, o) { return copyMove.call(this, args, o, false); },
    mv(args, o) { return copyMove.call(this, args, o, true); },
    nano(args) { return `(simulated) nano would open ${args[0] || 'a new file'} here. Use: echo "text" > ${args[0] || 'file.txt'}  to write files in this lab.`; },
    vim(args) { return CMDS.nano.call(this, args) + '\n(And to exit vim in real life: press Esc, type :q! and Enter)'; },
    grep(args, o) {
      const { fl, pos } = flags(args);
      if (!pos.length) return this.err('usage: grep [-i -n -c -v -r -o] PATTERN [FILE...]');
      const pat = pos[0]; let files = pos.slice(1);
      let re; try { re = new RegExp(pat.replace(/\\\|/g, '|'), fl.has('i') ? 'i' : ''); } catch (e) { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), fl.has('i') ? 'i' : ''); }
      const sources = [];
      if (fl.has('r') || fl.has('R')) {
        const walk = (path, n) => { if (n.type === 'dir') { if (!this.canRead(n, o.root)) return; for (const [k, c] of Object.entries(n.children)) walk(path.replace(/\/$/, '') + '/' + k, c); } else if (this.canRead(n, o.root)) sources.push([path, n.content]); };
        (files.length ? files : ['.']).forEach((p) => { const n = this.node(p); if (n) walk(this.abs(p), n); });
      } else if (files.length) {
        for (const p of files) { try { sources.push([p, readInput(this, [p], null, o.root)]); } catch (e) { this.text('grep: ' + e.message, 't-err'); } }
      } else sources.push(['(stdin)', o.stdin || '']);
      const multi = sources.length > 1 || fl.has('r');
      const res = []; let count = 0;
      for (const [name, text] of sources) {
        const lines = text.split('\n'); if (lines[lines.length - 1] === '') lines.pop();
        let c = 0;
        lines.forEach((l, i) => {
          const m = re.test(l); if (m !== fl.has('v')) {
            c++;
            if (!fl.has('c')) {
              const body = fl.has('o') ? (l.match(re) || [''])[0] : l;
              res.push((multi ? name + ':' : '') + (fl.has('n') ? (i + 1) + ':' : '') + body);
            }
          }
        });
        if (fl.has('c')) res.push((multi ? name + ':' : '') + c);
        count += c;
      }
      if (o.piped || fl.has('c')) return { ok: count > 0 || fl.has('c'), out: res.join('\n') };
      // highlight matches
      const hl = res.map((l) => esc(l).replace(new RegExp(esc(pat).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), fl.has('i') ? 'gi' : 'g'), (m) => `<span class="t-err">${m}</span>`)).join('\n');
      return count ? html(hl) : { ok: false, out: '' };
    },
    wc(args, o) {
      const { fl, pos } = flags(args); const t = readInput(this, pos, o.stdin, o.root);
      const lines = t ? t.split('\n').length - (t.endsWith('\n') ? 1 : 0) : 0; const words = t.split(/\s+/).filter(Boolean).length; const chars = t.length;
      if (fl.has('l')) return String(lines); if (fl.has('w')) return String(words); if (fl.has('c')) return String(chars);
      return `${String(lines).padStart(7)} ${String(words).padStart(7)} ${String(chars).padStart(7)}`;
    },
    sort(args, o) {
      const { fl, pos } = flags(args); const ls = readInput(this, pos, o.stdin, o.root).split('\n').filter((l) => l !== '');
      ls.sort(fl.has('n') ? (a, b) => parseFloat(a) - parseFloat(b) : (a, b) => a.localeCompare(b));
      if (fl.has('r')) ls.reverse();
      return (fl.has('u') ? [...new Set(ls)] : ls).join('\n');
    },
    uniq(args, o) {
      const { fl, pos } = flags(args); const ls = readInput(this, pos, o.stdin, o.root).split('\n').filter((l) => l !== '');
      const out = []; for (const l of ls) { const last = out[out.length - 1]; if (last && last.l === l) last.c++; else out.push({ l, c: 1 }); }
      return out.map((x) => (fl.has('c') ? String(x.c).padStart(7) + ' ' : '') + x.l).join('\n');
    },
    cut(args, o) {
      let delim = '\t'; let fields = null; const files = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-d') delim = args[++i] ?? ' '; else if (a.startsWith('-d')) delim = a.slice(2) || ' ';
        else if (a === '-f') fields = args[++i]; else if (a.startsWith('-f')) fields = a.slice(2);
        else files.push(a);
      }
      if (!fields) return this.err('cut: you must specify a list of fields with -f');
      const idx = []; fields.split(',').forEach((r) => { const [s, e] = r.split('-').map(Number); for (let k = s; k <= (e || s); k++) idx.push(k); });
      return readInput(this, files, o.stdin, o.root).split('\n').filter((l) => l !== '').map((l) => { const p = l.split(delim); return idx.map((k) => p[k - 1] ?? '').join(delim); }).join('\n');
    },
    find(args, o) {
      let start = '.'; let name = null; let type = null; let perm = null;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-name' || args[i] === '-iname') name = args[++i]; else if (args[i] === '-type') type = args[++i]; else if (args[i] === '-perm') perm = args[++i];
        else if (!args[i].startsWith('-') && i === 0) start = args[i];
      }
      const re = name ? new RegExp('^' + name.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i') : null;
      const out = []; let denied = 0;
      const walk = (path, n) => {
        const base = path.split('/').pop() || '/';
        const okType = !type || (type === 'f' ? n.type === 'file' : n.type === 'dir');
        const okName = !re || re.test(base);
        const okPerm = !perm || (perm === '-4000' || perm === '/4000' || perm === '-u=s' ? n.mode.length === 4 && n.mode[0] === '4' : n.mode === perm.replace(/^[-/]/, ''));
        if (okType && okName && okPerm) out.push(path);
        if (n.type === 'dir') { if (!this.canRead(n, o.root)) { denied++; return; } for (const [k, c] of Object.entries(n.children)) walk(path.replace(/\/$/, '') + '/' + k, c); }
      };
      const sn = this.node(start); if (!sn) return this.err(`find: '${start}': No such file or directory`);
      walk(start === '.' ? '.' : start, sn);
      if (denied && !o.piped) this.text(`find: ${denied} director${denied > 1 ? 'ies' : 'y'}: Permission denied (add 2>/dev/null to hide)`, 't-dim');
      return out.join('\n');
    },
    chmod(args, o) {
      const [mode, ...files] = args.filter((a) => a !== '-R');
      if (!mode || !files.length) return this.err('usage: chmod MODE FILE   e.g. chmod 600 secret.key  or  chmod +x script.sh');
      for (const p of files) {
        const n = this.node(p); if (!n) return this.err(`chmod: cannot access '${p}': No such file or directory`);
        if (n.owner !== this.user && !o.root && this.user !== 'root') return this.err(`chmod: changing permissions of '${p}': Operation not permitted`);
        if (/^[0-7]{3,4}$/.test(mode)) n.mode = mode.length === 4 ? mode : mode;
        else {
          const m = mode.match(/^([ugoa]*)([+\-=])([rwx]+)$/); if (!m) return this.err(`chmod: invalid mode: '${mode}'`);
          const who = (m[1] || 'a').replace('a', 'ugo'); const bits = m[3].split('').reduce((s, c) => s + ({ r: 4, w: 2, x: 1 })[c], 0);
          const ds = n.mode.slice(-3).split('').map(Number);
          ['u', 'g', 'o'].forEach((w, i) => { if (!who.includes(w)) return; if (m[2] === '+') ds[i] |= bits; else if (m[2] === '-') ds[i] &= ~bits; else ds[i] = bits; });
          n.mode = (n.mode.length === 4 ? n.mode[0] : '') + ds.join('');
        }
      }
      return '';
    },
    chown(args, o) {
      if (!o.root && this.user !== 'root') return this.err('chown: Operation not permitted (hint: sudo chown ...)');
      const [owner, ...files] = args; for (const p of files) { const n = this.node(p); if (!n) return this.err(`chown: cannot access '${p}'`); n.owner = owner.split(':')[0]; } return '';
    },
    ps() {
      return `USER       PID %CPU %MEM COMMAND
root         1  0.0  0.4 /sbin/init
root       512  0.0  0.2 /lib/systemd/systemd-logind
root       790  0.0  0.6 /usr/sbin/sshd -D
www-data   901  0.3  2.1 /usr/sbin/apache2 -k start
mysql      955  0.8  9.4 /usr/sbin/mysqld
deploy    1666 87.5  1.2 ./.x/kworkerd --pool stratum+tcp://mine.example:3333   <- suspicious!
student   2042  0.0  0.1 -bash
student   2077  0.0  0.1 ps aux`;
    },
    top() { return CMDS.ps.call(this) + '\n\n(Spot the process using 87% CPU from a hidden folder? That looks like a cryptominer. A defender would investigate and kill it.)'; },
    kill(args, o) { if (!args.length) return this.err('usage: kill PID'); const pid = args[args.length - 1]; if (pid === '1666' && !o.root && this.user !== 'root') return this.err('kill: (1666) - Operation not permitted (it belongs to deploy — try sudo)'); return pid === '1666' ? html('<span class="t-ok">Process 1666 terminated. Nice catch! Next: find how it got there (check /var/log/auth.log).</span>') : `kill: (${pid}) - simulated`; },
    df() { return 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        40G   12G   26G  32% /\ntmpfs           2.0G     0  2.0G   0% /tmp'; },
    free() { return '               total        used        free\nMem:           3.8Gi       1.2Gi       2.1Gi\nSwap:          1.0Gi          0B       1.0Gi'; },
    neofetch() {
      return html(`<span class="t-acc">        .--.        </span> <b>student@webserver</b>
<span class="t-acc">       |o_o |       </span> -----------------
<span class="t-acc">       |:_/ |       </span> <span class="t-acc">OS</span>: LabOS 24.04 (simulated)
<span class="t-acc">      //   \\ \\      </span> <span class="t-acc">Kernel</span>: 6.8.0-lab
<span class="t-acc">     (|     | )     </span> <span class="t-acc">Shell</span>: bash 5.2
<span class="t-acc">    /'\\_   _/\`\\     </span> <span class="t-acc">Purpose</span>: learning, legally
<span class="t-acc">    \\___)=(___/     </span> <span class="t-acc">Missions</span>: ${Object.keys(CSA.state().terminal.missions || {}).length}/${MISSIONS.length} complete`);
    },
    ip(args) {
      if (args[0] === 'r' || args[0] === 'route') return 'default via 10.10.10.1 dev eth0\n10.10.10.0/24 dev eth0 proto kernel scope link src 10.10.10.20';
      return `1: lo: <LOOPBACK,UP> mtu 65536
    inet 127.0.0.1/8 scope host lo
2: eth0: <BROADCAST,MULTICAST,UP> mtu 1500
    link/ether 08:00:27:3c:22:fb brd ff:ff:ff:ff:ff:ff
    inet 10.10.10.20/24 brd 10.10.10.255 scope global eth0`;
    },
    ifconfig() { return 'eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n        inet 10.10.10.20  netmask 255.255.255.0  broadcast 10.10.10.255\n        ether 08:00:27:3c:22:fb\nlo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0'; },
    ss() { return `Netid State  Local Address:Port  Process
tcp   LISTEN 0.0.0.0:22          users:(("sshd",pid=790))
tcp   LISTEN 0.0.0.0:80          users:(("apache2",pid=901))
tcp   LISTEN 0.0.0.0:3306        users:(("mysqld",pid=955))   <- database open to everyone! bind it to 127.0.0.1
udp   UNCONN 127.0.0.53:53       users:(("systemd-resolve",pid=420))`; },
    netstat() { return CMDS.ss.call(this); },
    async ping(args) {
      const host = args.filter((a) => !a.startsWith('-') && !/^\d+$/.test(a) || /\./.test(a)).pop();
      if (!host) return this.err('usage: ping [-c COUNT] HOST');
      const known = { '10.10.10.1': 1, '10.10.10.5': 1, '10.10.10.7': 1, '127.0.0.1': 1, localhost: 1, '8.8.8.8': 1, '1.1.1.1': 1, 'scanme.nmap.org': 1 };
      const ci = args.indexOf('-c'); const n = Math.min(6, ci >= 0 ? +args[ci + 1] || 4 : 4);
      if (!known[host]) return `PING ${host}: (simulated) Request timeout — this lab only knows a few hosts: 10.10.10.5, 10.10.10.7, 8.8.8.8, scanme.nmap.org`;
      const lines = [`PING ${host} 56(84) bytes of data.`];
      for (let i = 1; i <= n; i++) lines.push(`64 bytes from ${host}: icmp_seq=${i} ttl=64 time=${(Math.random() * 20 + 0.4).toFixed(1)} ms`);
      lines.push('', `--- ${host} ping statistics ---`, `${n} packets transmitted, ${n} received, 0% packet loss`);
      return lines.join('\n');
    },
    async nmap(args) {
      const target = args.filter((a) => !a.startsWith('-') && !/^[\d,-]+$/.test(a)).pop() || args.filter((a) => /\d+\.\d+/.test(a)).pop();
      if (!target) return this.err('usage: nmap [options] TARGET    (lab targets: 10.10.10.5, 10.10.10.0/24, scanme.nmap.org)');
      const head = `Starting Nmap 7.95 ( https://nmap.org ) — SIMULATED lab scan`;
      if (target === '10.10.10.0/24' || (args.includes('-sn') && target.startsWith('10.10.10.'))) {
        return `${head}\nNmap scan report for gateway.lab (10.10.10.1)\nHost is up (0.0010s latency).\nNmap scan report for target.lab (10.10.10.5)\nHost is up (0.0021s latency).\nNmap scan report for printer.lab (10.10.10.7)\nHost is up (0.0034s latency).\nNmap scan report for webserver (10.10.10.20)\nHost is up.\nNmap done: 256 IP addresses (4 hosts up)`;
      }
      const t = NMAP[target];
      if (!t) return html(`<span class="t-warn">Scan blocked by the lab: "${esc(target)}" is not a lab machine.</span>\nScanning systems you don't own or have permission to test can be illegal.\nLab targets: <span class="t-ok">10.10.10.5</span>, <span class="t-ok">10.10.10.7</span>, <span class="t-ok">10.10.10.0/24</span>, <span class="t-ok">scanme.nmap.org</span> (the Nmap project allows light scans of it).`);
      const sv = args.includes('-sV') || args.includes('-A');
      const pi = args.indexOf('-p'); const only = pi >= 0 && args[pi + 1] && args[pi + 1] !== '-' ? args[pi + 1].split(',') : null;
      const rows = t.ports.filter((p) => !only || only.includes(p[0].split('/')[0]));
      const lines = [head, `Nmap scan report for ${t.host} (${target})`, 'Host is up (0.0021s latency).', `Not shown: ${1000 - rows.length} filtered tcp ports`, sv ? 'PORT      STATE  SERVICE     VERSION' : 'PORT      STATE  SERVICE'];
      rows.forEach((p) => lines.push(`${p[0].padEnd(9)} ${p[1].padEnd(6)} ${p[2].padEnd(11)} ${sv ? p[3] : ''}`.trimEnd()));
      if (args.includes('-O') || args.includes('-A')) lines.push('OS details: Linux 5.x – 6.x');
      lines.push(`\nNmap done: 1 IP address (1 host up) scanned`);
      if (target === '10.10.10.5') lines.push('\nDefender view: SSH, web, a database (3306!) and an admin console (8080) are exposed. Which would you close first?');
      return lines.join('\n');
    },
    dig(args) {
      const name = args.filter((a) => !a.startsWith('+') && !a.startsWith('-')).find((a) => a.includes('.')) || 'example.com';
      const map = { 'example.com': '93.184.215.14', 'academy.lab': '10.10.10.5', 'target.lab': '10.10.10.5', 'scanme.nmap.org': '45.33.32.156' };
      const ip = map[name] || '203.0.113.' + ((name.length * 7) % 250);
      if (args.includes('+short')) return ip;
      return `; <<>> DiG 9.18 (simulated) <<>> ${name}\n;; QUESTION SECTION:\n;${name}.\t\tIN\tA\n\n;; ANSWER SECTION:\n${name}.\t300\tIN\tA\t${ip}\n\n;; Query time: 12 msec\n;; SERVER: 127.0.0.53#53`;
    },
    nslookup(args) { const r = CMDS.dig.call(this, [args[0] || 'example.com', '+short']); return `Server:  127.0.0.53\nAddress: 127.0.0.53#53\n\nName:    ${args[0] || 'example.com'}\nAddress: ${r}`; },
    whois(args) { return `(simulated WHOIS for ${args[0] || 'example.com'})\nRegistrar: Example Registrar, Inc.\nCreation Date: 1995-08-14\nName Server: A.IANA-SERVERS.NET\nDNSSEC: signedDelegation`; },
    curl(args) {
      const url = args.find((a) => /^https?:\/\//.test(a) || a.includes('.')) || '';
      if (!url) return this.err('usage: curl [-I] URL');
      if (!/10\.10\.10\.5|target\.lab|localhost|127\.0\.0\.1|example\.com/.test(url)) return `curl: (simulated) the lab has no internet access. Try: curl -I http://10.10.10.5`;
      if (args.includes('-I')) return 'HTTP/1.1 200 OK\nDate: ' + new Date().toUTCString() + '\nServer: Apache/2.4.52 (Ubuntu)        <- version leak! (ServerTokens Prod hides it)\nX-Powered-By: PHP/8.1.2             <- version leak!\nContent-Type: text/html; charset=UTF-8\n(no Strict-Transport-Security, no Content-Security-Policy headers — the Secure Apps module shows how to add them)';
      return '<!DOCTYPE html><html><body><h1>Welcome to ShopLab</h1></body></html>';
    },
    ssh(args) { return `(simulated) ssh: connect to host ${args[args.length - 1] || '?'}: this lab terminal can't open real connections.\nIn real life: ssh user@host, and prefer key-based login (ssh-keygen -t ed25519).`; },
    'ssh-keygen'() { return 'Generating public/private ed25519 key pair.\n(simulated) Your identification has been saved in /home/student/.ssh/id_ed25519\nYour public key has been saved in /home/student/.ssh/id_ed25519.pub\nThe key fingerprint is: SHA256:Lx4…demo student@webserver'; },
    systemctl(args) {
      const [action, svc] = args; if (!action) return this.err('usage: systemctl status|start|stop|enable SERVICE');
      if (action === 'status') return `* ${svc || 'ssh'}.service - simulated service\n     Loaded: loaded (/lib/systemd/system/${svc || 'ssh'}.service; enabled)\n     Active: active (running) since Mon 2026-01-12 09:00:00 UTC; 2 days ago`;
      return `(simulated) systemctl ${action} ${svc || ''} — done`;
    },
    journalctl() { return CMDS.tail.call(this, ['-n', '5', '/var/log/auth.log'], { stdin: null, root: true }); },
    apt(args, o) {
      const [action, ...pkgs] = args;
      if (['install', 'update', 'upgrade', 'remove'].includes(action) && !o.root && this.user !== 'root') return this.err(`E: Could not open lock file - open (13: Permission denied)\nE: Are you root?  (hint: sudo apt ${args.join(' ')})`);
      if (action === 'update') return 'Hit:1 http://archive.lab (simulated) noble InRelease\nReading package lists... Done\n12 packages can be upgraded. Run \'apt list --upgradable\' to see them.';
      if (action === 'upgrade') return 'Calculating upgrade... Done\n12 upgraded, 0 newly installed. (simulated)\nTip: patching is one of the most important security habits!';
      if (action === 'install') return `Reading package lists... Done\nSetting up ${pkgs.filter((p) => !p.startsWith('-')).join(' ')} ... (simulated) Done`;
      if (action === 'search') return `${pkgs[0]}/noble 1.0 amd64\n  (simulated search result)`;
      return 'usage: apt update | upgrade | install PKG | remove PKG | search WORD';
    },
    'apt-get'(a, o) { return CMDS.apt.call(this, a, o); },
    base64(args, o) {
      const { fl, pos } = flags(args); const t = readInput(this, pos, o.stdin, o.root);
      if (fl.has('d')) { try { return CSA.codecs.base64.dec(t.trim()); } catch (e) { return this.err('base64: invalid input'); } }
      return CSA.codecs.base64.enc(t);
    },
    async sha256sum(args, o) { return hashCmd.call(this, 'SHA-256', args, o); },
    async sha1sum(args, o) { return hashCmd.call(this, 'SHA-1', args, o); },
    md5sum() { return 'md5sum: MD5 is broken for security use — this lab only offers sha256sum (and sha1sum for comparison).'; },
    ufw(args, o) {
      const u = this.ufw; const [a, ...r] = args;
      if (a !== 'status' && !o.root && this.user !== 'root') return this.err('ERROR: You need to be root to run this script  (hint: sudo ufw ...)');
      if (!a || a === 'status') {
        if (!u.enabled) return 'Status: inactive';
        const lines = ['Status: active']; if (r[0] === 'verbose') lines.push(`Default: ${u.defIn} (incoming), allow (outgoing)`);
        lines.push('', r[0] === 'numbered' ? '     To                         Action      From' : 'To                         Action      From', '--                         ------      ----');
        u.rules.forEach((x, i) => lines.push(`${r[0] === 'numbered' ? `[${String(i + 1).padStart(2)}] ` : ''}${x.target.padEnd(27)}${x.action.toUpperCase().padEnd(12)}${x.from}`));
        return lines.join('\n');
      }
      if (a === 'enable') { u.enabled = true; return 'Firewall is active and enabled on system startup' + (u.rules.some((x) => /^(22|ssh|openssh)/i.test(x.target)) ? '' : '\nWarning: no SSH rule! On a remote server you would have just locked yourself out.'); }
      if (a === 'disable') { u.enabled = false; return 'Firewall stopped and disabled on system startup'; }
      if (a === 'reset') { this.ufw = { enabled: false, defIn: 'allow', rules: [] }; return 'Resetting all rules to installed defaults.'; }
      if (a === 'default') { if (r[1] === 'incoming' || !r[1]) { u.defIn = r[0]; return `Default incoming policy changed to '${r[0]}'`; } return `Default ${r[1]} policy changed to '${r[0]}'`; }
      if (['allow', 'deny', 'limit', 'reject'].includes(a)) {
        let target = r.join(' '); let from = 'Anywhere';
        const fm = target.match(/^from (\S+) to any port (\d+)(?: proto (\w+))?/); if (fm) { from = fm[1]; target = fm[2] + (fm[3] ? '/' + fm[3] : ''); }
        if (!target) return this.err(`usage: ufw ${a} PORT[/PROTO]`);
        u.rules.push({ action: a, target, from }); return 'Rule added';
      }
      if (a === 'delete') { const i = +r[0] - 1; if (u.rules[i]) { u.rules.splice(i, 1); return 'Rule deleted'; } return this.err('ERROR: Could not find rule'); }
      return this.err('usage: ufw status|enable|disable|default deny incoming|allow PORT|deny PORT|limit PORT|delete N|reset');
    },
    man(args) {
      const pages = { ls: 'ls — list directory contents. -l long format, -a include hidden files.', grep: 'grep — print lines matching a pattern. -i ignore case, -n line numbers, -c count, -v invert, -r recursive.', chmod: 'chmod — change file mode bits. Numeric: r=4 w=2 x=1 (e.g. 755). Symbolic: u+x, go-w.', nmap: 'nmap — network scanner. -sV versions, -sC scripts, -p ports, -sn ping sweep. ONLY scan what you are allowed to.', ufw: 'ufw — uncomplicated firewall. default deny incoming; allow 22/tcp; enable; status verbose.', sudo: 'sudo — execute a command as another user (root). sudo -l lists your rights.', find: 'find — search for files. -name PATTERN, -type f|d, -perm -4000 (SUID).', cut: 'cut — remove sections from lines. -d DELIM -f FIELDS (e.g. cut -d" " -f11).', base64: 'base64 — encode/decode Base64. -d to decode. Not encryption!' };
      return pages[args[0]] || `No manual entry for ${args[0] || '?'} in the lab. Try: man ls | grep | chmod | nmap | ufw | sudo | find | cut | base64`;
    },
    tldr(a) { return CMDS.man.call(this, a); },
    missions() {
      const done = CSA.state().terminal.missions || {};
      return html(MISSIONS.map((m, i) => `${done[m.id] ? '<span class="t-ok">[x]</span>' : '<span class="t-warn">[ ]</span>'} <b>${i + 1}. ${esc(m.title)}</b>\n   ${esc(m.task)}`).join('\n') + `\n\nSubmit answers with: <span class="t-ok">submit YOUR_ANSWER</span>   ·   Stuck? type <span class="t-ok">hint</span>`);
    },
    hint() { const done = CSA.state().terminal.missions || {}; const m = MISSIONS.find((x) => !done[x.id]); return m ? `Hint for "${m.title}": ${m.hint}` : 'All missions complete. You are a terminal legend!'; },
    submit(args) {
      const ans = args.join(' ').trim(); if (!ans) return this.err('usage: submit ANSWER');
      const done = CSA.state().terminal.missions;
      const m = MISSIONS.find((x) => x.answer && !done[x.id] && x.answer.toLowerCase() === ans.toLowerCase());
      if (m) { this.complete(m); return ''; }
      if (MISSIONS.some((x) => x.answer && x.answer.toLowerCase() === ans.toLowerCase())) return 'Already solved.';
      return html('<span class="t-err">Not quite.</span> Check your answer (flags look like FLAG{...}) or type <span class="t-ok">hint</span>.');
    },
    reset() { this.fs = freshFS(); this.cwd = HOME; this.user = 'student'; this.ufw = { enabled: false, defIn: 'allow', rules: [] }; this.out.innerHTML = ''; return 'Lab machine restored to its original state (mission progress is kept).'; },
  };
  CMDS['ll'] = function (a, o) { return CMDS.ls.call(this, ['-la', ...a], o); };
  CMDS['ip'].alias = true;

  function nArg(args, def) { let n = def; const files = []; for (let i = 0; i < args.length; i++) { if (args[i] === '-n') n = +args[++i]; else if (/^-\d+$/.test(args[i])) n = +args[i].slice(1); else files.push(args[i]); } return { n, files }; }
  function copyMove(args, o, move) {
    const [src, dst] = args.filter((a) => !a.startsWith('-')); if (!src || !dst) return this.err(`usage: ${move ? 'mv' : 'cp'} SOURCE DEST`);
    const n = this.node(src); if (!n) return this.err(`${move ? 'mv' : 'cp'}: cannot stat '${src}': No such file or directory`);
    if (!this.canRead(n, o.root)) return this.err(`${move ? 'mv' : 'cp'}: cannot open '${src}': Permission denied`);
    let target = this.node(dst); let dir, name;
    if (target && target.type === 'dir') { dir = target; name = src.split('/').pop(); } else ({ dir, name } = this.parent(dst));
    if (!dir) return this.err(`${move ? 'mv' : 'cp'}: cannot create '${dst}': No such directory`);
    if (!this.canWrite(dir, o.root)) return this.err(`${move ? 'mv' : 'cp'}: cannot create '${dst}': Permission denied`);
    dir.children[name] = move ? n : JSON.parse(JSON.stringify(n));
    if (move) { const p = this.parent(src); delete p.dir.children[p.name]; }
    return '';
  }
  async function hashCmd(algo, args, o) {
    const files = args.filter((a) => !a.startsWith('-'));
    if (!files.length) { const h = await CSA.digest(algo, o.stdin || ''); return h + '  -'; }
    const out = []; for (const p of files) out.push((await CSA.digest(algo, readInput(this, [p], null, o.root))) + '  ' + p);
    return out.join('\n');
  }

  P.checkMissions = function () {
    const done = CSA.state().terminal.missions;
    for (const m of MISSIONS) if (m.auto && !done[m.id]) { try { if (m.auto(this)) this.complete(m); } catch (e) {} }
    CSA.emit('missions');
  };
  P.complete = function (m) {
    const st = CSA.state(); st.terminal.missions[m.id] = CSA.today(); CSA.save();
    this.print(`<span class="t-ok">Mission complete: ${esc(m.title)}! (+30 XP)</span>`);
    CSA.addXP(30, 'Terminal mission'); CSA.beep('good');
    if (Object.keys(st.terminal.missions).length === MISSIONS.length) CSA.confetti();
  };

  P.complete_ = function (partial) {
    const toks = partial.split(/\s+/); const last = toks[toks.length - 1];
    if (toks.length === 1) return Object.keys(CMDS).filter((c) => c.startsWith(last));
    const i = last.lastIndexOf('/'); const dirPart = i >= 0 ? last.slice(0, i + 1) : ''; const base = i >= 0 ? last.slice(i + 1) : last;
    const dn = this.node(dirPart || '.'); if (!dn || dn.type !== 'dir') return [];
    return Object.entries(dn.children).filter(([k]) => k.startsWith(base) && (base.startsWith('.') || !k.startsWith('.'))).map(([k, c]) => dirPart + k + (c.type === 'dir' ? '/' : ''));
  };

  // ---------- page ----------
  let shell = null; let pending = [];
  CSA.terminalRun = (cmd) => { pending.push(cmd); if (location.hash !== '#/lab') location.hash = '#/lab'; else flush(); };
  function flush() { if (!shell) return; const q = pending; pending = []; (async () => { for (const c of q) await shell.run(c); })(); }

  CSA.renderLab = function (main) {
    main.innerHTML = `
      ${CSA.pageHead('square-terminal', 'Hands-on', 'Lab terminal', 'A safe, simulated Linux server. Practise commands, investigate an attack and complete missions. Nothing here touches a real system.')}
      <div class="term-layout">
        <div class="terminal" id="terminal">
          <div class="term-bar">${I('server')}<span>Simulated server · student@webserver</span><span class="spacer"></span><button class="btn-mini" id="t-clear">${I('eraser')}Clear</button></div>
          <div class="term-out" id="t-out" aria-live="polite"></div>
          <div class="term-in-row"><span id="t-prompt"></span><input id="t-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal input"></div>
          <div class="term-keys">${['Tab', '↑', '↓', '|', '-', '/', '~', '.', '"', 'Ctrl+C'].map((k) => `<button data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>
        </div>
        <aside><div class="card" style="padding:16px"><h3 class="card-title">${I('target')}Missions</h3><div id="mission-list"></div>
          <button class="btn btn-ghost" id="t-hint" style="width:100%;margin-top:6px">${I('lightbulb')}Show a hint</button></div>
          <div class="card small" style="margin-top:14px;padding:16px"><b class="card-title">${I('zap')}Quick commands</b><div class="try-cmds" style="margin-top:8px">${['help', 'missions', 'ls -la', 'cat notes.txt', 'grep "Failed" /var/log/auth.log', 'nmap 10.10.10.5', 'sudo ufw status'].map((c) => `<button class="try-cmd" data-cmd="${esc(c)}">${esc(c)}</button>`).join('')}</div></div></aside>
      </div>`;
    const out = $('#t-out', main); const input = $('#t-in', main); const promptEl = $('#t-prompt', main);
    const old = shell; shell = new Shell(out); if (old) { shell.fs = old.fs; shell.cwd = old.cwd; shell.user = old.user; shell.ufw = old.ufw; }
    const setPrompt = () => { promptEl.innerHTML = shell.prompt(); };
    shell.print(`<span class="t-acc">Welcome to the Teach Me Cybersecurity lab server (simulated).</span>\nType <span class="t-ok">help</span> for commands or <span class="t-ok">missions</span> for challenges. Tap a quick command to start.`);
    setPrompt();
    const renderMissions = () => {
      const done = CSA.state().terminal.missions || {}; const cur = MISSIONS.find((m) => !done[m.id]);
      const ml = $('#mission-list', main); if (!ml) return;
      ml.innerHTML = MISSIONS.map((m, i) => `<div class="mission ${done[m.id] ? 'done' : ''} ${cur === m ? 'cur' : ''}"><b>${I(done[m.id] ? 'circle-check' : cur === m ? 'target' : 'lock')}${i + 1}. ${esc(m.title)}</b>${esc(m.task)}</div>`).join('');
    };
    renderMissions(); CSA.on('missions', renderMissions);
    let busy = false;
    const submit = async (val) => { if (busy) return; busy = true; input.value = ''; try { await shell.run(val); } catch (e) { shell.text('bash: internal error: ' + e.message, 't-err'); } busy = false; setPrompt(); input.focus(); };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submit(input.value); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (shell.hi > 0) { shell.hi--; input.value = shell.history[shell.hi] || ''; } }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (shell.hi < shell.history.length) { shell.hi++; input.value = shell.history[shell.hi] || ''; } }
      else if (e.key === 'Tab') { e.preventDefault(); tab(); }
      else if (e.key === 'c' && e.ctrlKey && !window.getSelection().toString()) { e.preventDefault(); shell.print(shell.prompt() + esc(input.value) + '^C'); input.value = ''; }
      else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
    });
    function tab() {
      const v = input.value; const opts = shell.complete_(v); if (!opts.length) return;
      const toks = v.split(/\s+/);
      if (opts.length === 1) { toks[toks.length - 1] = opts[0]; input.value = toks.join(' ') + (opts[0].endsWith('/') ? '' : ' '); }
      else { shell.print(shell.prompt() + esc(v) + '\n' + opts.map(esc).join('  ')); let pre = opts[0]; for (const o of opts) while (!o.startsWith(pre)) pre = pre.slice(0, -1); toks[toks.length - 1] = pre; input.value = toks.join(' '); }
    }
    $$('.term-keys button', main).forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (k === 'Tab') tab(); else if (k === '↑') input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); else if (k === '↓') input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      else if (k === 'Ctrl+C') { shell.print(shell.prompt() + esc(input.value) + '^C'); input.value = ''; } else input.value += k === '|' ? ' | ' : k;
      input.focus();
    }));
    $('#terminal', main).addEventListener('click', (e) => { if (!window.getSelection().toString() && e.target.tagName !== 'BUTTON') input.focus(); });
    $('#t-clear', main).addEventListener('click', () => { out.innerHTML = ''; });
    $('#t-hint', main).addEventListener('click', () => submit('hint'));
    $$('[data-cmd]', main).forEach((b) => b.addEventListener('click', () => submit(b.dataset.cmd)));
    setTimeout(() => { if (matchMedia('(min-width: 861px)').matches) input.focus(); flush(); }, 60);
  };
})();
