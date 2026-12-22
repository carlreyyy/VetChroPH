// Clinic products. A product is an inventory item, so stock, the clinic's list and the pet owners' Products page are one
// list. These rules decide what owners may see, how availability reads, and what the product and brand forms accept.
// Type-only imports keep this file runnable by `npm test` without the app bundler.
import type { Brand, DB, InventoryItem, StockCategory } from '../types';

export type StockState = 'out' | 'low' | 'ok';
export const stockState = (i: InventoryItem): StockState => (i.qty <= 0 ? 'out' : i.qty <= i.reorder ? 'low' : 'ok');

/** What owners see instead of stock counts. */
export type Availability = 'in' | 'few' | 'out';
export const AVAILABILITY: Record<Availability, { text: string; tone: 'ok' | 'warn' | 'bad' }> = {
  in: { text: 'In stock', tone: 'ok' }, few: { text: 'Few left', tone: 'warn' }, out: { text: 'Out of stock', tone: 'bad' },
};
const FROM_STATE: Record<StockState, Availability> = { ok: 'in', low: 'few', out: 'out' };
export const availability = (i: InventoryItem): Availability => FROM_STATE[stockState(i)];

export const CLINIC_CATS: StockCategory[] = ['Vaccine', 'Medicine', 'Vitamins', 'Supply', 'Food'];
export const OWNER_CAT_ORDER: StockCategory[] = ['Food', 'Vitamins', 'Medicine', 'Vaccine', 'Supply'];

/** Food, vitamins and medicine are shown to owners unless the clinic switches them off; vaccines and supplies are not. */
export const defaultVisible = (c: StockCategory) => c === 'Food' || c === 'Vitamins' || c === 'Medicine';
export const shownToOwners = (i: InventoryItem) => i.visible ?? defaultVisible(i.category);

/**
 * Gives items saved before sample pictures and the featured banner existed the demo data's picture and featured flag.
 * Only fields the item never had are filled: a picture the clinic removed is saved as `sample: ''`, a product it stopped
 * featuring as `featured: false`, and both stay that way. A chosen photo is left alone.
 */
export function addMissingDemoFields(saved: InventoryItem[], seed: InventoryItem[]) {
  for (const i of saved) {
    const s = seed.find(x => x.id === i.id); if (!s) continue;
    if (i.sample === undefined && !i.photo && s.sample) i.sample = s.sample;
    if (i.featured === undefined && s.featured !== undefined) i.featured = s.featured;
  }
}

export const brandsOf = (db: DB): Brand[] => db.brands || [];
/** The brand's name, or '' when the item has no brand or its brand no longer exists. */
export const brandName = (db: DB, id?: string) => (id && brandsOf(db).find(b => b.id === id)?.name) || '';

/** Products owners may see, filtered and sorted by name. Search ignores case and matches the name or the brand. */
export function ownerProducts(db: DB, f: { cat?: StockCategory | 'all'; brandId?: string; q?: string } = {}): InventoryItem[] {
  const q = (f.q || '').trim().toLowerCase();
  return (db.inventory || [])
    .filter(i => shownToOwners(i)
      && (!f.cat || f.cat === 'all' || i.category === f.cat)
      && (!f.brandId || f.brandId === 'all' || i.brandId === f.brandId)
      && (!q || i.name.toLowerCase().includes(q) || brandName(db, i.brandId).toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name));
}
/** What the Products banner advertises: featured products owners can see, except those out of stock. */
export const featuredProducts = (db: DB) => ownerProducts(db).filter(i => i.featured && availability(i) !== 'out');
export const ownerCategories = (db: DB) => OWNER_CAT_ORDER.filter(c => ownerProducts(db, { cat: c }).length > 0);

export const brandUsage = (db: DB, brandId: string) => (db.inventory || []).filter(i => i.brandId === brandId).length;
const norm = (s: string) => s.trim().toLowerCase();
export function brandError(db: DB, name: string, exceptId?: string): string | null {
  if (!name.trim()) return 'Enter the brand name';
  if (brandsOf(db).some(b => b.id !== exceptId && norm(b.name) === norm(name))) return 'This brand is already listed';
  return null;
}
/** Why a brand can't be deleted yet, or null when it can. */
export function brandDeleteError(db: DB, id: string): string | null {
  const n = brandUsage(db, id); if (!n) return null;
  return `${brandName(db, id)} is used by ${n} ${n === 1 ? 'product' : 'products'}. Move ${n === 1 ? 'it' : 'them'} to another brand first.`;
}

/** The product form's values: number fields hold what was typed until saved. */
export type ProductDraft = Omit<Partial<InventoryItem>, 'qty' | 'reorder' | 'cost' | 'price'> & {
  qty?: string | number; reorder?: string | number; cost?: string | number; price?: string | number;
};
const blank = (v?: string | number) => v == null || String(v).trim() === '';
/** Reads a typed amount. Thousands separators, spaces and the peso sign are allowed, so "₱1,200" is 1200. */
const amount = (v?: string | number) => Number(String(v ?? '').replace(/[,\s₱]/g, ''));
const badNumber = (v?: string | number) => !Number.isFinite(amount(v)) || amount(v) < 0;

export function productErrors(d: ProductDraft): Record<string, string> {
  const e: Record<string, string> = {};
  if (!d.name?.trim()) e.name = 'Enter the item name';
  if (!d.unit?.trim()) e.unit = 'Enter the unit, for example vials';
  if (blank(d.reorder) || badNumber(d.reorder)) e.reorder = 'Enter the reorder level';
  if (!blank(d.price) && badNumber(d.price)) e.price = 'Enter a price, or leave it blank';
  if (!blank(d.cost) && badNumber(d.cost)) e.cost = 'Enter a cost, or leave it blank';
  if (!blank(d.qty) && (badNumber(d.qty) || !Number.isInteger(amount(d.qty)))) e.qty = 'Enter a whole number, or leave it blank';
  return e;
}
/** The saved item. Run productErrors first. */
export function toItem(d: ProductDraft): Partial<InventoryItem> & { name: string } {
  return {
    ...d, name: (d.name || '').trim(), unit: (d.unit || '').trim(),
    qty: amount(d.qty) || 0, reorder: amount(d.reorder), cost: amount(d.cost) || 0,
    price: blank(d.price) ? undefined : amount(d.price),
    desc: d.desc?.trim() || undefined, brandId: d.brandId || undefined,
  };
}
