// Geographic enrichment is implemented in tracker.js.
// This module exposes the initialization hook to keep the engine modular.
export function initGeography() {
  // No direct IP collection or storage occurs in this module.
  // The tracker requests approximate country/region/city from the configured provider.
}
