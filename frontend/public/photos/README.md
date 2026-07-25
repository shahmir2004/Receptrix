# Practice photography

Drop the six landing-page photos here, then point the matching slot in
`frontend/src/lib/practice-photos.ts` at the file. Until a slot is filled the
striped placeholder renders in its place.

| Slot | File | Export at | Notes |
| --- | --- | --- | --- |
| Hero | `hero-front-desk.jpg` | 1120 × 880 | Keep the top-right corner and bottom third quiet — two overlay cards sit there |
| Every kind of call 1 | `call-reception-desk.jpg` | 700 × 208 | |
| Every kind of call 2 | `call-calendar.jpg` | 700 × 208 | |
| Every kind of call 3 | `call-insurance.jpg` | 700 × 208 | |
| Every kind of call 4 | `call-after-hours.jpg` | 700 × 208 | |
| Every kind of call 5 | `call-handoff.jpg` | 700 × 208 | |

The five call-type images render 104px tall inside a card, so they are a wide
letterbox crop. Compose for that, not for a square.

Save as JPEG at quality ~82. The hero is the only one worth a WebP variant.
