# Clinic products and brands — design

Date: 2026-12-21 · Status: approved (approach A)

## Intent
Pet owners can browse what the clinic carries (food, vitamins, medicine), with brand, photo, price and availability,
before they visit or call. The clinic keeps one list: a product **is** an inventory item, so the catalog and the stock
sheet never drift apart.

## Goals
- Owners: a **Products** page (opened from Home and the Clinic page) with photo cards, category chips
  (All / Food / Vitamins / Medicine), brand filter and search. Tapping a card shows a larger photo, brand, description
  and price. Availability is shown as **In stock / Few left / Out of stock** only.
- Clinic (staff and admin): add, edit and delete products and brands, and set or change their photos, from the
  Inventory page. Every change goes to the activity log.
- Inventory follows automatically: adding a product creates its stock record, editing changes it, deleting removes it.
  What owners see follows the live stock count.

## Non-goals
- Selling through bills, carts, orders or reservations (approach B, possible later).
- Stock going down automatically. Staff still record stock in and out by hand.
- Prescription rules.

## Anti-goals
- Owners must never see stock counts, unit cost, or items not meant for them (syringes, gloves, vaccines by default).
- No sixth tab in the owner bottom bar.

## Approaches
- **A. One shared list (chosen).** Extend inventory items with brand, photo, selling price, description and a
  "show to pet owners" switch. One source of truth; smallest change; owners' view follows stock right away.
- **B. A plus selling through bills.** Products on bills, stock deducted on payment. Rejected for now: touches billing,
  receipts and statistics; can be added on top of A later.
- **Separate catalog linked to inventory.** Rejected: two lists to keep in sync, which is the problem the user wants gone.

## Decisions
- New inventory category **Vitamins** (alongside Vaccine, Medicine, Supply, Food).
- New item fields (all optional, so saved sessions still load): `brandId`, `photo`, `price` (selling), `desc`,
  `visible` (show to pet owners). The switch defaults on for Food, Vitamins and Medicine, off for Vaccine and Supply.
- New `Brand` record: `id`, `name`, optional `logo`. Stored as `db.brands`.
- **Permissions change:** staff can now add, edit and delete items and brands (before, only the admin could add or
  edit items). Recording stock in and out is unchanged.
- Deleting an item asks for confirmation; its past stock-log entries stay (shown as "deleted item").
- A brand that still has products cannot be deleted; the clinic is told how many products use it.
- Photos use the existing picker rules (JPEG or PNG, up to 10 MB, gallery or camera), same as pet photos.
- Owner "Few left" = the existing low-stock state (at or below reorder level, above zero).
- Products without a photo show a placeholder tile (category icon on a soft tint), never a broken image.
- Sample data uses made-up brand names; existing food/medicine items get brands, prices and descriptions; a few
  vitamins are added.

## Left to the builder
- Exact card sizes and grid columns per breakpoint (follow DESIGN.md image and card rules).
- Where the Brands list sits on the Inventory page (a section or a sheet).
