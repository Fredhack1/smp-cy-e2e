import { s } from "../selectors";

/**
 * Comportements communs à toutes les pages.
 * Les page objects ne font aucune assertion métier : ils exposent des actions et des
 * vérifications réutilisables, les specs restent responsables des attendus.
 */
export default class BasePage {
  constructor(path = "/") {
    this.path = path;
  }

  visit(path = this.path) {
    cy.visit(path);
    return this;
  }

  /** L'application est chargée (document complet). */
  assertAppReady() {
    cy.document().its("readyState").should("eq", "complete");
    return this;
  }

  /** Une session est active : la coquille /dashboard est affichée (et non la page publique "/"). */
  assertAuthenticated() {
    cy.location("pathname", { timeout: 120000 }).should("match", /^\/dashboard(\/|$)/);
    cy.get(s("app.authenticatedShell"), { timeout: 120000 }).should("be.visible");
    cy.get(s("app.body")).should("be.visible");
    cy.get(s("login.form")).should("not.exist");
    return this;
  }

  pathname() {
    return cy.location("pathname");
  }
}
