const ganache=require('ganache'),{ethers}=require('ethers'),Q=require('./pq.js'),fs=require('fs');
const {abi,bytecode}=JSON.parse(fs.readFileSync('QuantumVault.json'));
const E=ethers.parseEther;
let pass=0,fail=0;const ok=(c,m)=>{if(c){pass++;console.log('  ✓',m)}else{fail++;console.log('  ✗',m)}};
async function reverts(p,m,name){try{const r=await p;if(r&&r.wait)await r.wait();ok(false,m+' (did not revert)')}catch(e){let got=e.revert&&e.revert.name;if(!got){const d=e.data||e.info?.error?.data||e.error?.data;try{got=iface.parseError(typeof d==='string'?d:d?.data).name}catch(_){}}if(!got)got=String(e.shortMessage||e.message);ok(!name||String(got).includes(name),m+' → '+(String(got).slice(0,40)))}}
let iface=new ethers.Interface(abi);
const TYPES=['uint256','address','uint8','uint16','uint8','address','address','uint256','uint256','bool'];
(async()=>{
 const g=ganache.provider({logging:{quiet:true},chain:{hardfork:'shanghai',chainId:99801},wallet:{totalAccounts:6,defaultBalance:1000}});
 const provider=new ethers.BrowserProvider(g);
 const [relayer,alice,bob,g1,g2,g3]=await Promise.all([0,1,2,3,4,5].map(i=>provider.getSigner(i)));
 const chainId=(await provider.getNetwork()).chainId;
 // keys exactly like the wallet
 const words=Q.newPhrase();let {sk,pub}=Q.seeds(words,0);
 console.log('keygen…');let leaves=await Q.genLeaves(sk,pub,0);let levels=Q.buildTree(pub,leaves);let root=levels[10][0];
 const F=new ethers.ContractFactory(abi,bytecode,relayer);
 const v=await F.deploy(ethers.hexlify(root),ethers.hexlify(pub),E('10'),E('3'));await v.waitForDeployment();
 const addr=await v.getAddress();console.log('vault',addr);
 await (await relayer.sendTransaction({to:addr,value:E('50')})).wait();
 ok((await provider.getBalance(addr))===E('50'),'receives HYPE (50)');
 let curTree=0;
 const op=(kind,o={})=>({kind,a:o.a||ethers.ZeroAddress,t:o.t||ethers.ZeroAddress,x:o.x||0n,y:o.y||0n,f:!!o.f});
 const sign=async(o,leafOverride)=>{const leaf=leafOverride??Number(await v.nextLeaf());
  const msg=ethers.getBytes(ethers.AbiCoder.defaultAbiCoder().encode(TYPES,[chainId,addr,curTree,leaf,o.kind,o.a,o.t,o.x,o.y,o.f]));
  const S=Q.sign(msg,sk,pub,curTree,leaf,levels);
  // cross-check JS digest == contract digest
  const jsd=ethers.hexlify(Q.H(Q.utf8('qw-msg'),msg)),cd=await v.digest(o,leaf);if(jsd!==cd)throw new Error('digest mismatch '+jsd+' '+cd);
  return{leaf,sig:S.sig.map(x=>ethers.hexlify(x)),auth:S.auth.map(x=>ethers.hexlify(x))}};
 const execS=async(o)=>{const s=await sign(o);return v.execute.staticCall(o,s.leaf,s.sig,s.auth)};
 const exec=async(o,s)=>{s=s||await sign(o);const tx=await v.execute(o,s.leaf,s.sig,s.auth,{gasLimit:3_000_000});return tx.wait()};

 console.log('\n1. Real transfer');
 const b0=await provider.getBalance(await alice.getAddress());
 const o1=op(0,{a:await alice.getAddress(),x:E('1')});const s1=await sign(o1);
 const r1=await exec(o1,s1);
 ok((await provider.getBalance(await alice.getAddress()))-b0===E('1'),'alice received exactly 1 HYPE');
 console.log('    gas used by execute():',r1.gasUsed.toString());
 ok(Number(await v.nextLeaf())===1,'leaf #0 burned, next = 1');

 console.log('\n2. Attacks');
 await reverts(v.execute.staticCall(o1,s1.leaf,s1.sig,s1.auth),'replay of the same signature','BadLeaf');
 const forged={...o1,x:E('20')};const s2=await sign(o1);
 await reverts(v.execute.staticCall(forged,s2.leaf,s2.sig,s2.auth),'amount changed after signing','BadSignature');
 const s3=await sign(o1);const redirect={...o1,a:await bob.getAddress()};
 await reverts(v.execute.staticCall(redirect,s3.leaf,s3.sig,s3.auth),'recipient changed after signing','BadSignature');
 const bad={...s3,sig:[...s3.sig]};bad.sig[5]=ethers.hexlify(ethers.randomBytes(32));
 await reverts(v.execute.staticCall(o1,bad.leaf,bad.sig,bad.auth),'one chain of the signature tampered','BadSignature');
 const s4=await sign(o1,1);await exec(o1,await sign(o1,4));ok(Number(await v.nextLeaf())===5,'skipping exposed leaves 1-3 is allowed (next = 5)');await reverts(v.execute.staticCall(o1,1,s4.sig,s4.auth),'an older skipped leaf can never be used','BadLeaf');
 // another key set entirely
 const other=Q.seeds(Q.newPhrase(),0);
 const msg=ethers.getBytes(ethers.AbiCoder.defaultAbiCoder().encode(TYPES,[chainId,addr,0,5,0,o1.a,o1.t,o1.x,o1.y,o1.f]));
 const fake=Q.sign(msg,other.sk,pub,0,5,levels);
 await reverts(v.execute.staticCall(o1,5,fake.sig.map(ethers.hexlify),fake.auth.map(ethers.hexlify)),'signature from someone else\'s keys','BadSignature');
 

 console.log('\n3. Time-lock (> 3 HYPE waits 24 h)');
 const bob0=await provider.getBalance(await bob.getAddress());
 await exec(op(0,{a:await bob.getAddress(),x:E('5')}));
 ok(Number(await v.pendingCount())===1,'5 HYPE queued, not sent');
 await reverts(v.release.staticCall(0),'release before 24 h','NotReady');
 await provider.send('evm_increaseTime',[86401]);await provider.send('evm_mine',[]);
 await (await v.connect(bob).release(0)).wait();
 ok((await provider.getBalance(await bob.getAddress()))>bob0+E('4.99'),'released after 24 h by anyone');
 await exec(op(0,{a:await bob.getAddress(),x:E('4')}));
 await exec(op(1,{x:1n}));
 await provider.send('evm_increaseTime',[86401]);await provider.send('evm_mine',[]);
 await reverts(v.release.staticCall(1),'cancelled transfer cannot be released','Done');

 console.log('\n4. Daily cap (10 HYPE/day)');
 await provider.send('evm_increaseTime',[86401]);await provider.send('evm_mine',[]);
 await exec(op(0,{a:await alice.getAddress(),x:E('3')}));await exec(op(0,{a:await alice.getAddress(),x:E('3')}));await exec(op(0,{a:await alice.getAddress(),x:E('3')}));
 await reverts(execS(op(0,{a:await alice.getAddress(),x:E('2')})),'4th transfer over the 10 HYPE cap','OverCap');

 console.log('\n5. Loosening waits, tightening is instant');
 await exec(op(2,{x:E('5'),y:E('3'),f:false}));ok((await v.dailyCap())===E('5'),'lower cap applied instantly');
 await exec(op(2,{x:0n,y:E('3'),f:false}));ok((await v.dailyCap())===E('5'),'removing cap is queued, not applied');

 console.log('\n6. Whitelist');
 await exec(op(3,{a:await alice.getAddress(),f:true}));ok(await v.allowed(await alice.getAddress()),'add alice while whitelist off: instant');
 await exec(op(2,{x:E('5'),y:E('3'),f:true}));ok(await v.whitelistOn(),'whitelist on: instant');
 await provider.send('evm_increaseTime',[86401]);await provider.send('evm_mine',[]);
 await reverts(execS(op(0,{a:await bob.getAddress(),x:E('1')})),'send to non-whitelisted bob','NotAllowed');
 await exec(op(0,{a:await alice.getAddress(),x:E('1')}));ok(true,'send to whitelisted alice works');

 console.log('\n7. Emergency freeze');
 await exec(op(4,{f:true}));ok(await v.frozen(),'frozen instantly');
 await reverts(execS(op(0,{a:await alice.getAddress(),x:E('1')})),'transfer while frozen','IsFrozen');
 await exec(op(4,{f:false}));ok(await v.frozen(),'unfreeze is queued (24 h)');
 const pid=Number(await v.pendingCount())-1;await provider.send('evm_increaseTime',[86401]);await provider.send('evm_mine',[]);
 await (await v.release(pid)).wait();ok(!(await v.frozen()),'unfrozen after 24 h');

 console.log('\n8. Guardians + recovery');
 for(const gg of [g1,g2,g3]){await exec(op(5,{a:await gg.getAddress()}))}
 await provider.send('evm_increaseTime',[86401]);await provider.send('evm_mine',[]);
 const pc=Number(await v.pendingCount());for(let i=pc-3;i<pc;i++)await (await v.release(i)).wait();
 ok((await v.guardianList()).length===3,'3 guardians active after delay');
 const words2=Q.newPhrase();const sd2=Q.seeds(words2,0);const lv2=Q.buildTree(sd2.pub,await Q.genLeaves(sd2.sk,sd2.pub,0));
 await (await v.connect(g1).proposeRecovery(ethers.hexlify(lv2[10][0]),ethers.hexlify(sd2.pub))).wait();
 ok(Number(await v.recoveryEta())===0,'one guardian alone cannot start recovery');
 await (await v.connect(g2).proposeRecovery(ethers.hexlify(lv2[10][0]),ethers.hexlify(sd2.pub))).wait();
 ok(Number(await v.recoveryEta())>0,'2 of 3 guardians start a 3-day recovery');
 await reverts(v.connect(g1).finishRecovery.staticCall(),'recovery before 3 days','NotReady');
 await exec(op(7));ok(Number(await v.recoveryEta())===0,'owner cancels recovery with a signature');
 await reverts(v.connect(alice).proposeRecovery.staticCall(ethers.ZeroHash,ethers.ZeroHash),'non-guardian cannot propose','NotGuardian');

 console.log('\n9. Tree rotation');
 const sd3=Q.seeds(words,1);const lv3=Q.buildTree(sd3.pub,await Q.genLeaves(sd3.sk,sd3.pub,1));
 await exec(op(6,{y:BigInt(ethers.hexlify(lv3[10][0]))}));
 ok(Number(await v.tree())===1&&Number(await v.nextLeaf())===0,'new tree #2 active, leaf reset');
 sk=sd3.sk;levels=lv3;curTree=1;
 await exec(op(0,{a:await alice.getAddress(),x:E('1')}));ok(Number(await v.nextLeaf())===1,'new tree signs a transfer');

 console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
