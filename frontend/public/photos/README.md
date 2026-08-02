# Practice photography

Six landing-page photos, wired up in `src/lib/practice-photos.ts`.

| File | Size | Used by |
| --- | --- | --- |
| `01-hero.jpg` | 1120 × 880 | Hero, right column (loads eagerly) |
| `02-reception-desk.jpg` | 700 × 208 | Sticky scroll — New-patient intake |
| `03-calendar.jpg` | 700 × 208 | Sticky scroll — Reschedules & cancels |
| `04-insurance.jpg` | 700 × 208 | Sticky scroll — Insurance & pre-visit |
| `05-after-hours.jpg` | 700 × 208 | Sticky scroll — After-hours & weekends |
| `06-phone-handoff.jpg` | 700 × 208 | Sticky scroll — Emergency triage |

Each `.jpg` has a `.webp` sibling; `StripePlaceholder` serves the WebP through a
`<picture>` element and falls back to the JPEG.

PNG masters live in `frontend/photos-src/`, outside `public/` so they are not
copied into the build. To re-export after editing a master:

```bash
cd frontend/public/photos
python - <<'PY'
from PIL import Image
from pathlib import Path
for src in sorted(Path('../../photos-src').glob('*.png')):
    im = Image.open(src).convert('RGB')
    im.save(Path(src.stem + '.jpg'), 'JPEG', quality=82, optimize=True, progressive=True)
    im.save(Path(src.stem + '.webp'), 'WEBP', quality=80, method=6)
PY
```

The five call-type images render 104px tall inside a card, so they are a wide
letterbox crop. Compose for that, not for a square.
