# Products storefront — plan

Spec: `docs/superpowers/specs/2026-12-22-products-storefront-design.md`. Execution: inline. No commits (user's rule).

1. **featured rules (TDD).** Tests first in `tests/products.test.ts`: `featuredProducts` returns featured, owner-visible,
   not-out-of-stock products by name; `addMissingDemoFields` (renamed from `addMissingSamples`) also copies `featured`
   when missing and keeps a saved `false`; `toItem` keeps `featured` and `visible:false`. Then `types.ts`
   (`featured?`), `utils/products.ts`, the `AppStore` load call. `npm test`.
2. **Grid fix.** Browser check at 393 px, DPR 3: first two product cards share a top (RED), floor `itemW` in
   `AutoGrid`, check again (GREEN).
3. **Storefront cards.** Card fills its cell, picture edge to edge with ribbon and dimming, small-caps brand, 2-line
   name, big price, pill. Check: all cards equal height at 393 and 1280.
4. **Banner.** `FeaturedBanner` in `screens/products.tsx`. Check: 3 slides, dot changes slide, hidden when filtering.
5. **Inventory + seed.** `featured` switch in the form, "Featured" in the table line, seed flags. Check: staff features
   a product and it appears in the owner banner.
6. **Verify.** `npm test`, `npm run typecheck`, `npm run build`, every scratch phase, screenshots for the user.
