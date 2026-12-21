// Brands of the products the clinic carries, shown on the Inventory page. Staff and the administrator add, rename and
// delete brands and set their logos. A brand that still has products can't be deleted until they are moved.
import { useState } from 'react';
import { View } from 'react-native';
import { Btn, Empty, Field, Group, Row, Section, T } from '../components/ui';
import { Sheet } from '../components/overlays';
import { BrandLogo, PhotoChooser } from '../components/products';
import { useApp } from '../store/AppStore';
import { colors } from '../theme';
import type { Brand } from '../types';
import { brandError, brandsOf, brandUsage } from '../utils/products';

type Draft = { id?: string; name: string; logo?: string };

export function BrandsSection() {
  const { db, act } = useApp();
  const [edit, setEdit] = useState<Draft | null>(null); const [err, setErr] = useState(''); const [blocked, setBlocked] = useState('');
  const brands = [...brandsOf(db)].sort((a, b) => a.name.localeCompare(b.name));
  const open = (b?: Brand) => { setErr(''); setBlocked(''); setEdit(b ? { ...b } : { name: '' }); };
  const save = () => { const e = brandError(db, edit!.name, edit!.id); if (e) return setErr(e); act.saveBrand(edit!); setEdit(null); };
  const remove = () => { const why = act.deleteBrand(edit!.id!); if (why) setBlocked(why); else setEdit(null); };
  const count = (n: number) => (n === 1 ? '1 product' : `${n} products`);

  return (
    <Section title="Brands" sub="A brand that still has products can't be deleted." action="Add brand" onAction={() => open()}>
      {brands.length === 0 ? <Empty icon="tag" title="No brands yet" sub="Add the brands you sell so pet owners can find them." />
        : <Group>{brands.map(b => <Row key={b.id} left={<BrandLogo brand={b} size={36} />} title={b.name} sub={count(brandUsage(db, b.id))} onPress={() => open(b)} chevron />)}</Group>}

      <Sheet visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit brand' : 'New brand'}
        footer={<>{edit?.id && <Btn label="Delete" icon="trash" kind="danger" style={{ flex: 1 }} onPress={remove} />}<Btn label="Save brand" style={{ flex: 1 }} onPress={save} /></>}>
        {edit && <View style={{ gap: 16 }}>
          <PhotoChooser noun="logo" uri={edit.logo} onChange={logo => setEdit({ ...edit, logo })} preview={<BrandLogo brand={{ id: edit.id || '', name: edit.name || 'Brand', logo: edit.logo }} size={72} />} />
          <Field label="Brand name" value={edit.name} onChangeText={v => { setEdit({ ...edit, name: v }); setErr(''); }} error={err} />
          {!!blocked && <T.Small color={colors.bad}>{blocked}</T.Small>}
        </View>}
      </Sheet>
    </Section>
  );
}
