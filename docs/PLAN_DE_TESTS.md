# Plan de rédaction des tests automatisés — SmartPay Web v2

| Élément | Valeur |
|---|---|
| Source fonctionnelle | `OneDrive - bjft.ca\Documents\Release notes\SmartPay Web v2 – Release Note.md` (version en test **20/11/2026**) |
| Projet | `C:\Users\TchindaAlfred\Documents\projet-smartpay-e2e` |
| Stack | Cypress **16.3.0**, JavaScript, navigateur **Edge** (`--browser edge`), `cy.session()` |
| Cible | `https://africx-preview.afric.group` |
| Données à fournir | [`docs/DONNEES_A_FOURNIR.md`](./DONNEES_A_FOURNIR.md) |
| Date du plan | 25/11/2026 |

> **Périmètre actif (29/11/2026)** : on termine le **profil individuel** avant les autres profils. Voir [`PLAN_INDIVIDUEL.md`](./PLAN_INDIVIDUEL.md) pour l'ordre d'exécution et la checklist réduite. La matrice ci-dessous reste la référence complète ; les parties entreprise, agents et admin sont **en pause**.

---

## 1. Règle de conversion des statuts de la release note

| Statut RN | Décision d'automatisation | Traitement dans le code |
|---|---|---|
| ✅ Succès complet | Test de régression E2E à part entière | `it(...)` avec assertions positives (UI **et** valeurs métier quand l'oracle est fourni) |
| ⚠️ Succès partiel | Test ciblé sur l'anomalie signalée | `it('...', { tags: ['@ux'] }, ...)` ; assertion sur le comportement **attendu corrigé**, avec ticket de suivi en commentaire |
| ❌ Échec critique | **Non automatisable tant que le correctif n'est pas livré** | `it.skip('BLOQUÉ ...', ...)` + ticket ; ne jamais écrire une assertion qui valide le bug comme « normal » |
| 🚫 Non testable | Hors périmètre E2E | Aucun spec ; simple mentions dans la matrice |
| ⏳ / 🧩 / 🔄 En attente ou en cours | Spec préparée mais désactivée | `it.skip('EN ATTENTE ...', ...)` ; activation dès livraison |
| Case sans statut (ex. désactivation 2FA) | À préciser avant rédaction | Question notée dans le bloc F du formulaire de données |

> Principe : un test qui ne peut pas échouer n'a aucune valeur. Tant qu'une règle de calcul (frais, plafond, statut) ou un sélecteur n'est pas fourni, la spec reste un squelette explicite — jamais une assertion « fourre-tout ».

---

## 2. Priorités et lots

| Priorité | Périmètre | Lot |
|---|---|---|
| **P0** | Socle connexion, dashboard, profil, transferts/retraits, recharge, paiements institutionnels | Lot 1 + Lot 2 |
| **P1** | Bénéficiaires, demandes de fonds, documents, espaces agents, statistiques | Lot 3 |
| **P2** | 2FA admin, désactivation 2FA, fidélité, cartes, transfert international CEMAC, fonctionnalités ❌ | Lot 4 |

| Lot | Contenu | Données bloquantes | Livrable |
|---|---|---|---|
| **Lot 0 — Socle** (en place) | Config Cypress, `cy.loginAs()` + `cy.session()`, page objects `LoginPage`/`DashboardPage`, registre de sélecteurs, fixtures `*.example.json`, specs `smoke` et `auth/login` | Aucune (repli `cypress.env.json`) | Base exécutable |
| **Lot 1 — Auth / dashboard / profil** | AUTH-01→09, DASH-01→10, PROF-01→07 | Blocs **A**, **B** (personas), **E** (sélecteurs dashboard/navbar), **D** (format solde) | ~25 scénarios P0 |
| **Lot 2 — Transactions & institutionnels** | RECH-*, SEND-*, WDR-*, INST-01→07 | Blocs **B** (bénéficiaires, agents), **C** (guichets), **D** (frais/limits/statuts), **F** (règles OTP) | ~25 scénarios, dont 7 data-driven |
| **Lot 3 — Espaces agents & annuaires** | ENR-*, AG-*, TICKET-*, QUEUE-*, BEN-*, FUND-*, DOC-*, STAT-* | Blocs **A** (3 personas agent), **B**, **C**, **E** | ~40 scénarios P1 |
| **Lot 4 — Attente / bloqué** | AUTH-07/08, INTL-*, CARD-*, LOY-*, tous les ❌ | Correctifs livrés + données métier | Specs `it.skip` + tickets |
| **Lot 5 — CI & stabilisation** | Tags, parallélisation, secrets CI, rapport, retries ciblés | Bloc **G** | Suite exécutable en CI |

---

## 3. Matrice de couverture (release note → scénarios)

Légende des données : **A** = comptes/secrets, **B** = entités de test, **C** = données métier par guichet, **D** = oracles (frais, limites, libellés), **E** = routes/sélecteurs, **F** = règles de parcours, **G** = reset/CI. Voir §6 et le formulaire de données.

### 3.1 Authentification & gestion de compte (RN §1)

| ID | Fonctionnalité (statut RN) | Scénario automatisé | Données | Attendu | Lot |
|---|---|---|---|---|---|
| AUTH-01 | Connexion ✅ | `cy.loginAs('individuel')` depuis `/auth/login` (identifiant email) | A, E | URL ≠ `/auth/login`, coquille authentifiée visible | 1 |
| AUTH-02 | Connexion ✅ | Idem avec identifiant téléphone `+237…` (onglet Téléphone, sélecteur pays) | A, E | Session ouverte ; composant `afric-phone-input` correctement initialisé | 1 |
| AUTH-03 | Connexion avec 2FA ✅ | `cy.loginAs('individuel2FA')` : login + code TOTP généré par `cy.task('totp')` au moment de la saisie | A, F | Accès au dashboard après code valide (✅ 06/12/2026) | 1 |
| AUTH-04 | Déconnexion ✅ | Menu → Déconnexion | E | Retour `/auth/login`, cookie/session invalidé | 1 |
| AUTH-05 | Comptes bancaire/paiement, entreprise/individuel ✅ | 4 personas → connexion + contrôle du type de compte affiché | A, E | Type et titulaire cohérents avec la persona | 1 |
| AUTH-06 | Activation 2FA client ⚠️ UX | Profil → Sécurité : `aria-checked=true`, dialogue 2FA avec statut « Actif » et libellé de désactivation, sans mutation | A, F | Le client voit que le 2FA est actif (✅ 06/12/2026) | 1 |
| AUTH-07 | Activation 2FA admin ❌ | `it.skip` + ticket | — | En attente de correctif | 4 |
| AUTH-08 | Désactivation 2FA (sans statut) | Profil → Sécurité → dialogue 2FA → code TOTP ; **gated** `RUN_2FA_DEACTIVATION` + `PERSONA_2FA_DEACTIVATION` (compte sacrifiable) | F | Message « L'authentification à deux facteurs a été désactivée. » + switch à l'arrêt (✅ 06/12/2026) | 1 |
| AUTH-09 | Sécurité (hors RN, risque connu) | Compte sacrifiable déjà bloqué (`PERSONA_BLOQUE`) : aucune session, message `État: BLOCKED` | A, F | Blocage refusé + message support (✅ 06/12/2026) ; **ne jamais débloquer ni rejouer sur un compte partagé** | 1 |

### 3.2 Tableau de bord (RN §2)

| ID | Fonctionnalité (statut RN) | Scénario automatisé | Données | Attendu | Lot |
|---|---|---|---|---|---|
| DASH-01 | Affichage du solde ✅ | Connexion → lecture du solde | A, D, E | Montant formaté conforme à l'oracle (devise, séparateur) | 1 |
| DASH-02 | Masquer le solde ⚠️ UX | Clic masquer → réafficher ✅ | E | Valeur masquée puis restaurée ; contrôle UX attendu | 1 |
| DASH-03 | Affichage des commissions ✅ | Lecture du bloc commissions | D, E | Montant/format conformes à l'oracle | 1 |
| DASH-04 | Recharge ✅ | Action Recharge depuis le dashboard → écran dédié | E | Navigation et pré-remplissage corrects | 1 |
| DASH-05 | Solde collecte ✅ | Lecture du bloc collecte (persona agent) | A, D, E | Valeur cohérente avec les opérations de collecte | 3 |
| DASH-06 | Plafond journalier ✅ | Lecture du plafond | A, D, E | Valeur et format conformes à la persona | 1 |
| DASH-07 | Historique 10 dernières transactions ✅ | Lecture de la liste | B, D, E | Exactement 10 lignes max, ordre anti-chronologique, statuts connus | 1 |
| DASH-08 | Actions rapides : Envoyer / Demander / Recharge ✅ | Clic sur chaque action | E | Navigation vers le bon parcours | 1 |
| DASH-09 | Ajouter un compte bancaire ⚠️ | Comparer compte de paiement vs compte bancaire | A, D, E | Visible pour paiement, **absent** pour bancaire (anomalie RN) | 1 |
| DASH-10 | Services populaires ✅ / Top bénéficiaires ✅ | Présence et cohérence des listes | B, E | Tuiles et bénéficiaires attendus affichés | 1 |

### 3.3 Profil, sécurité et menus (RN §3)

| ID | Fonctionnalité (statut RN) | Scénario automatisé | Données | Attendu | Lot |
|---|---|---|---|---|---|
| PROF-01 | Préférence de langue ✅ | Bascule FR → EN (puis retour) | E | Libellés traduits, préférence persistée | 1 |
| PROF-02 | Notifications ✅ | Ouverture du panneau | B, E | Liste des notifications cohérente | 1 |
| PROF-03 | Profil : affichage ✅ | Ouverture « Mon profil » | A, E | Photo, username, téléphone affichés | 1 |
| PROF-04 | Profil : modification photo / username / téléphone ✅ | Modification contrôlée puis restauration | B, E | Sauvegarde effective, valeur relue | 1 |
| PROF-05 | Menu latéral Dashboard ✅ | Clic menu → `/` | E | Navigation correcte | 1 |
| PROF-06 | Changer de compte ✅ | Bascule entreprise ↔ agence (≥ 2 agences) | A, E | Liste des entreprises/agences, compte actif mis à jour | 1 |
| PROF-07 | Ajouter un compte bancaire (menu) ✅ | Ouverture du formulaire | E | Formulaire accessible, validation des champs | 3 |
| OPE-01 | Opérations ✅ | Ouverture du module Opérations | E | Liste chargée | 3 |
| HIST-01 | Historique transactions ⏳ + filtres ⏳ + rapports ⏳ | `it.skip` data-driven | E | En attente de livraison | 4 |
| BEN-01 | Liste des bénéficiaires ✅ | Ouverture de la page | B, E | Liste conforme aux fixtures | 3 |
| BEN-02 | Ajout depuis une page d'opération ✅ | Ajout d'un bénéficiaire pendant un envoi | B, E | Bénéficiaire créé et sélectionnable | 3 |
| BEN-03 | Ajout depuis la page Bénéficiaires ❌ | `it.skip` + ticket | — | En attente de correctif | 4 |
| BEN-04 | Modifier un bénéficiaire ❌ | `it.skip` + ticket | — | En attente de correctif | 4 |
| BEN-05 | Supprimer un bénéficiaire ✅ | Suppression d'un bénéficiaire de test | B, E | Retiré de la liste | 3 |
| BEN-06 | Répéter la transaction ✅ | Depuis l'historique | B, D, E | Formulaire pré-remplis avec les mêmes données | 3 |
| FUND-01 | Liste des demandes de fonds ✅ | Ouverture de la liste | B, E | Demandes en attente affichées | 3 |
| FUND-02 | Approbation de fonds ✅ | Approuver une demande de test | B, F | Statut « approuvée », destinataire crédité | 3 |
| FUND-03 | Refus de fonds ✅ | Refuser une demande de test | B, F | Statut « refusée », aucun crédit | 3 |
| DOC-01 | Vérification d'identité ✅ | Dépôt des 4 justificatifs (`kycDocuments`) | B, E | Documents acceptés, statut mis à jour | 3 |
| DOC-02 | Statut de vérification ✅ | Lecture du statut | B, E | Libellé exact conforme à l'oracle | 3 |
| DOC-03 | Télécharger le récap ❌ | `it.skip` + ticket | — | En attente de correctif | 4 |
| SEC-01 | Modifier le mot de passe ✅ | Changement contrôlé puis restauration | A, F | Connexion avec le nouveau mot de passe | 3 |
| SEC-02 | Politique de confidentialité ✅ | Ouverture de la page | E | Contenu accessible | 3 |
| REF-01/03 | Liste de référencements / copier code / codes promo 🚫 | Hors périmètre | — | — | — |
| INF-01/02 | Nos agences / À propos 🚫 | Hors périmètre | — | — | — |

### 3.4 Transactions (RN §4)

| ID | Fonctionnalité (statut RN) | Scénario automatisé | Données | Attendu | Lot |
|---|---|---|---|---|---|
| RECH-01 | Recharge depuis @fin ✅ | Montant → confirmation | B, D, F | Solde crédité, frais conformes | 2 |
| RECH-02 | Recharge depuis ma banque ✅ | Montant → confirmation | B, D, F | Solde crédité, référence bancaire conservée | 2 |
| RECH-03 | Demande de fonds ✅ | Création d'une demande | B, F | Demande visible dans FUND-01 | 2 |
| RECH-04 | Recharge par OM ⚠️ | Parcours + anomalie UX | B, D, F | Montant crédité ; écart UX documenté | 2 |
| RECH-05 | Recharge par MoMo ⚠️ | Parcours + anomalie UX | B, D, F | Idem OM | 2 |
| RECH-06 | Recharge par flotte ✅ | Code flotte → confirmation | B, D, F | Solde crédité | 2 |
| RECH-07 | Recharge par Agent ✅ | Numéro agent → confirmation | B, D, F | Solde crédité, agent débité | 2 |
| RECH-08 | Depuis mon portefeuille ✅ | Transfert portefeuille → compte | B, D, F | Solde crédité, portefeuille débité | 2 |
| SEND-01 | @fric Money / @Money ✅ | Envoi à un bénéficiaire @Money | B, D, F | Montant + frais débités, transaction en succès | 2 |
| SEND-02 | Mise à disposition ✅ | Envoi en mode « mise à disposition » | B, D, F | Statut « disponible », retrait possible | 2 |
| SEND-03 | Mobile Money ✅ | Envoi OM et MoMo | B, D, F | Montant destinataire, frais conformes | 2 |
| SEND-04 | @Money → banque ⚠️ action interdite | Tentative d'envoi vers IBAN | D, F | Action refusée avec message attendu, aucun débit | 2 |
| SEND-05 | @fin → banque ⚠️ action interdite | Idem depuis @fin | D, F | Idem SEND-04 | 2 |
| SEND-06 | Recharge mobile ✅ | Numéro +montant → confirmation | B, D, F | Crédit téléphonique, reçu généré | 2 |
| SEND-07 | Demande de fonds depuis envoi ✅ | Création | B, F | Demande créée et visible | 2 |
| WDR-01 | Retrait via numéro agent ✅ | Retrait avec `withdrawalAgentNumber` | B, D, F | Agent débité, solde client débité, reçu | 2 |
| WDR-02 | Retrait via code agent ✅ | Retrait avec `withdrawalAgentCode` | B, D, F | Idem WDR-01 | 2 |
| WDR-03 | Retrait via Application ✅ | Retrait depuis le portefeuille | B, D, F | Solde débité, statut succès | 2 |
| INTL-01→06 | CEMAC : MM, banque, @fric, mandat, recharge, demande ⏳ | `it.skip` × 6 | — | En attente de livraison | 4 |

### 3.5 Cartes (RN §5)

| ID | Fonctionnalité | Scénario | Données | Attendu | Lot |
|---|---|---|---|---|---|
| CARD-01→03 | Boutique / recharge / liste de cartes ⏳ | `it.skip` × 3 | — | En attente de livraison | 4 |

### 3.6 Paiement institutionnel (RN §6)

| ID | Fonctionnalité (statut RN) | Scénario automatisé | Données | Attendu | Lot |
|---|---|---|---|---|---|
| INST-01 | DGI IMPOTS ✅ | `institutional.json` → parcours data-driven | C, D, E | Montant, frais, libellé du reçu, statut | 2 |
| INST-02 | MINESEC ✅ | Idem | C, D, E | Idem | 2 |
| INST-03 | GUICHET UNIQUE ✅ | Idem | C, D, E | Idem | 2 |
| INST-04 | OBC ✅ | Idem | C, D, E | Idem | 2 |
| INST-05 | CNPS ✅ | Idem | C, D, E | Idem | 2 |
| INST-06 | TRESOR FISCAL ✅ | Idem | C, D, E | Idem | 2 |
| INST-07 | RNF MINFI ✅ | Idem | C, D, E | Idem | 2 |

> Une seule spec `payments/institutional.cy.js` avec boucle sur `gateways` : 7 cas générés automatiquement dès que le fichier est rempli.

### 3.7 Espaces agents (RN §7)

**Enrôlement (commun aux 3 espaces)** — données : A (personas agent), B (`companyEnrollment`, `kycDocuments`), E.

| ID | Fonctionnalité (statut RN) | Scénario | Décision | Lot |
|---|---|---|---|---|
| ENR-01 | Compte bancaire entreprise — nouveau compte ✅ | Création complète (NIU, RCCM, représentant, KYC) | `it(...)` | 3 |
| ENR-02 | Compte bancaire entreprise — représentant légal existant ❌ | `it.skip` + ticket | Bloqué | 4 |
| ENR-03 | Compte bancaire individuel ✅ | Création complète | `it(...)` | 3 |
| ENR-04 | Compte paiement entreprise — nouveau compte ✅ | Création complète | `it(...)` | 3 |
| ENR-05 | Compte paiement entreprise — représentant existant ❌ | `it.skip` + ticket | Bloqué | 4 |
| ENR-06 | Compte paiement individuel ✅ | Création complète | `it(...)` | 3 |

**Agent simple (RN §7.1)**

| ID | Fonctionnalité (statut RN) | Scénario | Décision | Lot |
|---|---|---|---|---|
| AS-01 | Dépôt P2P ✅ | Dépôt sur un compte client | `it(...)` | 3 |
| AS-02 | Retrait ❌ (autorisation backend) | `it.skip` + ticket | Bloqué | 4 |
| AS-03 | Collecte journalière ✅ | Collecte puis contrôle du solde collecte | `it(...)` | 3 |
| AS-04 | Opération UBA — envoi ✅ | Envoi UBA | `it(...)` | 3 |
| AS-05 | Opération UBA — paiement au guichet ✅ | Paiement | `it(...)` | 3 |
| AS-06 | Décharge de mandat SmartPay → SmartPay ✅ | Décharge | `it(...)` | 3 |
| AS-07 | Décharge @fric remit → SmartPay ❌ | `it.skip` + ticket | Bloqué | 4 |
| AS-08 | Relevé de compte ❌ | `it.skip` + ticket | Bloqué | 4 |
| AS-09 | Paiement institutionnel ✅ | Reprend `payments/institutional.cy.js` avec la persona agent | `it(...)` | 3 |
| AS-10 | Dépôt OM / MoMo ❌ ; retrait OM / MoMo ❌ | `it.skip` × 2 | Bloqué | 4 |
| AS-11 | QR statique ✅ / dynamique ✅ | Génération + lecture/validation du QR | `it(...)` × 2 | 3 |
| AS-12 | Dashboard : solde, stats transactions/dépôt/retraits, graphe, notifications ✅ | Assertions sur blocs | `it(...)` | 3 |
| AS-13 | Opération et collecte ⏳ | `it.skip` | En attente | 4 |
| AS-14 | Historique ✅, filtres ✅, recherche ✅ | Table data-driven | `it(...)` | 3 |
| AS-15 | Visualiser une transaction ⚠️ ; télécharger le reçu ⚠️ | Tests ciblés sur l'écart UX | `it(...)` × 2 `@ux` | 3 |
| AS-16 | Obtenir un relevé de compte ✅ | Téléchargement/affichage | `it(...)` | 3 |

**Agent de guichet (RN §7.2)**

| ID | Fonctionnalité (statut RN) | Scénario | Décision | Lot |
|---|---|---|---|---|
| AG-01 | Dépôt P2P ✅ | Dépôt | `it(...)` | 3 |
| AG-02 | Retrait sécurisé ✅ / code de retrait ✅ | Retrait avec code | `it(...)` × 2 | 3 |
| AG-03 | Remise chèque ❌ ; relevé de compte ❌ | `it.skip` × 2 + tickets | Bloqué | 4 |
| AG-04 | Réceptionner des fonds collectés ✅ | Réception depuis la collecte agent simple | `it(...)` | 3 |
| AG-05 | UBA — envoi ✅ / paiement au guichet ✅ | `it(...)` × 2 | `it(...)` | 3 |
| AG-06 | QR statique ✅ / dynamique ✅ | `it(...)` × 2 | `it(...)` | 3 |
| AG-07 | Opération de caisse ⏳ | `it.skip` | En attente | 4 |
| AG-08 | Stats transactions (historique, filtres, recherche, œil ⚠️, reçu ⚠️, relevé ✅) | Reprend AS-14→16 avec la persona guichet | `it(...)` | 3 |

**Agent d'accueil (RN §7.3)**

| ID | Fonctionnalité (statut RN) | Scénario | Décision | Lot |
|---|---|---|---|---|
| AA-01 | Création de tickets ✅ | Création + numéro de ticket | `it(...)` | 3 |
| AA-02 | Gestion de file d'attente ✅ | File vide au départ → appel/reset | `it(...)` | 3 |
| AA-03 | Historiques & relevés ⏳ | `it.skip` | En attente | 4 |
| AA-04 | Espace de profil ✅ | Reprend PROF-03/04 | `it(...)` | 3 |

### 3.8 Profils (RN §8)

| ID | Fonctionnalité (statut RN) | Scénario | Données | Lot |
|---|---|---|---|---|
| USR-01 | Afficher les informations ✅ | Ouverture profil | A, E | 1 |
| USR-02 | Modifier le mot de passe ✅ | Cf. SEC-01 | A, F | 3 |
| USR-03 | Modifier le numéro de connexion ✅ | Changement contrôlé puis restauration | A, F | 3 |
| USR-04 | Modifier la photo ✅ | Upload contrôlé puis restauration | B, E | 3 |
| USR-05 | Changer la langue ✅ | Cf. PROF-01 | E | 1 |

### 3.9 Programme de fidélité (RN §9)

| ID | Fonctionnalité (statut RN) | Scénario | Décision | Lot |
|---|---|---|---|---|
| LOY-01 | Historique des points 🧩 | `it.skip` | En cours de test | 4 |
| LOY-02 | Conversion des points en argent 🧩 | `it.skip` | En cours de test | 4 |

---

## 4. Organisation du code

```text
cypress/
├── e2e/
│   ├── smoke/           # disponibilité de l'environnement
│   ├── auth/            # AUTH-*
│   ├── dashboard/       # DASH-*
│   ├── profile/         # PROF-*, SEC-*, USR-*
│   ├── beneficiaries/   # BEN-*
│   ├── account/         # ajout de compte bancaire, bascule, relevés
│   ├── transfers/       # RECH-*, SEND-*, WDR-*, FUND-*
│   ├── payments/        # INST-01→07 (data-driven)
│   ├── agent/           # ENR-*, AS-*, AG-*, AA-*
│   └── admin/           # AUTH-07/08, 2FA, fidélité, cartes (skip)
├── fixtures/
│   ├── accounts.json          ← à fournir (blocs A/B)
│   ├── institutional.json     ← à fournir (bloc C)
│   ├── oracles.json           ← à fournir (bloc D)
│   └── *.example.json         ← modèles versionnés
└── support/
    ├── commands.js            # cy.loginAs(persona), cy.login() déprécié
    ├── personas.js            # résolution side-Node, aucun secret
    ├── selectors.{js,json}    # registre central, s('key') / isPending('key')
    └── pages/                 # BasePage, LoginPage, DashboardPage, …
```

**Conventions de rédaction**

1. Un dossier par module de la release note ; un fichier par parcours métier, pas un fichier géant.
2. Aucun sélecteur en dur dans une spec : `s('dashboard.balance')`. Si la clé vaut `null`, `s()` lève une erreur explicite (`selectors.json` → `_pending`).
3. Aucun secret dans le dépôt : mots de passe/TOTP uniquement dans `cypress.env.json` (ignoré) ou secrets CI, référencés par `passwordEnvVar` / `totpEnvVar`.
4. Connexion unique via `cy.loginAs('persona')` ; `cy.session()` évite de rejouer les logins et protège les comptes sensibles.
5. Les montants attendus viennent de `oracles.json`, jamais de valeurs codées en dur dans la spec.
6. Les cas data-driven (7 guichets, personas, bénéficiaires) utilisent `cy.fixture()` + boucle.
7. Tags : `@smoke`, `@regression`, `@ux`, `@blocked`, `@money`. Les scénarios `@money` ne tournent que sur l'environnement de test dédié.
8. Les scénarios ❌/⏳/🧩 sont `it.skip(...)` avec la référence du ticket dans le titre ; lever le skip fait partie de la définition de done du correctif.

---

## 5. Données nécessaires — résumé des blocs

| Bloc | Contenu | Fichier à remplir | Priorité |
|---|---|---|---|
| **A** | Identifiants/personas + secrets (PWD_*, TOTP_ADMIN), compte de repli | `cypress.env.json` (secrets) + `cypress/fixtures/accounts.json` | P0 |
| **B** | Bénéficiaires, numéros OM/MoMo, agents retrait, wallet/flotte, KYC, entreprise à enrôler | `cypress/fixtures/accounts.json` → `testData` | P0 (Lot 2) / P1 (Lot 3) |
| **C** | 7 guichets institutionnels (identifiant contribuable, type taxe, montant, frais, libellé reçu) | `cypress/fixtures/institutional.json` | P0 |
| **D** | Oracles : devise/format, grilles de frais, plafonds, statuts, messages exacts, visibilité actions rapides | `cypress/fixtures/oracles.json` | P0 |
| **E** | Routes exactes et sélecteurs stables (`data-testid` de préférence) | `cypress/support/selectors.json` | P0 |
| **F** | Règles de parcours : 2FA (TOTP/SMS, secret de test), OTP, permissions par rôle, messages d'erreur, conditions de reset | Formulaire [`DONNEES_A_FOURNIR.md`](./DONNEES_A_FOURNIR.md) §F | P0 |
| **G** | Reset/API (optionnel mais recommandé), navigateur CI, secrets CI, planning | Formulaire §G | P1 |

> **Chemin critique : blocs A + D + E.** Sans eux, les specs de Lot 1 ne peuvent pas encore être exécutées. Les blocs B/C/F sont nécessaires avant d'écrire le Lot 2.

---

## 6. Définition de done d'un scénario

- [ ] Le scénario porte un ID de la matrice §3 et le statut RN d'origine est indiqué en commentaire.
- [ ] Il échoue si la fonctionnalité régresse (assertions sur valeurs métier, pas seulement « la page s'affiche »).
- [ ] Il utilise `cy.loginAs()` et les fixtures/oracles ; aucun secret ni sélecteur en dur.
- [ ] Il passe 3 fois consécutives sur `https://africx-preview.afric.group` avec `--browser edge`.
- [ ] Les données qu'il modifie sont restaurées ou isolées (reset/compte dédié).
- [ ] Les cas ❌/⏳ restent `it.skip` avec un ticket ; aucune assertion ne valide le comportement buggé comme attendu.

---

## 7. Risques et points d'attention

| Risque | Mitigation |
|---|---|
| Compte bloqué pour trop de tentatives (déjà observé) | `cy.session()`, persona dédiée, `knownLocked: true` dans `accounts.json`, éviter les retries sur auth |
| Composant Angular `afric-phone-input` récalcitrant au clavier | Injection native `input/change/blur` + numéro international complet dans `LoginPage` |
| 2FA / OTP par SMS | Secret TOTP de test ou code OTP déterministe à fournir (bloc F) ; sinon 2FA en `it.skip` |
| Opérations financières réelles | Comptes sandbox, petits montants, reset/remboursement définis (bloc G) ; tags `@money` |
| Données partagées entre specs (bénéficiaires, file d'attente, solde) | Fixtures avec données uniques par spec ou reset applicatif/API |
| Angular async (bouton submit désactivé, sélecteurs chargeant tard) | `should('be.visible')`, timeouts explicites, `requestSubmit` si nécessaire |
| Environnement preview instable | `retries.runMode = 0` pour l'instant ; stabiliser avant d'activer les retries ciblés |
