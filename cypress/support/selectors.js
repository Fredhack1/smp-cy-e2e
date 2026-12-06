// Accès au registre cypress/support/selectors.json.
// Convention : les page objects ne contiennent aucun sélecteur en dur.

import registry from "./selectors.json";

const cache = new Map();

function resolve(key) {
  if (cache.has(key)) {
    return cache.get(key);
  }

  const value = key
    .split(".")
    .reduce((node, part) => (node === null || node === undefined ? null : node[part]), registry);

  const selector = typeof value === "string" ? value : null;
  cache.set(key, selector);

  return selector;
}

/**
 * Retourne le sélecteur confirmé associé à une clé pointée.
 * Lève une erreur explicite si le sélecteur n'a pas encore été relevé sur l'application.
 */
export function s(key) {
  const selector = resolve(key);

  if (!selector) {
    const pending = registry._pending && registry._pending[key];
    throw new Error(
      `Sélecteur "${key}" non confirmé${pending ? ` : ${pending}` : ""} — complète cypress/support/selectors.json.`
    );
  }

  return selector;
}

/** Indique si un sélecteur reste à confirmer (permet de conditionner un test). */
export function isPending(key) {
  return resolve(key) === null;
}

export default s;
