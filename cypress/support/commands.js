// ***********************************************
// Custom Cypress commands for this project.
// https://docs.cypress.io/api/cypress-api/custom-commands
// ***********************************************

import LoginPage from "./pages/LoginPage";
import { s } from "./selectors";

const DEFAULT_PERSONA = "default";

/**
 * Choisit la persona demandée.
 * - persona trouvée : on l'utilise ;
 * - persona absente mais persona par défaut disponible : repli explicite (log) pour
 *   permettre aux specs squelette de tourner avant réception des comptes réels ;
 * - rien d'utilisable : erreur avec la marche à suivre.
 */
function resolvePersona(personaConfig, requestedName) {
  const personas = (personaConfig && personaConfig.personas) || {};
  const defaultPersona = (personaConfig && personaConfig.defaultPersona) || DEFAULT_PERSONA;
  const name = requestedName || defaultPersona;

  if (personas[name]) {
    return { persona: personas[name] };
  }

  if (personas[defaultPersona]) {
    return { persona: personas[defaultPersona], fallbackFrom: name };
  }

  throw new Error(
    `Aucune persona de connexion disponible (demandée : "${name}"). ` +
      "Crée cypress/fixtures/accounts.json à partir de accounts.example.json, " +
      "ou renseigne loginPhone / loginPassword dans cypress.env.json. Voir cypress.env.example.json."
  );
}

/**
 * Ouvre une session authentifiée pour une persona, avec cache cy.session.
 *
 * cy.loginAs('entreprise')      -> persona déclarée dans accounts.json
 * cy.loginAs()                  -> persona par défaut (repli cypress.env.json)
 * cy.loginAs('agentSimple', { validate: false }) -> pas de re-validation du cookie
 *
 * La session n'effectue pas de navigation à la fin : la spec décide de la page à ouvrir
 * (cy.visit) pour garder le cache réutilisable d'une spec à l'autre.
 */
Cypress.Commands.add("loginAs", (personaName, options = {}) => {
  const { cacheAcrossSpecs = true, validate = true } = options;

  return cy.env(["personas", "defaultPersona"], { log: false }).then((personaConfig) => {
    const { persona, fallbackFrom } = resolvePersona(personaConfig, personaName);

    if (fallbackFrom) {
      cy.log(`Persona "${fallbackFrom}" indisponible : repli sur "${persona.name}" (${persona._source}).`);
    }

    const secretKeys = [persona.passwordEnvVar, persona.totpEnvVar].filter(Boolean);

    return cy.env(secretKeys, { log: false }).then((secrets) => {
      const password = secrets[persona.passwordEnvVar];
      const totpSecret = persona.totpEnvVar ? secrets[persona.totpEnvVar] : null;

      if (!password) {
        throw new Error(
          `Mot de passe de la persona "${persona.name}" introuvable : renseigne ${persona.passwordEnvVar} dans cypress.env.json (ou dans les secrets CI).`
        );
      }

      if (persona.authMode === "2fa" && !totpSecret) {
        throw new Error(
          `La persona "${persona.name}" exige la double authentification : renseigne le secret TOTP base32 ` +
            `${persona.totpEnvVar} dans cypress.env.json (ou dans les secrets CI).`
        );
      }

      cy.session(
        `login:${persona.name}`,
        () => {
          new LoginPage().loginWith({ login: persona.login, password, totpSecret });
        },
        {
          cacheAcrossSpecs,
          // Rejoue une navigation après restauration : si le cookie a expiré,
          // l'application renvoie vers /auth/login et la session est recréée.
          validate: validate
            ? () => {
                cy.visit("/dashboard");
                cy.location("pathname", { timeout: 120000 }).should("match", /^\/dashboard(\/|$)/);
                cy.get(s("app.authenticatedShell"), { timeout: 120000 }).should("be.visible");
              }
            : undefined,
        }
      );
    });
  });
});

/**
 * @deprecated Remplacé par cy.loginAs(persona) + cy.session.
 * Conservé pour ne pas casser les specs existantes : équivaut à cy.loginAs().
 */
Cypress.Commands.add("login", () => cy.loginAs());
