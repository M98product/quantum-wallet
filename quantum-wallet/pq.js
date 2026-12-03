/* Quantum Wallet · post-quantum core (keccak256, WOTS+ w=16, Merkle h=10) */
const QPQ=(()=>{
const RCH=['0000000000000001','0000000000008082','800000000000808A','8000000080008000','000000000000808B','0000000080000001','8000000080008081','8000000000008009','000000000000008A','0000000000000088','0000000080008009','000000008000000A','000000008000808B','800000000000008B','8000000000008089','8000000000008003','8000000000008002','8000000000000080','000000000000800A','800000008000000A','8000000080008081','8000000000008080','0000000080000001','8000000080008008'];
const RC=new Uint32Array(48);RCH.forEach((h,i)=>{RC[2*i]=parseInt(h.slice(8),16)>>>0;RC[2*i+1]=parseInt(h.slice(0,8),16)>>>0});
const ROT=[0,1,62,28,27,36,44,6,55,20,3,10,43,25,39,41,45,15,21,8,18,2,61,56,14];
const DST=new Int32Array(25);for(let x=0;x<5;x++)for(let y=0;y<5;y++)DST[x+5*y]=y+5*((2*x+3*y)%5);
const B=new Uint32Array(50);
const X1=[1,2,3,4,0],X4=[4,0,1,2,3];
const RL=new Int32Array(25),RH=new Int32Array(25);
function f(s){
 let c0,c1,c2,c3,c4,c5,c6,c7,c8,c9;
 for(let r=0;r<48;r+=2){
  c0=s[0]^s[10]^s[20]^s[30]^s[40];c1=s[1]^s[11]^s[21]^s[31]^s[41];
  c2=s[2]^s[12]^s[22]^s[32]^s[42];c3=s[3]^s[13]^s[23]^s[33]^s[43];
  c4=s[4]^s[14]^s[24]^s[34]^s[44];c5=s[5]^s[15]^s[25]^s[35]^s[45];
  c6=s[6]^s[16]^s[26]^s[36]^s[46];c7=s[7]^s[17]^s[27]^s[37]^s[47];
  c8=s[8]^s[18]^s[28]^s[38]^s[48];c9=s[9]^s[19]^s[29]^s[39]^s[49];
  let dl,dh;
  dl=c8^((c2<<1)|(c3>>>31));dh=c9^((c3<<1)|(c2>>>31));s[0]^=dl;s[1]^=dh;s[10]^=dl;s[11]^=dh;s[20]^=dl;s[21]^=dh;s[30]^=dl;s[31]^=dh;s[40]^=dl;s[41]^=dh;
  dl=c0^((c4<<1)|(c5>>>31));dh=c1^((c5<<1)|(c4>>>31));s[2]^=dl;s[3]^=dh;s[12]^=dl;s[13]^=dh;s[22]^=dl;s[23]^=dh;s[32]^=dl;s[33]^=dh;s[42]^=dl;s[43]^=dh;
  dl=c2^((c6<<1)|(c7>>>31));dh=c3^((c7<<1)|(c6>>>31));s[4]^=dl;s[5]^=dh;s[14]^=dl;s[15]^=dh;s[24]^=dl;s[25]^=dh;s[34]^=dl;s[35]^=dh;s[44]^=dl;s[45]^=dh;
  dl=c4^((c8<<1)|(c9>>>31));dh=c5^((c9<<1)|(c8>>>31));s[6]^=dl;s[7]^=dh;s[16]^=dl;s[17]^=dh;s[26]^=dl;s[27]^=dh;s[36]^=dl;s[37]^=dh;s[46]^=dl;s[47]^=dh;
  dl=c6^((c0<<1)|(c1>>>31));dh=c7^((c1<<1)|(c0>>>31));s[8]^=dl;s[9]^=dh;s[18]^=dl;s[19]^=dh;s[28]^=dl;s[29]^=dh;s[38]^=dl;s[39]^=dh;s[48]^=dl;s[49]^=dh;
  for(let i=0;i<25;i++){const n=ROT[i],lo=s[2*i],hi=s[2*i+1],j=DST[i]<<1;
   if(n===0){B[j]=lo;B[j+1]=hi}else if(n<32){B[j]=(lo<<n)|(hi>>>(32-n));B[j+1]=(hi<<n)|(lo>>>(32-n))}else if(n===32){B[j]=hi;B[j+1]=lo}else{const m=n-32;B[j]=(hi<<m)|(lo>>>(32-m));B[j+1]=(lo<<m)|(hi>>>(32-m))}}
  for(let y=0;y<50;y+=10){const b0=B[y],b1=B[y+1],b2=B[y+2],b3=B[y+3],b4=B[y+4],b5=B[y+5],b6=B[y+6],b7=B[y+7],b8=B[y+8],b9=B[y+9];
   s[y]=b0^(~b2&b4);s[y+1]=b1^(~b3&b5);s[y+2]=b2^(~b4&b6);s[y+3]=b3^(~b5&b7);s[y+4]=b4^(~b6&b8);s[y+5]=b5^(~b7&b9);s[y+6]=b6^(~b8&b0);s[y+7]=b7^(~b9&b1);s[y+8]=b8^(~b0&b2);s[y+9]=b9^(~b1&b3)}
  s[0]^=RC[r];s[1]^=RC[r+1]}
}
const S0=new Uint32Array(50),PADB=new Uint8Array(136);
function keccak(u8){
 const n=u8.length,rate=136;
 if(n<rate){const s=S0;s.fill(0);const p=PADB;p.fill(0);p.set(u8);p[n]^=1;p[135]^=0x80;
  for(let i=0,j=0;i<34;i++,j+=4)s[i]=p[j]|p[j+1]<<8|p[j+2]<<16|p[j+3]<<24;f(s);
  const out=new Uint8Array(32);for(let i=0,j=0;i<8;i++,j+=4){const w=s[i];out[j]=w&255;out[j+1]=w>>>8&255;out[j+2]=w>>>16&255;out[j+3]=w>>>24}return out}
 const s=new Uint32Array(50),blocks=Math.floor(n/rate)+1;
 const buf=new Uint8Array(blocks*rate);buf.set(u8);buf[n]^=1;buf[blocks*rate-1]^=0x80;
 for(let b=0;b<blocks;b++){const o=b*rate;for(let i=0,j=o;i<34;i++,j+=4)s[i]^=buf[j]|buf[j+1]<<8|buf[j+2]<<16|buf[j+3]<<24;f(s)}
 const out=new Uint8Array(32);for(let i=0,j=0;i<8;i++,j+=4){const w=s[i];out[j]=w&255;out[j+1]=w>>>8&255;out[j+2]=w>>>16&255;out[j+3]=w>>>24}return out}
const cat=(...p)=>{const u=new Uint8Array(p.reduce((s,x)=>s+x.length,0));let o=0;for(const x of p){u.set(x,o);o+=x.length}return u};
const H=(...p)=>keccak(cat(...p));
const hex=u=>[...u].map(b=>b.toString(16).padStart(2,'0')).join('');
const unhex=h=>new Uint8Array(h.match(/../g).map(x=>parseInt(x,16)));
const utf8=s=>new TextEncoder().encode(s);
const W=16,LEN1=64,LEN2=3,LEN=67,HEIGHT=10,LEAVES=1<<HEIGHT;
/* chain function with full address tweak: pubSeed | tree | leaf | chain | step | x */
const FB=new Uint8Array(32+8+32);
function chain(x,tree,leaf,ch,start,steps,pub){let v=x;FB.set(pub,0);FB[32]=tree;FB[33]=leaf>>>16&255;FB[34]=leaf>>>8&255;FB[35]=leaf&255;FB[36]=ch;FB[38]=0x51;
 for(let s=start;s<start+steps;s++){FB[37]=s;FB.set(v,40);v=keccak(FB)}return v}
const PB=new Uint8Array(32+6);
function skOf(sk,tree,leaf,ch){PB.set(sk,0);PB[32]=tree;PB[33]=leaf>>>16&255;PB[34]=leaf>>>8&255;PB[35]=leaf&255;PB[36]=ch;PB[37]=0xa7;return keccak(PB)}
function leafPk(sk,pub,tree,leaf){const all=new Uint8Array(LEN*32);for(let c=0;c<LEN;c++)all.set(chain(skOf(sk,tree,leaf,c),tree,leaf,c,0,W-1,pub),c*32);return H(pub,utf8('leaf'),all)}
const node=(pub,lvl,l,r)=>H(pub,new Uint8Array([lvl]),l,r);
function digits(m){const d=[];for(const b of m)d.push(b>>4,b&15);let cs=0;for(const x of d)cs+=W-1-x;d.push(cs>>8&15,cs>>4&15,cs&15);return d}
function seeds(words,tree){const master=H(utf8('quantum-wallet/v1|'+words.join(' ')));return{sk:H(master,new Uint8Array([1,tree])),pub:H(master,new Uint8Array([2]))}}
async function genLeaves(sk,pub,tree,onProgress){const out=new Array(LEAVES);for(let i=0;i<LEAVES;i++){out[i]=leafPk(sk,pub,tree,i);if(i%8===7){onProgress&&onProgress(i+1,out[i]);await new Promise(r=>setTimeout(r,0))}}return out}
function buildTree(pub,leaves){const lv=[leaves];for(let h=0;h<HEIGHT;h++){const p=lv[h],n=[];for(let i=0;i<p.length;i+=2)n.push(node(pub,h+1,p[i],p[i+1]));lv.push(n)}return lv}
function auth(levels,idx){const a=[];for(let h=0;h<HEIGHT;h++){a.push(levels[h][idx^1]);idx>>=1}return a}
function sign(msg,sk,pub,tree,idx,levels){const m=H(utf8('qw-msg'),msg),d=digits(m);const sig=d.map((v,c)=>chain(skOf(sk,tree,idx,c),tree,idx,c,0,v,pub));return{idx,tree,m,d,sig,auth:auth(levels,idx)}}
function verify(msg,S,pub,root){const m=H(utf8('qw-msg'),msg),d=digits(m);const pk=new Uint8Array(LEN*32);
 d.forEach((v,c)=>pk.set(chain(S.sig[c],S.tree,S.idx,c,v,W-1-v,pub),c*32));
 let n=H(pub,utf8('leaf'),pk),i=S.idx;for(let h=0;h<HEIGHT;h++){n=(i&1)?node(pub,h+1,S.auth[h],n):node(pub,h+1,n,S.auth[h]);i>>=1}
 return{ok:hex(n)===hex(root),root:n}}
function pathRoot(pub,leaf,idx,a){let n=leaf;for(let h=0;h<HEIGHT;h++){n=(idx&1)?node(pub,h+1,a[h],n):node(pub,h+1,n,a[h]);idx>>=1}return n}
const sigBytes=(LEN+HEIGHT)*32+4;
/* local encryption: PBKDF2-SHA256 600k → AES-256-GCM */
async function aesKey(pwd,salt){const base=await crypto.subtle.importKey('raw',utf8(pwd),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function encrypt(pwd,text){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const k=await aesKey(pwd,salt);const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,utf8(text)));return{salt:hex(salt),iv:hex(iv),ct:hex(ct)}}
async function decrypt(pwd,e){const k=await aesKey(pwd,unhex(e.salt));const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unhex(e.iv)},k,unhex(e.ct));return new TextDecoder().decode(pt)}
/* 4096-word syllable list → 12 bits per word, 24 words = 288 bits */
const CO='bdfghjklmnprstvz',VO='aeiou';
const word=n=>{n%=6400;const a=n%5,b=Math.floor(n/5)%16,c=Math.floor(n/80)%5,d=Math.floor(n/400)%16;return CO[d]+VO[c]+CO[b]+VO[a]};
const WORDS=Array.from({length:4096},(_,i)=>word(i));
const WSET=new Set(WORDS);
function newPhrase(){const r=new Uint16Array(24);crypto.getRandomValues(r);return [...r].map(v=>WORDS[v&4095])}
return{auth,pathRoot,keccak,H,hex,unhex,utf8,cat,seeds,genLeaves,buildTree,sign,verify,digits,sigBytes,encrypt,decrypt,newPhrase,WSET,LEAVES,LEN,HEIGHT}
})();
if(typeof module!=='undefined')module.exports=QPQ;
