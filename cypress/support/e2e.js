// ***********************************************************
// Support file loaded automatically before test files.
// You can put global configuration and behavior here.
// https://docs.cypress.io/guides/core-concepts/writing-and-organizing-tests#Support-file
// ***********************************************************

import "./commands";

// Prevent Cypress from failing tests on uncaught exceptions from the application under test.
// Adjust this behavior if you want application errors to fail your tests.
Cypress.on("uncaught:exception", () => {
  return false;
});
