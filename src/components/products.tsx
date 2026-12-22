// Product pictures and availability, shared by the clinic's Inventory page and the pet owners' Products page.
// A missing photo, or one that can't load (for example picked in an earlier browser session), shows a placeholder
// tile with the category icon, never a broken image.
import React, { useState } from 'react';
import { Image, ImageSourcePropType, Platform, StyleProp, View, ViewStyle } from 'react-native';
import { Icon, IconName } from './Icon';
import { PRODUCT_PHOTOS } from '../data/photos';
import { Btn, Pill, T } from './ui';
import { colors } from '../theme';
import { AVAILABILITY, availability } from '../utils/products';
import { pickPhoto, takePhoto, RULES_IMAGE } from '../utils/files';
import type { Brand, InventoryItem, StockCategory } from '../types';

const CAT_ICON: Record<StockCategory, IconName> = { Vaccine: 'syringe', Medicine: 'pill', Vitamins: 'heart', Supply: 'clip', Food: 'box' };

/** Square picture: a chosen photo (`uri`), else a bundled sample, else the placeholder. Without `size` it fills its parent's width. */
function Picture({ uri, sample, label, icon, size, style }: { uri?: string; sample?: ImageSourcePropType; label: string; icon: IconName; size?: number; style?: StyleProp<ViewStyle> }) {
  const [failed, setFailed] = useState<string | null>(null);
  const box: ViewStyle = size ? { width: size, height: size, borderRadius: Math.min(10, size * 0.24) } : { width: '100%', aspectRatio: 1, borderRadius: 10 };
  const source = uri ? (failed !== uri ? { uri } : undefined) : sample;
  if (source) return (
    <View style={[box, { overflow: 'hidden', backgroundColor: colors.subtle }, style]}>
      <Image source={source} onError={() => uri && setFailed(uri)} resizeMode="cover" accessibilityLabel={label} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} />
    </View>
  );
  return (
    <View style={[box, { backgroundColor: colors.tileTeal, alignItems: 'center', justifyContent: 'center' }, style]} accessibilityLabel={label}>
      <Icon name={icon} size={size ? size * 0.42 : 40} color={colors.teal} />
    </View>
  );
}

export function ProductPhoto({ item, size, style }: { item: Pick<InventoryItem, 'photo' | 'sample' | 'category' | 'name'>; size?: number; style?: StyleProp<ViewStyle> }) {
  return <Picture uri={item.photo} sample={item.sample ? PRODUCT_PHOTOS[item.sample] : undefined} label={`Photo of ${item.name}`} icon={CAT_ICON[item.category] || 'box'} size={size} style={style} />;
}

export function BrandLogo({ brand, size = 40 }: { brand?: Brand; size?: number }) {
  return <Picture uri={brand?.logo} label={brand ? `${brand.name} logo` : 'No logo'} icon="tag" size={size} />;
}

/** Choose, take or remove a product photo or brand logo. Same rules as pet photos: JPEG or PNG, up to 10 MB. */
export function PhotoChooser({ uri, onChange, preview, noun = 'photo' }: { uri?: string; onChange: (uri: string | undefined) => void; preview: React.ReactNode; noun?: string }) {
  const [err, setErr] = useState('');
  const choose = async (camera?: boolean) => {
    const r = await (camera ? takePhoto() : pickPhoto());
    if (typeof r === 'string') setErr(r); else if (r?.uri) { setErr(''); onChange(r.uri); }
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      {preview}
      <View style={{ flex: 1, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Btn label={`Choose ${noun}`} icon="image" kind="line" small onPress={() => choose()} />
          {Platform.OS !== 'web' && <Btn label={`Take ${noun}`} icon="camera" kind="line" small onPress={() => choose(true)} />}
          {!!uri && <Btn label={`Remove ${noun}`} icon="trash" kind="ghost" small onPress={() => { setErr(''); onChange(undefined); }} />}
        </View>
        {err ? <T.Small color={colors.bad}>{err}</T.Small> : <T.Small>{RULES_IMAGE}</T.Small>}
      </View>
    </View>
  );
}

/** In stock, Few left or Out of stock. Never shows the count. */
export function AvailabilityPill({ item, chip }: { item: InventoryItem; chip?: boolean }) {
  const a = AVAILABILITY[availability(item)];
  return <Pill text={a.text} tone={a.tone} chip={chip} />;
}
