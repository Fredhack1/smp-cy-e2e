# Arborescence des specs

Un dossier par module de la release note SmartPay Web v2. Le `specPattern`
(`cypress/e2e/**/*.cy.{js,jsx,ts,tsx}`) ramasse automatiquement tout ce qui est déposé ici.

```
cypress/e2e/
├── auth/            # connexion, 2FA, mot de passe oublié, blocage de compte
├── smoke/           # disponibilité de l'environnement (sans connexion)
├── dashboard/       # tableau de bord, actions rapides, bascule entreprise / agence
├── profile/         # profil, paramètres du compte, sécurité
├── transfers/       # transferts Afrimoney, Mobile Money, international
├── payments/        # factures, guichet institutionnel (DGI, MINESEC, ...)
├── beneficiaries/   # bénéficiaires (ajout, modification, suppression)
├── account/         # comptes bancaires, wallet, flotte, relevés
├── agent/           # dépôt P2P, retrait sécurisé, collecte, guichet, file d'attente
└── admin/           # administration et activation 2FA
```

Les dossiers vides ne sont pas créés d'avance : le premier spec d'un module crée son dossier.

## Conventions

- Nommage : `<module>/<fonctionnalite>.cy.js` en français, ex. `transfers/envoi-afrimoney.cy.js`.
- Une spec ne contient jamais de sélecteur CSS : passer par un page object (`cypress/support/pages/`),
  lui-même alimenté par `cypress/support/selectors.json`.
- Connexion : `cy.loginAs('persona')` en `beforeEach`, jamais de login manuel.
  Les personas sont déclarées dans `cypress/fixtures/accounts.json` ; les mots de passe
  restent dans `cypress.env.json` (ignoré par Git) via `passwordEnvVar`.
  Périmètre actif : `individuel` (+ alias `individuelEmail`) ; les autres personas sont en pause.
- Fichiers de données locaux (non versionnés, hors secrets) : `accounts.json`, `institutional.json`,
  `oracles.json` — modèles fournis en `.example.json`.
