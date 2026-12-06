/// <reference types="cypress" />

import DashboardPage from "../../support/pages/DashboardPage";
import { s } from "../../support/selectors";

// Périmètre actif : profil individuel — vague V2 (voir docs/PLAN_INDIVIDUEL.md).
// Statuts RN : ✅ = scénario actif, ⚠️ = test ciblé sur l'écart UX,
// ⏳ / persona agent = it.skip explicite.
describe("Dashboard — profil individuel", () => {
  beforeEach(() => {
    cy.loginAs("individuel");
  });

  it("DASH-01 : le solde est affiché avec la devise XAF (✅)", () => {
    const page = new DashboardPage();
    page.visit().assertLoaded();

    cy.contains(s("dashboard.balance"), "XAF", { timeout: 45000 }).should("be.visible");
  });

  it("DASH-02 : masquer puis réafficher les soldes via l'icône œil (✅)", () => {
    const page = new DashboardPage();
    page.visit().assertLoaded();

    // État initial : les montants et numéros de compte sont masqués.
    page.maskedBalances().should("exist");

    // 1er clic : les valeurs réelles apparaissent au format attendu.
    page.toggleBalances();
    page.maskedBalances().should("not.exist");
    cy.get(s("dashboard.balance"))
      .invoke("text")
      .should("match", /\d[\d\s]*,\d{2}\s?XAF/);

    // 2e clic : retour au masquage.
    page.toggleBalances();
    page.maskedBalances().should("exist");
  });

  it("DASH-03 : les commissions sont affichées après révélation (✅)", () => {
    const page = new DashboardPage();
    page.visit().assertLoaded();
    page.toggleBalances();

    cy.contains(s("dashboard.balance"), "Commission :", { timeout: 30000 }).should("be.visible");
  });

  it("DASH-04 : l'action Recharge ouvre le parcours dédié (✅)", () => {
    const page = new DashboardPage();
    page.visit().assertLoaded();

    page.quickAction("Recharge");
    cy.contains(s("app.body"), "Sélectionnez le compte à Débiter pour Recharger", { timeout: 30000 }).should(
      "be.visible"
    );
  });

  it("DASH-06 : le plafond journalier est affiché (✅)", () => {
    const page = new DashboardPage();
    page.visit().assertLoaded();

    cy.contains(s("app.body"), "Plafond Journalier", { timeout: 45000 }).should("be.visible");
    cy.contains(s("dashboard.balance"), "XAF").should("be.visible");
  });

  it("DASH-07 : l'historique affiche 10 transactions au plus (✅)", () => {
    const page = new DashboardPage();
    page.visit().assertLoaded();

    page.transactions().should("be.visible");
    page.transactionRows().should("exist");
    page.transactionRows().its("length").should("be.within", 1, 10);
  });

  it("DASH-08 : les actions rapides Envoyer / Demander des fonds / Recharge ouvrent leur parcours (✅)", () => {
    const page = new DashboardPage();
    page.visit().assertLoaded();

    page.quickActions().within(() => {
      cy.contains("Envoyer").should("be.visible");
      cy.contains("Demander des fonds").should("be.visible");
      cy.contains("Recharge").should("be.visible");
    });

    page.quickAction("Envoyer");
    cy.contains(s("app.body"), "Sélectionnez le compte à Débiter pour Envoyer", { timeout: 30000 }).should(
      "be.visible"
    );
  });

  it("DASH-09 : « Ajouter un Compte Bancaire » est visible sur le compte de paiement (⚠️ UX)", () => {
    const page = new DashboardPage();
    page.visit().assertLoaded();

    cy.contains(s("dashboard.sidebar"), "Ajouter un Compte Bancaire").should("be.visible");
  });

  it("DASH-10 : services populaires et top bénéficiaires sont présents (✅)", () => {
    const page = new DashboardPage();
    page.visit().assertLoaded();

    cy.contains(s("app.body"), "Services Populaires", { timeout: 30000 }).should("be.visible");
    cy.contains(s("app.body"), "Top Bénéficiaires").should("be.visible");
  });

  it.skip("DASH-05 : solde collecte — réservé à la persona agent (hors périmètre individuel)", () => {});
  it.skip("HIST-01 : historique/filtres/rapports — ⏳ en attente de livraison", () => {});
});
