// Inventory (clinic stock) and products: medicines, vitamins, vaccines, supplies and food. Every item is also a product,
// so this is the one list behind the pet owners' Products page. Staff and the administrator record stock in or out,
// add, edit and delete items, set photos, brands and selling prices, and choose which items owners see.
// Low stock feeds the Statistics screen.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Btn, Chips, Empty, Field, Group, Picker, Pill, Row, Screen, Section, Seg, T, Toggle } from '../components/ui';
import { LedgerRow } from '../components/care';
import { Sheet, useConfirm } from '../components/overlays';
import { DataTable, Cell, Cols, useBP } from '../components/responsive';
import { PhotoChooser, ProductPhoto } from '../components/products';
import { BrandsSection } from './brands';
import { useApp } from '../store/AppStore';
import { useNav } from '../navigation/nav';
import { type } from '../theme';
import type { DB, InventoryItem, StockCategory } from '../types';
import { fmtD, money } from '../utils/format';
import { brandName, brandsOf, CLINIC_CATS, defaultVisible, productErrors, shownToOwners, stockState, toItem, type ProductDraft, type StockState } from '../utils/products';

type Filter = 'all' | 'low' | StockCategory;

export { stockState, type StockState };
export const inventoryOf = (db: DB) => db.inventory || [];
export function inventorySummary(db: DB) {
  const items = inventoryOf(db);
  return { items, low: items.filter(i => stockState(i) === 'low'), out: items.filter(i => stockState(i) === 'out'), value: items.reduce((s, i) => s + i.qty * i.cost, 0) };
}
const STATE_PILL: Record<StockState, { text: string; tone: 'ok' | 'warn' | 'bad' }> = { ok: { text: 'In stock', tone: 'ok' }, low: { text: 'Low stock', tone: 'warn' }, out: { text: 'Out of stock', tone: 'bad' } };
const NO_BRAND = 'none';

export function Inventory() {
  const { db, user, act } = useApp(); const { wide } = useBP(); const confirm = useConfirm(); const nav = useNav(); const clinic = user?.role !== 'owner';
  const [filter, setFilter] = useState<Filter>('all'); const [q, setQ] = useState('');
  const [adj, setAdj] = useState<InventoryItem | null>(null); const [dir, setDir] = useState<'in' | 'out'>('in'); const [amt, setAmt] = useState(''); const [note, setNote] = useState('');
  const [edit, setEdit] = useState<ProductDraft | null>(null); const [err, setErr] = useState<Record<string, string>>({});
  const { items, low, out, value } = inventorySummary(db);
  const log = (db.stockLog || []).slice(0, 5);
  const brand = (i: InventoryItem) => brandName(db, i.brandId);
  const ql = q.trim().toLowerCase();
  const list = items.filter(i => (filter === 'all' ? true : filter === 'low' ? stockState(i) !== 'ok' : i.category === filter)
    && (!ql || i.name.toLowerCase().includes(ql) || brand(i).toLowerCase().includes(ql)))
    .sort((a, b) => (stockState(a) === 'ok' ? 1 : 0) - (stockState(b) === 'ok' ? 1 : 0) || a.name.localeCompare(b.name));
  const pill = (i: InventoryItem) => <Pill text={STATE_PILL[stockState(i)].text} tone={STATE_PILL[stockState(i)].tone} />;

  const openAdjust = (i: InventoryItem) => { setAdj(i); setDir('in'); setAmt(''); setNote(''); setErr({}); };
  const saveAdjust = () => {
    const n = Math.round(Number(amt));
    if (!(n > 0)) return setErr({ amt: 'Enter how many' });
    if (dir === 'out' && n > adj!.qty) return setErr({ amt: `Only ${adj!.qty} ${adj!.unit} in stock` });
    act.adjustStock(adj!.id, dir === 'in' ? n : -n, note.trim() || (dir === 'in' ? 'Stock received' : 'Used or removed')); setAdj(null);
  };
  const set = (f: ProductDraft) => { setEdit(e => e && { ...e, ...f }); setErr({}); };
  const saveItem = () => {
    const e = productErrors(edit!); if (Object.keys(e).length) return setErr(e);
    act.saveItem(toItem(edit!)); setEdit(null);
  };
  const askDelete = () => {
    const it = items.find(x => x.id === edit!.id); setEdit(null); if (!it) return;
    confirm({ title: `Delete ${it.name}?`, body: "It will be removed from the inventory and from the pet owners' Products page. Its stock history stays in the log.", ok: 'Delete', tone: 'bad', icon: 'trash', onOk: () => act.deleteItem(it.id) });
  };
  const num = (k: 'qty' | 'reorder' | 'cost' | 'price') => (edit && edit[k] != null ? String(edit[k]) : '');

  // Stock counts, costs and clinic-only items are for the clinic. A pet owner who opens this address gets the Products page instead.
  if (!clinic) return (
    <Screen title="Inventory">
      <Empty icon="lock" title="This page is for clinic staff" sub="See the clinic's food, vitamins and medicine on the Products page."
        action={<Btn label="See products" icon="box" onPress={() => nav.navigate('Products')} />} />
    </Screen>
  );

  return (
    <Screen title="Inventory" wide big tabbed sub="Medicines, vitamins, vaccines, supplies and food in stock. Low items are flagged so they can be reordered."
      right={clinic ? <View style={{ flexDirection: 'row', gap: 8 }}>
        {wide && <Btn label="Owner view" icon="eye" kind="line" small onPress={() => nav.navigate('Products')} />}
        <Btn label="Add item" icon="plus" small onPress={() => { setErr({}); setEdit({ category: 'Supply', unit: 'pcs', qty: 0, reorder: 5, cost: 0 }); }} />
      </View> : undefined}>
      <Cols ratio={[1, 1]} stackBelow="desktop" gap={40}>
        <View style={{ gap: 4 }}>
          <Text style={type.h2}>Stock at a glance</Text>
          <LedgerRow n={items.length} label="items tracked" icon="box" />
          <LedgerRow alert n={low.length} label={low.length === 1 ? 'item low on stock' : 'items low on stock'} icon="alert" onPress={() => setFilter('low')} />
          <LedgerRow alert n={out.length} label={out.length === 1 ? 'item out of stock' : 'items out of stock'} icon="alert" onPress={() => setFilter('low')} />
          <LedgerRow n={money(value)} label="worth of stock at cost" icon="banknote" />
        </View>
        <Section title="Recent stock changes" sub="Every change is also written to the activity log.">
          <Group>{log.map(m => {
            const it = items.find(x => x.id === m.itemId);
            return <Row key={m.id} icon={m.change > 0 ? 'plus' : 'syringe'} title={`${m.change > 0 ? '+' : '−'}${Math.abs(m.change)} ${it ? `${it.unit} ${it.name}` : 'Deleted item'}`} sub={`${fmtD(m.date)} · ${m.note} · ${m.by}`} subLines={2} />;
          })}</Group>
        </Section>
      </Cols>

      <View style={wide ? { flexDirection: 'row', alignItems: 'center', gap: 20 } : { gap: 12 }}>
        <View style={{ flex: wide ? 1 : undefined }}><Chips options={[['all', 'All'], ['low', 'Low or out'], ...CLINIC_CATS.map(c => [c, c] as [Filter, string])]} value={filter} onChange={setFilter} /></View>
        <Field icon="search" placeholder="Search items or brands" value={q} onChangeText={setQ} style={wide ? { width: 300 } : undefined} />
      </View>

      {list.length === 0 ? <Empty icon="box" title="No items found" sub="Try another filter or search." /> : wide ? (
        <DataTable rows={list} keyOf={i => i.id} onRowPress={openAdjust} rowLabel={i => i.name}
          columns={[
            { key: 'p', label: 'Photo', width: 64, render: i => <ProductPhoto item={i} size={36} /> },
            { key: 'n', label: 'Item', flex: 2.6, render: i => <Cell title={i.name} sub={`${brand(i) ? brand(i) + ' · ' : ''}${!shownToOwners(i) ? 'Clinic only' : i.featured ? 'Featured' : 'Shown to owners'}`} /> },
            { key: 'c', label: 'Category', flex: 1, wideOnly: true, render: i => i.category },
            { key: 'q', label: 'In stock', flex: 1, render: i => `${i.qty} ${i.unit}` },
            { key: 'r', label: 'Reorder at', flex: 0.9, wideOnly: true, render: i => `${i.reorder} ${i.unit}` },
            { key: 'u', label: 'Unit cost', flex: 0.9, wideOnly: true, render: i => money(i.cost) },
            { key: 'sp', label: 'Price', flex: 0.9, render: i => (i.price != null ? money(i.price) : '—') },
            { key: 's', label: 'Status', width: 130, render: i => pill(i) },
          ]} />
      ) : (
        <Group>{list.map(i => <Row key={i.id} left={<ProductPhoto item={i} size={40} />} title={i.name} sub={`${i.qty} ${i.unit} · reorder at ${i.reorder}${brand(i) ? ' · ' + brand(i) : ''}${shownToOwners(i) && i.featured ? ' · Featured' : ''}`} right={pill(i)} onPress={() => openAdjust(i)} />)}</Group>
      )}
      <T.Small>Tap an item to record stock received or used, or to change its details.</T.Small>
      {clinic && !wide && <Btn label="See what pet owners see" icon="eye" kind="line" small onPress={() => nav.navigate('Products')} style={{ alignSelf: 'flex-start' }} />}

      {clinic && <BrandsSection />}

      <Sheet visible={!!adj} onClose={() => setAdj(null)} title={adj ? adj.name : ''} footer={<><Btn label="Cancel" kind="line" onPress={() => setAdj(null)} style={{ flex: 1 }} /><Btn label="Save" onPress={saveAdjust} style={{ flex: 1 }} /></>}>
        {adj && <>
          <Text style={type.body}>{adj.qty} {adj.unit} in stock now. Reorder at {adj.reorder} {adj.unit}.</Text>
          <Seg label="What happened?" options={[['in', 'Stock received'], ['out', 'Used or removed']]} value={dir} onChange={setDir} />
          <Field label={`How many ${adj.unit}?`} keyboardType="number-pad" value={amt} onChangeText={v => { setAmt(v.replace(/\D/g, '')); setErr({}); }} error={err.amt} placeholder="0" />
          <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder={dir === 'in' ? 'For example, delivery from supplier' : 'For example, used for vaccinations'} />
          {clinic && <Btn label="Edit item details" kind="line" small onPress={() => { setEdit({ ...adj }); setAdj(null); setErr({}); }} />}
        </>}
      </Sheet>

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit item' : 'New item'}
        footer={<>{edit?.id && <Btn label="Delete" icon="trash" kind="danger" style={{ flex: 1 }} onPress={askDelete} />}<Btn label="Save item" style={{ flex: 1 }} onPress={saveItem} /></>}>
        {edit && <>
          <PhotoChooser uri={edit.photo || edit.sample} onChange={photo => set({ photo, sample: '' })}
            preview={<ProductPhoto item={{ photo: edit.photo, sample: edit.sample, category: edit.category || 'Supply', name: edit.name || 'the item' }} size={96} />} />
          <Field label="Item name" value={edit.name || ''} onChangeText={v => set({ name: v })} error={err.name} />
          <Picker label="Brand" options={[[NO_BRAND, 'No brand'], ...brandsOf(db).map(b => [b.id, b.name] as [string, string])]}
            value={edit.brandId || NO_BRAND} onChange={k => set({ brandId: k === NO_BRAND ? undefined : k })} />
          <Seg label="Category" wrap options={CLINIC_CATS.map(c => [c, c] as [StockCategory, string])} value={edit.category} onChange={v => set({ category: v })} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Field style={{ flex: 1 }} label="Unit" value={edit.unit || ''} onChangeText={v => set({ unit: v })} error={err.unit} placeholder="vials" />
            <Field style={{ flex: 1 }} label="Unit cost (₱)" keyboardType="decimal-pad" value={num('cost')} onChangeText={v => set({ cost: v })} error={err.cost} />
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Field style={{ flex: 1 }} label="Selling price (₱)" keyboardType="decimal-pad" value={num('price')} onChangeText={v => set({ price: v })} error={err.price} placeholder="Optional" />
            <Field style={{ flex: 1 }} label="Reorder at" keyboardType="number-pad" value={num('reorder')} onChangeText={v => set({ reorder: v })} error={err.reorder} />
          </View>
          {!edit.id && <Field label="Starting stock" keyboardType="number-pad" value={num('qty')} onChangeText={v => set({ qty: v })} error={err.qty} />}
          <Field label="Description (optional)" multiline value={edit.desc || ''} onChangeText={v => set({ desc: v })} placeholder="What it is for and which pets it suits" />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={type.body}>Show on the pet owners' Products page</Text>
              <T.Small>Owners see the photo, brand, price and whether it is in stock, never the count or cost.</T.Small>
            </View>
            <Toggle label="Show on the pet owners' Products page" value={edit.visible ?? defaultVisible(edit.category || 'Supply')}
              onChange={() => set({ visible: !(edit.visible ?? defaultVisible(edit.category || 'Supply')) })} />
          </View>
          {(edit.visible ?? defaultVisible(edit.category || 'Supply')) && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.body}>Feature in the banner on the Products page</Text>
                <T.Small>Advertised at the top of the page while it is in stock.</T.Small>
              </View>
              <Toggle label="Feature in the banner on the Products page" value={!!edit.featured} onChange={() => set({ featured: !edit.featured })} />
            </View>
          )}
        </>}
      </Sheet>
    </Screen>
  );
}
