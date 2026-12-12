import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { api } from '../../api';
import { useAuth } from '../../auth';
import { Button, Card, CategoryIcon, ErrorBanner, Input, Screen, SectionTitle, T } from '../../components/ui';
import { useCategories } from '../../hooks';
import { colors, fonts, radius } from '../../theme';
import { confirmAsync } from '../../utils';

const EMOJIS = ['📦', '🏋️', '☕', '🎮', '🐶', '✈️', '🎁', '💇', '📱', '🍺', '🚗', '👶'];
const COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#8B5CF6', '#64748B'];

export default function Profile() {
  const { user, logout } = useAuth();
  const { categories, reload } = useCategories();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState(EMOJIS[1]);
  const [color, setColor] = useState(COLORS[0]);
  const [essential, setEssential] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const custom = categories.filter((c) => !c.is_default);
  const defaults = categories.filter((c) => c.is_default);

  async function addCategory() {
    setError('');
    if (!name.trim()) return setError('Give your category a name.');
    setSaving(true);
    try {
      await api('/categories', { method: 'POST', body: { name: name.trim(), icon, color, is_essential: essential } });
      setName(''); setAdding(false); setEssential(false);
      await reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeCategory(c) {
    const ok = await confirmAsync(`Delete "${c.name}"?`, 'Expenses in this category will be kept but become uncategorised.', 'Delete');
    if (!ok) return;
    try {
      await api(`/categories/${c.id}`, { method: 'DELETE' });
      await reload();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <Screen>
      <T v="h1">Profile</T>

      <Card style={styles.userCard}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase() || '?'}</Text></View>
        <View style={{ flex: 1 }}>
          <T v="h3">{user?.name}</T>
          <T v="small">{user?.email}</T>
        </View>
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="My categories" action={adding ? 'Cancel' : '+ New'} onAction={() => { setAdding(!adding); setError(''); }} />

        {adding && (
          <View style={styles.newCat}>
            <Input placeholder="Category name, e.g. Gym" value={name} onChangeText={setName} maxLength={50} icon="pricetag-outline" />
            <Text style={styles.smallLabel}>Icon</Text>
            <View style={styles.wrap}>
              {EMOJIS.map((e) => (
                <Pressable key={e} onPress={() => setIcon(e)} style={[styles.emoji, icon === e && { borderColor: colors.forest, backgroundColor: colors.mint }]}>
                  <Text style={{ fontSize: 20 }}>{e}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.smallLabel}>Colour</Text>
            <View style={styles.wrap}>
              {COLORS.map((c) => (
                <Pressable key={c} onPress={() => setColor(c)} style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchActive]}>
                  {color === c && <Ionicons name="checkmark" size={16} color={colors.white} />}
                </Pressable>
              ))}
            </View>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.medium, color: colors.ink }}>Essential spending</Text>
                <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: colors.sub }}>Needs like bills and food. Helps the budget planner.</Text>
              </View>
              <Switch value={essential} onValueChange={setEssential} trackColor={{ true: colors.forest }} />
            </View>
            <ErrorBanner message={error} />
            <Button title="Add category" icon="add" onPress={addCategory} loading={saving} />
          </View>
        )}

        {!adding && error ? <ErrorBanner message={error} /> : null}

        {custom.length === 0 && !adding && (
          <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: colors.sub }}>You haven't made any yet. Tap “+ New” to create your own.</Text>
        )}
        {custom.map((c) => (
          <View key={c.id} style={styles.catRow}>
            <CategoryIcon icon={c.icon} color={c.color} size={38} />
            <Text style={styles.catName}>{c.name}</Text>
            <Pressable onPress={() => removeCategory(c)} hitSlop={10}>
              <Ionicons name="trash-outline" size={19} color={colors.danger} />
            </Pressable>
          </View>
        ))}
      </Card>

      <Card style={{ gap: 12 }}>
        <SectionTitle title="Default categories" />
        <View style={styles.wrap}>
          {defaults.map((c) => (
            <View key={c.id} style={styles.defaultChip}>
              <Text>{c.icon}</Text>
              <Text style={{ fontSize: 13, color: colors.ink, fontWeight: '500' }}>{c.name}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Button title="Log out" icon="log-out-outline" variant="danger" onPress={logout} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.forest,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: colors.white, fontSize: 22, fontFamily: fonts.bold },
  newCat: { gap: 10, backgroundColor: colors.bg, padding: 14, borderRadius: radius.md },
  smallLabel: { fontSize: 13, fontFamily: fonts.medium, color: colors.sub },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  emoji: {
    width: 44, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: colors.line,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white,
  },
  swatch: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  swatchActive: { borderWidth: 3, borderColor: colors.white, boxShadow: '0px 0px 0px 2px #121411' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  catName: { flex: 1, fontSize: 15, fontFamily: fonts.medium, color: colors.ink },
  defaultChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bg,
    paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill,
  },
});
