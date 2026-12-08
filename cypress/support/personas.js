// Résolution des personas de connexion (côté Node, appelée par cypress.config.js).
//
// Source de vérité : cypress/fixtures/accounts.json (copie de accounts.example.json).
// Repli : tant que accounts.json n'existe pas, le compte unique de cypress.env.json
// (loginPhone / loginPassword) est exposé sous la persona "default".
//
// Aucun mot de passe n'est recopié ici : on ne transporte que le NOM de la variable
// d'environnement, la valeur reste lue par cy.env() au moment de la connexion.

const fs = require("fs");
const path = require("path");

const DEFAULT_PERSONA = "default";
const ACCOUNTS_PATH = path.join(__dirname, "..", "fixtures", "accounts.json");

function readAccounts() {
  if (!fs.existsSync(ACCOUNTS_PATH)) {
    return null;
  }

  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(ACCOUNTS_PATH, "utf8"));
  } catch (error) {
    throw new Error(`cypress/fixtures/accounts.json est illisible (JSON invalide) : ${error.message}`);
  }

  if (!parsed || typeof parsed.personas !== "object" || Array.isArray(parsed.personas)) {
    throw new Error('cypress/fixtures/accounts.json doit contenir un objet "personas".');
  }

  return parsed;
}

function legacyPersona(env) {
  if (!env.loginPhone || !env.loginPassword) {
    return null;
  }

  return {
    role: "unknown",
    accountType: "unknown",
    login: env.loginPhone,
    passwordEnvVar: "loginPassword",
    totpEnvVar: null,
    knownLocked: false,
    _source: "cypress.env.json",
    _note: "Persona de repli : accounts.json absent, toute persona demandée pointe vers ce compte unique.",
  };
}

/**
 * Construit la carte des personas exposée à Cypress sous config.env.personas.
 * @returns {{source: string|null, defaultPersona: string, personas: object, warnings: string[]}}
 */
function loadPersonas(env = {}) {
  const accounts = readAccounts();
  const personas = {};
  const warnings = [];
  let source = null;

  if (accounts) {
    source = "cypress/fixtures/accounts.json";

    for (const [name, persona] of Object.entries(accounts.personas)) {
      personas[name] = { name, _source: source, ...persona };
    }

    for (const [name, persona] of Object.entries(personas)) {
      if (!persona.login || /X{4,}/.test(persona.login)) {
        warnings.push(`Persona "${name}" : identifiant de connexion non renseigné dans accounts.json.`);
      }
      if (!persona.knownLocked) {
        if (!persona.passwordEnvVar) {
          warnings.push(`Persona "${name}" : "passwordEnvVar" manquant dans accounts.json.`);
        } else if (!env[persona.passwordEnvVar]) {
          warnings.push(`Persona "${name}" : variable ${persona.passwordEnvVar} absente de cypress.env.json / secrets CI.`);
        }
        if (persona.totpEnvVar && !env[persona.totpEnvVar]) {
          warnings.push(`Persona "${name}" : code 2FA attendu (${persona.totpEnvVar}) mais variable absente.`);
        }
      }
      if (persona.knownLocked) {
        warnings.push(
          `Persona "${name}" : compte marqué bloqué (knownLocked) — réservé au scénario AUTH-09, pas aux parcours fonctionnels.`
        );
      }
    }
  } else {
    const fallback = legacyPersona(env);

    if (fallback) {
      source = "cypress.env.json";
      personas[DEFAULT_PERSONA] = { name: DEFAULT_PERSONA, ...fallback };
      warnings.push(
        `accounts.json absent : repli sur le compte unique de cypress.env.json (persona "${DEFAULT_PERSONA}").`
      );
    } else {
      warnings.push(
        "Aucun identifiant disponible : crée cypress/fixtures/accounts.json (copie de accounts.example.json) ou renseigne loginPhone / loginPassword dans cypress.env.json."
      );
    }
  }

  // accounts.json peut déclarer la persona par défaut (périmètre actif : "individuel").
  // Sans déclaration valide, on garde "default" pour le repli cypress.env.json.
  const defaultPersona =
    accounts && typeof accounts.defaultPersona === "string" && personas[accounts.defaultPersona]
      ? accounts.defaultPersona
      : DEFAULT_PERSONA;

  return { source, defaultPersona, personas, warnings };
}

module.exports = { loadPersonas, DEFAULT_PERSONA, ACCOUNTS_PATH };
