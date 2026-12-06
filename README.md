# Projet E2E Cypress - AfricX Preview

Projet de tests end-to-end automatisés avec [Cypress](https://www.cypress.io/) pour l'environnement de développement :

- **Base URL** : https://africx-preview.afric.group
- **Route de connexion** : `/auth/login`
- **Identifiants de test** : `cypress/fixtures/accounts.json` (personas) + secrets dans `cypress.env.json` → `PWD_INDIVIDUEL` (fichier ignoré par Git)
- **Commande de connexion** : `cy.loginAs('persona')`, avec repli sur `cy.login()` (`cypress/support/commands.js`)
- **Périmètre actif** : [`docs/PLAN_INDIVIDUEL.md`](docs/PLAN_INDIVIDUEL.md) — on termine le profil individuel avant les autres profils.
- **Plan de rédaction complet** : [`docs/PLAN_DE_TESTS.md`](docs/PLAN_DE_TESTS.md) (matrice globale, autres profils en pause).
- **Données à fournir** : [`docs/DONNEES_A_FOURNIR.md`](docs/DONNEES_A_FOURNIR.md) — commencer par la checklist « Individuel ».

> Suite à la release note SmartPay Web v2, les fonctionnalités ✅/⚠️ sont automatisables ; les fonctionnalités ❌/⏳/🚫 restent documentées en `it.skip` jusqu'à correction ou livraison.

## Prérequis

- [Node.js](https://nodejs.org/) (LTS recommandé) et npm installés
- Accès réseau à l'environnement cible

Vérifier les versions :

```powershell
node --version
npm.cmd --version
```

> Remarque : si PowerShell bloque `npm` à cause de la stratégie d'exécution des scripts, utilisez `npm.cmd` ou exécutez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Installation

Installer les dépendances du projet :

```powershell
npm.cmd install
```

Lors de la première installation, Cypress télécharge son binaire automatiquement. Pour vérifier l'installation :

```powershell
.\node_modules\.bin\cypress.cmd verify
```

## Structure du projet

```text
cypress/
  e2e/           # Scénarios de test E2E (*.cy.js)
  fixtures/      # Données de test statiques
  support/       # Commandes et configuration globales
cypress.config.js
```

## Lancer les tests

### Mode interactif (Cypress App)

```powershell
npm.cmd run cy:open
```

Puis sélectionner **E2E Testing**, choisir un navigateur et lancer un spec.

### Mode headless

```powershell
npm.cmd run cy:run
```

Lancer un spec spécifique :

```powershell
.\node_modules\.bin\cypress.cmd run --browser edge --spec "cypress/e2e/smoke/smoke.cy.js"
```

### Connexion

```powershell
.\node_modules\.bin\cypress.cmd run --browser edge --spec "cypress/e2e/auth/login.cy.js"
```

### Dashboard & profil (individuel, V2)

```powershell
.\node_modules\.bin\cypress.cmd run --browser edge --spec "cypress/e2e/dashboard/dashboard.cy.js,cypress/e2e/profile/profile.cy.js"
```

## Configuration

La configuration principale se trouve dans [`cypress.config.js`](cypress.config.js) :

- `baseUrl` : `https://africx-preview.afric.group`
- `specPattern` : `cypress/e2e/**/*.cy.{js,jsx,ts,tsx}`
- Captures d'écran en cas d'échec activées, vidéos désactivées par défaut

Adaptez les timeouts, viewports et retries selon les besoins du projet.
