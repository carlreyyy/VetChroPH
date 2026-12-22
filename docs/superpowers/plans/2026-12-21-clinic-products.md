# Clinic Products and Brands Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pet owners browse the clinic's food, vitamins and medicine (brand, photo, price, availability); staff and the admin add, edit and delete products, brands and photos from the Inventory page, which stays the single list.

**Architecture:** A product is an `InventoryItem` with optional new fields (`brandId`, `photo`, `price`, `desc`, `visible`) plus a new `db.brands` list. All rules (availability, who sees what, filtering, validation) live in one pure module, `src/utils/products.ts`, unit-tested with Node's built-in test runner. Screens read through those rules; store actions in `AppStore.tsx` stay thin.

**Tech Stack:** Expo SDK 58, React Native 0.88 (web preview), React Navigation 7 (not Expo Router, see AGENTS.md), TypeScript 6, `node --test` (Node 22.20 strips TS types natively; no new dependency).

**Spec:** `docs/superpowers/specs/2026-12-21-clinic-products-design.md`

## Global Constraints

- No new npm dependencies. Reuse `pickPhoto()` / `takePhoto()` from `src/utils/files.ts` for every photo and logo.
- Every new `DB`/`InventoryItem` field is optional; screens use `db.brands || []` and fall back to category defaults, so data saved earlier today still loads.
- Owners never see stock counts, unit cost, or items that are not shown to owners.
- Owner availability copy, exactly: `In stock` (tone ok), `Few left` (tone warn), `Out of stock` (tone bad).
- No price set → owners see `Ask the clinic for the price`.
- Sample brand names are made up (no real brands): `Lusog Vet`, `VitaBuntot`, `Bantay Health`, `Kalinga Pet`.
- Source files hold UTF-8 (₱, ñ, –). Edit them with the Edit/Write tools only, never a PowerShell `Get-Content | Set-Content` pipeline.
- Lint is not set up in this project (no ESLint config); do not add one. Verification is `npm test` + `npm run typecheck`.
- Commits go on `feature/redesign-2026`, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Data saved earlier the same day has no `brands` and items have no `visible`/`price`: both pages load, and items follow the category default (Food, Vitamins, Medicine shown; Vaccine, Supply hidden). Pinned in Task 1 (`shownToOwners`, `brandsOf`).
2. Clinic-only things never reach owners: supplies and vaccines by default, any item switched off even if it is Food. Pinned in Task 1 (`ownerProducts`).
3. A product whose brand id points at nothing shows with no brand instead of crashing. Pinned in Task 1 (`brandName`).
4. A photo that can't load (picked in an earlier browser session, or too large to keep in saved data) shows the placeholder tile, never a broken image. Pinned in Task 2 (`ProductPhoto` `onError`) and checked in Task 4's screenshots.
5. Bad form input: price blank is fine, price `abc` or `-5` is an error; a brand name that only differs by case or spaces is a duplicate. Pinned in Task 1 (`productErrors`, `brandError`).

---

### Task 1: Product rules, data shape and test runner

**Files:**
- Create: `src/utils/products.ts`, `tests/products.test.ts`
- Modify: `src/types.ts`, `src/screens/inventory.tsx` (re-export `stockState`), `tsconfig.json`, `package.json`

**Interfaces:**
- Produces (`src/types.ts`):
  - `StockCategory = 'Vaccine' | 'Medicine' | 'Vitamins' | 'Supply' | 'Food'`
  - `InventoryItem` gains `brandId?: string; photo?: string; price?: number; desc?: string; visible?: boolean`
  - `export interface Brand { id: string; name: string; logo?: string }`; `DB` gains `brands?: Brand[]`
- Produces (`src/utils/products.ts`, **type-only imports**, so Node can run it):
  - `type StockState = 'out' | 'low' | 'ok'`; `stockState(i: InventoryItem): StockState` (moved here from inventory.tsx, same rule)
  - `type Availability = 'in' | 'few' | 'out'`; `AVAILABILITY: Record<Availability, { text: string; tone: 'ok' | 'warn' | 'bad' }>`; `availability(i): Availability` (ok→in, low→few, out→out)
  - `CLINIC_CATS: StockCategory[] = ['Vaccine', 'Medicine', 'Vitamins', 'Supply', 'Food']`; `OWNER_CAT_ORDER: StockCategory[] = ['Food', 'Vitamins', 'Medicine', 'Vaccine', 'Supply']`
  - `defaultVisible(c: StockCategory): boolean`; `shownToOwners(i: InventoryItem): boolean` (= `i.visible ?? defaultVisible(i.category)`)
  - `brandsOf(db: DB): Brand[]`; `brandName(db: DB, id?: string): string` (`''` when missing)
  - `ownerProducts(db: DB, f?: { cat?: StockCategory | 'all'; brandId?: string; q?: string }): InventoryItem[]`: shown items only, `brandId` `'all'`/undefined = any, `q` trimmed and case-insensitive over name and brand name, sorted by name
  - `ownerCategories(db: DB): StockCategory[]`: categories that have a shown item, in `OWNER_CAT_ORDER`
  - `brandUsage(db: DB, brandId: string): number`
  - `brandError(db: DB, name: string, exceptId?: string): string | null`: `'Enter the brand name'` | `'This brand is already listed'`
  - `brandDeleteError(db: DB, id: string): string | null`: `` `${name} is used by ${n} product(s). Move them to another brand first.` `` using `1 product … Move it` / `n products … Move them`
  - `type ProductDraft = Omit<Partial<InventoryItem>, 'qty' | 'reorder' | 'cost' | 'price'> & { qty?: string | number; reorder?: string | number; cost?: string | number; price?: string | number }`
  - `productErrors(d: ProductDraft): Record<string, string>`: `name` 'Enter the item name', `unit` 'Enter the unit, for example vials', `reorder` 'Enter the reorder level' (same as today), `price` 'Enter a price, or leave it blank' (non-number or negative)
  - `toItem(d: ProductDraft): Partial<InventoryItem> & { name: string }`: trims text, numbers via `Number`, `qty`/`cost` default 0, blank price → `undefined`, blank `desc` → `undefined`

- [ ] **Step 1: Add the test runner.** `package.json` scripts: `"test": "node --test tests/*.test.ts"`. `tsconfig.json` compilerOptions: `"allowImportingTsExtensions": true` (allowed because Expo's base sets `noEmit`; lets tests import `../src/utils/products.ts`).
- [ ] **Step 2: Write the failing tests** in `tests/products.test.ts` (`node:test`, `node:assert/strict`, a tiny `db()` helper building `{ inventory, brands } as unknown as DB`):
  - `availability`: qty 0 → `'out'`; qty 3, reorder 5 → `'few'`; qty 5, reorder 5 → `'few'`; qty 6, reorder 5 → `'in'`
  - `shownToOwners`: no `visible` on Food/Vitamins/Medicine → true, on Vaccine/Supply → false; `visible: false` Food → false; `visible: true` Supply → true
  - `ownerProducts`: hides a Supply and a `visible:false` Food; `cat: 'Vitamins'` returns only vitamins; `q: '  lusog '` matches by brand name; `q: 'KIBBLE'` matches by name; result is name-sorted
  - `ownerCategories`: `['Food', 'Vitamins', 'Medicine']` order regardless of item order
  - `brandsOf({} as DB)` → `[]`; `brandName(db, 'nope')` → `''`
  - `brandError`: `''` → 'Enter the brand name'; `' lusog vet '` when `Lusog Vet` exists → 'This brand is already listed'; same name with its own `exceptId` → null
  - `brandDeleteError`: brand with 1 item → `'Lusog Vet is used by 1 product. Move it to another brand first.'`; with 2 → `'… 2 products. Move them …'`; unused → null
  - `productErrors`: empty draft has `name`, `unit`, `reorder` keys; `price: ''` → no `price` key; `price: 'abc'` and `price: '-5'` → `price` error
  - `toItem({ name: ' Kibble ', unit: 'bags', reorder: '5', price: '', desc: ' ' })` → `name: 'Kibble'`, `reorder: 5`, `qty: 0`, `cost: 0`, `price: undefined`, `desc: undefined`
- [ ] **Step 3: Run** `npm test`. Expected: FAIL, cannot find module `../src/utils/products.ts`.
- [ ] **Step 4: Implement** the types and `src/utils/products.ts` above. In `src/screens/inventory.tsx` delete the local `StockState`/`stockState` and add `export { stockState, type StockState } from '../utils/products';` so `statistics.tsx` keeps working unchanged.
- [ ] **Step 5: Run** `npm test` → all pass; `npm run typecheck` → exits 0 with no output.
- [ ] **Step 6: Commit** `feat(products): product rules, brand type and node test runner` (paths: `src/types.ts src/utils/products.ts tests/products.test.ts src/screens/inventory.tsx tsconfig.json package.json`).

### Task 2: Store actions, sample data and shared product visuals

**Files:**
- Modify: `src/store/AppStore.tsx`, `src/data/seed.ts`
- Create: `src/components/products.tsx`

**Interfaces:**
- Consumes: Task 1 types, `brandDeleteError`, `availability`, `AVAILABILITY`.
- Produces (actions on `act`, all no-ops for the `owner` role):
  - `saveItem(i: Partial<InventoryItem> & { name: string })`: signature unchanged; new fields pass through (setting `photo`/`brandId`/`price`/`desc` to `undefined` clears them)
  - `deleteItem(id: string): void`: removes from `db.inventory`, keeps its `stockLog` entries, log `Deleted inventory item: ${name}`, toast `Item deleted`
  - `saveBrand(b: { id?: string; name: string; logo?: string }): void`: log `Added brand: …` / `Updated brand: …`, toast `Brand saved`
  - `deleteBrand(id: string): string | null`: returns `brandDeleteError(...)` without changing anything when in use; otherwise removes, log `Deleted brand: ${name}`, toast `Brand deleted`, returns null
- Produces (`src/components/products.tsx`):
  - `ProductPhoto({ item, size, style }: { item: Pick<InventoryItem, 'photo' | 'category' | 'name'>; size?: number; style?: StyleProp<ViewStyle> })`: square image; with no photo **or after the image's `onError`**, a placeholder tile with the category icon (Vaccine `syringe`, Medicine `pill`, Vitamins `heart`, Supply `clip`, Food `box`) using the pet-photo fallback treatment in DESIGN.md §3.7 (icon in `accent` on `brand50`). No `size` = fills its parent's width.
  - `AvailabilityPill({ item }: { item: InventoryItem })`: `Pill` with `AVAILABILITY[availability(item)]`
  - `BrandLogo({ brand, size }: { brand?: Brand; size?: number })`: logo image, else `tag` icon tile; same `onError` fallback

- [ ] **Step 1: Actions.** Add the four actions above next to `saveItem`/`adjustStock` in `AppStore.tsx`. In `saveSession` add `'logo'` to the keys dropped when too large (`k === 'uri' || k === 'photo' || k === 'qrUri'`).
- [ ] **Step 2: Sample data** in `seed.ts`: `db.brands` = `b1 Lusog Vet`, `b2 VitaBuntot`, `b3 Bantay Health`, `b4 Kalinga Pet` (no logos). Give existing items brand and selling price: Dewormer tablets b3 ₱35, Amoxicillin 250 mg b3 ₱25, Metronidazole 250 mg b3 ₱20, Flea and tick drops b3 ₱450, Kidney care diet b1 ₱165. Add: Puppy starter kibble 1 kg (Food, b4, bags, qty 14, reorder 5, cost 210, price 320); Adult cat food 400 g (Food, b4, packs, 9/5, 120, 185); Multivitamin chews (Vitamins, b2, bottles, 10/4, 280, 420); Skin and coat omega oil (Vitamins, b2, bottles, 2/3, 350, 520); Calcium tablets (Vitamins, b2, bottles, 0/3, 190, 290). One plain sentence of `desc` for each branded item. Vaccines and supplies stay unbranded, unpriced and hidden by default. Ids continue `i13…`.
- [ ] **Step 3: Visuals.** Build `src/components/products.tsx` as above.
- [ ] **Step 4: Run** `npm run typecheck` → exit 0; `npm test` → pass.
- [ ] **Step 5: Commit** `feat(products): product and brand actions, sample products, product photo`.

### Task 3: Clinic side, Inventory becomes products and brands

**Files:**
- Modify: `src/screens/inventory.tsx`
- Create: `src/screens/brands.tsx`
- Modify: `scripts/screenshots.js`

**Interfaces:**
- Consumes: Task 1 rules and `ProductDraft`/`productErrors`/`toItem`; Task 2 actions and visuals.
- Produces: `export function BrandsSection()` in `src/screens/brands.tsx` (self-contained: list, add/edit sheet, delete).

- [ ] **Step 1: Permissions and list.** Replace the `admin` check with `clinic = user.role !== 'owner'` for Add item, Edit item details and Delete. Category chips and the form use `CLINIC_CATS`. Wide table: a leading 56px column with `ProductPhoto size={36}`, the Item cell sub becomes `` `${brand ? brand + ' · ' : ''}${shownToOwners(i) ? 'Shown to owners' : 'Clinic only'}` ``, add a `Price` column (`money(price)` or `—`). Search also matches brand name. In "Recent stock changes", a missing item reads `Deleted item`. Update the file's header comment and the footnote to `Tap an item to record stock received or used, or to change its details.`
- [ ] **Step 2: Product form.** `edit` state becomes `ProductDraft | null`; save = `productErrors` then `act.saveItem(toItem(edit))`. Field order: photo (`ProductPhoto size={96}` + `Choose photo` / `Take photo` / `Remove photo`, wired like `choosePhoto` in `src/screens/pets.tsx:275`, error shown under it), Item name, Brand (`Picker`, first option `''` = `No brand`), Category, Unit + Unit cost (₱), Selling price (₱) + Reorder at (+ Starting stock for new items), Description (multiline), `Toggle` labelled `Show on the pet owners' Products page`, displaying `edit.visible ?? defaultVisible(edit.category)`; only an explicit toggle sets `visible`.
- [ ] **Step 3: Delete.** Existing items get a `Delete` button (`kind="line"`, `trash` icon) in the form footer. Close the sheet first, then `confirm({ title: `Delete ${name}?`, body: "It will be removed from the inventory and from the pet owners' Products page. Its stock history stays in the log.", ok: 'Delete', tone: 'bad', icon: 'trash', onOk: () => act.deleteItem(id) })`.
- [ ] **Step 4: Brands.** `BrandsSection` in `src/screens/brands.tsx`, placed under the item list: Section `Brands`, sub `A brand that still has products can't be deleted.`, `Add brand` button; rows show `BrandLogo`, name and `` `${n} product(s)` `` and open a Sheet with logo (pick/take/remove as above), Name (`brandError` shown as field error), `Delete` + `Save brand`. Delete: if `act.deleteBrand(id)` returns a message, show it with `toast(msg, true)` and keep the sheet open; otherwise close.
- [ ] **Step 5: Screenshots.** In `scripts/screenshots.js`, staff block, after `36-staff-documents`: `go('/inventory')` → `37-staff-inventory`; `clickText('Add item')` → `38-staff-product-form`.
- [ ] **Step 6: Run** `npm test` → pass; `npm run typecheck` → exit 0; `npm run screenshots` → no `PAGEERROR`/`NOT FOUND` lines. Open `screenshots/37-*.png` and `38-*.png`: photo column and placeholders render, brand and price show, form shows photo, brand, price, description and the toggle.
- [ ] **Step 7: Commit** `feat(inventory): staff manage products, brands and photos`.

### Task 4: Owner Products page and entry points

**Files:**
- Create: `src/screens/products.tsx`
- Modify: `src/navigation/RootNavigator.tsx`, `src/navigation/linking.ts`, `src/navigation/OwnerNav.tsx`, `src/screens/ownerHome.tsx`, `src/screens/owner.tsx`, `src/screens/inventory.tsx`, `scripts/screenshots.js`

**Interfaces:**
- Consumes: `ownerProducts`, `ownerCategories`, `brandsOf`, `brandName`, `ProductPhoto`, `AvailabilityPill`.
- Produces: `export function Products()`, stack route `Products` at URL `products`.

- [ ] **Step 1: Page.** `Screen` title `Products`, sub `Food, vitamins and medicine available at the clinic.` Category `Chips` (`all` = `All`, then `ownerCategories(db)`); a brand `Chips` row (`all` = `Any brand`) only when 2+ brands have shown products; `Field` with `search` icon, placeholder `Search products`. Cards in `AutoGrid min={160} gap={12}`: full-width `ProductPhoto`, name (2 lines), brand, `money(price)` or `Ask the clinic for the price`, `AvailabilityPill`. No counts or cost anywhere. Empty: nothing shown at all → `No products listed yet` / `The clinic hasn't added any products.`; filters match nothing → `No products match` / `Try another category, brand or search.` Footnote: `Stock changes during the day. Message or call the clinic to check before you come in.`
- [ ] **Step 2: Detail sheet.** Tapping a card opens a `Sheet` titled with the name: large `ProductPhoto`, brand, category, price, `AvailabilityPill`, `desc`, and for owners a `Message the clinic` button (close the sheet, then `nav.navigate('Main', { screen: 'Messages' })`).
- [ ] **Step 3: Routes and entry points.** `RootNavigator` shared screens: `<Stack.Screen name="Products" component={Products} />`. `linking.ts`: `Products: 'products'` and `TITLES.Products = 'Products'`. `OwnerNav` `SECTION`: `Products: 'Home'`. Owner Home "Your clinic" buttons: add `Products` (`box` icon, `kind="line"`, small). `ClinicInfo`: a `Products` Section with one Row (`box`, `Food, vitamins and medicine`, sub `` `${n} products listed` ``) placed after services. Inventory header: `Owner view` button (`eye`, `kind="line"`, small) → `nav.navigate('Products')`.
- [ ] **Step 4: Screenshots.** Owner block, after `21-owner-paybill-proof`: `go('/products')` → `22-owner-products`; `clickText('Multivitamin chews')` → `23-owner-product-detail`.
- [ ] **Step 5: Run** `npm test` → pass; `npm run typecheck` → exit 0; `npm run screenshots` → no `PAGEERROR`/`NOT FOUND`. Check `22-*.png`: two-column cards, no syringes/gloves/vaccines, `Few left` on omega oil, `Out of stock` on calcium and metronidazole. Check `23-*.png`: detail sheet with description and price.
- [ ] **Step 6: Live check (scratch script, not committed).** A puppeteer script in the scratchpad, signed in as Clinic Staff in one session: add brand `Test Brand`, add product `Test Treats` (Food, Test Brand, qty 2, reorder 5, price 99) → `/products` shows it with `Few left`; record 2 used → `Out of stock`; try deleting `Test Brand` → in-use message; delete `Test Treats` → gone from `/products` and the Inventory list, stock log shows `Deleted item`; now deleting `Test Brand` works.
- [ ] **Step 7: Commit** `feat(products): owner Products page with brand and category filters`.
