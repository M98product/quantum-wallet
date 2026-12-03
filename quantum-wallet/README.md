# Quantum Wallet

Post-quantum HYPE wallet for **Elysium** (Kinetiq's Arbitrum Orbit L2, gas in HYPE).

Your funds live in a **vault contract** that only obeys hash-based one-time signatures (WOTS+ w=16 over keccak256, Merkle tree of 1,024 keys). No ECDSA key has any authority over the vault. A separate, small "gas key" only pays network fees.

> **Beta. The contract is not audited.** Try everything on testnet first. On mainnet, only deposit amounts you can afford to lose.

## What's in the repo

| Path | What it is |
|---|---|
| `index.html`, `shield.html`, `security.html`, `how.html`, `compare.html`, `faq.html` | Website (English, one page per topic) |
| `app.html` + `app.js` | The wallet (served at `/app`) |
| `pq.js` | Post-quantum core: keccak256, WOTS+, Merkle tree, AES-256-GCM storage |
| `vault.js` | Compiled `QuantumVault` (ABI + bytecode) used by the wallet to deploy each user's vault |
| `QuantumVault.sol` | Contract source (also linked from the site) |
| `contracts/` | Contract source, compile script and 33 tests |
| `site.css`, `site.js`, `planet.js`, `lanes.js` | Site styles, interactions and 3D scenes |
| `vendor/` | Self-hosted ethers.js 6.13.4 and qrcode-generator 1.4.4 |
| `vercel.json` | Clean URLs + security headers (CSP, HSTS, frame protection) |

Static site: no build step, no environment variables, no backend.

## Networks

| | Chain ID | Public RPC | Explorer / faucet |
|---|---|---|---|
| Elysium mainnet | 99901 | `https://rpc.elysium.kinetiq.xyz` | — |
| Elysium testnet | 99801 | `https://testnet-rpc.elysium.kinetiq.xyz` | `elysium.kinetiq.xyz/testnet-explorer`, `elysium.kinetiq.xyz/testnet-faucet` |

The public RPCs are shared and rate-limited. Users can set their own endpoint (Alchemy, QuickNode, Chainstack…) in **Settings → Custom RPC**.

## How a user gets started

1. **Create a vault** (choose testnet or mainnet, set a device password). The browser computes 1,024 one-time keys (~5 s) and shows 24 recovery words.
2. **Receive**: the vault address exists immediately and can receive HYPE before it is deployed.
3. **Activate**: send a little HYPE to the gas key (testnet: use the faucet), then click **Deploy my vault**. One transaction, once.
4. **Send**: each transfer is signed with the next one-time key, verified locally, simulated, then verified again by the contract (~275k gas).

Rules enforced by the contract: daily cap, 24 h time-lock above a threshold (cancellable), whitelist, guardians (2 of 3, 3-day recovery the owner can cancel), emergency freeze, key-tree rotation. Tightening is instant; loosening always waits 24 h.

## Deploy the site

### GitHub
```bash
git init
git add .
git commit -m "Quantum Wallet beta 0.3"
git branch -M main
git remote add origin https://github.com/<your-account>/quantum-wallet.git
git push -u origin main
```

### Vercel
1. vercel.com → **Add New → Project** → import the repo.
2. Framework preset **Other**, build command empty, output directory empty.
3. **Deploy.** Site on `/`, wallet on `/app`. Add your domain in Project → Settings → Domains.

There is no shared contract to deploy: every user's wallet deploys their own vault from their gas key.

## Run the contract tests
```bash
cd contracts
npm install
npm test
```
Covers real transfers, replayed / forged / tampered / foreign signatures, leaf skipping, time-lock and cancel, daily cap, policy loosening delay, whitelist, freeze, guardian recovery and tree rotation.

## Security notes
- One-time keys are burned locally **before** a signature leaves the device; if a transaction fails, the next attempt uses a fresh key (the contract accepts skipping, never reuse).
- The recovery phrase is 24 words × 12 bits = 288 bits, encrypted on the device with PBKDF2-SHA256 (600,000 rounds) → AES-256-GCM.
- keccak256 gives ~128-bit security against Grover; there is no elliptic curve for Shor to attack on the vault.
- Remaining risk: bugs in the contract or the wallet code. Get an independent audit before promoting large deposits.
