/// <reference types="cypress" />

import DashboardPage from "../../support/pages/DashboardPage";
import LoginPage from "../../support/pages/LoginPage";
import ProfilePage from "../../support/pages/ProfilePage";
import { s } from "../../support/selectors";

// Périmètre actif : profil individuel — vague V1 (voir docs/PLAN_INDIVIDUEL.md).
// `individuel` : compte de paiement + compte bancaire, connexion simple (sans 2FA).
// `individuel2FA` : compte dédié à la double authentification (TOTP).
// Les scénarios 2FA s'activent automatiquement dès que le secret TOTP base32
// est présent dans cypress.env.json ; sinon ils restent explicitement en attente.
const TOTP_SECRET_KEY = "TOTP_INDIVIDUEL_2FA";
const DEACTIVATION_FLAG = "RUN_2FA_DEACTIVATION";
const DEACTIVATION_PERSONA_KEY = "PERSONA_2FA_DEACTIVATION";
const BLOCKED_PERSONA_KEY = "PERSONA_BLOQUE";
// Le contrôle de blocage est fait par l'API avant la validation du mot de passe
// (relevé le 06/12/2026). Ce mot de passe n'est donc pas un secret : il ne sert
// qu'à soumettre le formulaire du compte sacrifiable déjà bloqué.
const BLOCKED_ACCOUNT_PASSWORD = "AUTH-09-compte-bloque";

/**
 * Résout une persona par son nom OU par son identifiant de connexion.
 * Permet de renseigner indifféremment "individuel2FASacrifice" ou "+237652523131"
 * dans PERSONA_2FA_DEACTIVATION / PERSONA_BLOQUE.
 */
function resolvePersona(config, value) {
  if (!value) {
    return null;
  }

  const personas = (config && config.personas) || {};

  if (personas[value]) {
    return { name: value, persona: personas[value] };
  }

  const match = Object.entries(personas).find(([, persona]) => persona.login === value);
  return match ? { name: match[0], persona: match[1] } : null;
}

function skipWithoutTotp(testContext) {
  cy.env([TOTP_SECRET_KEY], { log: false }).then((secrets) => {
    if (!secrets[TOTP_SECRET_KEY]) {
      cy.log(`Secret ${TOTP_SECRET_KEY} absent : scénario 2FA en attente de données.`);
      testContext.skip();
    }
  });
}

describe("Auth — profil individuel", () => {
  it("AUTH-01 : connexion avec le numéro +237688888881", () => {
    cy.loginAs("individuel");

    new DashboardPage().visit().assertLoaded();
  });

  it("AUTH-02 : connexion avec l'e-mail de repli", () => {
    cy.loginAs("individuelEmail");

    new DashboardPage().visit().assertLoaded();
  });

  it("AUTH-04 : déconnexion depuis le tableau de bord", () => {
    cy.loginAs("individuel");

    new DashboardPage().visit().assertLoaded().logout();
    cy.get(s("app.authenticatedShell")).should("not.exist");
  });

  it("AUTH-03 : connexion avec 2FA (code TOTP valide)", function () {
    skipWithoutTotp(this);

    cy.loginAs("individuel2FA");

    // Le code TOTP est généré par la tâche Node "totp" au moment de la saisie,
    // puis la session ouvre bien le tableau de bord.
    new DashboardPage().visit().assertLoaded();
    cy.location("pathname").should("eq", "/dashboard");
  });

  it("AUTH-06 : activation 2FA client — l'utilisateur voit que le 2FA est actif", function () {
    skipWithoutTotp(this);

    // Compte déjà protégé par 2FA : on vérifie que l'UI l'annonce clairement.
    cy.loginAs("individuel2FA");

    const page = new ProfilePage().visit().assertLoaded().tab("Sécurité");

    // Le <input role="switch"> est masqué visuellement (opacity 0) : on teste
    // son état ARIA, puis on ouvre le dialogue via le conteneur cliquable.
    cy.get(s("profile.twoFactorSwitch"), { timeout: 30000 })
      .should("exist")
      .and("have.attr", "aria-checked", "true");

    page.openTwoFaDialog();

    cy.get(s("profile.twoFaStatus"), { timeout: 30000 })
      .should("contain.text", "Actif")
      .and("not.contain.text", "Inactif");

    cy.get(s("profile.twoFaDialog"))
      .invoke("text")
      .should((text) => {
        expect(text.toLowerCase()).not.to.match(/désactivé/);
      });

    // Le parcours proposé est bien celui de la désactivation.
    cy.contains(
      s("profile.twoFaDialog"),
      "Entrez le code généré par votre application d'authentification pour désactiver la double authentification."
    ).should("exist");

    page.cancelTwoFaDialog();
  });

  it("AUTH-08 : désactivation 2FA — message de confirmation et switch remis à l'arrêt", function () {
    // La désactivation consomme l'état 2FA : elle est réservée à un compte
    // sacrifiable déclaré comme persona et activée explicitement par l'opérateur.
    cy.env(["personas", DEACTIVATION_FLAG, DEACTIVATION_PERSONA_KEY], { log: false }).then(
      (config) => {
        const target = resolvePersona(config, config[DEACTIVATION_PERSONA_KEY]);

        if (config[DEACTIVATION_FLAG] !== "true" || !target) {
          cy.log(
            `Désactivation non exécutée : renseigne ${DEACTIVATION_FLAG}="true" et ` +
              `${DEACTIVATION_PERSONA_KEY}="<nom de persona ou login>" (persona 2FA sacrifiable dans accounts.json).`
          );
          this.skip();
          return;
        }

        cy.env([target.persona.totpEnvVar], { log: false }).then((secrets) => {
          const secret = secrets[target.persona.totpEnvVar];

          if (!secret) {
            cy.log(
              `Désactivation non exécutée : le secret ${target.persona.totpEnvVar} de la persona ` +
                `"${target.name}" est absent de cypress.env.json.`
            );
            this.skip();
            return;
          }

          cy.loginAs(target.name);

          const page = new ProfilePage().visit().assertLoaded().tab("Sécurité");

          cy.get(s("profile.twoFactorSwitch"), { timeout: 30000 })
            .should("exist")
            .and("have.attr", "aria-checked", "true");

          page.openTwoFaDialog();

          cy.get(s("profile.twoFaStatus")).should("contain.text", "Actif");

          // Le code est généré au moment de la saisie (fenêtre TOTP de 30 s).
          cy.task("totp", { secret }).then((code) => {
            page.submitTwoFaCode(code);
          });

          // Message exact fourni par le bundle i18n de l'application
          // (DASHBOARD.TWO_FA_SETUP.DISABLE_SUCCESS).
          cy.contains(
            s("app.body"),
            "L'authentification à deux facteurs a été désactivée.",
            { timeout: 30000 }
          ).should("be.visible");

          cy.get(s("profile.twoFactorSwitch")).should("have.attr", "aria-checked", "false");
        });
      }
    );
  });

  it("AUTH-09 : compte bloqué — accès refusé avec le message de blocage", function () {
    cy.env(["personas", BLOCKED_PERSONA_KEY], { log: false }).then((config) => {
      const target = resolvePersona(config, config[BLOCKED_PERSONA_KEY]);

      if (!target) {
        cy.log(
          `Scénario non exécuté : renseigne ${BLOCKED_PERSONA_KEY}="<nom de persona ou login>" ` +
            "dans cypress.env.json (compte sacrifiable déjà bloqué, jamais un compte partagé)."
        );
        this.skip();
        return;
      }

      cy.env([target.persona.passwordEnvVar], { log: false }).then((secrets) => {
        const password = secrets[target.persona.passwordEnvVar] || BLOCKED_ACCOUNT_PASSWORD;

        new LoginPage()
          .visit()
          .usePhoneTab()
          .setIdentifier(target.persona.login)
          .setPassword(password)
          .submit();

        // Un compte bloqué ne doit jamais ouvrir de session.
        cy.location("pathname", { timeout: 30000 }).should("eq", "/auth/login");
        cy.get(s("app.authenticatedShell")).should("not.exist");

        // Message exact relevé le 06/12/2026 sur +237658583333 : l'API renvoie
        // l'état BLOCKED du compte (et non plus le simple compteur de tentatives).
        cy.get(s("app.body"), { timeout: 120000 })
          .should("contain.text", "État: BLOCKED")
          .and(
            "contain.text",
            "Vous avez dépassé le nombre maximum de tentatives de connexion pour ce compte."
          )
          .and("contain.text", "Contactez le support pour plus de détails (1-833-833-3014).");
      });
    });
  });
});
