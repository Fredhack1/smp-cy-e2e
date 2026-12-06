import BasePage from "./BasePage";
import { s } from "../selectors";

/** Page « Mon profil » (/dashboard/profile) et ses onglets. */
export default class ProfilePage extends BasePage {
  constructor() {
    super("/dashboard/profile");
  }

  assertLoaded() {
    cy.location("pathname", { timeout: 30000 }).should("eq", "/dashboard/profile");
    cy.contains(s("app.body"), "Informations personnelles", { timeout: 30000 }).should("be.visible");
    return this;
  }

  openEditor() {
    cy.get(s("profile.editButton"), { timeout: 30000 }).should("be.visible").click();
    cy.contains(s("app.body"), "Modifier mes informations").should("be.visible");
    return this;
  }

  cancelEditor() {
    cy.get(s("profile.cancelButton")).click();
    cy.contains(s("app.body"), "Modifier mes informations").should("not.exist");
    return this;
  }

  tab(label) {
    cy.contains(s("profile.tabs"), label).click();
    return this;
  }

  /**
   * Le <input role="switch"> est visuellement masqué (opacity 0) : c'est son
   * conteneur label qui capte le clic, d'où le `force`.
   */
  openTwoFaDialog() {
    cy.get(s("profile.twoFactorSwitch"), { timeout: 30000 })
      .should("exist")
      .click({ force: true });
    cy.get(s("profile.twoFaDialog"), { timeout: 30000 }).should("be.visible");
    return this;
  }

  submitTwoFaCode(code) {
    const digits = String(code == null ? "" : code).replace(/\D/g, "");

    if (digits.length !== 6) {
      throw new Error(`Code 2FA invalide : "${code}" (6 chiffres attendus).`);
    }

    cy.get(s("profile.twoFaOtpInputs")).each(($input, index) => {
      cy.wrap($input).type(digits[index], { force: true });
    });

    cy.get(s("profile.twoFaSubmit"), { timeout: 10000 }).should("not.be.disabled").click();
    return this;
  }

  cancelTwoFaDialog() {
    cy.get(s("profile.twoFaCancel")).click();
    cy.get(s("profile.twoFaDialog")).should("not.exist");
    return this;
  }
}
