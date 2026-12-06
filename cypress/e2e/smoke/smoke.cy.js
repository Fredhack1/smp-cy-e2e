describe("AfricX - Smoke test", () => {
  it("loads the home page", () => {
    cy.visit("/");

    // L'hôte attendu vient de baseUrl (preview ou test) : pas de domaine codé en dur.
    cy.env(["baseUrlHost"], { log: false }).then(({ baseUrlHost }) => {
      cy.location("hostname").should("eq", baseUrlHost);
    });

    cy.get("body").should("be.visible");
    cy.document().its("readyState").should("eq", "complete");
  });
});
