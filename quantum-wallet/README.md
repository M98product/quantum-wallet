# Quantum Wallet

Wallet post-quantique pour Elysium (chain 99901) : signatures WOTS+ à base de hash (keccak256), arbre Merkle de 1 024 clés, règles de coffre, phrase chiffrée en AES-256-GCM.

> **Aperçu démo** : soldes et prix fictifs, aucune transaction envoyée on-chain. Les signatures, la vérification Merkle et le chiffrement sont réels et tournent dans le navigateur.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Site (page d'accueil) |
| `app.html` | Le wallet (servi sur `/app`) |
| `favicon.svg`, `og.png`, `pdp.png` | Icône, aperçu de partage, photo de profil |
| `404.html` | Page introuvable |
| `vercel.json` | URLs propres + en-têtes de sécurité (CSP, HSTS…) |

Site 100 % statique : aucune build, aucune variable d'environnement.

## Mise en ligne

### 1. GitHub
```bash
cd quantum-wallet
git init
git add .
git commit -m "Quantum Wallet v0.2"
git branch -M main
git remote add origin https://github.com/<ton-compte>/quantum-wallet.git
git push -u origin main
```

### 2. Vercel
1. vercel.com → **Add New → Project** → importe le dépôt `quantum-wallet`.
2. Framework Preset : **Other**. Build Command : vide. Output Directory : vide (racine).
3. **Deploy**.

Le site est sur `https://<projet>.vercel.app`, le wallet sur `https://<projet>.vercel.app/app`.
Pour un domaine : Project → Settings → Domains.

## Tester en local
```bash
npx serve .
```
Le wallet a besoin de HTTPS ou de `localhost` (WebCrypto).

## Sécurité, en bref
- Clé à usage unique : WOTS+ w=16, 67 chaînes keccak256, signature de 2 468 octets, vérifiée contre la racine avant toute sortie.
- Phrase de 24 mots × 12 bits = 288 bits, chiffrée sur l'appareil (PBKDF2-SHA256 600 000 itérations → AES-256-GCM).
- Règles : plafond journalier, délai de 24 h annulable, liste blanche, gardiens 2 sur 3, gel d'urgence, verrouillage auto. Durcir = immédiat, assouplir = 24 h.
- Dans cet aperçu, ces règles sont appliquées par le wallet ; dans la version on-chain, ce sera le contrat-coffre.
