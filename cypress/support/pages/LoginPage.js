import BasePage from "./BasePage";
import { s } from "../selectors";

const LOCKED_PATTERN = /BLOCKED|exceeded the maximum number of login attempts|not currently activated/i;

/**
 * Le champ identifiant est un composant Angular custom qui n'accepte pas la saisie
 * clavier simulée par Cypress : on injecte la valeur puis on émet input/change/blur
 * comme le ferait l'utilisateur.
 */
function setNativeValue(selector, value) {
  cy.get(selector, { timeout: 30000 })
    .should("be.visible")
    .then(($el) => {
      const el = $el[0];
      el.value = value;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      el.dispatchEvent(new Event("blur", { bubbles: true }));
    });
}

export default class LoginPage extends BasePage {
  constructor() {
    super("/auth/login");
  }

  assertLoaded() {
    cy.get(s("login.form"), { timeout: 30000 }).should("be.visible");
    cy.get(s("login.passwordInput")).should("be.visible");
    return this;
  }

  useEmailTab() {
    cy.contains(s("login.emailTab"), "Email").click();
    return this;
  }

  usePhoneTab() {
    cy.contains(s("login.emailTab"), "Téléphone").click();
    cy.get(s("login.phoneCountry"), { timeout: 30000 }).should("not.be.disabled");
    return this;
  }

  setIdentifier(value) {
    const byEmail = String(value).includes("@");
    setNativeValue(byEmail ? s("login.emailInput") : s("login.phoneInput"), value);
    return this;
  }

  setPassword(value) {
    setNativeValue(s("login.passwordInput"), value);
    return this;
  }

  submit() {
    // Laisser Angular valider le formulaire avant de soumettre.
    cy.get(s("login.form")).should(($form) => {
      const identifier = $form.find(`${s("login.emailInput")}, ${s("login.phoneInput")}`).val();
      const password = $form.find(s("login.passwordInput")).val();

      if (!$form.hasClass("ng-valid")) {
        throw new Error(
          `Formulaire invalide. identifier="${identifier}", passLen=${String(password || "").length}, class="${$form.attr("class")}"`
        );
      }
    });

    // requestSubmit() évite le bouton disabled résiduel lié à la validation Angular.
    cy.get(s("login.form")).then(($form) => {
      const form = $form[0];
      form.requestSubmit(form.querySelector(s("login.submitButton")));
    });

    return this;
  }

  /** Page de vérification OTP affichée après un login protégé par 2FA. */
  assertOtpChallenge() {
    cy.location("pathname", { timeout: 30000 }).should("eq", "/auth/otp/check");
    cy.get(s("login.otpInputs"), { timeout: 30000 }).should("have.length", 6);
    return this;
  }

  /** Saisit un code à 6 chiffres (un digit par case) puis valide. */
  submitOtp(code) {
    const digits = String(code == null ? "" : code).replace(/\D/g, "");

    if (digits.length !== 6) {
      throw new Error(`Code 2FA invalide : "${code}" (6 chiffres attendus).`);
    }

    this.assertOtpChallenge();

    cy.get(s("login.otpInputs")).each(($input, index) => {
      cy.wrap($input).type(digits[index], { force: true });
    });

    cy.get(s("login.otpSubmit"), { timeout: 10000 }).should("not.be.disabled").click();

    return this;
  }

  /** Attend un résultat concluant : redirection, ou message d'erreur explicite. */
  awaitOutcome({ totpSecret } = {}) {
    // La latence de l'API de connexion varie fortement sur l'environnement de
    // test (4 s à ~40 s observés le 06/12/2026) : délai large pour ne pas
    // confondre lenteur réseau et échec fonctionnel.
    cy.get(s("app.body"), { timeout: 120000 }).should(($body) => {
      const text = $body.text();

      if (LOCKED_PATTERN.test(text)) {
        throw new Error(
          "Compte bloqué / non activé par l'application : trop de tentatives de connexion. Débloque le compte avant de relancer ce test."
        );
      }

      const error = text.match(/(Erreur|Error)[^\n]{0,400}/i);
      if (error) {
        throw new Error(`L'application a refusé la connexion : ${error[0].trim()}`);
      }

      if ($body.find(s("login.form")).length === 0) {
        return true;
      }

      throw new Error(`Connexion non finalisée. État visible : ${text.slice(-400).trim()}`);
    });

    // 2FA : l'application peut demander un code avant d'ouvrir la session.
    cy.location("pathname", { timeout: 30000 }).then((path) => {
      if (path === "/auth/otp/check") {
        if (!totpSecret) {
          throw new Error(
            "Le compte exige un code de double authentification. Renseigne le secret TOTP base32 " +
              "dans cypress.env.json (ex. TOTP_INDIVIDUEL_2FA) avant de lancer AUTH-03."
          );
        }

        // Le code est généré au dernier moment pour rester dans la fenêtre de 30 s.
        cy.task("totp", { secret: totpSecret }).then((code) => {
          this.submitOtp(code);
          cy.location("pathname", { timeout: 120000 }).should("match", /^\/dashboard(\/|$)/);
        });
      }
    });

    // Une connexion réussie mène au tableau de bord, jamais à la page publique "/".
    // Vérifier la coquille authentifiée évite un faux positif ("/" est accessible sans session).
    cy.get(s("app.authenticatedShell"), { timeout: 30000 }).should("be.visible");
    cy.location("pathname").should("eq", "/dashboard");

    return this;
  }

  /** Flux complet de connexion, sans cache de session (utilisé par cy.session). */
  loginWith({ login, password, totpSecret }) {
    if (!login || !password) {
      throw new Error("loginWith({ login, password }) : identifiant et mot de passe requis.");
    }

    this.visit();

    if (String(login).includes("@")) {
      this.useEmailTab();
    } else {
      this.usePhoneTab();
    }

    this.setIdentifier(login).setPassword(password).submit();

    return this.awaitOutcome({ totpSecret });
  }
}
