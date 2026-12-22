// Rules for clinic products: availability, what pet owners may see, filters, and form checks.
// Run with `npm test` (Node's built-in runner; Node strips the TypeScript types).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Brand, DB, InventoryItem } from '../src/types.ts';
import {
  addMissingDemoFields, availability, brandDeleteError, brandError, brandName, brandsOf, featuredProducts, ownerCategories, ownerProducts, productErrors, shownToOwners, toItem,
} from '../src/utils/products.ts';

const item = (o: Partial<InventoryItem> & Pick<InventoryItem, 'id' | 'name' | 'category'>): InventoryItem =>
  ({ unit: 'pcs', qty: 10, reorder: 2, cost: 1, updated: '2026-12-21', ...o });
const db = (inventory: InventoryItem[], brands: Brand[] = []) => ({ inventory, brands } as unknown as DB);

const BRANDS: Brand[] = [{ id: 'b1', name: 'Lusog Vet' }, { id: 'b2', name: 'VitaBuntot' }];
const SHOP = db([
  item({ id: 'v1', name: 'Multivitamin chews', category: 'Vitamins', brandId: 'b2' }),
  item({ id: 'f1', name: 'Puppy starter kibble', category: 'Food' }),
  item({ id: 'f2', name: 'Kidney care diet', category: 'Food', brandId: 'b1' }),
  item({ id: 'f3', name: 'Hidden food', category: 'Food', visible: false }),
  item({ id: 's1', name: 'Exam gloves', category: 'Supply' }),
  item({ id: 'x1', name: 'Anti-rabies vaccine', category: 'Vaccine' }),
  item({ id: 'm1', name: 'Dewormer tablets', category: 'Medicine' }),
], BRANDS);
const ids = (xs: InventoryItem[]) => xs.map(x => x.id);

test('availability: none left is out, at or below reorder is few, above is in', () => {
  assert.equal(availability(item({ id: 'a', name: 'a', category: 'Food', qty: 0, reorder: 5 })), 'out');
  assert.equal(availability(item({ id: 'a', name: 'a', category: 'Food', qty: 3, reorder: 5 })), 'few');
  assert.equal(availability(item({ id: 'a', name: 'a', category: 'Food', qty: 5, reorder: 5 })), 'few');
  assert.equal(availability(item({ id: 'a', name: 'a', category: 'Food', qty: 6, reorder: 5 })), 'in');
});

test('shownToOwners: without a choice, food, vitamins and medicine show; vaccines and supplies do not', () => {
  for (const c of ['Food', 'Vitamins', 'Medicine'] as const) assert.equal(shownToOwners(item({ id: 'a', name: 'a', category: c })), true, c);
  for (const c of ['Vaccine', 'Supply'] as const) assert.equal(shownToOwners(item({ id: 'a', name: 'a', category: c })), false, c);
});

test('shownToOwners: an explicit choice wins over the category default', () => {
  assert.equal(shownToOwners(item({ id: 'a', name: 'a', category: 'Food', visible: false })), false);
  assert.equal(shownToOwners(item({ id: 'a', name: 'a', category: 'Supply', visible: true })), true);
});

test('ownerProducts: hides clinic-only items and items switched off, sorted by name', () => {
  assert.deepEqual(ids(ownerProducts(SHOP)), ['m1', 'f2', 'v1', 'f1']);
});

test('ownerProducts: filters by category', () => {
  assert.deepEqual(ids(ownerProducts(SHOP, { cat: 'Vitamins' })), ['v1']);
  assert.deepEqual(ids(ownerProducts(SHOP, { cat: 'all' })), ['m1', 'f2', 'v1', 'f1']);
});

test('ownerProducts: filters by brand', () => {
  assert.deepEqual(ids(ownerProducts(SHOP, { brandId: 'b1' })), ['f2']);
  assert.deepEqual(ids(ownerProducts(SHOP, { brandId: 'all' })), ['m1', 'f2', 'v1', 'f1']);
});

test('ownerProducts: search ignores case and spaces, and matches brand names', () => {
  assert.deepEqual(ids(ownerProducts(SHOP, { q: '  lusog ' })), ['f2']);
  assert.deepEqual(ids(ownerProducts(SHOP, { q: 'KIBBLE' })), ['f1']);
  assert.deepEqual(ids(ownerProducts(SHOP, { q: 'gloves' })), []);
});

test('ownerCategories: only categories with products owners can see, food first', () => {
  assert.deepEqual(ownerCategories(SHOP), ['Food', 'Vitamins', 'Medicine']);
});

test('data saved before brands existed still works', () => {
  const old = { inventory: [item({ id: 'f1', name: 'Kibble', category: 'Food', brandId: 'b9' })] } as unknown as DB;
  assert.deepEqual(brandsOf(old), []);
  assert.equal(brandName(old, 'b9'), '');
  assert.equal(brandName(SHOP, undefined), '');
  assert.equal(brandName(SHOP, 'b1'), 'Lusog Vet');
  assert.deepEqual(ids(ownerProducts(old, { q: 'kib' })), ['f1']);
});

test('brandError: name needed, duplicates ignore case and spaces, a brand may keep its own name', () => {
  assert.equal(brandError(SHOP, '  '), 'Enter the brand name');
  assert.equal(brandError(SHOP, ' lusog vet '), 'This brand is already listed');
  assert.equal(brandError(SHOP, 'Lusog Vet', 'b1'), null);
  assert.equal(brandError(SHOP, 'Bantay Health'), null);
});

test('brandDeleteError: a brand with products cannot be deleted', () => {
  const two = db([...SHOP.inventory!, item({ id: 'f9', name: 'Senior diet', category: 'Food', brandId: 'b1' })], BRANDS);
  assert.equal(brandDeleteError(SHOP, 'b1'), 'Lusog Vet is used by 1 product. Move it to another brand first.');
  assert.equal(brandDeleteError(two, 'b1'), 'Lusog Vet is used by 2 products. Move them to another brand first.');
  assert.equal(brandDeleteError(db([], BRANDS), 'b1'), null);
});

test('productErrors: name, unit and reorder level are needed', () => {
  assert.deepEqual(Object.keys(productErrors({})).sort(), ['name', 'reorder', 'unit']);
  assert.deepEqual(productErrors({ name: 'Kibble', unit: 'bags', reorder: '0' }), {});
});

test('productErrors: price may be blank but not text or negative', () => {
  const ok = { name: 'Kibble', unit: 'bags', reorder: 5 };
  assert.equal(productErrors({ ...ok, price: '' }).price, undefined);
  assert.equal(productErrors({ ...ok, price: '120.50' }).price, undefined);
  assert.equal(productErrors({ ...ok, price: 'abc' }).price, 'Enter a price, or leave it blank');
  assert.equal(productErrors({ ...ok, price: '-5' }).price, 'Enter a price, or leave it blank');
});

test('addMissingDemoFields: items saved before pictures existed get their sample picture', () => {
  const seed = [item({ id: 'i1', name: 'Kibble', category: 'Food', sample: 'puppy-kibble' }), item({ id: 'i2', name: 'Chews', category: 'Vitamins', sample: 'chews' }),
    item({ id: 'i3', name: 'Oil', category: 'Vitamins', sample: 'oil' }), item({ id: 'i4', name: 'Drops', category: 'Medicine', sample: 'drops' })];
  const saved = [
    item({ id: 'i1', name: 'Kibble (renamed)', category: 'Food' }),            // saved before pictures: gets one
    item({ id: 'i2', name: 'Chews', category: 'Vitamins', sample: '' }),      // picture removed by the clinic: stays removed
    item({ id: 'i3', name: 'Oil', category: 'Vitamins', photo: 'file:///oil.jpg' }), // has its own photo: unchanged
    item({ id: 'i9', name: 'New treats', category: 'Food' }),                 // added by the clinic: no sample exists
  ];
  addMissingDemoFields(saved, seed);
  assert.deepEqual(saved.map(i => i.sample), ['puppy-kibble', '', undefined, undefined]);
  assert.equal(saved[2].photo, 'file:///oil.jpg');
});

test('productErrors: peso amounts may be written with thousands separators', () => {
  const ok = { name: 'Kibble', unit: 'bags', reorder: '1,000' };
  assert.deepEqual(productErrors({ ...ok, price: '1,200', cost: '1,200.50', qty: '1,500' }), {});
});

test('productErrors: cost and starting stock are checked, not silently turned into zero', () => {
  const ok = { name: 'Kibble', unit: 'bags', reorder: 5 };
  assert.equal(productErrors({ ...ok, cost: '' }).cost, undefined);
  assert.equal(productErrors({ ...ok, cost: 'abc' }).cost, 'Enter a cost, or leave it blank');
  assert.equal(productErrors({ ...ok, cost: '-50' }).cost, 'Enter a cost, or leave it blank');
  assert.equal(productErrors({ ...ok, qty: '' }).qty, undefined);
  assert.equal(productErrors({ ...ok, qty: '-5' }).qty, 'Enter a whole number, or leave it blank');
  assert.equal(productErrors({ ...ok, qty: '2.5' }).qty, 'Enter a whole number, or leave it blank');
});

test('toItem: reads amounts written with thousands separators', () => {
  const r = toItem({ name: 'Kibble', unit: 'bags', reorder: '1,000', price: '1,200', cost: '1,200.50', qty: '1,500' });
  assert.equal(r.price, 1200);
  assert.equal(r.cost, 1200.5);
  assert.equal(r.qty, 1500);
  assert.equal(r.reorder, 1000);
});

test('toItem: trims text, turns numbers into numbers, and clears blank price and description', () => {
  const r = toItem({ name: ' Kibble ', unit: ' bags ', reorder: '5', price: '', desc: ' ' });
  assert.equal(r.name, 'Kibble');
  assert.equal(r.unit, 'bags');
  assert.equal(r.reorder, 5);
  assert.equal(r.qty, 0);
  assert.equal(r.cost, 0);
  assert.equal(r.price, undefined);
  assert.equal(r.desc, undefined);
  assert.equal(toItem({ name: 'Kibble', unit: 'bags', reorder: 5, price: '320', qty: '14', cost: '210.5' }).price, 320);
  assert.equal(toItem({ name: 'Kibble', unit: 'bags', reorder: 5, qty: '14', cost: '210.5' }).cost, 210.5);
});

test('featuredProducts: featured products owners can see and can buy, by name', () => {
  const r = featuredProducts(db([
    item({ id: 'a', name: 'Puppy kibble', category: 'Food', featured: true }),
    item({ id: 'b', name: 'Calcium tablets', category: 'Vitamins', featured: true, qty: 0 }),   // out of stock: not advertised
    item({ id: 'c', name: 'Hidden food', category: 'Food', featured: true, visible: false }),   // owners can't see it
    item({ id: 'd', name: 'Exam gloves', category: 'Supply', featured: true }),                // clinic-only category
    item({ id: 'e', name: 'Flea drops', category: 'Medicine', featured: true, qty: 2, reorder: 3 }), // few left: still shown
    item({ id: 'f', name: 'Omega oil', category: 'Vitamins' }),                                // not featured
    item({ id: 'g', name: 'Chews', category: 'Vitamins', featured: false }),
  ]));
  assert.deepEqual(ids(r), ['e', 'a']);
  assert.deepEqual(featuredProducts(db([])), []);
  assert.deepEqual(featuredProducts({} as DB), []);
});

test('addMissingDemoFields: items saved before the banner existed get the demo featured flag', () => {
  const seed = [item({ id: 'i1', name: 'Kibble', category: 'Food', featured: true }), item({ id: 'i2', name: 'Chews', category: 'Vitamins', featured: true }),
    item({ id: 'i3', name: 'Oil', category: 'Vitamins' })];
  const saved = [
    item({ id: 'i1', name: 'Kibble', category: 'Food' }),                    // saved before the banner: featured like the demo
    item({ id: 'i2', name: 'Chews', category: 'Vitamins', featured: false }), // switched off by the clinic: stays off
    item({ id: 'i3', name: 'Oil', category: 'Vitamins', featured: true }),    // switched on by the clinic: stays on
  ];
  addMissingDemoFields(saved, seed);
  assert.deepEqual(saved.map(i => i.featured), [true, false, true]);
});

test('toItem: keeps the clinic\'s choices to hide or feature a product', () => {
  const base = { name: 'Kibble', unit: 'bags', reorder: 5 };
  assert.equal(toItem({ ...base, visible: false }).visible, false);
  assert.equal(toItem({ ...base, featured: true }).featured, true);
  assert.equal(toItem({ ...base, featured: false }).featured, false);
});
