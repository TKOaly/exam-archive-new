import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import {
  LOGOUT_REDIRECT_ORIGINS,
  LOGOUT_REDIRECT_URL,
  buildCsp
} from '../src/lib/csp.ts'

const NONCE = 'dGVzdC1ub25jZS0xMjM0NTY3ODkw'

const parseDirectives = csp =>
  Object.fromEntries(
    csp
      .split(';')
      .map(part => part.trim())
      .filter(Boolean)
      .map(part => {
        const [name, ...values] = part.split(/\s+/)
        return [name, values]
      })
  )

test('form-action allows the whole sign-out redirect chain', () => {
  const directives = parseDirectives(buildCsp(NONCE))
  const formAction = directives['form-action']

  assert.ok(formAction, 'CSP must define form-action')
  assert.ok(formAction.includes("'self'"))
  // The sign-out form POSTs to /auth/signout (self), which redirects to
  // /auth/callback/out (self), then to https://tko-aly.fi (308) and finally
  // to https://www.tko-aly.fi. Chromium checks every hop against form-action;
  // before the fix only 'self' was allowed and the submission was blocked.
  assert.ok(formAction.includes('https://tko-aly.fi'))
  assert.ok(formAction.includes('https://www.tko-aly.fi'))
  assert.deepEqual(
    [...LOGOUT_REDIRECT_ORIGINS].sort(),
    ['https://tko-aly.fi', 'https://www.tko-aly.fi'].sort()
  )
})

test('logout redirect target and the origins allowed by CSP agree', () => {
  assert.equal(LOGOUT_REDIRECT_URL, 'https://tko-aly.fi')
  assert.ok(LOGOUT_REDIRECT_ORIGINS.includes(new URL(LOGOUT_REDIRECT_URL).origin))
  assert.ok(LOGOUT_REDIRECT_ORIGINS.includes('https://www.tko-aly.fi'))

  const callbackRoute = readFileSync(
    new URL('../src/app/auth/callback/[mode]/route.ts', import.meta.url),
    'utf8'
  )
  assert.match(callbackRoute, /Location:\s*LOGOUT_REDIRECT_URL/)
})

test('form-action stays narrowly scoped', () => {
  const formAction = parseDirectives(buildCsp(NONCE))['form-action']

  for (const value of formAction) {
    assert.ok(
      value === "'self'" || value.startsWith('https://'),
      `unexpected form-action source ${value}`
    )
  }
  assert.ok(!formAction.includes('https:'))
  assert.ok(!formAction.includes('*'))
})

test('other CSP directives are preserved', () => {
  const directives = parseDirectives(buildCsp(NONCE))

  assert.deepEqual(directives['default-src'], ["'self'"])
  assert.deepEqual(directives['img-src'], ["'self'"])
  assert.deepEqual(directives['media-src'], ["'self'"])
  assert.deepEqual(directives['script-src'], [
    "'self'",
    `'nonce-${NONCE}'`,
    "'strict-dynamic'"
  ])
  assert.deepEqual(directives['style-src'], [
    "'self'",
    "'unsafe-hashes'",
    "'sha256-zlqnbDt84zf1iSefLU/ImC54isoprH/MRiVZGskwexk='"
  ])
  assert.deepEqual(directives['frame-ancestors'], ["'none'"])
  assert.ok(buildCsp(NONCE).endsWith(';'))
})

test('each call uses the nonce it is given', () => {
  const first = parseDirectives(buildCsp('nonce-one'))['script-src']
  const second = parseDirectives(buildCsp('nonce-two'))['script-src']

  assert.ok(first.includes("'nonce-nonce-one'"))
  assert.ok(second.includes("'nonce-nonce-two'"))
  assert.ok(!first.includes("'nonce-nonce-two'"))
})
