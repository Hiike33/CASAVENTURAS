import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reviews } from './reviews.en.ts'

// Mirror LocalAdapter.getReviews() filtering (local-adapter.ts:72-77): a
// case-insensitive substring match against Review.tour. Tour detail pages pass
// filterTour (e.g. "Catamaran", "El Yunque") and must receive ≥1 matching
// review — otherwise the strip renders empty under a tour-specific heading.
const byTour = (needle: string) =>
  reviews.filter(r => r.tour.toLowerCase().includes(needle.toLowerCase()))

test('Catamaran tour has at least one review (regression: was 0 → empty strip)', () => {
  assert.ok(byTour('Catamaran').length >= 1, 'expected ≥1 Catamaran review for filterTour="Catamaran"')
})

test('Catamaran reviews link to the catamaran TripAdvisor product (d34092341)', () => {
  for (const r of byTour('Catamaran')) {
    assert.match(r.url, /d34092341/, `"${r.title}" must link to the catamaran product page`)
  }
})

test('El Yunque reviews preserved (regression — at least 5)', () => {
  assert.ok(byTour('El Yunque').length >= 5, 'existing El Yunque reviews must not be removed')
})

test('every review has a valid shape (rating 5, non-empty fields, TripAdvisor url)', () => {
  for (const r of reviews) {
    assert.equal(r.rating, 5, `rating must be 5 for "${r.title}"`)
    assert.ok(r.text.trim().length > 0, `text must be non-empty for "${r.title}"`)
    assert.ok(r.author.trim().length > 0, `author must be non-empty for "${r.title}"`)
    assert.ok(r.tour.trim().length > 0, `tour must be non-empty for "${r.title}"`)
    assert.ok(r.title.trim().length > 0, 'title must be non-empty')
    assert.match(r.url, /tripadvisor\.com/, `url must point to TripAdvisor for "${r.title}"`)
  }
})
