// Static a11y guard for components/Nav.tsx.
//
// The Experiences dropdown is a CSS-only disclosure (opens via :hover and
// :focus-within on the parent `group`, no JS state). Per MDN / ARIA spec,
// when there is no expandable state to reflect, `aria-expanded` must NOT
// be present — otherwise the screen reader gets a permanent lie ("the
// menu is closed") regardless of what the user sees.
//
// The mobile burger button is a real React-stateful disclosure (it sets
// `aria-expanded={mobileOpen}`) — that is the only legitimate use of the
// attribute in this file. Hardcoded `aria-expanded="false"` is forbidden.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(resolve(here, 'Nav.tsx'), 'utf-8')

test('Nav.tsx: zero hardcoded aria-expanded="false" (no a11y lies)', () => {
  // Allowed: aria-expanded={mobileOpen} on the burger button (state-driven).
  // Forbidden: aria-expanded="false" hardcoded as a literal string.
  const matches = source.match(/aria-expanded=["']false["']/g)
  assert.equal(
    matches,
    null,
    'aria-expanded="false" must not appear hardcoded — either use state ' +
      'or drop the attribute when the element has no expandable state.',
  )
})

test('Nav.tsx: state-driven aria-expanded on burger remains (regression guard)', () => {
  // The mobile burger MUST keep its state-driven aria-expanded — without
  // it, screen-reader users can't tell whether the drawer is open or closed.
  assert.match(
    source,
    /aria-expanded=\{mobileOpen\}/,
    'burger button must keep aria-expanded={mobileOpen}',
  )
})

test('Nav.tsx: aria-haspopup="menu" preserved on Experiences trigger', () => {
  // We drop aria-expanded but keep aria-haspopup so AT users still get the
  // signal that activating this button reveals a menu (W3C ARIA practices
  // for menu button without disclosure state).
  assert.match(
    source,
    /aria-haspopup=["']menu["']/,
    'aria-haspopup="menu" must stay on the Experiences trigger',
  )
})
