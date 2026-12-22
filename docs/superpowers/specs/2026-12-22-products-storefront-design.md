# Products page: storefront look — short design

Date: 2026-12-22. Follows `2026-12-21-clinic-products-design.md`.

## Why

The user saw the pet owners' Products page on a phone (iPhone 16, 393 px) and asked for three things: every product
card the same size, a working phone layout (cards were wrapping into one half-width column), and an advertising,
shop-window feel.

## Goals

- Two cards per row on phones, side by side; more on wider screens. Every card in the grid is the same height.
- Cards read like a shop shelf: the picture fills the top of the card edge to edge, brand in small capitals, name, a
  big price, and availability. "Few left" and "Out of stock" also show as a ribbon on the picture; out-of-stock pictures
  are dimmed.
- A featured banner at the top of the page that rotates through products the clinic chose to feature: picture, brand,
  name, short description, price, availability and an "Ask the clinic" button.
- Staff choose which products are featured, with a switch in the product form.

## Non-goals and anti-goals

- No made-up sales, discounts, "best seller" badges or countdowns. The page advertises real products at real prices.
- No online ordering or cart. Buying still happens at the clinic.
- Owners never see stock counts or costs (unchanged).

## Approaches

1. **Storefront restyle of the existing page (picked).** Fix the grid's rounding, make cards fill their row, restyle
   the card, add a banner fed by a new `featured` flag on the item. Small, uses the existing kit.
2. Separate "promotions" list managed apart from inventory. Rejected: a second list to keep in sync, against the
   one-shared-list decision from the products design.
3. Banner that features every in-stock product automatically. Rejected: the clinic loses control of what it advertises.

## Decisions

- **Grid bug:** `AutoGrid` gives each item `(width - gaps) / columns`, a fraction. At a device pixel ratio of 3 the
  browser rounds each card up a hair, the row overflows, and the second card wraps. Floor the item width.
  This also fixes the owner's pet cards, which use the same grid.
- **Equal heights:** grid cells stretch to the tallest card in their row; the card fills its cell. The name always takes
  two lines of space, the brand line is always there (blank if no brand), price is one line, so rows match each other.
  Missing price reads "Ask for the price" on the card (one line), "Ask the clinic for the price" in the detail.
- **Featured:** new optional `InventoryItem.featured`. The banner shows featured products owners can see that are not
  out of stock, by name. Seed features Multivitamin chews, Puppy starter kibble 1 kg and Flea and tick drops. Sessions
  saved earlier today get the seed's `featured` value when theirs is missing (as sample pictures already do); a product
  staff un-feature is saved as `false` and stays off.
- **Banner:** navy (`accentDeep`) with white text. Shown only in the default view (no category, brand or search filter)
  and only when at least one product is featured. Wide screens: picture left, text right. Phones: text left, picture
  right, button below. Dots underneath pick a slide. It advances every 6 seconds; it stops for good once the person
  picks a dot, and does not move at all when the device asks for reduced motion. Tapping the banner opens the product's
  detail. Owners' button: "Ask the clinic" (opens Messages); staff see "See details".
- **Inventory:** form switch "Feature in the banner on the Products page" (only when the product is shown to owners);
  the table's line under the name says "Featured" for featured products.

## Left to the builder

Exact spacing, ribbon styling and banner sizes, within the existing theme.
