/// <reference types="cypress" />

import ProfilePage from "../../support/pages/ProfilePage";
import { s } from "../../support/selectors";

// Périmètre actif : profil individuel — vague V2 (voir docs/PLAN_INDIVIDUEL.md).
// Les scénarios qui modifient le compte partagé restent it.skip : ils exigent
// une persona dédiée et des données de restauration (pas de mutation du compte de test).
describe("Profil & menus — profil individuel", () => {
  beforeEach(() => {
    cy.loginAs("individuel");
  });

  it("PROF-01 / USR-05 : bascule FR → EN, persistance après rechargement, retour FR (✅)", () => {
    cy.visit("/dashboard");

    cy.get(s("language.toggle")).should("contain.text", "FR").click();
    cy.get(s("language.optionEnglish")).click();
    cy.contains(s("app.body"), "Overview", { timeout: 30000 }).should("be.visible");

    // La préférence est persistée par l'application.
    cy.reload();
    cy.contains(s("app.body"), "Overview", { timeout: 30000 }).should("be.visible");
    cy.get(s("language.toggle")).should("contain.text", "EN");

    // Retour au français pour ne pas polluer la session de test.
    cy.get(s("language.toggle")).click();
    cy.get(s("language.optionFrench")).click();
    cy.contains(s("app.body"), "Tableau de bord", { timeout: 30000 }).should("be.visible");
  });

  it("PROF-02 : le panneau de notifications s'ouvre avec son contenu (✅)", () => {
    cy.visit("/dashboard");

    cy.get(s("notifications.bell"), { timeout: 30000 }).should("be.visible").click();
    cy.contains(s("app.body"), "Profitez de 3 mois gratuits", { timeout: 30000 }).should("be.visible");
  });

  it("PROF-03 / USR-01 : les informations personnelles sont affichées (✅)", () => {
    cy.fixture("accounts").then((accounts) => {
      const expected = accounts.personas.individuel.expectedProfile;

      new ProfilePage().visit().assertLoaded();

      cy.contains(s("app.body"), expected.lastName).should("be.visible");
      cy.contains(s("app.body"), expected.firstName).should("be.visible");
      cy.contains(s("app.body"), expected.phoneDisplay).should("be.visible");
      cy.contains(s("app.body"), expected.email).should("be.visible");
    });
  });

  it("PROF-04 : le formulaire de modification s'ouvre et s'annule sans changer les données (✅)", () => {
    const page = new ProfilePage();
    page.visit().assertLoaded().openEditor().cancelEditor();
  });

  it("PROF-05 : le menu Dashboard ramène au tableau de bord (✅)", () => {
    new ProfilePage().visit().assertLoaded();

    cy.get(s("navigation.dashboardLink")).click();
    cy.location("pathname", { timeout: 30000 }).should("eq", "/dashboard");
    cy.get(s("app.authenticatedShell")).should("be.visible");
  });

  it("OPE-01 : le module Opérations charge la liste des services (✅)", () => {
    cy.visit("/dashboard");

    cy.contains(s("navigation.sidebarItem"), "Opérations").click();
    cy.location("pathname", { timeout: 30000 }).should("eq", "/dashboard/services");
    cy.contains(s("app.body"), "Nos opérations et services", { timeout: 30000 }).should("be.visible");
  });

  it("DOC-02 : la page Documents expose les filtres de statut (✅)", () => {
    cy.visit("/dashboard/documents");

    cy.contains(s("app.body"), "Documents", { timeout: 30000 }).should("be.visible");
    cy.get(s("verification.sectionTabs"), { timeout: 30000 }).should("have.length", 2);
    cy.get(s("verification.statusTabs"), { timeout: 30000 }).should("have.length", 4);
    cy.contains(s("verification.statusTabs"), "En attente").should("be.visible");
  });

  it.skip("PROF-04 / USR-04 : sauvegarde effective de la photo et de l'identité — compte dédié + fichier avatar à fournir", () => {});
  it.skip("SEC-01 / USR-02 : modification du mot de passe — compte dédié et restauration nécessaires", () => {});
  it.skip("USR-03 : modification du numéro de connexion — compte dédié et restauration nécessaires", () => {});
  it.skip("DOC-01 : vérification d'identité — justificatifs KYC ignorés par le métier (29/11/2026)", () => {});
  it.skip("DOC-03 : télécharger le récap — ❌ en attente de correctif", () => {});
  it.skip("SEC-02 : politique de confidentialité — cible exacte du lien à confirmer (nouvel onglet ou route)", () => {});
});
