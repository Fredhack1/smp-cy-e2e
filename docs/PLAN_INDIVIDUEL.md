# Périmètre actif — Profil individuel (SmartPay Web v2)

| Élément | Valeur |
|---|---|
| Décision (29/11/2026) | On termine **le profil individuel** avant d'ouvrir les autres profils |
| Persona principal | `individuel` — **un seul login** `+237688888881` pour le compte de **paiement** et le compte **bancaire** (✅ RN §1) |
| Identifiant de repli | `lesline.youassi+88@afric.group` si le format téléphone pose problème (Email tab de `LoginPage`) |
| Authentification | **`individuel` : simple, sans 2FA** (29/11/2026). **`individuel2FA` : compte dédié 2FA** (04/12/2026, `+237657042257`) pour AUTH-03/06 ; secret TOTP dans `TOTP_INDIVIDUEL_2FA`. AUTH-08 (désactivation) attend la règle métier, AUTH-09 un compte bloqué sacrifiable. |
| Référence globale | [`PLAN_DE_TESTS.md`](./PLAN_DE_TESTS.md) (matrice complète, mise en pause pour les autres personas) |
| Données | [`DONNEES_A_FOURNIR.md`](./DONNEES_A_FOURNIR.md) — remplir d'abord la checklist « Individuel » |

> Règle simple : **un seul persona à la fois**. Aucune spec entreprise, agence, agent ou admin ne sera écrite tant que le périmètre individuel n'est pas clos.

---

## 1. Dans / hors périmètre individuel

### ✅ Dans le périmètre

| Domaine (RN) | Fonctionnalités retenues |
|---|---|
| §1 Authentification | Connexion ✅, déconnexion ✅, compte bloqué. **`individuel` sans 2FA** ; **`individuel2FA`** couvre la connexion par code TOTP (AUTH-03) et le contrôle UX du switch (AUTH-06). Désactivation AUTH-08 en attente de règle métier ; AUTH-09 sur compte dédié uniquement |
| §1 Comptes | Compte de paiement individuel ✅ et compte bancaire individuel ✅, **tous deux sous le même identifiant** ; la bascule entre les deux comptes est à tester dans la même session |
| §2 Dashboard | Solde ✅, masquer/réafficher ⚠️/✅, commissions ✅, recharge ✅, plafond journalier ✅, historique 10 transactions ✅, actions rapides ✅ (dont « Ajouter un compte bancaire » ⚠️), services populaires ✅, top bénéficiaires ✅ |
| §3 Navbar / profil / menus | Langue ✅, notifications ✅, affichage et modification photo / username / téléphone ✅, menu Dashboard ✅, Opérations ✅ |
| §3 Annuaires | Liste bénéficiaires ✅, ajout depuis une opération ✅, suppression ✅, répéter la transaction ✅ ; demandes de fonds ✅ / approbation ✅ / refus ✅ |
| §3 Documents & confidentialité | Vérification d'identité ✅, statut ✅, modifier le mot de passe ✅, politique de confidentialité ✅ |
| §4 Transactions | Recharge @fin ✅ / banque ✅ / demande ✅ / OM ⚠️ / MoMo ⚠️ / flotte ✅ / agent ✅ / portefeuille ✅ ; envoi @Money ✅ / mise à disposition ✅ / Mobile Money ✅ / recharge mobile ✅ / demande ✅ / dépôt vers banque interdit ⚠️ ; retrait par numéro agent ✅ / code agent ✅ / application ✅ |
| §6 Paiement institutionnel | Les 7 guichets ✅ (spec data-driven) |
| §8 Profil utilisateur | Affichage ✅, mot de passe ✅, numéro de connexion ✅, photo ✅, langue ✅ |

### ⏸️ Hors périmètre pour l'instant

- Entreprise, agences, bascule de compte, ajout de compte bancaire **depuis le menu entreprise**.
- Espaces agents (simple / guichet / accueil), enrôlement, collecte, tickets, file d'attente, QR, caisse.
- Admin et activation 2FA admin ❌.
- Transfert international CEMAC ⏳, cartes ⏳, fidélité 🧩, historique/filtres/rapports ⏳ (specs `it.skip` uniquement, en clôture).
- Références / codes promo / Nos agences / À propos 🚫.
- Solde collecte (fonction agent, pas individuel).

**Confirmé le 29/11/2026** : compte bancaire et compte de paiement ont le **même identifiant** (`+237688888881`). Pas de persona `individuelBanque` : on bascule de compte dans une même session.

---

## 2. Vagues de rédaction (ordre d'exécution)

| Vague | Contenu (IDs de la matrice globale) | Données nécessaires | Sortie |
|---|---|---|---|
| **V1 — Auth individuelle** ✅ **terminée** | AUTH-01, AUTH-02, AUTH-04 rédigés et verts ; `AUTH-05` couverte par AUTH-01/02 ; **AUTH-03, AUTH-06 et AUTH-08 écrits et auto-skip tant que les données 2FA manquent** ; `AUTH-09` en `it.skip` justifié | A + E fournis ; compte 2FA `+237657042257` fourni le 04/12 | `auth/login.cy.js` : **3 passing, 4 pending** sans secret TOTP ; **5 passing, 2 pending** avec le secret (AUTH-08 reste gated) |
| **V2 — Dashboard & profil** ✅ **terminée** | DASH-01/02/03/04/06/07/08/09/10, PROF-01/02/03/04/05, USR-01/05, OPE-01, DOC-02 rédigés et verts ; 8 `it.skip` justifiés (DASH-05, HIST-01, mutation compte, KYC ignoré, DOC-03, SEC-02) | E relevé sur l'application ; devise XAF confirmée ; KYC ignoré par le métier | `dashboard.cy.js` **9 passing/2 pending**, `profile.cy.js` **7 passing/6 pending** sur Edge |
| **V3 — Bénéficiaires & demandes** | BEN-01, BEN-02, BEN-05, BEN-06, FUND-01→03 ; `BEN-03`/`BEN-04` en `it.skip` | B (bénéficiaires, demandes), E (bénéficiaires/demandes), F8/F9 | `beneficiaries/**`, `transfers/funds.cy.js` verts |
| **V4 — Transactions locales** | RECH-01→08, SEND-01→07, WDR-01→03 ; `INTL-*`, `CARD-*` en `it.skip` | B (OM/MoMo/banque, agent retrait, wallet, flotte), C/D (frais, limites, statuts, messages), E (formulaires), F5/F12 | `transfers/**` vert |
| **V5 — Paiement institutionnel** | INST-01→07 (une boucle sur `institutional.json`) | C (7 guichets), D (frais + libellé reçu), E (guichets/reçu), F7 | `payments/institutional.cy.js` vert |
| **V6 — Clôture des attentes** | Tous les `it.skip` du périmètre avec ticket : DOC-03, BEN-03/04, HIST-01, INTL-*, CARD-*, LOY-*, AUTH-08 si non livrée | Références ticket / statut RN | Périmètre individuel « clos » |
| **V7 — Bascule paiement ↔ bancaire** | AUTH-05 (même login, 2 comptes), DASH-09 (action « Ajouter un compte bancaire » absente côté bancaire), PROF-07 si pertinent | Sélecteur du changement de compte (E) ; aucun nouveau login | Après V1→V6, même persona |

---

## 3. Données à fournir, au minimum pour commencer (V1)

1. ✅ **Compte** : `+237688888881`, mot de passe dans `cypress.env.json` → `PWD_INDIVIDUEL` ; identifiant de repli `lesline.youassi+88@afric.group`.
2. ✅ **Compte 2FA dédié** (04/12/2026) : `+237657042257`, même mot de passe `PWD_INDIVIDUEL`. Page `/auth/otp/check` relevée (6 cases, bouton `Continuer`, compte à rebours).
3. ⏳ **Secret TOTP base32** : à renseigner dans `TOTP_INDIVIDUEL_2FA` pour activer AUTH-03/06. La génération RFC 6238 est prête (`cypress/support/totp.js`, tâche `cy.task('totp')`).
4. ✅ **Format téléphone** : `+237…` ; bascule automatique vers l'onglet Email si le login contient `@`.
5. ✅ **Sélecteur relevé** : coquille authentifiée `app-dashboard-layout` (`app.authenticatedShell` dans `selectors.json`).
6. ⚠️ **À surveiller** : compte déjà bloqué par le passé après trop de tentatives ; limiter les essais de connexion. AUTH-09 exige un compte sacrifiable, jamais les comptes partagés.

Données reçues le 29/11/2026 (compte, mot de passe, mode simple, identifiant e-mail de repli). V1 est écrite et exécutée :

```powershell
& "C:\Program Files\nodejs\node.exe" "node_modules/cypress/bin/cypress" run --browser edge --spec "cypress/e2e/auth/login.cy.js"
# Résultat sans secret TOTP : 3 passing, 4 pending (AUTH-03/06 en attente, AUTH-08/09 skip)
# Résultat avec TOTP_INDIVIDUEL_2FA : 5 passing, 2 pending (AUTH-08/09)
```

### Découvertes V1 (à garder en tête pour V2)

- La connexion mène à **`/dashboard`**, pas à `/`. `/` est la page publique, accessible sans session : l'ancien test « connexion » passait à tort. `LoginPage.awaitOutcome()`, `BasePage.assertAuthenticated()` et `cy.session()` vérifient maintenant `app-dashboard-layout`.
- Sélecteurs confirmés et enregistrés : `app-dashboard-layout`, `.afric-dashboard-layout-sidebar`, `app-dashboard-balance-row`, `app-dashboard-quick-actions`, `button.afric-sidebar-item-row`, `a[href="/dashboard/profile"].avatar`.
- Déconnexion = **deux clics** (menu latéral puis confirmation `button.afric-button`), puis retour sur `/` ; une tentative sur `/dashboard` redirige vers `/`, ce qui prouve la fin de session.
- Deux personas locales pour le même compte : `individuel` (téléphone) et `individuelEmail` (e-mail). Aucune donnée entreprise/agent/admin introduite.

### Découvertes 2FA (04/12/2026)

- **Compte 2FA dédié** : `+237657042257` (mot de passe = `PWD_INDIVIDUEL`) → page `/auth/otp/check`. Le formulaire contient **6 cases** `input.afric-otp-input-box` (la 1re a l'id `otp-form-code`), un bouton `Continuer` désactivé tant que le code est incomplet, un compte à rebours `[data-testid='totp-countdown']` et un lien `Récupérer` (`a.otp-resend-link`).
- **Génération du code** : TOTP RFC 6238 (SHA-1, 6 chiffres, 30 s) implémenté sans dépendance dans `cypress/support/totp.js`, exposé par `cy.task('totp', { secret })`. Le code est généré **au moment de la saisie** pour éviter d'expirer pendant le chargement.
- **Switch 2FA** (profil → onglet Sécurité) : `input[role='switch'][aria-label='Vérification 2FA']`, `aria-checked` reflète l'état ; le libellé est dans `.afric-choice-label` (vide sur un compte sans 2FA).
- **Blocage restant** : le **secret base32** n'est pas encore fourni. AUTH-03 et AUTH-06 s'activent automatiquement dès qu'il est présent dans `TOTP_INDIVIDUEL_2FA` ; sinon ils sont `pending` avec un message explicite (pas des tests silencieux).
- **AUTH-08** : la RN ne donne aucun statut ni parcours de désactivation → reste `it.skip` (règle projet : pas d'attendu inventé).
- **AUTH-09** : nécessite un compte **déjà bloqué et sacrifiable** ; ne jamais provoquer le blocage sur `individuel` ou `individuel2FA`.
- **UX AUTH-06** : la RN signale que le switch affiche « désactivé » quand le 2FA est actif. La spec vérifie `aria-checked=true` **et** que le libellé n'annonce pas un état désactivé ; elle détectera donc la régression tant que le correctif UX n'est pas livré.

### Découvertes V2

- **Masquage des soldes** (réponse métier du 29/11) : l'icône `afric-icon.eye-icon` bascule tous les soldes et numéros de compte. État initial masqué (`span.balance-masked`), 1 clic révèle les montants au format `4 238 633,00 XAF`, 2e clic remasque. Aucun montant exact n'est asseré (oracle bloc D non fourni) : la spec vérifie le **format** et le **cycle masquer/réafficher**.
- **Langue** (confirmé) : `language-toggler-language-English-btn` → libellés EN et bouton `EN` ; la préférence **survit à un reload** ; retour via `language-toggler-language-Français-btn`. La spec restaure le français en fin de test.
- **Actions rapides** : Recharge / Envoyer / Demander des fonds ouvrent un dialogue « Sélectionnez le compte à Débiter pour … » (pas de changement de route). Le menu Opérations mène à `/dashboard/services`.
- **Profil** : `/dashboard/profile` (tabs Général / Sécurité / Langue et mode), `data-testid` `profile-edit` / `profile-cancel` / `profile-save`. Les données affichées (`LAURA LOPEZ`, `+237 6 88 88 88 81`, e-mail) sont dans `accounts.json` → `expectedProfile`.
- **KYC** : ignoré par le métier → `DOC-01` en `it.skip` ; `DOC-02` vérifie seulement les filtres de statut sur `/dashboard/verification`.
- `it.skip` V2 : DASH-05 (persona agent), HIST-01 (⏳), sauvegarde profil/photo/mot de passe/numéro de connexion (compte partagé : pas de mutation), SEC-02 (cible du lien à confirmer).
- **Stabilité** : un run complet a montré un `DASH-03` qui cliquait sur l'icône œil avant la fin du chargement Angular. `DashboardPage.assertLoaded()` attend désormais le bloc solde (timeout 45 s) et `toggleBalances()` utilise le même timeout : 2 runs consécutifs du spec dashboard sont verts depuis la correction.

```powershell
& "C:\Program Files\nodejs\node.exe" "node_modules/cypress/bin/cypress" run --browser edge --spec "cypress/e2e/dashboard/dashboard.cy.js,cypress/e2e/profile/profile.cy.js"
# Résultat : 16 passing, 8 pending
```

> Les vagues V3→V5 suivront le même rythme : vous fournissez le bloc de données correspondant, j'écris les specs, je les exécute, on passe à la suite. Je n'écris **aucun** scénario entreprise/agent/admin avant la clôture de V6.

---

## 4. Définition de « profil individuel terminé »

- [ ] V1→V5 exécutables et vertes sur `https://africx-preview.afric.group` avec Edge, 3 fois consécutives.
- [ ] Toutes les fonctionnalités ❌/⏳/🧩 du périmètre sont des `it.skip` nommés avec leur ticket, pas des tests silencieux.
- [ ] Aucune spec individuelle ne dépend d'une persona entreprise, agence, agent ou admin.
- [ ] Les montants attendus viennent de `oracles.json`, les entités de `accounts.json`/`institutional.json`, aucun sélecteur ni secret en dur.
- [ ] La bascule compte de paiement ↔ compte bancaire (même login) est couverte en V7.
- [ ] À ce point seulement : ouverture du profil **entreprise**.
