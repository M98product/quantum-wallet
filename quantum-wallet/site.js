
{
const __ids=['tp','ts','cp','blk','lf','ptag','ch2','chp','chap','stg','flw','dl2','ctb','road','fq','pxg','rules','shield'];
for(const id of __ids)if(!document.getElementById(id)){const d=document.createElement('div');d.id=id;d.hidden=true;document.body.appendChild(d)}
for(const id of ['tc','pc'])if(!document.getElementById(id)){const c=document.createElement('canvas');c.id=id;c.hidden=true;c.width=c.height=0;document.body.appendChild(c)}
const T={
en:{n1:'Wallet',n2:'Shield',n3:'How it works',n4:'Compare',docs:'Docs',open:'Open wallet',h1tag:'Post-quantum wallet on Elysium',beta:'Demo preview',hl1:'Your keys.',hl2:'Quantum proof.',lead:'Quantum Wallet keeps your HYPE and tokens in an on-chain vault on Elysium that only opens with hash-based WOTS+ signatures. No elliptic curve guards your funds, so there is nothing for Shor\'s algorithm to break.',zero:'0 on the vault',launch:'Launch wallet',howb:'How it works',copy:'Copy',s1:'On-chain vault custody',s2:'1,024 one-time keys',s3:'Auto key rotation',s4:'Isolated gas key',spec:'Vault spec',k1:'Block (demo)',k2:'WOTS+ spec',k3:'Keys per tree',k4:'Contracts',k4v:'Testnet soon',th:'The shield, layer by layer',try:'Try the demo',scroll:'Scroll to transform',
ch:[['Vault · cube lattice','On-chain vault','Your funds never sit on a normal address.','A smart-contract vault on Elysium holds your HYPE and ERC-20s. It has no ECDSA owner: only a Merkle root of post-quantum keys.'],['Keyset · 1,024 leaves','1,024 one-time keys','Every key signs exactly once.','Your browser generates 1,024 WOTS+ keys and commits only their 32-byte Merkle root. Each signature burns a leaf; the vault refuses any reuse.'],['WOTS+ · 67-chain helix','67 hash chains','Pure keccak256. No curve.','A signature is 67 Winternitz chains (64 message digits + 3 checksum, w=16). Forging one means breaking keccak256, which quantum computers can\'t do efficiently.'],['Gas key · isolated orbit','Isolated gas key','Even if it breaks, the vault holds.','A small ECDSA key only pays HYPE gas. It has zero rights on the vault, so a quantum attacker could take a few cents of gas, never your balance.']],
bph:'How it works',bpt:'Three steps from tap to settlement.',bps:'Click a step to follow a transfer from your browser to the Elysium vault.',
st:[['Keyset commitment','Your device builds the tree and registers only its root.','Local keygen · 32-byte root','Browser keyset','1,024 WOTS+ leaves → keccak256 Merkle tree (height 10)','[device] secret chain seeds never leave your browser, encrypted with your password'],['Hash-signed intent','You sign the transfer with the next unused leaf.','67 chains · w=16','WOTS+ signature','bytes32[67] signature + 10-node Merkle path','[relay] the isolated gas key submits the tx and pays HYPE fees'],['Verify, settle, burn','The vault checks the proof, moves funds, burns the leaf.','On-chain · Elysium','Vault.execute()','verifyWOTS() → verifyMerkle() → flip leaf bitmap','[vault] funds move only if the hash proof is valid; leaf n+1 becomes active']],
dmh:'Live preview',dmt:'The full wallet, right on this page.',dms:'Create a vault, send, swap and watch the key tree burn leaf by leaf. Demo balances, nothing on-chain yet.',
dl:[['Create or import a vault','24-word phrase, password-encrypted keys in your browser.'],['Send, receive, swap','HYPE, USDC and kHYPE on Elysium, with QR receive.'],['Watch every signature','67-chain animation and automatic rotation to the next key.'],['Shield dashboard','See all 1,024 keys: used, next, available.']],full:'Open full screen',
cph:'Compare',cpt:'Same chain. Different lock.',cps:'What changes once a large quantum computer exists.',c0a:'Standard EVM wallet',
cp:[['What protects funds','secp256k1 ECDSA key','keccak256 WOTS+ Merkle proofs'],['Public key exposure','Revealed by your first transaction','Each one-time key is used once and burned'],['Shor\'s algorithm','Can recover the private key','Has no curve to attack'],['If the gas key is broken','Attacker drains everything','Attacker gets a few cents of HYPE'],['Signature size','65 bytes','~2.5 KB (cheap on Elysium)']],
rmh:'Roadmap',rm:[['R-01','Now','Demo preview','Full wallet UI with simulated balances, to gather feedback.'],['R-02','Next','Vault contracts on testnet','WOTS+ verifier, Merkle vault and gas relay on Elysium testnet.'],['R-03','Next','Security audit','Independent review of the vault and verifier before real funds.'],['R-04','Later','Mainnet','Small limits first, then open to everyone.']],
fqt:'Questions',fq:[['Is it live with real funds?','Not yet. This is a demo preview with simulated balances. The vault contracts will go to Elysium testnet first, then mainnet after an audit.'],['Can quantum computers steal from it?','The vault only accepts hash-based signatures, which are considered resistant to known quantum attacks. No system is 100% risk-free: the main risk becomes the contract code, which is why it will be audited before handling real funds.'],['Why do I still have a normal gas key?','Elysium transactions must be paid for in HYPE by a regular account. That key only pays fees and has no permission on the vault.'],['What happens when I run out of keys?','Before the tree runs low, the wallet generates a new one and registers its root in the vault, signed with one of your remaining keys.'],['Which assets are supported?','HYPE and ERC-20 tokens on Elysium, starting with USDC and kHYPE.']],
cta:'Lock it with hashes.',ctas:'Try the demo now. Mainnet after audit.',foot:'Demo preview, not financial advice'},};
Object.assign(T.en,{nv:'Vault',n1:'Demo',n2:'Shield',n3:'How it works',docs:'Docs',open:'Launch app',h1tag:'Post-quantum wallet · Elysium',hl1:'Your keys,',hl2:'quantum-proof.',launch:'Open the wallet',howb:'How it works',scrollc:'Scroll',zero:'0 on the vault',beta:'Demo preview',
vh:'01 / The vault',vt:'Open the vault.|Nothing hidden.',vs:'No owner key, no backdoor. Only a Merkle root of one-time keys, and the rules written in the contract.',tree:'Key tree · live',leaf:'Active leaf',spec:'Vault spec',
th:'02 / The shield, layer by layer',lnl:'Elysium · 100 ms blocks',lnp:'Every streak is a block landing.|Your vault answers in the next one.',
bph:'03 / How it works',bpr:'Three moves',bpt:'From tap|to settlement.',dmh:'04 / Live demo',dmt:'The full wallet,|right here.',cph:'05 / Compare',cpr:'Custody model',cpt:'Same chain.|Different lock.',rmh:'06 / Roadmap',rmr:'What comes next',fqh:'07 / FAQ',fqt:'Straight|answers.',cta:'Lock it|with hashes.'});


T.en.nsp='Spec';
Object.assign(T.en,{pxh:'Security spec',pxr:'Real numbers',pxt:'Nothing to break.',pxs:'Every figure here is computed by the wallet itself, in your browser, on every signature. No curve, no shortcut, no trust in us.',
px:[['Signature','2,468 B','67 hash chains + a 10-node Merkle path, verified against the vault root before anything leaves.'],['Per key','1,073','keccak256 calls to derive one one-time key. One tree = 1,024 keys, ~1.1 M hashes, built locally.'],['Recovery phrase','288 bit','24 words × 12 bits. Restoring regenerates the exact same tree, root and vault address.'],['Device lock','600k','PBKDF2-SHA256 iterations before AES-256-GCM. Symmetric 256-bit stays strong against quantum.'],['Post-quantum','~128 bit','Security of keccak256 against Grover. Shor has no elliptic curve to attack.'],['Keys reused','0','Each leaf signs once, then burns. Before the tree runs out, you sign the next root.']],
rl:[['Daily cap','Hard limit on what can leave per day.'],['24 h time-lock','Large transfers wait a day and can be cancelled.'],['Whitelist','Send only to addresses you approved.'],['Guardians 2 of 3','Recover access, never move funds.'],['Emergency freeze','One signature stops every outflow.'],['Slow to loosen','Tightening is instant, loosening waits 24 h.']],
dl:[['Real key generation','1,024 WOTS+ keys computed live in your browser, with the Merkle root you can audit.'],['Real signatures, verified','Each transfer is signed with a one-time key and checked against the vault root.'],['Vault rules that bite','Daily cap, 24 h time-lock with cancel, whitelist, emergency freeze.'],['Encrypted on device','Your 24 words sealed with AES-256-GCM; wrong password, no access.']]});

Object.assign(T.en,{"beta": "Live beta", "h1tag": "Post-quantum wallet \u00b7 Elysium", "launch": "Open the wallet", "open": "Launch app", "k1": "Live block", "k4": "Contract", "k4v": "Open source \u00b7 unaudited", "dmh": "04 / The app", "dmt": "The full wallet,|right here.", "dms": "Create a vault, receive, deploy and send real HYPE on Elysium. Start on testnet with free faucet HYPE, then mainnet.", "full": "Open full screen", "try": "Open the app", "foot": "Beta \u00b7 contract unaudited \u00b7 not financial advice", "ctas": "Live on Elysium testnet and mainnet. Start small: the contract is not audited yet.", "vh": "03 / The vault", "vs": "No owner key, no backdoor. Only the Merkle root of your one-time keys, and the rules written in the contract."});
T.en.dl=[['Real key generation','1,024 WOTS+ keys computed live in your browser. Your 24 words restore the exact same tree.'],['Receive before you deploy','Your vault address exists from the first second. Deploy it once with a little gas.'],['Real signed transfers','Every send is signed with a one-time key, verified locally, then by the vault contract on Elysium.'],['Rules that bite','Daily cap, 24 h time-lock you can cancel, whitelist, guardians, emergency freeze. All on-chain.']];
T.en.rm=[['R-01','Now','Live beta','Vault contract and wallet live on Elysium testnet and mainnet.'],['R-02','Next','Security audit','Independent review of the vault and the WOTS+ verifier.'],['R-03','Next','Tokens','ERC-20 balances and transfers in the app (the contract already supports them).'],['R-04','Later','Hardened release','Higher limits and a 1.0 release after the audit.']];
T.en.fq=[['Does it work with real HYPE?','Yes. The vault contract runs on Elysium mainnet (chain 99901) and testnet (99801). The contract is open source but not audited yet: try testnet first, and only put amounts on mainnet you can afford to lose.'],['Can a quantum computer steal from it?','The vault only accepts hash-based signatures (WOTS+ over keccak256), which are considered resistant to known quantum attacks. No ECDSA key has any right over the funds. The main remaining risk is a bug in the contract itself, which is why an audit comes next.'],['Why do I still have a normal gas key?','Elysium transactions must be paid in HYPE by a regular account. Your gas key only pays fees and has no permission on the vault. Keep a small amount on it.'],['What happens when I run out of keys?','Each tree holds 1,024 one-time keys. Before it runs low, you rotate: the wallet computes a new tree and you sign its root with one of your last keys.'],['How do I recover my vault?','Your 24 words regenerate the same keys, gas key and vault address on any browser. Guardians (2 of 3) can also restore access after a 3-day delay that you can cancel.'],['Which assets are supported?','HYPE today. The contract already supports ERC-20 transfers; the app interface for tokens comes next.']];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=v=>{const [a,b]=String(v).split('|');return esc(a)+(b!==undefined?' <em>'+esc(b)+'</em>':'')};
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
let L='en';
let chap=0,stage=0;
const hex=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return [...a].map(b=>b.toString(16).padStart(2,'0')).join('')};
function apply(){
 const D=T[L];document.documentElement.lang=L;
 document.querySelectorAll('[data-t]').forEach(e=>{const v=D[e.dataset.t];if(typeof v==='string'){if(v.includes('|'))e.innerHTML=rich(v);else e.textContent=v}});
 document.querySelectorAll('.lang button').forEach(b=>b.classList.toggle('on',b.dataset.l===L));
 document.getElementById('chap').innerHTML=D.ch.map((c,i)=>`<button data-c="${i}" class="${i===chap?'on':''}"><span class="n">0${i+1}</span><b>${esc(c[1])}</b><span class="bar"><i></i></span></button>`).join('');
 setChap(chap,true);
 document.getElementById('stg').innerHTML=D.st.map((s,i)=>`<button class="stg ${i===stage?'on':''}" data-s="${i}"><span class="n">0${i+1}</span><b>${esc(s[0])}</b><span>${esc(s[1])}</span></button>`).join('');
 document.getElementById('flw').innerHTML=`<div class="ph" style="margin:-18px -18px 18px"><span class="lbl">vault.execute · trace</span><i><b></b><b></b><b></b></i></div>`+D.st.map((s,i)=>`${i?'<div class="arrow"></div>':''}<div class="node ${i<=stage?'on':''} ${i===stage?'cur':''}"><span class="lbl"><span>0${i+1} · ${esc(s[2])}</span><span style="color:var(--g)">${i<stage?'✓':''}</span></span><b>${esc(s[3])}</b><code>${esc(s[4])}</code><div>${esc(s[5])}</div></div>`).join('');
 document.getElementById('dl2').innerHTML=D.dl.map((d,i)=>`<div><span class="n">0${i+1}</span><span><b>${esc(d[0])}</b><span>${esc(d[1])}</span></span></div>`).join('');
 document.getElementById('ctb').innerHTML=D.cp.map(r=>`<tr><td>${esc(r[0])}</td><td><span class="no">✕</span>${esc(r[1])}</td><td class="y"><span class="ok">✓</span>${esc(r[2])}</td></tr>`).join('');
 document.getElementById('road').innerHTML=D.rm.map((r,i)=>`<div class="rm reveal in ${i===0?'now':''}"><span class="lbl"><span>${r[0]}</span><span>${esc(r[1])}</span></span><b>${esc(r[2])}</b><p>${esc(r[3])}</p></div>`).join('');
 document.getElementById('fq').innerHTML=D.fq.map((f,i)=>`<details ${i===0?'open':''}><summary>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join('');
 document.getElementById('pxg').innerHTML=D.px.map(x=>`<div><span class="lbl">${esc(x[0])}</span><b>${esc(x[1])}</b><span>${esc(x[2])}</span></div>`).join('');
 document.getElementById('rules').innerHTML=D.rl.map((x,i)=>`<div><em>0${i+1}</em><span><b>${esc(x[0])}</b><span>${esc(x[1])}</span></span></div>`).join('');
}
function setChap(i,force){if(i===chap&&!force)return;chap=i;const c=T[L].ch[i];
 document.getElementById('ch2').textContent=c[2];document.getElementById('chp').textContent=c[3];document.getElementById('ptag').textContent=c[0];
 document.querySelectorAll('#chap button').forEach((b,k)=>b.classList.toggle('on',k===i))}
document.addEventListener('click',e=>{
 const l=e.target.closest('[data-l]');if(l){L=l.dataset.l;try{localStorage.setItem('qw_lang',L)}catch(x){}apply();typeTerm();return}
 const c=e.target.closest('[data-c]');if(c){const th=document.getElementById('shield');const h=th.offsetHeight-innerHeight;scrollTo({top:th.offsetTop+h*(+c.dataset.c+.5)/4,behavior:RM?'auto':'smooth'});return}
 const s=e.target.closest('[data-s]');if(s){stage=+s.dataset.s;apply();return}
});
let tt;const term=()=>{const r='0x'+hex(32),seed='0x'+hex(32);return [['{',''],['  "network": ','"elysium"'],['  "chainId": ','99901'],['  "custody": ','"vault"'],['  "ecdsaOwner": ','null'],['  "merkleRoot": ',`"${r.slice(0,18)}…"`],['  "pubSeed": ',`"${seed.slice(0,18)}…"`],['  "wotsSpec": {',''],['    "hash": ','"keccak256"'],['    "w": ','16'],['    "chains": ','67'],['  },',''],['  "keysLeft": ','1024'],['}','']]};
let typed=false;
function typeTerm(){clearTimeout(tt);const pre=document.getElementById('tp'),ts=document.getElementById('ts');const lines=term();const full=lines.map(l=>l[0]+l[1]).join('\n');
 const paint=n=>{let out='',k=0;for(const [a,b] of lines){const s=a+b;if(k>=n)break;const take=Math.min(s.length,n-k);const ka=Math.min(a.length,take);out+=`<span class="k1">${esc(a.slice(0,ka))}</span><span class="${/^"/.test(b)?'k3':'k2'}">${esc(b.slice(0,Math.max(0,take-a.length)))}</span>\n`;k+=s.length+1}pre.innerHTML=out};
 if(RM){paint(1e5);ts.textContent='200 OK · example';return}
 let n=0;ts.textContent='…';const step=()=>{n+=3;paint(n);if(n<full.length)tt=setTimeout(step,14);else ts.textContent='200 OK · example'};step();
 document.getElementById('cp').onclick=async()=>{try{await navigator.clipboard.writeText('qw vault inspect --network elysium');document.getElementById('cp').textContent='OK'}catch(e){}};
}
const blkEl=document.getElementById('blk');const blkTick=async()=>{try{const r=await fetch('https://rpc.elysium.kinetiq.xyz',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'eth_blockNumber',params:[]})});const j=await r.json();if(j.result)blkEl.textContent='#'+parseInt(j.result,16).toLocaleString('en-US')}catch(e){blkEl.textContent='—'}};if(blkEl&&!blkEl.hidden){blkTick();setInterval(blkTick,4000)}

const sprite=c=>{const s=document.createElement('canvas');s.width=s.height=48;const x=s.getContext('2d');const g=x.createRadialGradient(24,24,0,24,24,24);g.addColorStop(0,c);g.addColorStop(.18,c);g.addColorStop(.32,c+'88');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,48,48);return s};
const SP={g:sprite('#3ef0a1'),i:sprite('#9fdcf0'),w:sprite('#f3e9d6'),d:sprite('#2c5566')};

const tc=document.getElementById('tc'),tx=tc.getContext('2d');let TW=0,TH=0,used=12,pulse=0;
const roT=new ResizeObserver(()=>{const d=Math.min(2,devicePixelRatio||1);TW=tc.clientWidth;TH=tc.clientHeight;tc.width=TW*d;tc.height=TH*d;tx.setTransform(d,0,0,d,0,0)});roT.observe(tc);
function tree(t){if(!TW)return;tx.clearRect(0,0,TW,TH);const lv=6,leaves=32,pad=12;const pos=(l,i)=>{const n=2**l;return [pad+(TW-2*pad)*(i+.5)/n,pad+8+(TH-2*pad-16)*l/(lv-1)]};
 const cur=used%leaves;const ph=(t%2400)/2400;const path=[];let i=cur;for(let l=lv-1;l>=0;l--){path.push([l,i]);i=i>>1}
 tx.lineWidth=1;for(let l=0;l<lv-1;l++)for(let k=0;k<2**l;k++){const [x1,y1]=pos(l,k);for(const c of [2*k,2*k+1]){const [x2,y2]=pos(l+1,c);const on=path.some(p=>p[0]===l+1&&p[1]===c);tx.strokeStyle=on?'rgba(159,220,240,.7)':'#18303b';tx.beginPath();tx.moveTo(x1,y1);tx.lineTo(x2,y2);tx.stroke()}}
 for(let l=0;l<lv;l++)for(let k=0;k<2**l;k++){const [x,y]=pos(l,k);let c='#2a4a58',r=l===0?5:l===lv-1?3:3.5;
  if(l===lv-1){c=k<cur?'#10202a':k===cur?'#3ef0a1':'#f3e9d6'}else if(path.some(p=>p[0]===l&&p[1]===k))c='#9fdcf0';if(l===0)c='#9fdcf0';
  tx.fillStyle=c;tx.beginPath();tx.arc(x,y,r,0,7);tx.fill()}
 if(!RM){const seg=ph*(lv-1),s=Math.min(lv-2,Math.floor(seg)),f=seg-s;const a=pos(path[s][0],path[s][1]),b=pos(path[s+1][0],path[s+1][1]);const x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;tx.drawImage(SP.i,x-14,y-14,28,28)}
 if(Math.floor(t/2400)!==pulse){pulse=Math.floor(t/2400);used++;document.getElementById('lf').textContent='#'+(used+1)}}

const pc=document.getElementById('pc'),px=pc.getContext('2d'),P=1500;let PW=0,PH=0,DPR=1;
const shapes=[[],[],[],[]],kind=[];
{let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;
 for(let i=0;i<P;i++){if(i<P*.82){const f=Math.floor(r()*6),a=r()*2-1,b=r()*2-1;let c=[[a,b,1],[a,b,-1],[a,1,b],[a,-1,b],[1,a,b],[-1,a,b]][f];const m=Math.hypot(...c),k=.55+.45/m;shapes[0].push(c.map(v=>v*.72*k))}else{const th=r()*6.283,rr=.18*Math.sqrt(r());shapes[0].push([Math.cos(th)*rr,Math.sin(th)*rr-.05,.95*.72])}}
 for(let i=0;i<P;i++){const k=i%1024,gx=k%32,gy=Math.floor(k/32);shapes[1].push([(gx/31*2-1)*.92,(gy/31*2-1)*.92,i>=1024?(r()-.5)*.6:0])}
 for(let i=0;i<P;i++){const rad=.45,H=1.15,TW=Math.PI*5;if(r()<.32){const c=Math.floor(r()*67),q=c/66,ang=q*TW,t=r()*2-1;shapes[2].push([Math.cos(ang)*rad*t,(q*2-1)*H,Math.sin(ang)*rad*t])}else{const q=r(),ang=q*TW+(i%2)*Math.PI;shapes[2].push([Math.cos(ang)*rad,(q*2-1)*H,Math.sin(ang)*rad])}}
 for(let i=0;i<P;i++){if(i<P*.85){const u=r(),v=r()*2-1;const y=-.95+u*1.9;const w=u<.55?.85:.85*Math.sqrt(Math.max(0,1-(u-.55)/.45));shapes[3].push([v*w,y,(1-v*v)*.25-.1])}else{const th=(i/(P*.15))*6.283;shapes[3].push([Math.cos(th)*1.35,Math.sin(th)*.35-.1,Math.sin(th)*1.35*.4])}}
 for(let i=0;i<P;i++)kind.push(r()<.08?'g':r()<.22?'i':r()<.5?'w':'d')}
let prog=0,mx=0,my=0;
const roP=new ResizeObserver(()=>{DPR=Math.min(2,devicePixelRatio||1);PW=pc.clientWidth;PH=pc.clientHeight;pc.width=PW*DPR;pc.height=PH*DPR});roP.observe(pc);
pc.parentNode.addEventListener('pointermove',e=>{const b=pc.getBoundingClientRect();mx=(e.clientX-b.left)/b.width-.5;my=(e.clientY-b.top)/b.height-.5});
const nav=document.getElementById('nav');
function onScroll(){nav.classList.toggle('solid',scrollY>40);const th=document.getElementById('shield');const h=th.offsetHeight-innerHeight;const raw=(scrollY-th.offsetTop)/h*4;prog=Math.max(0,Math.min(3,raw-.5));setChap(Math.min(3,Math.max(0,Math.round(prog))));
 document.querySelectorAll('#chap .bar i').forEach((b,k)=>b.style.width=Math.max(0,Math.min(1,raw-k))*100+'%');
 document.querySelectorAll('.reveal:not(.in)').forEach(el=>{if(el.getBoundingClientRect().top<innerHeight*.9){el.classList.add('in');if(!typed&&el.classList.contains('term')){typed=true;typeTerm()}}})}
addEventListener('scroll',onScroll,{passive:true});
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const buf=new Array(P);
function particles(t){if(!PW)return;px.setTransform(DPR,0,0,DPR,0,0);px.clearRect(0,0,PW,PH);
 const seg=Math.min(2,Math.floor(prog)),f=ease(Math.min(1,Math.max(0,prog-seg)));const A=shapes[seg],Bs=shapes[seg+1];
 const ry=(RM?.5:Math.sin(t*.0004)*.55)+mx*.8,rx=-.22+my*.5,cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx);
 const S=Math.min(PW,PH)*.36,ox=PW*.5,oy=PH*.5;const wave=RM?0:t*.003;
 for(let i=0;i<P;i++){const a=A[i],b=Bs[i];let x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,z=a[2]+(b[2]-a[2])*f;
  if(seg===1&&f<.5||seg===0&&f>.5){z+=Math.sin(x*4+wave)*.06*(1-Math.abs(f-.5)*2)}
  let X=x*cy+z*sy,Z=-x*sy+z*cy;const Y=y*cx-Z*sx;Z=y*sx+Z*cx;const p=2.8/(2.8+Z);buf[i]=[ox+X*S*p,oy+Y*S*p,p,Z,i]}
 buf.sort((m,n)=>n[3]-m[3]);
 px.globalCompositeOperation='lighter';const kz=Math.max(.55,Math.min(1,S/280));
 for(const [X,Y,p,Z,i] of buf){const k=kind[i];const sz=(k==='g'||k==='i'?11:k==='w'?8:7)*p*kz;px.globalAlpha=Math.max(.12,Math.min(1,.25+.7*(p-.75)*2));px.drawImage(SP[k],X-sz/2,Y-sz/2,sz,sz)}
 px.globalCompositeOperation='source-over';px.globalAlpha=1}
let vis=false;new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(document.getElementById('shield'));
function loop(t){tree(t);if(vis)particles(t);if(!RM)requestAnimationFrame(loop)}
apply();document.getElementById('tp').textContent='';onScroll();requestAnimationFrame(loop);
requestAnimationFrame(()=>document.body.classList.add('ready'));
const cur=document.querySelector('.cursor');addEventListener('pointermove',e=>{cur.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;cur.style.opacity=1;cur.classList.toggle('hot',!!e.target.closest('a,button,summary'))},{passive:true});
if(RM){setInterval(()=>tree(0),1500);addEventListener('scroll',()=>particles(0),{passive:true});setTimeout(()=>particles(0),300)}

const mb=document.querySelector('.menu'),mn=document.getElementById('mnav');
if(mb&&mn){mb.onclick=()=>{const on=!mn.classList.contains('on');mn.classList.toggle('on',on);mb.setAttribute('aria-expanded',on);mb.textContent=on?'Close':'Menu';document.getElementById('nav').classList.add('solid')};mn.addEventListener('click',e=>{if(e.target.closest('a')){mn.classList.remove('on');mb.textContent='Menu'}})}
}
