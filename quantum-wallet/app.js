/* Quantum Wallet — live Elysium client. Keys: WOTS+/Merkle (pq.js). Chain: QuantumVault (vault.js). */
(() => {
const Q = QPQ, E = ethers, ART = QV_ARTIFACT, app = document.getElementById('app');
const NETS = {
  mainnet: { id: 99901, name: 'Elysium', short: 'MAINNET', rpc: 'https://rpc.elysium.kinetiq.xyz', exp: null, faucet: null },
  testnet: { id: 99801, name: 'Elysium Testnet', short: 'TESTNET', rpc: 'https://testnet-rpc.elysium.kinetiq.xyz', exp: 'https://elysium.kinetiq.xyz/testnet-explorer', faucet: 'https://elysium.kinetiq.xyz/testnet-faucet' }
};
const TYPES = ['uint256','address','uint8','uint16','uint8','address','address','uint256','uint256','bool'];
const OP = { TRANSFER: 0, CANCEL: 1, SET_POLICY: 2, ALLOW: 3, FREEZE: 4, ADD_GUARDIAN: 5, ROTATE: 6, CANCEL_RECOVERY: 7 };
const OPN = ['Transfer','Cancel','Policy change','Whitelist','Freeze','Add guardian','Rotate tree','Cancel recovery'];
const KEY = 'qw_vault_v3';
const ERR = {
  BadLeaf: 'This one-time key was already used. The wallet will move to the next one.',
  BadSignature: 'Signature rejected by the vault.', IsFrozen: 'The vault is frozen.', NotAllowed: 'Recipient is not on your whitelist.',
  OverCap: 'This would exceed your daily cap.', NotReady: 'Not ready yet: the 24 h delay is still running.', Done: 'Already executed or cancelled.',
  SendFailed: 'The transfer failed on-chain.', NotGuardian: 'Not a guardian.', TooMany: 'Maximum 3 guardians.', Locked: 'Busy, try again.'
};

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const short = a => a ? a.slice(0, 6) + '…' + a.slice(-4) : '—';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hype = (w, d = 4) => (w == null ? '—' : Number(E.formatEther(w)).toLocaleString('en-US', { maximumFractionDigits: d }));
const usd = v => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const left = ms => { if (ms <= 0) return 'ready'; const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); return h + 'h ' + String(m).padStart(2, '0') + 'm'; };
const isAddr = a => /^0x[0-9a-fA-F]{40}$/.test(a || '');
const parseHype = v => { try { const n = E.parseEther(String(v || '').trim().replace(',', '.')); return n > 0n ? n : null; } catch (e) { return null; } };
const LG = (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="${LOGO_INK}" fill="${c}"/><path d="${LOGO_ACC}" fill="${c}"/></svg>`;
const I = {
  back: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 18l-6-6 6-6"/></svg>',
  send: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  recv: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 5v14M5 12l7 7 7-7"/></svg>',
  fuel: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M3 21h13M15 9h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3M7 8h5"/></svg>',
  act: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
  copy: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="12" height="12"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>'
};

/* ---------- state ---------- */
let S = { screen: 'welcome', tab: 'home', flow: {}, reveal: false };
let V = null;     // persisted: public data + encrypted phrase
let MEM = null;   // unlocked secrets
let C = { ok: false };  // live chain state
let PX = null;    // HYPE price
try { const r = localStorage.getItem(KEY); if (r) { V = JSON.parse(r); S.screen = 'lock'; } } catch (e) {}
const save = () => { try { V ? localStorage.setItem(KEY, JSON.stringify(V)) : localStorage.removeItem(KEY); } catch (e) {} };
const NET = () => NETS[V.net];
let _prov = null, _provKey = '';
function prov() {
  const url = window.__QW_TEST_RPC || V.rpc || NET().rpc, k = url + V.net;
  if (_prov && _provKey === k) return _prov;
  const n = new E.Network(NET().name, NET().id);
  _prov = new E.JsonRpcProvider(url, n, { staticNetwork: n, batchMaxCount: 1 }); _provKey = k; return _prov;
}
const vault = (signer) => new E.Contract(V.vault, ART.abi, signer || prov());
const gasW = () => MEM.gas.connect(prov());
function derive(words) {
  const master = Q.H(Q.utf8('quantum-wallet/v1|' + words.join(' ')));
  const gasKey = '0x' + Q.hex(Q.H(master, new Uint8Array([3])));
  return new E.Wallet(gasKey);
}
const chainNow = () => Date.now() + (C.skew || 0);
const nextLeaf = () => Math.max(C.nextLeaf ?? 0, V.nextSign || 0);
const keysLeft = () => Q.LEAVES - nextLeaf();
function decodeErr(e) {
  let name = e && e.revert && e.revert.name;
  if (!name) { const d = e && (e.data || (e.info && e.info.error && e.info.error.data) || (e.error && e.error.data)); try { name = new E.Interface(ART.abi).parseError(typeof d === 'string' ? d : d && d.data).name; } catch (_) {} }
  if (name && ERR[name]) return ERR[name];
  const m = String((e && (e.shortMessage || e.message)) || e);
  if (/insufficient funds/i.test(m)) return 'The gas key does not have enough HYPE for fees. Fuel it first.';
  if (/failed to fetch|NetworkError|ECONN|timeout|could not detect/i.test(m)) return 'Cannot reach the Elysium RPC. Check your connection or set a custom RPC in Settings.';
  return m.slice(0, 160);
}

/* ---------- chain sync ---------- */
let syncing = false;
async function refresh(force) {
  if (!V || !MEM || syncing) return; syncing = true;
  try {
    const p = prov();
    const [gasBal, code, nonce, fee, blk] = await Promise.all([p.getBalance(MEM.gas.address), p.getCode(V.vault), p.getTransactionCount(MEM.gas.address), p.getFeeData(), p.getBlock('latest')]);
    const n = { ok: true, err: null, gasBal, nonce, deployed: code !== '0x', gasPrice: fee.maxFeePerGas || fee.gasPrice || 0n, t: Date.now(), skew: blk ? blk.timestamp * 1000 - Date.now() : 0 };
    if (n.deployed) {
      const s = await vault().state();
      Object.assign(n, { root: s[0], pub: s[1], tree: Number(s[2]), nextLeaf: Number(s[3]), cap: s[4], thr: s[5], wl: s[6], frozen: s[7], spent: s[8], bal: s[9], pendingN: Number(s[10]), guardN: Number(s[11]), recEta: Number(s[12]) });
      const from = Math.max(0, n.pendingN - 25), ps = [];
      for (let i = n.pendingN - 1; i >= from; i--) { const x = await vault().pending(i); ps.push({ id: i, kind: Number(x[0]), a: x[1], t: x[2], x: x[3], y: x[4], f: x[5], eta: Number(x[6]) * 1000, done: x[7] }); }
      n.pending = ps;
      n.guards = n.guardN ? await vault().guardianList() : [];
      if (n.wl && V.book.length) { n.allowed = {}; for (const b of V.book) n.allowed[b.a.toLowerCase()] = await vault().allowed(b.a); }
    } else {
      n.bal = await p.getBalance(V.vault);
      n.nextLeaf = 0; n.pending = []; n.guards = [];
      Object.assign(n, { cap: E.parseEther(String(V.init.cap || 0)), thr: E.parseEther(String(V.init.thr || 0)), wl: false, frozen: false, spent: 0n });
    }
    C = n;
  } catch (e) { C = Object.assign({}, C, { ok: false, err: decodeErr(e) }); }
  syncing = false;
  if (['home'].includes(S.screen) && !document.querySelector('.modal') && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) render();
}
async function price() {
  try { const r = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=hyperliquid&vs_currencies=usd&include_24hr_change=true'); const j = await r.json(); if (j.hyperliquid) PX = { usd: j.hyperliquid.usd, ch: j.hyperliquid.usd_24h_change }; } catch (e) {}
}
setInterval(() => { if (MEM && !document.hidden) refresh(); }, 8000);
setInterval(() => { if (MEM && !document.hidden) price(); }, 60000);

/* ---------- score ---------- */
function score() {
  const items = [
    ['Vault controlled by hash-based keys only', !!C.deployed, 20],
    ['Phrase encrypted on device (AES-256-GCM)', true, 10],
    ['Gas key holds less than 1 HYPE', C.gasBal != null && C.gasBal < E.parseEther('1'), 10],
    ['Daily cap', C.cap > 0n, 10],
    ['24 h time-lock on large transfers', C.thr > 0n, 15],
    ['Whitelist', !!C.wl, 10],
    ['Guardians (2 of 3 recovery)', (C.guards || []).length >= 2, 15],
    ['Auto-lock ≤ 5 min', V.auto <= 5, 5],
    ['Healthy key reserve (> 64)', keysLeft() > 64, 5]];
  return { s: items.reduce((t, i) => t + (i[1] ? i[2] : 0), 0), items };
}

/* ---------- ui bits ---------- */
let toastT; const toast = m => { let t = app.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; app.appendChild(t); } t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2000); };
const copy = async (v, m) => { try { await navigator.clipboard.writeText(v); toast(m || 'Copied'); } catch (e) { toast('Copy blocked here'); } };
const top = (t, to) => `<div class="top"><button class="back" data-go="${to}" aria-label="Back">${I.back}</button><span class="lab">${t}</span></div>`;
const bar = paper => `<div class="bar">${LG(18, paper ? '#0a0a0a' : '#f2f2f0')}<span class="wm">QUANTUM WALLET</span><span class="st lab ${paper ? '' : 'w'}"><span class="sq" style="${paper ? 'background:#0a0a0a' : ''}"></span>${V && MEM ? (C.frozen ? 'FROZEN' : NET().short + ' ' + NET().id) : 'ELYSIUM'}</span></div>`;
function modal(html) { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="sheet">${html}</div>`; m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); }; app.appendChild(m); return m; }
const txLink = h => NET().exp ? `<a class="lab w" href="${NET().exp}/transaction/${h}" target="_blank" rel="noopener">${short(h)} ↗</a>` : `<button class="lab w" data-copy="${h}">${short(h)} ${I.copy}</button>`;
const netPick = sel => `<div class="pick" style="grid-template-columns:1fr 1fr">${['testnet','mainnet'].map(k => `<button class="${sel === k ? 'on' : ''}" data-net="${k}">${NETS[k].short}</button>`).join('')}</div>
 <p class="note" style="margin:-6px 0 16px">${sel === 'mainnet' ? '<b style="color:var(--white)">Mainnet uses real HYPE.</b> The vault contract is not audited yet: only deposit amounts you can afford to lose.' : 'Testnet uses free test HYPE from the Kinetiq faucet. Recommended to try everything first.'}</p>`;

/* ---------- screens ---------- */
const W = {};
W.welcome = () => `<section class="scr welcome">
 <div><span class="lab">Post-quantum wallet · Elysium</span>
 <h1 class="big wt">Quantum<br>Wallet</h1>
 <p class="lead">Your HYPE lives in an on-chain vault that only obeys hash-based one-time signatures. Computed and verified right here, in your browser.</p></div>
 <div class="feats">
  <div class="feat"><em>01</em><div><b>Real WOTS+ signatures</b><br><span>67 keccak256 chains, one key per transaction</span></div><em>2,468 B</em></div>
  <div class="feat"><em>02</em><div><b>1,024-key Merkle tree</b><br><span>Every signature is proven up to the vault root</span></div><em>h=10</em></div>
  <div class="feat"><em>03</em><div><b>Rules enforced on-chain</b><br><span>Daily cap, 24 h time-lock, whitelist, guardians, freeze</span></div><em>6</em></div>
 </div>
 <div class="stack"><button class="btn p" data-go="create">Create a vault</button><button class="btn" data-go="import">Restore a vault</button></div>
 <div style="display:flex;justify-content:space-between;margin-top:16px"><a href="/" target="_top" class="backsite">← Site</a><span class="lab">Unaudited beta</span></div>
</section>`;
W.create = () => { S.flow.net = S.flow.net || 'testnet'; return `<section class="scr">${top('New vault', 'welcome')}
 <h2 class="big">Network</h2>${netPick(S.flow.net)}
 <h2 class="big" style="font-size:26px;margin-top:6px">Device password</h2><p class="sub">Encrypts your 24 words on this device (PBKDF2 600,000 rounds → AES-256-GCM). It never leaves your browser.</p>
 <div class="field"><label class="lab" for="p1">Password</label><input id="p1" type="password" autocomplete="new-password" placeholder="10 characters minimum"></div>
 <div class="str" id="st"><i></i><i></i><i></i><i></i></div>
 <div class="field"><label class="lab" for="p2">Confirm</label><input id="p2" type="password" autocomplete="new-password"></div>
 <div class="err" id="er"></div><div class="grow"></div>
 <button class="btn p" id="pgo" data-act="createok" disabled>Generate my keys</button></section>`; };
W.import = () => { S.flow.net = S.flow.net || 'testnet'; return `<section class="scr">${top('Restore', 'welcome')}
 <h2 class="big">Restore<br>a vault</h2><p class="sub">Your 24 words regenerate the exact same key tree, gas key and vault address.</p>
 ${netPick(S.flow.net)}
 <div class="field"><label class="lab" for="ph">Secret phrase (24 words)</label><textarea id="ph" placeholder="Paste your 24 words (spaces, commas or one per line)" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div><div class="lab" id="wc" style="margin:-8px 0 14px">0 / 24 words</div>
 <div class="field"><label class="lab" for="ip">New device password</label><input id="ip" type="password" autocomplete="new-password" placeholder="10 characters minimum"></div>
 <div class="err" id="er"></div><div class="grow"></div>
 <button class="btn p" data-act="importok">Restore</button></section>`; };
W.gen = () => `<section class="scr"><span class="lab">${S.flow.rot ? 'Rotation · tree #' + (S.flow.tree + 1) : 'Local key generation'}</span><h2 class="big" style="margin-top:10px">Computing<br>keys</h2>
 <p class="sub">1,024 WOTS+ keys × 67 chains × 15 keccak256 hashes. Everything is computed here, nothing is sent.</p>
 <div class="meter"><span class="big" id="gc">0</span><span class="lab" id="gh">0 hashes</span></div>
 <div class="pbar"><i id="gb"></i></div>
 <div class="kgrid" id="kg" style="margin-top:14px">${'<i></i>'.repeat(1024)}</div>
 <div class="log" id="lg"></div></section>`;
W.phrase = () => `<section class="scr"><span class="lab">288 bits of entropy</span><h2 class="big" style="margin-top:10px">Your recovery<br>phrase</h2><p class="sub">The only way to recover this vault. Write it on paper, offline. Never share it.</p>
 <div class="words ${S.reveal ? '' : 'blur'}">${S.flow.words.map((x, i) => `<div><span>${i + 1}</span>${x}</div>`).join('')}${S.reveal ? '' : '<span class="reveal"><button data-act="rev">Reveal</button></span>'}</div>
 <button class="btn" data-copy="${S.flow.words.join(' ')}" style="margin-bottom:10px">${I.copy} Copy the 24 words</button>
 <label class="check"><input type="checkbox" id="ck"> I wrote down my 24 words somewhere safe. Nobody can recover them for me.</label>
 <div class="grow"></div><button class="btn p" id="phgo" data-go="rules" disabled>Continue</button></section>`;
W.rules = () => `<section class="scr"><span class="lab">Written into the vault at deployment</span><h2 class="big" style="margin-top:10px">Vault<br>rules</h2>
 <p class="sub">Tightening a rule later is instant. Loosening it always waits 24 h, even for you.</p>
 <div class="field"><label class="lab" for="rc">Daily cap (HYPE per day, 0 = off)</label><input id="rc" inputmode="decimal" value="100"></div>
 <div class="field"><label class="lab" for="rt">24 h time-lock above (HYPE, 0 = off)</label><input id="rt" inputmode="decimal" value="20"></div>
 <div class="err" id="er"></div><div class="grow"></div><button class="btn p" data-act="finish">Create vault</button></section>`;
W.lock = () => `<section class="scr" style="justify-content:center"><span class="lab">${esc(V.name)} · ${short(V.vault)} · ${NETS[V.net].short}</span><h2 class="big" style="font-size:44px;margin:12px 0 22px">Locked</h2>
 <div class="field"><input id="lp" type="password" placeholder="Password" autocomplete="current-password"></div><div class="err" id="er"></div>
 <button class="btn p" data-act="unlock" id="ub">Unlock</button>
 <button class="backsite" data-go="import" style="margin-top:18px;align-self:center">Restore with phrase</button></section>`;

function activation() {
  const need = (C.gasPrice || 0n) * 2600000n * 13n / 10n, has = C.gasBal || 0n, ready = has >= need && need > 0n;
  return `<div class="card" style="border-color:var(--line2)"><span class="lab w">Activate your vault</span>
  <p class="sub" style="margin:8px 0 12px;font-size:14px">You can already receive HYPE at your vault address. To send, deploy the vault once: fund your gas key with a little HYPE for fees.</p>
  <div class="ck" style="border:1px solid var(--line);margin-bottom:8px"><i class="${has > 0n ? '' : 'd'}"></i><span>Gas key · ${hype(has, 5)} HYPE${need ? ' / needs ≈ ' + hype(need, 5) : ''}</span><button class="pill" data-copy="${MEM.gas.address}">${short(MEM.gas.address)}</button></div>
  ${NET().faucet ? `<a class="btn" href="${NET().faucet}" target="_blank" rel="noopener" style="margin-bottom:8px">Get test HYPE (faucet) ↗</a>` : ''}
  <button class="btn p" data-act="deploy" ${ready ? '' : 'disabled'}>${ready ? 'Deploy my vault' : 'Waiting for gas…'}</button></div>`;
}
function pendingList() {
  const ps = (C.pending || []).filter(p => !p.done); if (!ps.length) return '';
  return `<div class="sec" style="margin-top:12px"><span class="lab w">Waiting (24 h delay)</span><span class="lab">${ps.length}</span></div>` + ps.map(p => {
    const ready = chainNow() >= p.eta;
    const what = p.kind === OP.TRANSFER ? `${hype(p.x)} HYPE → ${short(p.a)}` : p.kind === OP.SET_POLICY ? `Cap ${hype(p.x, 2)} · lock ${hype(p.y, 2)} · whitelist ${p.f ? 'on' : 'off'}` : p.kind === OP.ALLOW ? 'Whitelist ' + short(p.a) : p.kind === OP.FREEZE ? 'Unfreeze' : p.kind === OP.ADD_GUARDIAN ? 'Guardian ' + short(p.a) : OPN[p.kind];
    return `<div class="row" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${OPN[p.kind]}</b><span class="s">${esc(what)}</span></span><span class="v"><span class="pill ${ready ? 'w' : ''}">${left(p.eta - chainNow())}</span></span>
    <span style="grid-column:1/-1;display:flex;gap:6px"><button class="pill" data-act="cancelp" data-id="${p.id}">Cancel (signed)</button>${ready ? `<button class="pill w" data-act="release" data-id="${p.id}">Execute now</button>` : ''}</span></div>`;
  }).join('');
}
W.home = () => {
  const sc = score().s, bal = C.bal, usdv = PX && bal != null ? Number(E.formatEther(bal)) * PX.usd : null;
  return `<section class="scr">
 <div style="display:flex;justify-content:space-between"><span class="lab">${esc(V.name)}</span><button class="lab" data-copy="${V.vault}" style="color:var(--white)">${short(V.vault)} ${I.copy}</button></div>
 ${C.err ? `<p class="note" style="border-color:var(--red);color:var(--red);margin:10px 0 0">${esc(C.err)}</p>` : ''}
 <div class="big bal">${bal == null ? '…' : hype(bal)}<span style="font-size:.42em;margin-left:.25em">HYPE</span></div>
 <div class="chg">${usdv != null ? usd(usdv) + ' · ' + (PX.ch >= 0 ? '▲ ' : '▼ ') + Math.abs(PX.ch).toFixed(2) + ' % 24H' : C.ok ? 'Live on ' + NET().name : 'Connecting…'}</div>
 <div class="acts" style="margin-top:20px"><button class="act" data-go="send" ${C.deployed ? '' : 'disabled style="opacity:.35"'}>${I.send}Send</button><button class="act" data-go="recv">${I.recv}Receive</button><button class="act" data-go="fuel" ${C.deployed ? '' : 'disabled style="opacity:.35"'}>${I.fuel}Gas</button><button class="act" data-tab="activity">${I.act}Activity</button></div>
 ${C.ok && !C.deployed ? activation() : ''}
 ${C.frozen ? '<div class="note" style="border-color:var(--red);color:var(--red);margin:0 0 16px">VAULT FROZEN · no outflow until an unfreeze is signed and its 24 h delay ends.</div>' : ''}
 ${C.recEta ? `<div class="note" style="border-color:var(--red);color:var(--white);margin:0 0 16px">Guardian recovery in progress (${left(C.recEta * 1000 - chainNow())}). If this is not you, cancel it now.<button class="btn dg" data-act="cancelrec" style="margin-top:10px">Cancel recovery (signed)</button></div>` : ''}
 <button class="shieldbar" data-tab="shield"><span class="score">${sc}</span><span><span class="lab w">Quantum shield</span><span class="lab" style="display:block;margin-top:3px">${keysLeft().toLocaleString('en-US')} keys · tree #${V.tree + 1}</span><span class="minibar"><i style="width:${sc}%"></i></span></span><span class="lab w">/100 →</span></button>
 <div class="row"><span class="tok">GAS</span><span><b>Gas key</b><span class="s">${short(MEM.gas.address)} · pays fees only, no rights on the vault</span></span><span class="v"><b>${hype(C.gasBal, 5)}</b><span class="s">HYPE</span></span></div>
 ${pendingList()}
</section>`; };
W.activity = () => `<section class="scr"><span class="lab">History</span><h2 class="big" style="margin:10px 0 6px">Activity</h2><p class="sub">Every outflow from the vault burns one one-time key.${NET().exp ? ` <a class="backsite" style="color:var(--mute)" href="${NET().exp}/address/${V.vault}" target="_blank" rel="noopener">Vault on explorer ↗</a>` : ''}</p>
 ${V.hist.length ? V.hist.map(h => `<div class="row" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(h.label)}</b><span class="s">${h.leaf != null ? 'key #' + h.leaf + ' · ' : ''}${new Date(h.ts).toLocaleString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span></span><span class="v"><span class="s">${h.hash ? txLink(h.hash) : ''}</span><span class="s ${h.st === 'failed' ? 'dn' : ''}">${h.st}</span></span></div>`).join('') : '<div class="empty">No activity yet</div>'}</section>`;
W.shield = () => {
  const { s, items } = score(), u = nextLeaf(), dep = C.deployed;
  return `<section class="scr"><span class="lab">Quantum shield</span>
 <div style="display:flex;align-items:baseline;gap:10px;margin:10px 0 4px"><span class="big" style="font-size:72px">${s}</span><span class="lab">/ 100</span></div>
 <div class="minibar" style="margin-bottom:16px"><i style="width:${s}%"></i></div>
 <div class="checks">${items.map(i => `<div class="ck"><i class="${i[1] ? '' : 'd'}"></i><span>${i[0]}</span><span class="lab">${i[1] ? '+' + i[2] : '0'}</span></div>`).join('')}</div>
 <div class="sec" style="margin-top:12px"><span class="lab w">Tree #${V.tree + 1}</span><span class="lab">${keysLeft()} / 1,024 keys</span></div>
 <div class="kgrid">${Array.from({ length: 1024 }, (_, i) => `<i class="${i < u ? 'u' : i === u ? 'n' : 'on'}"></i>`).join('')}</div>
 <div class="card" style="padding:4px 16px">
  <div class="kv"><span>Scheme</span><span>WOTS+ w=16 · Merkle h=10</span></div>
  <div class="kv"><span>Hash</span><span>keccak256 · ~128-bit PQ</span></div>
  <div class="kv"><span>Signature</span><span>${Q.sigBytes.toLocaleString('en-US')} bytes</span></div>
  <div class="kv"><span>Root</span><span>0x${V.root.slice(0, 10)}…${V.root.slice(-6)}</span></div>
  <div class="kv"><span>On-chain root</span><span>${dep ? (C.root && C.root.toLowerCase() === '0x' + V.root ? 'match ✓' : 'MISMATCH') : 'not deployed'}</span></div>
  <div class="kv"><span>Vault</span><span>${short(V.vault)}</span></div></div>
 <div class="stack" style="margin-bottom:22px"><button class="btn" data-act="audit">Verify tree integrity</button>${dep ? '<button class="btn" data-act="rotate">Rotate to a new tree</button>' : ''}</div>
 <div class="sec"><span class="lab w">Vault rules</span><span class="lab">${dep ? 'On-chain · loosen = 24 h' : 'Applied at deployment'}</span></div>
 <div class="field" style="margin-top:12px"><label class="lab" for="pc">Daily cap (HYPE, 0 = off) · used today ${hype(C.spent || 0n, 2)}</label><input id="pc" inputmode="decimal" value="${E.formatEther(C.cap || 0n)}"></div>
 <div class="field"><label class="lab" for="pt">24 h time-lock above (HYPE, 0 = off)</label><input id="pt" inputmode="decimal" value="${E.formatEther(C.thr || 0n)}"></div>
 <div class="tg" style="border-top:1px solid var(--line)"><span><b>Whitelist</b><span>${C.wl ? 'Only approved addresses can receive' : 'Any address can receive'}${dep ? '' : ' · available after deployment'}</span></span><button class="sw ${C.wl ? 'on' : ''}" id="pw" ${dep ? '' : 'disabled'} aria-label="Whitelist"></button></div>
 <button class="btn p" data-act="policy" style="margin:12px 0 8px">${dep ? 'Sign new rules' : 'Save rules'}</button>
 ${dep ? `
 <div class="tg"><span><b>Guardians</b><span>${(C.guards || []).length} / 3 · 2 of them can restore access after 3 days, never move funds${(C.guards || []).map(g => '<br>' + short(g)).join('')}</span></span><button class="pill w" data-act="guard" ${(C.guards || []).length >= 3 ? 'disabled' : ''}>Add</button></div>
 <div class="tg"><span><b>Emergency freeze</b><span>${C.frozen ? 'Frozen. Unfreezing waits 24 h.' : 'One signature blocks every outflow, instantly.'}</span></span><button class="pill ${C.frozen ? 'w' : 'r'}" data-act="freeze">${C.frozen ? 'Unfreeze' : 'Freeze'}</button></div>` : ''}
 <div class="tg"><span><b>Auto-lock</b><span>After ${V.auto} min of inactivity</span></span><button class="pill" data-act="auto">${V.auto} min</button></div>
 <p class="note">These rules live in the vault contract. Even someone holding your keys cannot loosen them without waiting 24 h, and you can cancel during that time.</p>
</section>`; };
W.settings = () => `<section class="scr"><span class="lab">Settings</span><h2 class="big" style="margin:10px 0 18px">Settings</h2>
 <div class="field"><label class="lab" for="wn">Vault name</label><input id="wn" value="${esc(V.name)}" maxlength="24"></div>
 <div class="sec"><span class="lab w">Address book</span><button class="pill w" data-act="book">Add</button></div>
 ${V.book.length ? V.book.map((b, i) => { const al = C.allowed && C.allowed[b.a.toLowerCase()]; return `<div class="row" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(b.n)}</b><span class="s">${esc(b.a)}${C.wl ? (al ? ' · whitelisted' : ' · not whitelisted') : ''}</span></span><span style="display:flex;gap:6px">${C.deployed ? `<button class="pill ${al ? '' : 'w'}" data-act="allow" data-i="${i}" data-on="${al ? 0 : 1}">${al ? 'Unlist' : 'Whitelist'}</button>` : ''}<button class="pill r" data-act="unbook" data-i="${i}">✕</button></span></div>`; }).join('') : '<p class="sub" style="margin:12px 0">No saved addresses.</p>'}
 <div class="card" style="padding:4px 16px;margin-top:14px"><div class="kv"><span>Network</span><span>${NET().name} · ${NET().id}</span></div><div class="kv"><span>RPC</span><span>${esc(V.rpc || NET().rpc)}</span></div><div class="kv"><span>Gas key</span><span>${short(MEM.gas.address)}</span></div><div class="kv"><span>Local storage</span><span>AES-256-GCM</span></div></div>
 <div class="stack" style="margin-top:6px"><button class="btn" data-act="rpc">Custom RPC</button><button class="btn" data-act="showph">Show recovery phrase</button><button class="btn" data-act="lock">Lock</button><button class="btn dg" data-act="wipe">Remove from this browser</button></div>
 <p class="lab" style="text-align:center;margin-top:18px">Quantum Wallet · beta 0.3 · contract unaudited</p></section>`;
function ruleChecks(amount, to) {
  const list = []; let block = false, delay = false;
  if (C.frozen) { list.push(['Vault frozen', 'x', 'Blocked']); block = true; }
  if (C.wl) { const al = C.allowed && C.allowed[to.toLowerCase()]; list.push(['Whitelist', al ? 'ok' : 'x', al ? 'OK' : 'Not listed']); if (!al) block = true; }
  if (C.cap > 0n) { const rem = C.cap - (C.spent || 0n); const ok = amount <= rem; list.push(['Daily cap', ok ? 'ok' : 'x', ok ? hype(rem, 2) + ' left' : 'Exceeded']); if (!ok) block = true; }
  if (C.thr > 0n && amount > C.thr) { list.push(['24 h time-lock', 'd', 'Delayed']); delay = true; } else if (C.thr > 0n) list.push(['24 h time-lock', 'ok', 'Instant']);
  if (amount > (C.bal || 0n)) { list.push(['Vault balance', 'x', 'Too low']); block = true; }
  list.push(['One-time key', keysLeft() > 1 ? 'ok' : 'x', '#' + nextLeaf()]); if (keysLeft() <= 1) block = true;
  return { list, block, delay };
}
W.send = () => {
  const f = S.flow;
  if (f.step === 'review') { const c = ruleChecks(f.amt, f.to); return `<section class="scr">${top('Review', 'send')}
  <div style="text-align:center;margin:6px 0 14px"><div class="big" style="font-size:40px">${hype(f.amt)} HYPE</div><div class="lab" style="margin-top:6px">${PX ? usd(Number(E.formatEther(f.amt)) * PX.usd) + ' · ' : ''}→ ${short(f.to)}</div></div>
  <div class="checks">${c.list.map(x => `<div class="ck"><i class="${x[1] === 'ok' ? '' : x[1] === 'x' ? 'x' : 'd'}"></i><span>${x[0]}</span><span class="lab">${x[2]}</span></div>`).join('')}</div>
  <div class="card" style="padding:4px 16px"><div class="kv"><span>Signature</span><span>WOTS+ · key #${nextLeaf()}</span></div><div class="kv"><span>Size</span><span>${Q.sigBytes} bytes</span></div><div class="kv"><span>Network fee</span><span>≈ ${hype((C.gasPrice || 0n) * 330000n, 6)} HYPE (gas key)</span></div></div>
  <div class="grow"></div><button class="btn p" data-act="sendgo" ${c.block ? 'disabled' : ''}>${c.block ? 'Blocked by your vault' : c.delay ? 'Sign · executes in 24 h' : 'Sign and send'}</button></section>`; }
  return `<section class="scr">${top('Send HYPE', 'home')}
 <div class="field"><label class="lab" for="to">Recipient on ${NET().name}</label><input id="to" placeholder="0x…" spellcheck="false" autocapitalize="off" value="${esc(f.toStr || '')}"></div>
 ${V.book.length ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:-4px 0 14px">${V.book.map((x, i) => `<button class="pill" data-act="pickbook" data-i="${i}">${esc(x.n)}</button>`).join('')}</div>` : ''}
 <input id="am" class="amt" inputmode="decimal" placeholder="0" value="${esc(f.amStr || '')}" aria-label="Amount">
 <div class="maxr"><span class="lab">Vault ${hype(C.bal)} HYPE</span><button data-act="max">MAX</button></div>
 <div class="err" id="er"></div><div class="grow"></div><button class="btn p" data-act="sendnext">Review</button></section>`; };
W.fuel = () => `<section class="scr">${top('Fuel gas key', 'home')}
 <h2 class="big">Gas key</h2><p class="sub">Moves HYPE from your vault to your gas key, which pays network fees. Keep it small: it is a normal key with no rights on the vault.</p>
 <div class="card" style="padding:4px 16px"><div class="kv"><span>Gas key</span><span>${short(MEM.gas.address)}</span></div><div class="kv"><span>Balance</span><span>${hype(C.gasBal, 6)} HYPE</span></div><div class="kv"><span>≈ transfers covered</span><span>${C.gasPrice ? Number((C.gasBal || 0n) / ((C.gasPrice || 1n) * 330000n)).toLocaleString('en-US') : '—'}</span></div></div>
 <input id="fa" class="amt" inputmode="decimal" value="0.05" aria-label="Amount">
 <div class="err" id="er"></div><div class="grow"></div><button class="btn p" data-act="fuelgo">Sign and fuel</button></section>`;
W.recv = () => `<section class="scr">${top('Receive', 'home')}<div class="qr" id="qr"></div>
 <div class="addr">${V.vault}</div><button class="btn" data-copy="${V.vault}">${I.copy} Copy vault address</button>
 <p class="note">Send only <b style="color:var(--white)">HYPE on ${NET().name}</b> (chain ${NET().id}). This is your vault: receiving uses no key${C.deployed ? '' : ', and works even before the vault is deployed'}.</p>
 ${NET().faucet ? `<a class="btn" style="margin-top:10px" href="${NET().faucet}" target="_blank" rel="noopener">Testnet faucet ↗</a>` : ''}</section>`;
W.sign = () => `<section class="scr"><span class="lab" id="sgl">${esc(S.flow.label)}</span><h2 class="big" style="margin-top:10px" id="sgt">Signing</h2>
 <div class="chains" id="ch">${'<i></i>'.repeat(67)}</div>
 <div style="display:flex;justify-content:space-between;margin-bottom:12px"><span class="lab">64 digits + 3 checksum</span><span class="lab" id="sgm">w = 16</span></div>
 <div class="steps" id="ss">${['Read vault state','WOTS+ one-time signature','Local verification to root','On-chain digest match','Simulation','Broadcast','Confirmed'].map((t, i) => `<div class="stp" data-i="${i}"><span class="idle"></span><span>${t}</span><em></em></div>`).join('')}</div>
 <div class="err" id="er" style="margin-top:12px"></div><div class="grow"></div><button class="btn" id="sgb" data-go="home" style="display:none">Back to wallet</button></section>`;
W.ok = () => { const f = S.flow; return `<section class="scr done"><span class="lab">Confirmed on ${NET().name}</span><h2 class="big" style="font-size:40px;margin:10px 0 12px">${esc(f.title)}</h2><p class="sub">${esc(f.msg)}</p>
 <div class="card" style="padding:4px 16px"><div class="kv"><span>Key burned</span><span>#${f.leaf} · tree ${V.tree + 1}</span></div><div class="kv"><span>Root check</span><span>local ✓ · on-chain ✓</span></div><div class="kv"><span>Gas used</span><span>${f.gas ? Number(f.gas).toLocaleString('en-US') : '—'}</span></div><div class="kv"><span>Transaction</span><span>${txLink(f.hash)}</span></div></div>
 <button class="btn p" style="margin-top:12px" data-go="home">Done</button></section>`; };

const TABS = ['home', 'activity', 'shield', 'settings'];
const nav = () => `<nav class="nav">${[['home', 'Wallet'], ['activity', 'Activity'], ['shield', 'Shield'], ['settings', 'Settings']].map(([k, l]) => `<button class="${S.tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</nav>`;
function render() {
  const sc = S.screen, paper = sc === 'welcome'; app.classList.toggle('paper', paper);
  const y = (app.querySelector('.scr') || {}).scrollTop || 0;
  app.innerHTML = bar(paper) + (sc === 'home' ? W[S.tab]() + nav() : W[sc]());
  if (S._keepScroll) { const s = app.querySelector('.scr'); if (s) { s.scrollTop = y; s.style.animation = 'none'; } }
  S._keepScroll = false; after();
}
function go(s) { if (TABS.includes(s)) { S.screen = 'home'; S.tab = s; } else S.screen = s; render(); }

/* ---------- after render ---------- */
function after() {
  const sc = S.screen;
  if (sc === 'create') { const p1 = app.querySelector('#p1'), p2 = app.querySelector('#p2'), b = app.querySelector('#pgo'), er = app.querySelector('#er'), bars = app.querySelectorAll('#st i');
    const up = () => { const v = p1.value; let s = 0; if (v.length >= 10) s++; if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++; if (/\d/.test(v)) s++; if (/[^\w]/.test(v) || v.length >= 16) s++; bars.forEach((x, i) => x.classList.toggle('on', i < s)); b.disabled = !(v.length >= 10 && v === p2.value); er.textContent = p2.value && v !== p2.value ? 'Passwords do not match' : ''; };
    p1.oninput = up; p2.oninput = up; }
  if (sc === 'gen') runGen();
  if (sc === 'phrase') { const ck = app.querySelector('#ck'); ck.onchange = () => app.querySelector('#phgo').disabled = !ck.checked; }
  if (sc === 'import') { const ph = app.querySelector('#ph'), wc = app.querySelector('#wc'); ph.oninput = () => { const w = parsePhrase(ph.value), ok = w.filter(x => Q.WSET.has(x)).length; wc.textContent = `${w.length} / 24 words${w.length === 24 && ok === 24 ? ' · valid' : ''}`; wc.style.color = w.length === 24 && ok === 24 ? 'var(--white)' : ''; }; }
  if (sc === 'lock') { const lp = app.querySelector('#lp'); lp.focus(); lp.onkeydown = e => { if (e.key === 'Enter') act('unlock'); }; }
  if (sc === 'home' && S.tab === 'settings') { const wn = app.querySelector('#wn'); wn.onchange = () => { V.name = wn.value.trim() || 'Main vault'; save(); toast('Saved'); }; }
  if (sc === 'home' && S.tab === 'shield') { const pw = app.querySelector('#pw'); if (pw) pw.onclick = () => pw.classList.toggle('on'); }
  if (sc === 'recv') { const box = app.querySelector('#qr'); try { const q = qrcode(0, 'M'); q.addData(V.vault); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { box.textContent = 'QR unavailable'; } }
  if (sc === 'send' && S.flow.step !== 'review') { const to = app.querySelector('#to'), am = app.querySelector('#am'); to.oninput = () => S.flow.toStr = to.value.trim(); am.oninput = () => { am.value = am.value.replace(',', '.').replace(/[^\d.]/g, ''); S.flow.amStr = am.value; }; }
  if (sc === 'sign') runOp();
}
const logStep = (i, state, note) => { const r = app.querySelectorAll('#ss .stp')[i]; if (!r) return; r.classList.add(state === 'ok' ? 'ok' : 'on'); r.firstChild.outerHTML = state === 'ok' ? '<span class="tick"></span>' : state === 'err' ? '<span class="tick" style="background:var(--red)"></span>' : '<span class="spin"></span>'; if (note != null) r.querySelector('em').textContent = note; };

/* ---------- key generation ---------- */
async function runGen() {
  const f = S.flow, cells = [...app.querySelectorAll('#kg i')], gc = app.querySelector('#gc'), gh = app.querySelector('#gh'), gb = app.querySelector('#gb'), lg = app.querySelector('#lg');
  const sd = Q.seeds(f.words, f.tree), t0 = performance.now();
  const line = (t, hi) => { const d = document.createElement('div'); d.textContent = t; if (hi) d.className = 'hi'; lg.appendChild(d); while (lg.children.length > 9) lg.firstChild.remove(); };
  const leaves = await Q.genLeaves(sd.sk, sd.pub, f.tree, (n, last) => { if (S.screen !== 'gen') return; for (let i = n - 8; i < n; i++) cells[i].className = 'on'; gc.textContent = n.toLocaleString('en-US') + ' / 1,024'; gh.textContent = (n * 1073).toLocaleString('en-US') + ' hashes'; gb.style.width = (n / 1024 * 100) + '%'; if (n % 64 === 0) line(`leaf ${String(n - 1).padStart(4, '0')}  0x${Q.hex(last).slice(0, 40)}…`); });
  if (S.screen !== 'gen') return;
  const levels = Q.buildTree(sd.pub, leaves), root = levels[10][0];
  line(`root  0x${Q.hex(root)}`, true); line(`${((performance.now() - t0) / 1000).toFixed(1)} s · ${(1024 * 1073).toLocaleString('en-US')} hashes`, true);
  f.gen = { leaves: leaves.map(Q.hex), root: Q.hex(root), pub: Q.hex(sd.pub) }; f.mem = { words: f.words, sk: sd.sk, pub: sd.pub, levels };
  await sleep(800); if (S.screen !== 'gen') return;
  if (f.rot) { S.flow = { label: 'Rotate to tree #' + (V.tree + 2), op: mkOp(OP.ROTATE, { y: BigInt('0x' + f.gen.root) }), after: 'rotate', next: f }; go('sign'); return; }
  if (f.mode === 'import') { await finishSetup(null); return; }
  S.reveal = false; go('phrase');
}
async function finishSetup(rules) {
  const f = S.flow, gas = derive(f.words), predicted = E.getCreateAddress({ from: gas.address, nonce: 0 });
  const enc = await Q.encrypt(f.pwd, f.words.join(' '));
  V = { v: 3, net: f.net, rpc: null, name: 'Main vault', vault: predicted, root: f.gen.root, pub: f.gen.pub, leaves: f.gen.leaves, tree: 0, nextSign: 0, enc, init: rules || { cap: 100, thr: 20 }, book: [], hist: [], auto: 5 };
  MEM = Object.assign(f.mem, { gas }); S.flow = {}; save(); armIdle(); C = { ok: false };
  S.tab = 'home'; go('home'); toast(f.mode === 'import' ? 'Vault restored' : 'Vault created');
  await refresh(); price();
  if (f.mode === 'import' && C.deployed) await resyncTree();
}
/* after a restore, find which tree the vault is on */
async function resyncTree() {
  if (!C.deployed || C.tree === V.tree) return;
  toast('Rebuilding key tree #' + (C.tree + 1) + '…');
  const sd = Q.seeds(MEM.words, C.tree), leaves = await Q.genLeaves(sd.sk, sd.pub, C.tree), levels = Q.buildTree(sd.pub, leaves);
  if (Q.hex(levels[10][0]).toLowerCase() !== C.root.slice(2).toLowerCase()) { toast('Tree mismatch: this phrase does not control this vault'); return; }
  V.tree = C.tree; V.root = Q.hex(levels[10][0]); V.leaves = leaves.map(Q.hex); V.nextSign = C.nextLeaf; MEM.sk = sd.sk; MEM.levels = levels; save(); render();
}

/* ---------- signed operations ---------- */
const mkOp = (kind, o = {}) => ({ kind, a: o.a || E.ZeroAddress, t: o.t || E.ZeroAddress, x: o.x || 0n, y: o.y || 0n, f: !!o.f });
async function runOp() {
  const f = S.flow, er = app.querySelector('#er'), bars = [...app.querySelectorAll('#ch i')], ch = app.querySelector('#ch');
  const fail = (i, e) => { logStep(i, 'err'); er.textContent = typeof e === 'string' ? e : decodeErr(e); app.querySelector('#sgb').style.display = ''; app.querySelector('#sgt').textContent = 'Not sent'; refresh(); };
  let leaf, sig, msg;
  try {
    logStep(0, 'on'); const p = prov(), net = NET(), v = vault();
    const st = await v.state(); const chainTree = Number(st[2]), chainNext = Number(st[3]);
    if (chainTree !== V.tree) return fail(0, 'Key tree out of sync with the vault. Open Shield → Verify tree integrity.');
    if ('0x' + V.root !== st[0].toLowerCase()) return fail(0, 'On-chain root differs from your local tree.');
    leaf = Math.max(chainNext, V.nextSign || 0); if (leaf >= Q.LEAVES) return fail(0, 'No keys left in this tree. Rotate first.');
    logStep(0, 'ok', 'key #' + leaf);
    logStep(1, 'on'); const o = f.op;
    msg = E.getBytes(E.AbiCoder.defaultAbiCoder().encode(TYPES, [net.id, V.vault, V.tree, leaf, o.kind, o.a, o.t, o.x, o.y, o.f]));
    sig = Q.sign(msg, MEM.sk, MEM.pub, V.tree, leaf, MEM.levels);
    V.nextSign = leaf + 1; save();                 // burned before anything leaves the device
    ch.classList.add('go'); bars.forEach((b, i) => setTimeout(() => { b.style.height = (4 + sig.d[i] / 15 * 96) + '%'; }, RM ? 0 : i * 12));
    await sleep(RM ? 30 : 900); logStep(1, 'ok', Q.sigBytes + ' B');
    logStep(2, 'on'); const vr = Q.verify(msg, sig, MEM.pub, Q.unhex(V.root)); if (!vr.ok) return fail(2, 'Local verification failed. Nothing was sent.');
    bars.forEach((b, i) => setTimeout(() => { b.style.height = '100%'; }, RM ? 0 : i * 8)); ch.classList.add('ok'); app.querySelector('#sgm').textContent = 'VALID';
    await sleep(RM ? 30 : 600); logStep(2, 'ok', '0x' + Q.hex(vr.root).slice(0, 8));
    logStep(3, 'on'); const cd = await v.digest(o, leaf); if (cd.toLowerCase() !== '0x' + Q.hex(Q.H(Q.utf8('qw-msg'), msg))) return fail(3, 'Digest mismatch with the vault. Nothing was sent.'); logStep(3, 'ok', 'match');
    const args = [o, leaf, sig.sig.map(x => E.hexlify(x)), sig.auth.map(x => E.hexlify(x))];
    const vg = vault(gasW());
    logStep(4, 'on'); try { await vg.execute.staticCall(...args); } catch (e) { return fail(4, e); }
    const est = await vg.execute.estimateGas(...args); const fee = (C.gasPrice || (await p.getFeeData()).gasPrice || 0n) * est * 13n / 10n;
    const gb = await p.getBalance(MEM.gas.address); if (gb < fee) return fail(4, `Gas key needs ≈ ${hype(fee, 6)} HYPE for fees, it has ${hype(gb, 6)}. Fuel it first.`);
    logStep(4, 'ok', Number(est).toLocaleString('en-US') + ' gas');
    logStep(5, 'on'); const tx = await vg.execute(...args, { gasLimit: est * 125n / 100n }); logStep(5, 'ok', short(tx.hash));
    const h = { hash: tx.hash, label: f.label, leaf, ts: Date.now(), st: 'pending' }; V.hist.unshift(h); save();
    logStep(6, 'on'); const rc = await tx.wait(1); h.st = rc.status === 1 ? 'confirmed' : 'failed'; save();
    if (rc.status !== 1) return fail(6, 'Transaction reverted.');
    logStep(6, 'ok', 'block ' + rc.blockNumber);
    if (f.after === 'rotate') { const n = f.next; V.tree += 1; V.root = n.gen.root; V.leaves = n.gen.leaves; V.nextSign = 0; MEM.sk = n.mem.sk; MEM.levels = n.mem.levels; save(); }
    await refresh();
    S.flow = Object.assign(f, { leaf, hash: tx.hash, gas: rc.gasUsed, title: f.title || 'Confirmed', msg: f.msgOk || '' });
    await sleep(RM ? 0 : 500); if (S.screen === 'sign') { S.screen = 'ok'; render(); }
  } catch (e) { const done = [...app.querySelectorAll('#ss .stp.ok')].length; fail(Math.min(6, done), e); }
}
const signOp = (op, label, extra = {}) => { S.flow = Object.assign({ op, label }, extra); go('sign'); };

/* ---------- plain gas-key transactions ---------- */
async function plainTx(label, fn) {
  const m = modal(`<span class="lab">Gas key transaction</span><h2 class="big" style="font-size:28px;margin:10px 0">${esc(label)}</h2><p class="sub" id="ptx">Sending…</p><button class="btn" data-close>Close</button>`);
  try { const tx = await fn(); m.querySelector('#ptx').textContent = 'Broadcast ' + short(tx.hash) + ' · waiting…'; V.hist.unshift({ hash: tx.hash, label, ts: Date.now(), st: 'pending' }); save();
    const rc = await tx.wait(1); V.hist[0].st = rc.status === 1 ? 'confirmed' : 'failed'; save(); m.querySelector('#ptx').textContent = rc.status === 1 ? 'Confirmed in block ' + rc.blockNumber : 'Reverted'; await refresh(); return rc; }
  catch (e) { m.querySelector('#ptx').textContent = decodeErr(e); m.querySelector('#ptx').style.color = 'var(--red)'; }
}


/* ---------- phrase parsing: accepts spaces, commas, line breaks, numbering ---------- */
function parsePhrase(raw) {
  return String(raw || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim().split(' ').filter(x => x && Q.WSET.has(x) || (x && x.length > 0 && !/^\d+$/.test(x))).filter(Boolean);
}
function phraseProblem(raw, w) {
  const t = String(raw || '').trim();
  if (!t) return 'Paste your 24 words.';
  if (/^(0x)?[0-9a-f]{64}$/i.test(t)) return 'This looks like a <b>private key from a regular wallet</b> (MetaMask, Rabby…). Quantum Wallet cannot import those: they are exactly what quantum computers can break. Create a new vault, then send your HYPE to it.';
  const known = w.filter(x => Q.WSET.has(x));
  if (w.length && known.length === 0) return (w.length === 12 || w.length === 24 ? `These ${w.length} words look like a <b>regular wallet phrase</b> (BIP-39). ` : '') + 'Quantum Wallet uses its own 24-word phrase (4-letter words like <i>kavo</i>, <i>mire</i>). Create a new vault, then send your funds to it.';
  if (w.length !== 24) return `24 words expected, ${w.length} found. Separate the words with spaces, commas or line breaks.`;
  const bad = w.find(x => !Q.WSET.has(x)); if (bad) return `Unknown word: <b>${esc(bad)}</b>. Check the spelling.`;
  return null;
}

/* ---------- idle lock ---------- */
let idleT; function armIdle() { clearTimeout(idleT); if (!V || !MEM) return; idleT = setTimeout(() => { MEM = null; S.screen = 'lock'; render(); }, V.auto * 6e4); }
['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => armIdle(), { passive: true }));

/* ---------- actions ---------- */
async function act(a, el) {
  const er = app.querySelector('#er');
  if (a === 'createok') { S.flow = { mode: 'create', net: S.flow.net, pwd: app.querySelector('#p1').value, words: Q.newPhrase(), tree: 0 }; go('gen'); }
  if (a === 'importok') { const raw = app.querySelector('#ph').value.trim(), p = app.querySelector('#ip').value;
    const w = parsePhrase(raw), why = phraseProblem(raw, w); if (why) { er.innerHTML = why; return; }
    if (p.length < 10) { er.textContent = 'Password: 10 characters minimum'; return; }
    S.flow = { mode: 'import', net: S.flow.net, pwd: p, words: w, tree: 0 }; go('gen'); }
  if (a === 'rev') { const ck = app.querySelector('#ck').checked; S.reveal = true; render(); app.querySelector('#ck').checked = ck; app.querySelector('#phgo').disabled = !ck; }
  if (a === 'finish') { const c = Number(app.querySelector('#rc').value.replace(',', '.')), t = Number(app.querySelector('#rt').value.replace(',', '.'));
    if (!(c >= 0) || !(t >= 0)) { er.textContent = 'Enter numbers (0 to turn a rule off)'; return; } await finishSetup({ cap: c, thr: t }); }
  if (a === 'unlock') { const lp = app.querySelector('#lp'), ub = app.querySelector('#ub'); ub.disabled = true; ub.textContent = 'Decrypting…';
    try { const ph = await Q.decrypt(lp.value, V.enc); const words = ph.split(' '); const sd = Q.seeds(words, V.tree);
      if (Q.hex(sd.pub) !== V.pub) throw 0; const levels = Q.buildTree(sd.pub, V.leaves.map(Q.unhex));
      if (Q.hex(levels[10][0]) !== V.root) { er.textContent = 'Local key tree corrupted (root mismatch).'; ub.disabled = false; ub.textContent = 'Unlock'; return; }
      MEM = { words, sk: sd.sk, pub: sd.pub, levels, gas: derive(words) }; armIdle(); S.tab = 'home'; go('home'); refresh().then(resyncTree); price(); }
    catch (e) { er.textContent = 'Wrong password'; ub.disabled = false; ub.textContent = 'Unlock'; lp.value = ''; lp.focus(); } }
  if (a === 'lock') { MEM = null; S.screen = 'lock'; render(); }
  if (a === 'wipe') { const m = modal(`<span class="lab">Cannot be undone here</span><h2 class="big" style="font-size:28px;margin:10px 0">Remove this vault?</h2><p class="sub">Your funds stay on-chain. Without your 24 words you will not be able to access them again.</p><div class="stack"><button class="btn dg" id="wy">Remove</button><button class="btn" data-close>Cancel</button></div>`);
    m.querySelector('#wy').onclick = () => { V = null; MEM = null; save(); m.remove(); go('welcome'); }; }
  if (a === 'showph') { const m = modal(`<span class="lab">Confirm</span><h2 class="big" style="font-size:28px;margin:10px 0">Password</h2><p class="sub">Never show your phrase to anyone, not even support.</p><div class="field"><input id="mp" type="password" placeholder="Password"></div><div class="err" id="mer"></div><div class="stack"><button class="btn p" id="my">Show</button><button class="btn" data-close>Cancel</button></div>`);
    const mp = m.querySelector('#mp'); mp.focus(); m.querySelector('#my').onclick = async () => { try { const ph = await Q.decrypt(mp.value, V.enc); m.querySelector('.sheet').innerHTML = `<span class="lab">Never share it</span><div class="words" style="margin-top:12px">${ph.split(' ').map((x, i) => `<div><span>${i + 1}</span>${esc(x)}</div>`).join('')}</div><button class="btn p" data-close>Close</button>`; } catch (e) { m.querySelector('#mer').textContent = 'Wrong password'; } }; }
  if (a === 'rpc') { const m = modal(`<span class="lab">Advanced</span><h2 class="big" style="font-size:28px;margin:10px 0">Custom RPC</h2><p class="sub">Use your own Elysium endpoint (Alchemy, QuickNode, Chainstack…). Leave empty for the public one.</p><div class="field"><input id="ru" placeholder="${NET().rpc}" value="${esc(V.rpc || '')}"></div><div class="err" id="rer"></div><div class="stack"><button class="btn p" id="ry">Save</button><button class="btn" data-close>Cancel</button></div>`);
    m.querySelector('#ry').onclick = async () => { const u = m.querySelector('#ru').value.trim(); if (u && !/^https:\/\//.test(u)) { m.querySelector('#rer').textContent = 'Must start with https://'; return; }
      if (u) { try { const n = new E.Network('x', NET().id); const id = (await new E.JsonRpcProvider(u, n, { staticNetwork: n }).send('eth_chainId', [])); if (Number(id) !== NET().id) { m.querySelector('#rer').textContent = 'Wrong chain: ' + Number(id); return; } } catch (e) { m.querySelector('#rer').textContent = 'Unreachable'; return; } }
      V.rpc = u || null; save(); m.remove(); await refresh(); render(); toast('RPC saved'); }; }
  if (a === 'audit') { const t0 = performance.now(); const lv = Q.buildTree(MEM.pub, V.leaves.map(Q.unhex)); const ok = Q.hex(lv[10][0]) === V.root; const chainOk = C.deployed ? (C.root || '').toLowerCase() === '0x' + V.root : null;
    modal(`<span class="lab">Local audit</span><h2 class="big" style="font-size:30px;margin:10px 0">${ok && chainOk !== false ? 'Tree intact' : 'Problem found'}</h2><div class="card" style="padding:4px 16px"><div class="kv"><span>Leaves read</span><span>1,024</span></div><div class="kv"><span>Nodes recomputed</span><span>1,023</span></div><div class="kv"><span>Local root</span><span>0x${Q.hex(lv[10][0]).slice(0, 14)}… ${ok ? '✓' : '✕'}</span></div><div class="kv"><span>Vault root</span><span>${chainOk == null ? 'not deployed' : (chainOk ? 'match ✓' : 'MISMATCH')}</span></div><div class="kv"><span>Time</span><span>${Math.round(performance.now() - t0)} ms</span></div></div><button class="btn p" data-close>Close</button>`); }
  if (a === 'rotate') { const m = modal(`<span class="lab">Tree #${V.tree + 2}</span><h2 class="big" style="font-size:28px;margin:10px 0">New key tree</h2><p class="sub">1,024 new keys are computed, then you sign the new root with key #${nextLeaf()}. Remaining keys of the current tree are abandoned.</p><div class="stack"><button class="btn p" id="ry">Generate and sign</button><button class="btn" data-close>Cancel</button></div>`);
    m.querySelector('#ry').onclick = () => { m.remove(); S.flow = { rot: true, tree: V.tree + 1, words: MEM.words, mode: 'rot' }; go('gen'); }; }
  if (a === 'deploy') { const m = modal(`<span class="lab">One-time setup</span><h2 class="big" style="font-size:28px;margin:10px 0">Deploy vault</h2><p class="sub" id="dtx">Daily cap ${V.init.cap} HYPE · time-lock above ${V.init.thr} HYPE · root 0x${V.root.slice(0, 10)}…</p><div class="stack"><button class="btn p" id="dy">Deploy</button><button class="btn" data-close>Cancel</button></div>`);
    m.querySelector('#dy').onclick = async () => { const d = m.querySelector('#dtx'), b = m.querySelector('#dy'); b.disabled = true; b.textContent = 'Deploying…';
      try { const g = gasW(), nonce = await prov().getTransactionCount(g.address);
        const F = new E.ContractFactory(ART.abi, ART.bytecode, g);
        const c = await F.deploy('0x' + V.root, '0x' + V.pub, E.parseEther(String(V.init.cap)), E.parseEther(String(V.init.thr)));
        d.textContent = 'Broadcast ' + short(c.deploymentTransaction().hash) + ' · waiting…';
        await c.waitForDeployment(); const addr = await c.getAddress();
        if (nonce !== 0 && addr.toLowerCase() !== V.vault.toLowerCase()) d.textContent = 'Deployed at ' + addr + ' (gas key had been used before, so the address changed).';
        V.vault = addr; V.hist.unshift({ hash: c.deploymentTransaction().hash, label: 'Vault deployed', ts: Date.now(), st: 'confirmed' }); save();
        await refresh(); m.remove(); render(); toast('Vault live on ' + NET().name); }
      catch (e) { d.textContent = decodeErr(e); d.style.color = 'var(--red)'; b.disabled = false; b.textContent = 'Retry'; } }; }
  if (a === 'policy') { const c = parseHype(app.querySelector('#pc').value) ?? 0n, t = parseHype(app.querySelector('#pt').value) ?? 0n, wlEl = app.querySelector('#pw'), wl = !!(wlEl && wlEl.classList.contains('on'));
    if (!C.deployed) { V.init = { cap: Number(E.formatEther(c)), thr: Number(E.formatEther(t)) }; save(); await refresh(); render(); toast('Rules saved for deployment'); return; }
    if (wl && !C.wl && !V.book.length) { toast('Add and whitelist an address first'); return; }
    const loosen = (C.cap > 0n && (c === 0n || c > C.cap)) || (C.thr > 0n && (t === 0n || t > C.thr)) || (C.wl && !wl);
    signOp(mkOp(OP.SET_POLICY, { x: c, y: t, f: wl }), 'New vault rules', { title: loosen ? 'Scheduled' : 'Applied', msgOk: loosen ? 'Loosening waits 24 h. You can cancel it from the wallet until then.' : 'Active now.' }); }
  if (a === 'freeze') { const on = !C.frozen; signOp(mkOp(OP.FREEZE, { f: on }), on ? 'Emergency freeze' : 'Unfreeze', { title: on ? 'Frozen' : 'Scheduled', msgOk: on ? 'No outflow is possible until you unfreeze.' : 'The vault unfreezes after 24 h. Cancel anytime before.' }); }
  if (a === 'cancelrec') signOp(mkOp(OP.CANCEL_RECOVERY), 'Cancel recovery', { title: 'Recovery cancelled', msgOk: 'The guardian recovery was stopped.' });
  if (a === 'guard') { const m = modal(`<span class="lab">2 of 3 recovery</span><h2 class="big" style="font-size:28px;margin:10px 0">Guardian</h2><p class="sub">A trusted person or device (any EVM address). Two guardians together can restore access after 3 days. They can never move funds, and you can cancel.</p><div class="field"><label class="lab" for="ga">Guardian address</label><input id="ga" placeholder="0x…"></div><div class="err" id="ger"></div><div class="stack"><button class="btn p" id="gy">Sign</button><button class="btn" data-close>Cancel</button></div>`);
    m.querySelector('#gy').onclick = () => { const ad = m.querySelector('#ga').value.trim(); if (!isAddr(ad)) { m.querySelector('#ger').textContent = 'Valid 0x address required'; return; } m.remove(); signOp(mkOp(OP.ADD_GUARDIAN, { a: E.getAddress(ad) }), 'Add guardian', { title: 'Scheduled', msgOk: 'The guardian becomes active after 24 h.' }); }; }
  if (a === 'auto') { const o = [1, 5, 15, 60]; V.auto = o[(o.indexOf(V.auto) + 1) % o.length]; save(); armIdle(); S._keepScroll = true; render(); }
  if (a === 'book') { const m = modal(`<span class="lab">Address book</span><h2 class="big" style="font-size:28px;margin:10px 0">Address</h2><div class="field"><label class="lab" for="bn">Name</label><input id="bn" maxlength="20"></div><div class="field"><label class="lab" for="ba">Address</label><input id="ba" placeholder="0x…"></div><div class="err" id="ber"></div><div class="stack"><button class="btn p" id="by">Save</button><button class="btn" data-close>Cancel</button></div>`);
    m.querySelector('#by').onclick = () => { const n = m.querySelector('#bn').value.trim(), ad = m.querySelector('#ba').value.trim(); if (!n || !isAddr(ad)) { m.querySelector('#ber').textContent = 'Name and valid 0x address required'; return; } V.book.push({ n, a: E.getAddress(ad) }); save(); m.remove(); refresh(); render(); }; }
  if (a === 'unbook') { V.book.splice(+el.dataset.i, 1); save(); render(); }
  if (a === 'allow') { const b = V.book[+el.dataset.i], on = el.dataset.on === '1'; signOp(mkOp(OP.ALLOW, { a: b.a, f: on }), (on ? 'Whitelist ' : 'Unlist ') + b.n, { title: on && C.wl ? 'Scheduled' : 'Applied', msgOk: on && C.wl ? 'Adding to an active whitelist waits 24 h.' : 'Done.' }); }
  if (a === 'pickbook') { S.flow.toStr = V.book[+el.dataset.i].a; render(); }
  if (a === 'max') { const b = C.bal || 0n, rem = C.cap > 0n ? C.cap - (C.spent || 0n) : b; const m2 = b < rem ? b : rem; S.flow.amStr = E.formatEther(m2 > 0n ? m2 : 0n); app.querySelector('#am').value = S.flow.amStr; }
  if (a === 'sendnext') { const f = S.flow, to = (f.toStr || '').trim(), amt = parseHype(f.amStr);
    if (!isAddr(to)) { er.textContent = 'Invalid address (0x + 40 characters)'; return; }
    if (to.toLowerCase() === V.vault.toLowerCase()) { er.textContent = 'That is your own vault'; return; }
    if (!amt) { er.textContent = 'Enter an amount'; return; } if (amt > (C.bal || 0n)) { er.textContent = 'Not enough HYPE in the vault'; return; }
    f.to = E.getAddress(to); f.amt = amt; f.step = 'review'; render(); }
  if (a === 'sendgo') { const f = S.flow, delayed = C.thr > 0n && f.amt > C.thr;
    signOp(mkOp(OP.TRANSFER, { a: f.to, x: f.amt }), `Send ${hype(f.amt)} HYPE`, { title: delayed ? 'Scheduled' : 'Sent', msgOk: delayed ? `${hype(f.amt)} HYPE will be released in 24 h. Cancel anytime before from the wallet.` : `${hype(f.amt)} HYPE sent to ${short(f.to)}.` }); }
  if (a === 'fuelgo') { const amt = parseHype(app.querySelector('#fa').value); if (!amt) { er.textContent = 'Enter an amount'; return; } if (amt > (C.bal || 0n)) { er.textContent = 'Not enough HYPE in the vault'; return; }
    signOp(mkOp(OP.TRANSFER, { a: MEM.gas.address, x: amt }), `Fuel gas key ${hype(amt)} HYPE`, { title: 'Gas key fuelled', msgOk: `${hype(amt)} HYPE moved to your gas key.` }); }
  if (a === 'release') { const id = BigInt(el.dataset.id); plainTx('Execute delayed operation #' + id, () => vault(gasW()).release(id)); }
  if (a === 'cancelp') signOp(mkOp(OP.CANCEL, { x: BigInt(el.dataset.id) }), 'Cancel operation #' + el.dataset.id, { title: 'Cancelled', msgOk: 'The delayed operation will never execute.' });
}

/* ---------- events ---------- */
app.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-act],[data-tab],[data-net],[data-copy]'); if (!t || t.disabled) return;
  if (t.dataset.copy) { copy(t.dataset.copy, 'Copied'); return; }
  if (t.dataset.net) { S.flow.net = t.dataset.net; const keep = {}; app.querySelectorAll('input,textarea').forEach(i => keep[i.id] = i.value); render(); Object.entries(keep).forEach(([k, v]) => { const i = app.querySelector('#' + k); if (i) { i.value = v; i.dispatchEvent(new Event('input')); } }); return; }
  if (t.dataset.tab) { S.screen = 'home'; S.tab = t.dataset.tab; render(); return; }
  if (t.dataset.go) { const g = t.dataset.go;
    if (g === 'send' && S.flow.step === 'review' && S.screen === 'send') { S.flow.step = null; render(); return; }
    if (['send', 'fuel', 'recv', 'home', 'create', 'import'].includes(g)) { if (!(g === 'create' || g === 'import') || S.screen === 'welcome' || S.screen === 'lock') S.flow = g === 'create' || g === 'import' ? { net: 'testnet' } : {}; }
    go(g); return; }
  if (t.dataset.act) act(t.dataset.act, t);
});
const cur = document.querySelector('.cursor'); if (cur) addEventListener('pointermove', e => { cur.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; cur.style.opacity = 1; cur.classList.toggle('hot', !!e.target.closest('button,a,input,textarea,label')); }, { passive: true });
render();
window.__qw = { get V() { return V; }, get C() { return C; }, refresh };
})();
