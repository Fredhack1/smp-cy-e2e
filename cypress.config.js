const { defineConfig } = require("cypress");
const { loadPersonas } = require("./cypress/support/personas");
const { generateTotp } = require("./cypress/support/totp");

module.exports = defineConfig({
  e2e: {
    baseUrl: "https://africx-test.afric.group",
    specPattern: "cypress/e2e/**/*.cy.{js,jsx,ts,tsx}",
    supportFile: "cypress/support/e2e.js",
    viewportWidth: 1280,
    viewportHeight: 720,
    defaultCommandTimeout: 10000,
    pageLoadTimeout: 180000,
    // L'environnement de test distant sert un CSS de ~1,6 Mo avec une latence
    // très variable (17 s à plus de 3 min observés le 06/12/2026). Le délai
    // étendu évite des échecs de chargement sans rapport avec l'application.
    // Les CDN tiers (polices, FontAwesome, OneSignal) ne doivent pas bloquer
    // l'événement `load` : ils sont hors périmètre fonctionnel des tests.
    blockHosts: [
      "cdnjs.cloudflare.com",
      "fonts.googleapis.com",
      "fonts.gstatic.com",
      "*.onesignal.com",
    ],
    video: false,
    screenshotOnRunFailure: true,
    retries: {
      runMode: 0,
      openMode: 0,
    },
    setupNodeEvents(on, config) {
      const { source, defaultPersona, personas, warnings } = loadPersonas(config.env || {});

      warnings.forEach((warning) => console.warn(`[personas] ${warning}`));

      // Génère un code TOTP à partir du secret base32 stocké dans cypress.env.json.
      // La valeur du secret n'est jamais renvoyée ni journalisée.
      on("task", {
        totp({ secret, timestamp, digits }) {
          return generateTotp(secret, { timestamp, digits });
        },
      });

      // Exposé aux specs via cy.env(["personas", "defaultPersona"]).
      // Contient uniquement les identifiants et les NOMS des variables de mot de passe.
      config.env.personas = personas;
      config.env.personaSource = source;
      config.env.defaultPersona = defaultPersona;
      // Hôte attendu, dérivé de baseUrl : le smoke test suit les changements
      // d'environnement (preview / test) sans sélecteur codé en dur.
      config.env.baseUrlHost = new URL(config.baseUrl).hostname;

      return config;
    },
  },
});
