# RVU Eats: Design Brief

## Product and user
RVU Eats lets RV University students pre-order from three campus canteens (MM Foods, Big Mingos, Hari's Super Sandwich) while in class, then collect at a break slot or pay a flat fee for delivery to their location. Canteen staff run a kitchen terminal on a shared screen during busy break times.

Two users, two jobs:
- **Student** (phone, often one-handed, in a hurry): find food, choose a slot, pay, show a pass.
- **Kitchen staff** (laptop or tablet, standing, glancing): see the queue, move tickets forward, hand over orders.

## Direction
- **Palette: Midnight Slate & Coral** (chosen by the team). Anchor `#111827`, coral CTA `#E11D48`, saffron highlight `#FBBF24`. Every colour is a token. Nothing outside the token block.
- **Calm surfaces, one clear action per screen.** Coral is reserved for the main action (Pay, Confirm, Unlock). Saffron is for status and highlights, never for body text on light backgrounds.
- **Plain language.** Labels say what the control does ("Open boarding passes"), in sentence case, with no arrows or middle dots glued to them.

## Rules applied
Taken from the Hallmark repository's gates (Floor = never waived, Reflex = default that needs a reason to break), and from the impeccable repository's craft floor.

| Rule | Tier | Status |
|---|---|---|
| Text contrast at least 4.5:1 for body text | Floor | Key pairs checked; see REDESIGN_REPORT.md |
| Visible keyboard focus on every control | Floor | Added (`:focus-visible`, 3px ring, `--focus-ring` token) |
| Reduced motion respected | Floor | Already present, kept |
| No eyebrow label above a heading | Floor (house) | Removed from 4 places |
| No tracked-caps or uppercase labels | Floor (house) | Removed from all 16 places |
| No middle-dot meta strings, no arrows glued to labels, no decorative dots | Floor (house) | Replaced with commas, plain verbs, and text-only diet labels |
| No em or en dashes in visible copy | Floor | Replaced with colons or "to" |
| No cards nested inside cards | Reflex | Fixed in the Kitchen terminal |
| No hidden content unless the script runs | Reflex | Reveal animation now needs the `.js` class added by `index.html` |
| No pure white surfaces | Reflex | Tinted to `#FCFDFE`. QR paper stays `#FFFFFF` on purpose (scanner contrast) |
| No colour literals outside tokens | Reflex | All moved to primitive tokens |

## Deliberate exceptions
- **QR code paper is pure white.** Phone scanners read dark-on-white best. This breaks the "no pure white" rule on purpose.
- **Dish tags on images stay as small chips** ("Bestseller", "Campus Favorite"). They overlay the picture rather than sitting above a heading, so the eyebrow rule does not apply. Flagged for review.
- **Build stamp not added.** Hallmark's checker expects its own build stamp. This redesign did not run Hallmark's build pipeline, so claiming that stamp would be false.

## Not in this brief
- Visual layout is still Bootstrap 5 with our tokens on top. No new visual identity has been drawn, because checking one needs a browser.
- No backend, payment, or real verification is implied anywhere in the UI.
