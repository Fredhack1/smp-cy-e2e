# Données à fournir pour la rédaction du code

> Objectif : passer du **plan** ([`PLAN_DE_TESTS.md`](./PLAN_DE_TESTS.md)) à des specs exécutables sans deviner une règle métier ni inventer un sélecteur.
> Ce document est une **checklist à remplir** : cochez au fur et à mesure.
>
> **Périmètre actif (29/11/2026)** : profil **individuel** uniquement, voir [`PLAN_INDIVIDUEL.md`](./PLAN_INDIVIDUEL.md). Commencez par la section « Checklist — profil individuel » en fin de document ; les blocs entreprise/agent/admin sont en pause.

## Comment me les fournir

1. **Secrets** → à renseigner directement dans `cypress.env.json` (déjà ignoré par Git). Merci de **ne pas les coller dans le chat**.
2. **Comptes et données métier** → copier les modèles puis compléter :
   - `cypress/fixtures/accounts.example.json` → `cypress/fixtures/accounts.json`
   - `cypress/fixtures/institutional.example.json` → `cypress/fixtures/institutional.json`
   - `cypress/fixtures/oracles.example.json` → `cypress/fixtures/oracles.json`
   Les valeurs `null`, `A REMPLIR`, `A CONFIRMER` et `+2376XXXXXXXX` signalent un champ manquant.
3. **Règles de parcours et sélecteurs** → répondre aux sections **E** et **F** ci-dessous, ou compléter directement `cypress/support/selectors.json`.
4. Si certaines données ne doivent pas être versionnées, ajoutez les fichiers concernés à `.gitignore` et dites-le-moi : je les lirai en local uniquement.

### Cas particulier : secret TOTP (base32)

Le secret attendu est celui de l'application d'authentification (Google Authenticator, Authy, 1Password…), **pas** un code à 6 chiffres.

- **Où le trouver** : lors de l'activation du 2FA, l'application affiche souvent un lien `otpauth://totp/...?secret=XXXX` ou permet d'« exporter » / « transférer » le compte. Le paramètre `secret=` est la valeur base32 à coller (`A–Z`, `2–7`, généralement 16, 32 ou 52 caractères).
- **Si l'accès est perdu** : ré-enrôler le 2FA sur le compte (désactiver puis réactiver) et conserver le nouveau secret ; l'ancien ne fonctionnera plus.
- **Vérification côté projet** (sans jamais afficher le secret) :

```powershell
& "C:\Program Files\nodejs\node.exe" -e "const {generateTotp,decodeBase32}=require('./cypress/support/totp');const s=require('./cypress.env.json').TOTP_INDIVIDUEL_2FA;console.log('octets', decodeBase32(s).length, 'code', generateTotp(s))"
```

Si le code produit est accepté par l'application, le secret est le bon. Un base32 valide donne un nombre d'octets entier (10/20/32) ; sinon la commande signale le caractère fautif.

---

## Bloc A — Identifiants et secrets (`cypress.env.json`)

| Variable | Priorité | Utilisée pour | À remplir |
|---|---|---|---|
| `loginPhone` / `loginPassword` | P0 | Compte de repli `cy.loginAs()` tant que `accounts.json` n'existe pas (déjà présents, à confirmer) | ☐ |
| `PWD_INDIVIDUEL` | P0 | Persona `individuel` (dashboard, transferts) — **même mot de passe pour `individuel2FA`** | ☑ |
| `TOTP_INDIVIDUEL_2FA` | P0 si 2FA | **Secret TOTP base32** du compte `+237657042257` (AUTH-03/06). Pas un code à 6 chiffres : le secret reste dans `cypress.env.json` | ☑ |
| `PWD_ENTREPRISE` | P0 | Persona `entreprise` (bascule entreprise/agences) | ☐ |
| `PWD_BANCAIRE` | P0 | Persona `bancaire` (test « Ajouter un compte bancaire » absent) | ☐ |
| `PWD_AGENT_SIMPLE` | P1 | Persona `agentSimple` (dépôt, collecte, UBA, QR) | ☐ |
| `PWD_AGENT_GUICHET` | P1 | Persona `agentGuichet` (retrait sécurisé, caisse) | ☐ |
| `PWD_AGENT_ACCUEIL` | P1 | Persona `agentAccueil` (tickets, file d'attente) | ☐ |
| `PWD_ADMIN` | P2 | Persona `admin` (2FA admin, administration) | ☐ |
| `TOTP_ADMIN` | P0 si 2FA | Code TOTP de test pour `AUTH-03` / `AUTH-07` | ☐ |
| `API_BASE_URL` / `API_TOKEN` | P1 (optionnel) | Setup/cleanup des données par API (bloc G) | ☐ |

**Question A1** : le compte `688888881` actuellement configuré est-il toujours valide et **débloqué** ? (Un compte avait été bloqué pour trop de tentatives.) ☐ Oui ☐ Non → identifiant à utiliser : ______________

---

## Bloc B — Entités et données d'opération (`accounts.json` → `testData`)

### B1. Personas (une ligne par compte de test)

> B1 complète le bloc **A** : les champs non secrets des personas vont dans `accounts.json`, leurs mots de passe restent dans `cypress.env.json`.

| Persona | Login (format international `+237…`) | Type de compte | Entreprise | Agences (≥ 2 pour `entreprise`) | Solde initial | Plafond journalier | Compte bloqué ? | ☐ |
|---|---|---|---|---|---|---|---|---|
| `individuel` | | payment / individual | — | — | | | ☐ | ☐ |
| `individuel2FA` | `+237657042257` | payment / individual | — | — | | | ☐ | ☑ |
| `entreprise` | | payment / company | | | | | ☐ | ☐ |
| `bancaire` | | bank / company | | | | | ☐ | ☐ |
| `agentSimple` | | agent | | | | | ☐ | ☐ |
| `agentGuichet` | | counter | | guichet : ______ | | | ☐ | ☐ |
| `agentAccueil` | | reception | | file d'attente vide au départ | | | ☐ | ☐ |
| `admin` | | admin | | | | | ☐ | ☐ |

> Les mots de passe ne vont **pas** dans ce tableau : seul le nom de variable `passwordEnvVar` est conservé dans `accounts.json` (modèle fourni).

### B2. Données métier (`testData` dans `accounts.json`)

| Donnée | Format attendu | Utilisée pour | À remplir |
|---|---|---|---|
| Bénéficiaires @Money (2 minimum) | `+2376XXXXXXXX` | `SEND-01`, `BEN-*` | ☐ |
| Bénéficiaires Mobile Money (OM + MoMo) | `+2376XXXXXXXX` | `SEND-03`, `RECH-04/05` | ☐ |
| Bénéficiaire bancaire | `iban`, `bank`, `holder` | `SEND-04/05`, `PROF-07` | ☐ |
| Numéros OM / MoMo de test + soldes | `+237…`, montant | `RECH-04/05`, `SEND-03` | ☐ |
| Numéro **et** code d'agent retrait | valeurs exactes | `WDR-01`, `WDR-02` | ☐ |
| Référence wallet | identifiant | `RECH-08` | ☐ |
| Référence flotte | identifiant | `RECH-06` | ☐ |
| Justificatifs KYC (recto, verso, selfie, justificatif de domicile) | chemins de fichiers locaux | `DOC-01`, `ENR-*` | **Ignorés pour le profil individuel** (métier, 29/11) ; toujours requis pour `ENR-*` (entreprise, en pause) |
| Entreprise à enrôler | raison sociale, NIU, RCCM, téléphone du représentant légal | `ENR-01`, `ENR-04` | ☐ |
| Représentant légal **déjà** dans SmartPay | téléphone d'un compte existant | `ENR-02`, `ENR-05` (bloqués) | ☐ |

---

## Bloc C — Paiements institutionnels (`institutional.json`)

Pour **chacun** des 7 guichets, merci de fournir :

| Guichet | Identifiant contribuable valide | Type de taxe | Montant de test | Frais attendus | Libellé exact sur le reçu |
|---|---|---|---|---|---|
| DGI IMPOTS | | | 1 000 ? | | |
| MINESEC | | | 1 000 ? | | |
| GUICHET UNIQUE | | | 1 000 ? | | |
| OBC | | | 1 000 ? | | |
| CNPS | | | 1 000 ? | | |
| TRESOR FISCAL | | | 1 000 ? | | |
| RNF MINFI | | | 1 000 ? | | |

**Question C1** : le paiement institutionnel est-il possible depuis une persona client **et** depuis une persona agent (`AS-09`) ? ☐ Oui ☐ Non → préciser : ______________

---

## Bloc D — Oracles métier (`oracles.json`)

Sans ces règles, les tests ne peuvent vérifier que l'affichage, pas les montants.

| Règle | Valeur à fournir | À remplir |
|---|---|---|
| Devise : code, affichage, décimales, séparateur de milliers, arrondi | ex. `XAF`, `FCFA`, `0`, espace, arrondi au franc ? | ☐ |
| Frais — envoi @Money (paliers 0–5 000 / 5 001–50 000 / > 50 000) | montant ou formule par palier | ☐ |
| Frais — envoi Mobile Money, recharge, retrait, paiement institutionnel | montant ou formule | ☐ |
| Commission de collecte journalière | formule | ☐ |
| Plafonds : par opération, journalier, heure de reset | valeurs + message exact si dépassement | ☐ |
| Libellés exacts des statuts UI | `pending`, `success`, `failed`, `available` (mise à disposition) | ☐ |
| Message d'erreur « dépôt vers banque interdit » (`@Money` et `@fin`) | texte exact | ☐ |
| Message de compte bloqué /tentatives | texte exact | ☐ |
| Visibilité « Ajouter un compte bancaire » | paiement = visible, bancaire = absent (à confirmer) | ☐ |
| Format des dates/heures sur relevés et reçus | ex. `DD/MM/YYYY HH:mm`, fuseau | ☐ |

---

## Bloc E — Routes et sélecteurs (`selectors.json`)

Merci de relever les sélecteurs sur l'application (un `data-testid` stable est préférable aux classes Angular). Le registre actuel ne contient que la connexion ; tout le reste est `null` et `s()` lève une erreur explicite tant que ce n'est pas complété.

| Clé à renseigner | Élément à inspecter | Route / page | À remplir |
|---|---|---|---|
| `app.authenticatedShell` | Conteneur affiché uniquement après connexion | `/` | ☐ |
| `dashboard.sidebar` | Menu latéral | `/` | ☐ |
| `dashboard.balance` | Bloc solde | `/` | ☐ |
| `dashboard.quickActions` | Bloc actions rapides (+ bouton « Ajouter un compte bancaire ») | `/` | ☐ |
| `navbar.language` / `notifications` / `logout` | Contrôles de la barre supérieure | global | ☐ |
| `profile.*` | Vue/modification nom, téléphone, photo, mot de passe | à confirmer | ☐ |
| `beneficiaries.*` | Liste, ajout, suppression, bouton « Répéter » | à confirmer | ☐ |
| `transfer.*` | Formulaires envoi / recharge / retrait / demande de fonds | à confirmer | ☐ |
| `payments.institutional.*` | Liste des 7 guichets, champs, récapitulatif, reçu | à confirmer | ☐ |
| `agent.*` | Dépôt P2P, collecte, tickets, file d'attente, QR, stats | à confirmer | ☐ |

**Question E1** : pouvez-vous fournir la liste des routes exactes (hors `/auth/login` et `/`) : profil, bénéficiaires, demandes de fonds, opérations, transferts, guichets, espace agent, tickets/file d'attente ?

```
Route                         | Chemin
Profil                        | 
Bénéficiaires                 | 
Demandes de fonds             | 
Opérations / historique       | 
Transfert / recharge / retrait| 
Paiement institutionnel       | 
Espace agent (dashboard)      | 
Tickets / file d'attente      | 
```

---

## Bloc F — Règles de parcours et comportements attendus

Réponse courte par question suffit ; elle sera recopiée dans les specs et les fixtures.

| # | Question | Réponse |
|---|---|---|
| F1 | 2FA client : TOTP ou code SMS ? Un secret TOTP de test ou un code fixe existe-t-il ? | **TOTP** (application d'authentification, page `/auth/otp/check`). Compte 2FA fourni : `+237657042257`. **Secret base32 reçu le 06/12/2026** dans `TOTP_INDIVIDUEL_2FA` → AUTH-03/06 verts. |
| F2 | 2FA admin : le parcours est-il prévu identique au client ? Correctif planifié ? | |
| F3 | Désactivation 2FA : parcours et message de confirmation exacts ? | **Relevé dans le bundle de l'application** : profil → Sécurité → interrupteur 2FA → dialogue « Vérification 2FA » (statut « Actif ») → saisie du code TOTP → message « L'authentification à deux facteurs a été désactivée. » et interrupteur remis à l'arrêt. **Confirmé sur l'application le 06/12/2026** (AUTH-08 vert sur `+237652523131`). La spec reste **gated** par `RUN_2FA_DEACTIVATION="true"` + `PERSONA_2FA_DEACTIVATION` car la désactivation consomme l'état 2FA du compte. |
| F4 | Connexion téléphone : format exact accepté et pays par défaut du composant ? | |
| F5 | Y a-t-il un OTP sur les opérations (envoi, retrait, paiement) ? Code de test ? Durée de validité ? | |
| F6 | Matrice des permissions : qui peut ajouter un compte bancaire, faire un retrait, enrôler une entreprise ? | |
| F7 | Après une opération, le reçu est-il téléchargeable ? Format (PDF/HTML) et nom de fichier attendu ? | |
| F8 | « Répéter la transaction » : pré-remplit-il aussi le bénéficiaire et les frais ? | |
| F9 | Approbation/refus d'une demande de fonds : la demande doit-elle disparaître de la liste ? | |
| F10 | File d'attente agent accueil : comment la remettre à zéro entre deux tests ? | |
| F11 | Collecte journalière : peut-elle être rejouée le même jour ? Quel état initial attendu ? | |
| F12 | Montants maximaux autorisés sur l'environnement de test et mécanisme de remboursement ? | |

---

## Bloc G — Reset, API et exécution (optionnel mais recommandé)

| Info | Utilité | À remplir |
|---|---|---|
| Endpoint de reset / jeu de données de test par API | Isoler les specs et rejouer les scénarios `@money` | ☐ |
| `API_BASE_URL`, `API_TOKEN` | Idem (secrets dans `cypress.env.json`) | ☐ |
| Environnement dédié aux tests (différent de la preview partagée) ? | Éviter de casser les données des autres équipes | ☐ |
| Navigateur cible en CI | `edge` recommandé (Electron déprécié en Cypress 16) | ☐ |
| Fréquence d'exécution souhaitée | smoke à chaque commit / nuit / avant release | ☐ |
| Secrets CI disponibles (nom des variables) | Remplacement de `cypress.env.json` en pipeline | ☐ |

---

## Checklist — profil individuel (périmètre actif)

### V1 — authentification individuelle (données reçues le 29/11/2026, complétées le 04/12/2026)

- [x] Identifiant `+237688888881` (même login pour compte de paiement et compte bancaire).
- [x] `PWD_INDIVIDUEL` renseigné dans `cypress.env.json` ; `loginEmail` de repli : `lesline.youassi+88@afric.group`.
- [x] Connexion **simple sans 2FA** sur `individuel`.
- [x] **Compte 2FA dédié** `+237657042257` (même mot de passe `PWD_INDIVIDUEL`), page OTP `/auth/otp/check` relevée : 6 cases `input.afric-otp-input-box`, bouton `Continuer`, compte à rebours `[data-testid='totp-countdown']`.
- [x] **Secret TOTP base32** dans `TOTP_INDIVIDUEL_2FA` (reçu le 06/12/2026, base32 valide 32 caractères → 20 octets) : AUTH-03 et AUTH-06 sont verts. La génération TOTP (RFC 6238) est implémentée dans `cypress/support/totp.js` + tâche `cy.task('totp')`.
- [x] Format téléphone `+237…` confirmé ; repli automatique sur l'onglet Email si `@` (F4).
- [x] `app.authenticatedShell` relevé : `app-dashboard-layout` (avec sidebar, balance, quick actions, logout, profil) — voir `selectors.json`.
- [x] Compte non bloqué : 3 connexions réussies lors du run V1 (AUTH-01, AUTH-02, AUTH-04).
- [x] **F3** : parcours et message de désactivation relevés dans le bundle (`DASHBOARD.TWO_FA_SETUP.DISABLE_SUCCESS` = « L'authentification à deux facteurs a été désactivée. »).
- [x] **Compte 2FA sacrifiable** `+237652523131` (fourni le 06/12/2026, même mot de passe, 2FA confirmé actif), secret dans `TOTP_INDIVIDUEL_2FA_DEACTIVATION`, `RUN_2FA_DEACTIVATION="true"`, `PERSONA_2FA_DEACTIVATION="+237652523131"` → **AUTH-08 vert**. ⚠️ Le 2FA de ce compte est maintenant **désactivé** : rejouer AUTH-08 exige un ré-enrôlement et un nouveau secret. Ne pas jouer la désactivation sur `+237657042257` (compte des AUTH-03/06).
- [x] **Compte sacrifiable bloqué** pour AUTH-09 : `+237658583333` (bloqué le 06/12/2026). Réponse assertée : `État: BLOCKED` + raison « nombre maximum de tentatives » + support `1-833-833-3014` ; persona désignée par `PERSONA_BLOQUE`. Ne jamais le débloquer pour rejouer le scénario.

### V2 — dashboard et profil (terminée le 29/11/2026)

- [x] `dashboard.sidebar`, `dashboard.balance`, `dashboard.quickActions` renseignés.
- [x] Sélecteurs navbar/profil/documents relevés (E) : langue, notifications, profil (edit/cancel/save), sidebar, `/dashboard/verification`.
- [x] Devise **XAF** et format `4 238 633,00 XAF` confirmés ; plafond journalier visible. Aucun montant exact à fournir : la spec asserte le format et le cycle masquer/réafficher via l'icône œil.
- [x] Justificatifs KYC **ignorés par le métier** : `DOC-01` reste `it.skip`, pas de fichier à fournir.
- [x] Bascule FR → EN confirmée, avec persistance après reload (retour FR en fin de test).

### V3 — bénéficiaires et demandes de fonds

- [ ] 2 bénéficiaires @Money + 1 OM + 1 MoMo + 1 bancaire (B).
- [ ] Sélecteurs liste/ajout/suppression/répéter et demandes de fonds (E).
- [ ] Réponses F8 (répéter) et F9 (approbation/refus) ; règle de création d'une demande de test.

### V4 — transactions locales

- [ ] Numéros OM/MoMo de test, numéro **et** code d'agent retrait, wallet, flotte (B).
- [ ] Grille de frais complète, plafonds, statuts UI, messages d'erreur exacts (D).
- [ ] Réponses F5 (OTP) et F12 (montants/remboursement).

### V5 — paiement institutionnel

- [ ] `institutional.json` avec les 7 guichets (identifiant contribuable, type de taxe, montant, frais, libellé du reçu).
- [ ] Réponse F7 (format du reçu) et sélecteurs du parcours guichet (E).

> On ne fournit que le bloc de la vague en cours. Les autres profils (entreprise, agents, admin) n'ouvriront pas de nouveaux besoins de données avant la clôture du périmètre individuel.

---

## Référence globale — Lots 1 et 2 (en pause)

### Lot 1 (P0)

- [ ] **A** : `PWD_INDIVIDUEL`, `PWD_ENTREPRISE`, `PWD_BANCAIRE` renseignés dans `cypress.env.json`.
- [ ] **A** : compte de repli valide et non bloqué confirmé.
- [ ] **B** : `accounts.json` avec au moins `individuel`, `entreprise`, `bancaire` (logins réels).
- [ ] **D** : `oracles.json` avec devise + au moins un palier de frais + statuts + visibilité actions rapides.
- [ ] **E** : `app.authenticatedShell`, `dashboard.sidebar`, `dashboard.balance`, `dashboard.quickActions` renseignés.
- [ ] **F** : réponses F1 (2FA), F4 (format téléphone), F7 (reçu).

### Lot 2 (P0/P1)

- [ ] **B** : bénéficiaires @Money/OM/MoMo, agent retrait, wallet/flotte renseignés.
- [ ] **C** : 7 guichets institutionnels complets.
- [ ] **D** : grille de frais complète + plafonds + messages d'erreur exacts.
- [ ] **F** : réponses F5 (OTP), F8 (répéter), F9 (demandes de fonds), F12 (montants/remboursement).

## Ce que je peux faire sans attendre

- Maintenir et exécuter le socle : `smoke`, `auth/login`, `cy.loginAs()`, page objects et registre de sélecteurs.
- Écrire les squelettes `it.skip` des fonctionnalités ❌ / ⏳ / 🧩 avec leurs tickets.
- Préparer la spec data-driven des 7 guichets (elle se remplira dès réception de `institutional.json`).
- Compléter les page objects au fur et à mesure des sélecteurs que vous fournirez (bloc E).

> Dès que les cases **V1** (profil individuel) sont cochées, dites-le-moi : j'écris les specs d'authentification individuelle et je les exécute avec `& "C:\Program Files\nodejs\node.exe" "node_modules/cypress/bin/cypress" run --browser edge --spec "cypress/e2e/auth/**/*.cy.js"`.
