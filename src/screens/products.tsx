// Products: the food, vitamins and medicine the clinic carries, for pet owners. Staff and the administrator can open it
// from Inventory to see what owners see. Owners get the photo, brand, price and whether it is in stock, never the stock
// count or the clinic's cost. The list is the clinic's inventory, so it changes as soon as the clinic changes stock.
// It reads like a shop window: a banner with the products the clinic features, then a shelf of equal cards.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { Btn, Card, Chips, Empty, Field, Screen, T } from '../components/ui';
import { Sheet } from '../components/overlays';
import { AutoGrid, useBP } from '../components/responsive';
import { AvailabilityPill, ProductPhoto } from '../components/products';
import { useApp } from '../store/AppStore';
import { useNav } from '../navigation/nav';
import { colors, radius, type } from '../theme';
import type { InventoryItem, StockCategory } from '../types';
import { money } from '../utils/format';
import { AVAILABILITY, availability, brandName, brandsOf, featuredProducts, ownerCategories, ownerProducts } from '../utils/products';

export function Products() {
  const { db, user } = useApp(); const nav = useNav(); const { wide } = useBP(); const owner = user?.role === 'owner';
  const [cat, setCat] = useState<StockCategory | 'all'>('all'); const [brandId, setBrandId] = useState('all'); const [q, setQ] = useState('');
  const [open, setOpen] = useState<InventoryItem | null>(null);
  const all = ownerProducts(db);
  const brands = brandsOf(db).filter(b => all.some(i => i.brandId === b.id)).sort((a, b) => a.name.localeCompare(b.name));
  const list = ownerProducts(db, { cat, brandId, q });
  const featured = featuredProducts(db);
  const filtering = cat !== 'all' || brandId !== 'all' || !!q.trim();
  const brand = (i: InventoryItem) => brandName(db, i.brandId);
  const askClinic = () => { setOpen(null); nav.navigate('Main', { screen: 'Messages' } as never); };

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
        {!filtering && featured.length > 0 && <FeaturedBanner items={featured} brand={brand} owner={owner} onOpen={setOpen} onAsk={askClinic} />}
        {filters}
        {list.length === 0 ? <Empty icon="search" title="No products match" sub="Try another category, brand or search." /> : (
          <AutoGrid min={160} gap={12}>
            {list.map(i => <ProductCard key={i.id} item={i} brand={brand(i)} onPress={() => setOpen(i)} />)}
          </AutoGrid>
        )}
        <T.Small>Stock changes during the day. Message or call the clinic to check before you come in.</T.Small>
      </>}

      <Sheet visible={!!open} onClose={() => setOpen(null)} title={open?.name || ''}>
        {open && <View style={{ gap: 14 }}>
          <ProductPhoto item={open} style={{ maxWidth: 280, alignSelf: 'center' }} />
          <View style={{ gap: 4 }}>
            <T.Small>{brand(open) ? `${brand(open)} · ${open.category}` : open.category}</T.Small>
            <Text style={type.h2}>{open.price != null ? money(open.price) : 'Ask the clinic for the price'}</Text>
          </View>
          <View style={{ alignItems: 'flex-start' }}><AvailabilityPill item={open} /></View>
          {!!open.desc && <Text style={type.body}>{open.desc}</Text>}
          <T.Small>To buy, visit the clinic. Stock changes during the day, so message or call to check first.</T.Small>
          {owner && <Btn label="Message the clinic" icon="chat" kind="line" onPress={askClinic} />}
        </View>}
      </Sheet>
    </Screen>
  );
}

const cardPrice = (i: InventoryItem) => (i.price != null ? money(i.price) : 'Ask for the price');

/**
 * One product on the shelf. Every card in the grid has the same height: the card fills its grid cell, the name always
 * takes two lines of space and the brand line is always there, so rows match each other too.
 */
function ProductCard({ item: i, brand, onPress }: { item: InventoryItem; brand: string; onPress: () => void }) {
  const a = availability(i);
  return (
    <Card onPress={onPress} label={`${i.name}${brand ? `, ${brand}` : ''}, ${cardPrice(i)}, ${AVAILABILITY[a].text}`} style={st.card}>
      <View>
        <ProductPhoto item={i} style={{ borderRadius: 0, opacity: a === 'out' ? 0.45 : 1 }} />
        {a !== 'in' && <Text style={[st.ribbon, { backgroundColor: a === 'out' ? colors.bad : colors.warn }]}>{AVAILABILITY[a].text}</Text>}
      </View>
      <View style={st.cardBody}>
        <Text style={st.brand} numberOfLines={1}>{brand || '\u00a0'}</Text>
        <Text style={[type.h3, { minHeight: 42 }]} numberOfLines={2}>{i.name}</Text>
        <View style={{ flex: 1, minHeight: 4 }} />
        <Text style={[st.price, i.price == null && st.noPrice]} numberOfLines={1}>{cardPrice(i)}</Text>
        <View style={{ alignItems: 'flex-start' }}><AvailabilityPill item={i} /></View>
      </View>
    </Card>
  );
}

const SLIDE_MS = 6000;

/**
 * The products the clinic chose to feature, one at a time. It moves on every few seconds until the person picks a slide,
 * and never moves on its own when the device asks for reduced motion. Each slide keeps the same height.
 */
function FeaturedBanner({ items, brand, owner, onOpen, onAsk }: {
  items: InventoryItem[]; brand: (i: InventoryItem) => string; owner: boolean; onOpen: (i: InventoryItem) => void; onAsk: () => void;
}) {
  const { wide } = useBP();
  const [n, setN] = useState(0);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(r => { if (live) setStill(r); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setStill);
    return () => { live = false; sub?.remove?.(); };
  }, []);
  useEffect(() => {
    if (held || still || items.length < 2) return;
    const t = setInterval(() => setN(x => (x + 1) % items.length), SLIDE_MS);
    return () => clearInterval(t);
  }, [held, still, items.length]);
  const cur = n % items.length; const i = items[cur]; const b = brand(i);
  const stop = () => setHeld(true);

  const text = (
    <View style={{ flex: 1, gap: wide ? 8 : 6 }}>
      <Text style={st.eyebrow} numberOfLines={1}>{b ? `Featured · ${b}` : 'Featured'}</Text>
      {/* Room for the longest name and description, so the banner keeps its height from slide to slide. */}
      <View style={{ gap: wide ? 8 : 6, minHeight: wide ? 30 + 8 + 38 : 48 + 6 + 38 }}>
        <Text style={[st.bannerName, wide && st.bannerNameWide]} numberOfLines={wide ? 1 : 2}>{i.name}</Text>
        {!!i.desc && <Text style={st.bannerDesc} numberOfLines={2}>{i.desc}</Text>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Text style={[st.bannerPrice, wide && { fontSize: 28, lineHeight: 34 }]} numberOfLines={1}>{cardPrice(i)}</Text>
        <AvailabilityPill item={i} chip />
      </View>
    </View>
  );
  const buttons = (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {owner && <Btn label="Ask the clinic" icon="chat" kind="line" small onPress={() => { stop(); onAsk(); }} />}
      <Btn label="See details" kind="soft" small onPress={() => { stop(); onOpen(i); }} />
    </View>
  );
  const dots = items.length > 1 && (
    <View style={{ flexDirection: 'row', justifyContent: wide ? 'flex-start' : 'center' }}>
      {items.map((p, k) => (
        <Pressable key={p.id} onPress={() => { stop(); setN(k); }} accessibilityRole="button" accessibilityLabel={`Show ${p.name}`}
          accessibilityState={{ selected: k === cur }} hitSlop={4} style={{ padding: 6 }}>
          <View style={[st.dot, k === cur && st.dotOn]} />
        </Pressable>
      ))}
    </View>
  );
  return wide ? (
    <View testID="featured-banner" style={[st.banner, { flexDirection: 'row', alignItems: 'center', gap: 28, padding: 24 }]}>
      <ProductPhoto item={i} size={200} style={{ borderRadius: radius.xl }} />
      <View style={{ flex: 1, gap: 14 }}>{text}{buttons}{dots}</View>
    </View>
  ) : (
    <View testID="featured-banner" style={[st.banner, { padding: 16, gap: 12 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {text}
        <ProductPhoto item={i} size={112} style={{ borderRadius: radius.xl }} />
      </View>
      {buttons}
      {dots}
    </View>
  );
}

const st = StyleSheet.create({
  card: { flex: 1, padding: 0, overflow: 'hidden' },
  cardBody: { flex: 1, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, gap: 4 },
  brand: { ...type.small, fontSize: 11, lineHeight: 15, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', color: colors.accent },
  price: { ...type.h2, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  noPrice: { fontSize: 14, fontWeight: '600', color: colors.ink3 },
  ribbon: { ...type.small, position: 'absolute', top: 8, left: 8, color: '#fff', fontSize: 11.5, lineHeight: 15, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm, overflow: 'hidden' },
  banner: { backgroundColor: colors.accentDeep, borderRadius: radius.xl, overflow: 'hidden' },
  eyebrow: { ...type.small, fontSize: 11.5, lineHeight: 15, fontWeight: '700', letterSpacing: 0.9, textTransform: 'uppercase', color: '#C9D6E8' },
  bannerName: { ...type.h1, color: '#fff', fontSize: 20, lineHeight: 24 },
  bannerNameWide: { fontSize: 26, lineHeight: 30 },
  bannerDesc: { ...type.small, color: '#D5DEEA' },
  bannerPrice: { ...type.h1, color: '#fff', fontSize: 22, lineHeight: 28, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotOn: { width: 20, backgroundColor: '#fff' },
});
