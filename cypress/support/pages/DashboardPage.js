import BasePage from "./BasePage";
import { isPending, s } from "../selectors";

/**
 * Tableau de bord authentifié (/dashboard).
 * Sélecteurs relevés sur l'application le 29/11/2026 et enregistrés dans selectors.json.
 * Les montants asserables arriveront avec l'oracle (bloc D).
 */
export default class DashboardPage extends BasePage {
  constructor() {
    super("/dashboard");
  }

  assertLoaded() {
    this.assertAppReady();
    this.assertAuthenticated();
    // La coquille apparaît avant les données métier : attendre le bloc solde
    // évite un clic sur l'icône œil alors que le dashboard charge encore.
    cy.contains(s("dashboard.balance"), "XAF", { timeout: 45000 }).should("be.visible");
    return this;
  }

  /** true quand le bloc "actions rapides" est localisé (sélecteur confirmé). */
  static hasQuickActionsSelector() {
    return !isPending("dashboard.quickActions");
  }

  sidebar() {
    return cy.get(s("dashboard.sidebar"));
  }

  balance() {
    return cy.get(s("dashboard.balance"));
  }

  quickActions() {
    return cy.get(s("dashboard.quickActions"));
  }

  /** Icône œil : masque/révèle tous les soldes et numéros de compte. */
  toggleBalances() {
    cy.get(s("dashboard.balanceToggle"), { timeout: 45000 }).first().should("be.visible").click();
    return this;
  }

  maskedBalances() {
    return cy.get(s("dashboard.balanceMasked"));
  }

  transactions() {
    return cy.get(s("dashboard.transactions"));
  }

  transactionRows() {
    return cy.get(s("dashboard.transactionRow"));
  }

  /** Ouvre le dialogue d'une action rapide (Recharge / Envoyer / Demander des fonds). */
  quickAction(label) {
    cy.contains(s("dashboard.quickActionButton"), label).should("be.visible").click();
    return this;
  }

  logout() {
    // 1) ouverture de la confirmation, 2) bouton de confirmation du dialogue.
    cy.contains(s("dashboard.logoutButton"), "Se déconnecter").click();
    cy.contains("button.afric-button", "Se déconnecter").click();

    // L'application renvoie vers la page publique "/" ; on prouve la déconnexion
    // en tentant d'ouvrir /dashboard, qui redirige vers "/" quand la session est terminée.
    cy.location("pathname", { timeout: 30000 }).should("eq", "/");
    cy.visit("/dashboard");
    cy.location("pathname", { timeout: 30000 }).should("eq", "/");
    cy.get(s("app.authenticatedShell")).should("not.exist");
    return this;
  }
}
