import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fonts, radius } from '../theme';
import { daysAgo, isValidISODate, toISODate } from '../utils';
import TerraceArt from './TerraceArt';
import { Button, Card, Chip, ErrorBanner, Input, T } from './ui';

/**
 * Shared form for adding and editing an expense.
 * initial: { amount, category_id, description, merchant, expense_date }
 */
export default function ExpenseForm({ categories, initial = {}, onSubmit, submitLabel = 'Save expense', onDelete }) {
  const today = toISODate(new Date());
  const yesterday = toISODate(daysAgo(1));

  const [amount, setAmount] = useState(initial.amount != null ? String(initial.amount) : '');
  const [categoryId, setCategoryId] = useState(initial.category_id ?? null);
  const [description, setDescription] = useState(initial.description || '');
  const [merchant, setMerchant] = useState(initial.merchant || '');
  const [date, setDate] = useState(initial.expense_date || today);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isCustomDate = date !== today && date !== yesterday;

  const onAmountChange = (text) => {
    let clean = text.replace(/[^0-9.]/g, '');
    const [whole, ...rest] = clean.split('.');
    if (rest.length) clean = `${whole}.${rest.join('').slice(0, 2)}`;
    setAmount(clean);
  };

  async function submit() {
    setError('');
    const value = parseFloat(amount);
    if (!value || value <= 0) return setError('Enter an amount greater than 0.');
    if (!categoryId) return setError('Pick a category.');
    if (!isValidISODate(date)) return setError('Date must look like 2026-12-11.');
    if (date > today) return setError("The date can't be in the future.");
    setSaving(true);
    try {
      await onSubmit({
        amount: Math.round(value * 100) / 100,
        category_id: categoryId,
        description: description.trim() || null,
        merchant: merchant.trim() || null,
        expense_date: date,
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={{ gap: 16 }}>
      {/* Amount */}
      <View style={styles.amountCard}>
        <TerraceArt seed={7} bands={8} palette="berry" />
        <Text style={styles.amountLabel}>Amount</Text>
        <View style={styles.amountRow}>
          <Text style={styles.rupee}>₹</Text>
          <TextInput
            value={amount}
            onChangeText={onAmountChange}
            placeholder="0"
            placeholderTextColor="rgba(255,255,255,0.35)"
            keyboardType="decimal-pad"
            style={[styles.amountInput, { width: Math.max(70, (amount.length || 1) * 27 + 16) }]}
            maxLength={10}
          />
        </View>
      </View>

      {/* Category */}
      <View>
        <Text style={styles.label}>Category</Text>
        <View style={styles.chipWrap}>
          {categories.map((c) => (
            <Chip
              key={c.id}
              label={c.name}
              icon={c.icon}
              color={c.color}
              selected={categoryId === c.id}
              onPress={() => setCategoryId(c.id)}
            />
          ))}
        </View>
      </View>

      <Input label="What was it for?" icon="create-outline" placeholder="e.g. Lunch with friends" value={description} onChangeText={setDescription} maxLength={500} />
      <Input label="Shop or place (optional)" icon="storefront-outline" placeholder="e.g. Dominos" value={merchant} onChangeText={setMerchant} maxLength={200} />

      {/* Date */}
      <View>
        <Text style={styles.label}>Date</Text>
        <View style={styles.chipWrap}>
          <Chip label="Today" icon="📅" selected={date === today} onPress={() => setDate(today)} />
          <Chip label="Yesterday" icon="⏪" selected={date === yesterday} onPress={() => setDate(yesterday)} />
          <Chip label="Other day" icon="🗓️" selected={isCustomDate} onPress={() => setDate(isCustomDate ? date : toISODate(daysAgo(2)))} />
        </View>
        {isCustomDate && (
          <Input style={{ marginTop: 10 }} icon="calendar-outline" placeholder="YYYY-MM-DD" value={date} onChangeText={setDate} maxLength={10} />
        )}
      </View>

      <ErrorBanner message={error} />
      <Button title={submitLabel} icon="checkmark" onPress={submit} loading={saving} />
      {onDelete && <Button title="Delete expense" icon="trash-outline" variant="danger" onPress={onDelete} />}
    </View>
  );
}

export function ScanBillCard({ onPress, loading }) {
  return (
    <Pressable onPress={onPress} disabled={loading} style={({ pressed }) => [styles.scan, pressed && { opacity: 0.85 }]}>
      <View style={styles.scanIcon}>{loading ? <ActivityIndicator color={colors.berry} /> : <Text style={{ fontSize: 22 }}>📸</Text>}</View>
      <View style={{ flex: 1 }}>
        <T v="h3">{loading ? 'Reading your bill…' : 'Scan a bill'}</T>
        <T v="small">{loading ? 'This takes a few seconds' : 'Snap a photo and we fill this in'}</T>
      </View>
      {!loading && <View style={styles.soon}><Ionicons name="camera" size={16} color={colors.white} /></View>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  amountCard: { alignItems: 'center', paddingVertical: 26, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.berry },
  amountLabel: { fontFamily: fonts.medium, fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  amountRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  rupee: { fontSize: 34, fontFamily: fonts.semibold, color: 'rgba(255,255,255,0.8)', marginRight: 6 },
  amountInput: { fontSize: 46, fontFamily: fonts.bold, color: colors.white, maxWidth: 280, textAlign: 'center', outlineStyle: 'none' },
  label: { fontSize: 13, fontFamily: fonts.medium, color: colors.sub, marginBottom: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  scan: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.pinkSoft, borderRadius: radius.lg, padding: 14 },
  scanIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  soon: { backgroundColor: colors.berry, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  soonText: { color: colors.white, fontSize: 10, fontFamily: fonts.semibold, letterSpacing: 0.5 },
});
