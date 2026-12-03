const solc=require('solc'),fs=require('fs');
const input={language:'Solidity',sources:{'QuantumVault.sol':{content:fs.readFileSync('QuantumVault.sol','utf8')}},
 settings:{optimizer:{enabled:true,runs:200},viaIR:false,evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
const out=JSON.parse(solc.compile(JSON.stringify(input)));
const errs=(out.errors||[]).filter(e=>e.severity==='error');(out.errors||[]).forEach(e=>console.log(e.severity,e.formattedMessage.split('\n')[0]));
if(errs.length)process.exit(1);
const c=out.contracts['QuantumVault.sol'].QuantumVault;
fs.writeFileSync('QuantumVault.json',JSON.stringify({abi:c.abi,bytecode:'0x'+c.evm.bytecode.object}));
console.log('bytecode bytes',c.evm.bytecode.object.length/2,'runtime',c.evm.deployedBytecode.object.length/2,'solc',solc.version());
