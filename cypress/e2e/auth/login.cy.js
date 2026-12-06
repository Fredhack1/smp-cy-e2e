/// <reference types="cypress" />

import DashboardPage from "../../support/pages/DashboardPage";
import ProfilePage from "../../support/pages/ProfilePage";
import { s } from "../../support/selectors";

// Périmètre actif : profil individuel — vague V1 (voir docs/PLAN_INDIVIDUEL.md).
// `individuel` : compte de paiement + compte bancaire, connexion simple (sans 2FA).
// `individuel2FA` : compte dédié à la double authentification (TOTP).
// Les scénarios 2FA s'activent automatiquement dès que le secret TOTP base32
// est présent dans cypress.env.json ; sinon ils restent explicitement en attente.
const TOTP_SECRET_KEY = "TOTP_INDIVIDUEL_2FA";
const DEACTIVATION_FLAG = "RUN_2FA_DEACTIVATION";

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

  it("AUTH-06 : activation 2FA client — l'utilisateur voit que le 2FA est actif (UX ⚠️)", function () {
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

    // Anomalie RN : « Quand le 2FA est actif, l'utilisateur ne sait pas car le
    // switch button marque "désactivé" ». Attendu corrigé : le statut affiché
    // dans le dialogue doit être « Actif », jamais « Inactif ».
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
      "pour désactiver la double authentification"
    ).should("exist");

    page.cancelTwoFaDialog();
  });

  it("AUTH-08 : désactivation 2FA — message de confirmation et switch remis à l'arrêt", function () {
    cy.env([TOTP_SECRET_KEY, DEACTIVATION_FLAG], { log: false }).then((secrets) => {
      if (!secrets[TOTP_SECRET_KEY] || secrets[DEACTIVATION_FLAG] !== "true") {
        cy.log(
          `Désactivation non exécutée : renseigne ${TOTP_SECRET_KEY} et ${DEACTIVATION_FLAG}="true" ` +
            "sur un compte 2FA sacrifiable (la désactivation laisse le 2FA inactif)."
        );
        this.skip();
      }
    });

    cy.loginAs("individuel2FA");

    const page = new ProfilePage().visit().assertLoaded().tab("Sécurité");

    cy.get(s("profile.twoFactorSwitch"), { timeout: 30000 })
      .should("exist")
      .and("have.attr", "aria-checked", "true");

    page.openTwoFaDialog();

    cy.get(s("profile.twoFaStatus")).should("contain.text", "Actif");

    cy.env([TOTP_SECRET_KEY], { log: false }).then((secrets) => {
      cy.task("totp", { secret: secrets[TOTP_SECRET_KEY] }).then((code) => {
        page.submitTwoFaCode(code);
      });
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

  it.skip("AUTH-09 : compte bloqué — à jouer uniquement sur un compte dédié, pas sur la persona de test", () => {
    // Nécessite un compte sacrifiable déjà bloqué : ne jamais provoquer le
    // blocage sur les comptes de test partagés.
  });
});
