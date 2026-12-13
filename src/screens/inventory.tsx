// Inventory (clinic stock): medicines, vaccines, supplies and food. Staff and the administrator can see stock and record
// stock in or out; only the administrator adds items or changes their details. Low stock feeds the Statistics screen.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Btn, Chips, Empty, Field, Group, Pill, Row, Screen, Section, Seg, T } from '../components/ui';
import { LedgerRow } from '../components/care';
import { Sheet } from '../components/overlays';
import { DataTable, Cell, Cols, useBP } from '../components/responsive';
import { useApp } from '../store/AppStore';
import { colors, type } from '../theme';
import type { DB, InventoryItem, StockCategory } from '../types';
import { fmtD, money } from '../utils/format';

const CATS: StockCategory[] = ['Vaccine', 'Medicine', 'Supply', 'Food'];
type Filter = 'all' | 'low' | StockCategory;

export type StockState = 'out' | 'low' | 'ok';
export const stockState = (i: InventoryItem): StockState => (i.qty <= 0 ? 'out' : i.qty <= i.reorder ? 'low' : 'ok');
export const inventoryOf = (db: DB) => db.inventory || [];
export function inventorySummary(db: DB) {
  const items = inventoryOf(db);
  return { items, low: items.filter(i => stockState(i) === 'low'), out: items.filter(i => stockState(i) === 'out'), value: items.reduce((s, i) => s + i.qty * i.cost, 0) };
}
const STATE_PILL: Record<StockState, { text: string; tone: 'ok' | 'warn' | 'bad' }> = { ok: { text: 'In stock', tone: 'ok' }, low: { text: 'Low stock', tone: 'warn' }, out: { text: 'Out of stock', tone: 'bad' } };

export function Inventory() {
  const { db, user, act } = useApp(); const { wide } = useBP(); const admin = user?.role === 'admin';
  const [filter, setFilter] = useState<Filter>('all'); const [q, setQ] = useState('');
  const [adj, setAdj] = useState<InventoryItem | null>(null); const [dir, setDir] = useState<'in' | 'out'>('in'); const [amt, setAmt] = useState(''); const [note, setNote] = useState('');
  const [edit, setEdit] = useState<Partial<InventoryItem> | null>(null); const [err, setErr] = useState<Record<string, string>>({});
  const { items, low, out, value } = inventorySummary(db);
  const log = (db.stockLog || []).slice(0, 5);
  const list = items.filter(i => (filter === 'all' ? true : filter === 'low' ? stockState(i) !== 'ok' : i.category === filter) && (!q || i.name.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (stockState(a) === 'ok' ? 1 : 0) - (stockState(b) === 'ok' ? 1 : 0) || a.name.localeCompare(b.name));
  const pill = (i: InventoryItem) => <Pill text={STATE_PILL[stockState(i)].text} tone={STATE_PILL[stockState(i)].tone} />;

  const openAdjust = (i: InventoryItem) => { setAdj(i); setDir('in'); setAmt(''); setNote(''); setErr({}); };
  const saveAdjust = () => {
    const n = Math.round(Number(amt));
    if (!(n > 0)) return setErr({ amt: 'Enter how many' });
    if (dir === 'out' && n > adj!.qty) return setErr({ amt: `Only ${adj!.qty} ${adj!.unit} in stock` });
    act.adjustStock(adj!.id, dir === 'in' ? n : -n, note.trim() || (dir === 'in' ? 'Stock received' : 'Used or removed')); setAdj(null);
  };
  const saveItem = () => {
    const e: Record<string, string> = {};
    if (!edit!.name?.trim()) e.name = 'Enter the item name'; if (!edit!.unit?.trim()) e.unit = 'Enter the unit, for example vials';
    if (edit!.reorder == null || Number.isNaN(Number(edit!.reorder))) e.reorder = 'Enter the reorder level';
    if (Object.keys(e).length) return setErr(e);
    act.saveItem({ ...edit!, name: edit!.name!.trim(), unit: edit!.unit!.trim(), qty: Number(edit!.qty) || 0, reorder: Number(edit!.reorder), cost: Number(edit!.cost) || 0 }); setEdit(null);
  };
  const num = (k: 'qty' | 'reorder' | 'cost') => edit && edit[k] != null ? String(edit[k]) : '';

  return (
    <Screen title="Inventory" wide big tabbed sub="Medicines, vaccines, supplies and food in stock. Low items are flagged so they can be reordered."
      right={admin ? <Btn label="Add item" icon="plus" small onPress={() => { setErr({}); setEdit({ category: 'Supply', unit: 'pcs', qty: 0, reorder: 5, cost: 0 }); }} /> : undefined}>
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
            return <Row key={m.id} icon={m.change > 0 ? 'plus' : 'syringe'} title={`${m.change > 0 ? '+' : '−'}${Math.abs(m.change)} ${it?.unit || ''} ${it?.name || ''}`} sub={`${fmtD(m.date)} · ${m.note} · ${m.by}`} subLines={2} />;
          })}</Group>
        </Section>
      </Cols>

      <View style={wide ? { flexDirection: 'row', alignItems: 'center', gap: 20 } : { gap: 12 }}>
        <View style={{ flex: wide ? 1 : undefined }}><Chips options={[['all', 'All'], ['low', 'Low or out'], ...CATS.map(c => [c, c] as [Filter, string])]} value={filter} onChange={setFilter} /></View>
        <Field icon="search" placeholder="Search items" value={q} onChangeText={setQ} style={wide ? { width: 300 } : undefined} />
      </View>

      {list.length === 0 ? <Empty icon="box" title="No items found" sub="Try another filter or search." /> : wide ? (
        <DataTable rows={list} keyOf={i => i.id} onRowPress={openAdjust} rowLabel={i => i.name}
          columns={[
            { key: 'n', label: 'Item', flex: 2.2, render: i => <Cell title={i.name} sub={`Updated ${fmtD(i.updated)}`} /> },
            { key: 'c', label: 'Category', flex: 1, render: i => i.category },
            { key: 'q', label: 'In stock', flex: 1, render: i => `${i.qty} ${i.unit}` },
            { key: 'r', label: 'Reorder at', flex: 1, render: i => `${i.reorder} ${i.unit}` },
            { key: 'u', label: 'Unit cost', flex: 1, render: i => money(i.cost) },
            { key: 's', label: 'Status', width: 130, render: i => pill(i) },
          ]} />
      ) : (
        <Group>{list.map(i => <Row key={i.id} icon="box" title={i.name} sub={`${i.qty} ${i.unit} · reorder at ${i.reorder}`} right={pill(i)} onPress={() => openAdjust(i)} />)}</Group>
      )}
      <T.Small>Tap an item to record stock received or used.{admin ? ' Only the administrator can add items or change their details.' : ''}</T.Small>

      <Sheet visible={!!adj} onClose={() => setAdj(null)} title={adj ? adj.name : ''} footer={<><Btn label="Cancel" kind="line" onPress={() => setAdj(null)} style={{ flex: 1 }} /><Btn label="Save" onPress={saveAdjust} style={{ flex: 1 }} /></>}>
        {adj && <>
          <Text style={type.body}>{adj.qty} {adj.unit} in stock now. Reorder at {adj.reorder} {adj.unit}.</Text>
          <Seg label="What happened?" options={[['in', 'Stock received'], ['out', 'Used or removed']]} value={dir} onChange={setDir} />
          <Field label={`How many ${adj.unit}?`} keyboardType="number-pad" value={amt} onChangeText={v => { setAmt(v.replace(/\D/g, '')); setErr({}); }} error={err.amt} placeholder="0" />
          <Field label="Note (optional)" value={note} onChangeText={setNote} placeholder={dir === 'in' ? 'For example, delivery from supplier' : 'For example, used for vaccinations'} />
          {admin && <Btn label="Edit item details" kind="line" small onPress={() => { setEdit({ ...adj }); setAdj(null); setErr({}); }} />}
        </>}
      </Sheet>

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit item' : 'New item'} footer={<Btn label="Save item" style={{ flex: 1 }} onPress={saveItem} />}>
        {edit && <>
          <Field label="Item name" value={edit.name || ''} onChangeText={v => setEdit({ ...edit, name: v })} error={err.name} />
          <Seg label="Category" wrap options={CATS.map(c => [c, c] as [StockCategory, string])} value={edit.category} onChange={v => setEdit({ ...edit, category: v })} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Field style={{ flex: 1 }} label="Unit" value={edit.unit || ''} onChangeText={v => setEdit({ ...edit, unit: v })} error={err.unit} placeholder="vials" />
            <Field style={{ flex: 1 }} label="Unit cost (₱)" keyboardType="decimal-pad" value={num('cost')} onChangeText={v => setEdit({ ...edit, cost: v as never })} />
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {!edit.id && <Field style={{ flex: 1 }} label="Starting stock" keyboardType="number-pad" value={num('qty')} onChangeText={v => setEdit({ ...edit, qty: v as never })} />}
            <Field style={{ flex: 1 }} label="Reorder at" keyboardType="number-pad" value={num('reorder')} onChangeText={v => setEdit({ ...edit, reorder: v as never })} error={err.reorder} />
          </View>
        </>}
      </Sheet>
    </Screen>
  );
}
