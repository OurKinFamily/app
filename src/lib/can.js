/**
 * May the person looking at the app do KEY? The app's half of app.deps.can.
 *
 * Signed in: only if their entitlements hold the flag (default deny). Not
 * signed in — Cloudflare Access visitors and local dev — the old rules still
 * apply, so everything is open, until Access is switched off at release.
 *
 * Hiding something here is a courtesy; the api refuses it either way.
 */
export function can(me, key) {
  const ents = me?.entitlements
  return !ents || key in ents
}
