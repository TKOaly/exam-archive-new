/**
 * Content Security Policy used for non-development deployments.
 *
 * Kept free of Next.js imports so the policy can be unit tested with plain
 * Node.js (see tests/csp.test.mjs).
 */

// Signing out is a form POST that ends with a redirect to the TKO-äly
// homepage. Browsers check every redirect hop of a form submission against
// `form-action`, so the external logout destinations have to be listed there.
export const LOGOUT_REDIRECT_URL = 'https://tko-aly.fi'

// https://tko-aly.fi answers with a 308 redirect to https://www.tko-aly.fi,
// which is the final origin the browser navigates to after signing out.
export const LOGOUT_REDIRECT_ORIGINS = [
  new URL(LOGOUT_REDIRECT_URL).origin,
  'https://www.tko-aly.fi'
] as const

export const buildCsp = (nonce: string) =>
  `${[
    "default-src 'self'",
    "img-src 'self'",
    "media-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-hashes' 'sha256-zlqnbDt84zf1iSefLU/ImC54isoprH/MRiVZGskwexk='",
    `form-action 'self' ${LOGOUT_REDIRECT_ORIGINS.join(' ')}`,
    "frame-ancestors 'none'"
  ].join('; ')};`
