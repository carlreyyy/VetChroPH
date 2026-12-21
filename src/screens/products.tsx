// Products: the food, vitamins and medicine the clinic carries, for pet owners. Staff and the administrator can open it
// from Inventory to see what owners see. Owners get the photo, brand, price and whether it is in stock, never the stock
// count or the clinic's cost. The list is the clinic's inventory, so it changes as soon as the clinic changes stock.
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Btn, Card, Chips, Empty, Field, Screen, T } from '../components/ui';
import { Sheet } from '../components/overlays';
import { AutoGrid, useBP } from '../components/responsive';
import { AvailabilityPill, ProductPhoto } from '../components/products';
import { useApp } from '../store/AppStore';
import { useNav } from '../navigation/nav';
import { colors, type } from '../theme';
import type { InventoryItem, StockCategory } from '../types';
import { money } from '../utils/format';
import { AVAILABILITY, availability, brandName, brandsOf, ownerCategories, ownerProducts } from '../utils/products';

export function Products() {
  const { db, user } = useApp(); const nav = useNav(); const { wide } = useBP(); const owner = user?.role === 'owner';
  const [cat, setCat] = useState<StockCategory | 'all'>('all'); const [brandId, setBrandId] = useState('all'); const [q, setQ] = useState('');
  const [open, setOpen] = useState<InventoryItem | null>(null);
  const all = ownerProducts(db);
  const brands = brandsOf(db).filter(b => all.some(i => i.brandId === b.id)).sort((a, b) => a.name.localeCompare(b.name));
  const list = ownerProducts(db, { cat, brandId, q });
  const brand = (i: InventoryItem) => brandName(db, i.brandId);
  const price = (i: InventoryItem) => (i.price != null ? money(i.price) : 'Ask the clinic for the price');

  const filters = (
    <View style={wide ? { flexDirection: 'row', alignItems: 'center', gap: 20 } : { gap: 12 }}>
      <View style={{ flex: wide ? 1 : undefined, gap: 10 }}>
        <Chips options={[['all', 'All'], ...ownerCategories(db).map(c => [c, c] as [StockCategory, string])]} value={cat} onChange={setCat} />
        {brands.length >= 2 && <Chips options={[['all', 'Any brand'], ...brands.map(b => [b.id, b.name] as [string, string])]} value={brandId} onChange={setBrandId} />}
      </View>
      <Field icon="search" placeholder="Search products" value={q} onChangeText={setQ} style={wide ? { width: 300 } : undefined} />
    </View>
  );

  return (
    <Screen title="Products" wide sub="Food, vitamins and medicine available at the clinic.">
      {all.length === 0 ? <Empty icon="box" title="No products listed yet" sub="The clinic hasn't added any products." /> : <>
        {filters}
        {list.length === 0 ? <Empty icon="search" title="No products match" sub="Try another category, brand or search." /> : (
          <AutoGrid min={160} gap={12}>
            {list.map(i => (
              <Card key={i.id} onPress={() => setOpen(i)} label={`${i.name}${brand(i) ? `, ${brand(i)}` : ''}, ${price(i)}, ${AVAILABILITY[availability(i)].text}`} style={{ padding: 10, gap: 8 }}>
                <ProductPhoto item={i} />
                <View style={{ gap: 2 }}>
                  <Text style={type.h3} numberOfLines={2}>{i.name}</Text>
                  {!!brand(i) && <T.Small>{brand(i)}</T.Small>}
                </View>
                <Text style={[type.body, { fontWeight: '600', color: i.price != null ? colors.ink : colors.ink3 }]}>{price(i)}</Text>
                <View style={{ alignItems: 'flex-start' }}><AvailabilityPill item={i} /></View>
              </Card>
            ))}
          </AutoGrid>
        )}
        <T.Small>Stock changes during the day. Message or call the clinic to check before you come in.</T.Small>
      </>}

      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open?.name || ''}>
        {open && <View style={{ gap: 14 }}>
          <ProductPhoto item={open} style={{ maxWidth: 280, alignSelf: 'center' }} />
          <View style={{ gap: 4 }}>
            <T.Small>{brand(open) ? `${brand(open)} · ${open.category}` : open.category}</T.Small>
            <Text style={type.h2}>{price(open)}</Text>
          </View>
          <View style={{ alignItems: 'flex-start' }}><AvailabilityPill item={open} /></View>
          {!!open.desc && <Text style={type.body}>{open.desc}</Text>}
          <T.Small>To buy, visit the clinic. Stock changes during the day, so message or call to check first.</T.Small>
          {owner && <Btn label="Message the clinic" icon="chat" kind="line" onPress={() => { setOpen(null); nav.navigate('Main', { screen: 'Messages' } as never); }} />}
        </View>}
      </Sheet>
    </Screen>
  );
}
