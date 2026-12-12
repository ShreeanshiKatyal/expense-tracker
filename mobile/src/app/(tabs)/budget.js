import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { api } from '../../api';
import TerraceArt from '../../components/TerraceArt';
import {
  Banner, Button, Card, CategoryIcon, Chip, ErrorBanner, Input, Loading, ProgressBar, RoundButton, Screen, SectionTitle, T, UnderlineTabs,
} from '../../components/ui';
import { useCategories } from '../../hooks';
import { colors, fonts, radius } from '../../theme';
import { formatMoney } from '../../utils';

// Which category each common bill belongs to (so it isn't counted twice)
const PRESETS = [
  { name: 'Rent', cat: 'Rent', icon: '🏠' },
  { name: 'Electricity', cat: 'Bills & Utilities', icon: '💡' },
  { name: 'Water', cat: 'Bills & Utilities', icon: '💧' },
  { name: 'LPG gas', cat: 'Bills & Utilities', icon: '🔥' },
  { name: 'Groceries', cat: 'Groceries', icon: '🛒' },
];
const iconFor = (name) => PRESETS.find((p) => p.name.toLowerCase() === name.toLowerCase())?.icon || '🧾';

export default function Budget() {
  const { categories } = useCategories();
  const [data, setData] = useState(undefined); // undefined = loading
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try { setData(await api('/budget/current')); setError(''); } catch (e) { setError(e.message); setData((d) => d ?? null); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (data === undefined) return <Loading />;
  if (editing || !data?.plan) {
    return <Setup categories={categories} existing={data?.plan} onDone={async () => { await load(); setEditing(false); }} onCancel={data?.plan ? () => setEditing(false) : null} />;
  }
  return <PlanView data={data} error={error} onEdit={() => setEditing(true)} />;
}

/* ---------------------------- Setup ---------------------------- */
function Setup({ categories, existing, onDone, onCancel }) {
  const [period, setPeriod] = useState(existing?.period || 'monthly');
  const [income, setIncome] = useState(existing ? String(existing.income) : '');
  const [savings, setSavings] = useState(existing ? String(existing.requested_savings) : '');
  const [bills, setBills] = useState(PRESETS.map((p, i) => ({ key: `p${i}`, name: p.name, amount: '', frequency: 'monthly' })));
  const [extra, setExtra] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // load saved bills
  useFocusEffect(useCallback(() => {
    api('/budget/fixed').then((list) => {
      if (!list.length) return;
      setBills((prev) => {
        const saved = list.map((f) => ({ key: `s${f.id}`, name: f.name, amount: String(f.amount), frequency: f.frequency }));
        const savedNames = new Set(saved.map((f) => f.name.toLowerCase()));
        const missingPresets = prev.filter((b) => b.key.startsWith('p') && !savedNames.has(b.name.toLowerCase()));
        return [...saved, ...missingPresets];
      });
    }).catch(() => {});
  }, []));

  const setBill = (key, patch) => setBills((b) => b.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const num = (t) => t.replace(/[^0-9.]/g, '');
  const catId = (name) => {
    const target = PRESETS.find((p) => p.name.toLowerCase() === name.toLowerCase())?.cat;
    return target ? categories.find((c) => c.name === target)?.id ?? null : null;
  };

  async function submit() {
    setError('');
    const inc = parseFloat(income);
    if (!inc || inc <= 0) return setError('Enter your income first.');
    const sav = parseFloat(savings) || 0;
    const filled = bills.filter((b) => parseFloat(b.amount) > 0);
    setSaving(true);
    try {
      await api('/budget/fixed', {
        method: 'PUT',
        body: filled.map((b) => ({ name: b.name.trim(), amount: parseFloat(b.amount), frequency: b.frequency, category_id: catId(b.name) })),
      });
      await api('/budget/generate', { method: 'POST', body: { period, income: inc, savings_goal: sav } });
      await onDone();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  const label = period === 'weekly' ? 'week' : 'month';
  return (
    <Screen>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <T v="h1">{existing ? 'Update plan' : 'Budget planner'}</T>
          <T v="small">Tell us your numbers. We build the plan.</T>
        </View>
        {onCancel && <RoundButton icon="close" onPress={onCancel} />}
      </View>

      <UnderlineTabs value={period} onChange={setPeriod} options={[{ label: 'Monthly plan', value: 'monthly' }, { label: 'Weekly plan', value: 'weekly' }]} />

      <Input label={`Money coming in each ${label} (₹)`} icon="cash-outline" placeholder="e.g. 30000" keyboardType="numeric" value={income} onChangeText={(t) => setIncome(num(t))} />
      <Input label={`How much do you want to save each ${label}? (₹)`} icon="flag-outline" placeholder="e.g. 5000" keyboardType="numeric" value={savings} onChangeText={(t) => setSavings(num(t))} />

      <View style={{ gap: 12 }}>
        <SectionTitle title="Your regular bills" />
        <T v="small" style={{ marginTop: -6 }}>Leave blank anything you don't pay. Pick weekly or monthly for each.</T>
        {bills.map((b) => (
          <View key={b.key} style={styles.bill}>
            <View style={styles.billTop}>
              <Text style={{ fontSize: 20 }}>{iconFor(b.name)}</Text>
              <T v="bodyStrong" style={{ flex: 1 }}>{b.name}</T>
              {!b.key.startsWith('p') && (
                <Pressable onPress={() => setBills((x) => x.filter((y) => y.key !== b.key))} hitSlop={10}><Ionicons name="close-circle" size={20} color={colors.faint} /></Pressable>
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Input style={{ flex: 1 }} placeholder="₹ amount" keyboardType="numeric" value={b.amount} onChangeText={(t) => setBill(b.key, { amount: num(t) })} inputStyle={{ paddingVertical: 10 }} />
              <Chip small label="Monthly" selected={b.frequency === 'monthly'} onPress={() => setBill(b.key, { frequency: 'monthly' })} />
              <Chip small label="Weekly" selected={b.frequency === 'weekly'} onPress={() => setBill(b.key, { frequency: 'weekly' })} />
            </View>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input style={{ flex: 1 }} icon="add" placeholder="Add another bill (e.g. Internet)" value={extra} onChangeText={setExtra} maxLength={40} />
          <RoundButton icon="checkmark" dark size={54} disabled={!extra.trim()} onPress={() => { setBills((b) => [...b, { key: `n${Date.now()}`, name: extra.trim(), amount: '', frequency: 'monthly' }]); setExtra(''); }} />
        </View>
      </View>

      <ErrorBanner message={error} />
      <Button title={existing ? 'Update my plan' : 'Create my plan'} icon="sparkles" onPress={submit} loading={saving} />
    </Screen>
  );
}

/* ---------------------------- Plan ---------------------------- */
const STATUS = {
  comfortable: { tone: 'success', text: 'You are on track. This plan fits your income with room to spare.' },
  tight: { tone: 'warning', text: 'Tight plan. We trimmed your wants so your savings goal still works.' },
  adjusted: { tone: 'warning', text: 'Your savings goal was too high for your bills, so we set a realistic one.' },
  impossible: { tone: 'danger', text: 'Your bills are higher than your income. Review your bills below.' },
};

function PlanView({ data, error, onEdit }) {
  const { plan, progress: pr } = data;
  const per = plan.period === 'weekly' ? 'week' : 'month';
  const st = STATUS[plan.status];
  const barColor = pr.percent > 100 ? colors.danger : pr.percent >= 80 ? colors.warning : colors.forest;

  return (
    <Screen>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <T v="h1">Your {plan.period} plan</T>
          <T v="small">{pr.days_left} {pr.days_left === 1 ? 'day' : 'days'} left this {per}</T>
        </View>
        <RoundButton icon="create-outline" onPress={onEdit} />
      </View>
      <ErrorBanner message={error} />

      <View style={styles.hero}>
        <TerraceArt seed={9} bands={9} palette="green" />
        <T v="label" color="rgba(255,255,255,0.8)">Left to spend this {per}</T>
        <Text style={styles.heroValue}>{formatMoney(Math.max(pr.remaining, 0))}</Text>
        <ProgressBar percent={pr.percent} color={barColor === colors.forest ? colors.leaf : barColor} track="rgba(255,255,255,0.25)" height={8} />
        <View style={styles.glass}>
          <View style={{ flex: 1 }}>
            <T v="caption">Safe to spend each day</T>
            <T v="h3">{formatMoney(pr.safe_daily)}</T>
          </View>
          <View style={{ flex: 1 }}>
            <T v="caption">Saving this {per}</T>
            <T v="h3" color={colors.forest}>{formatMoney(plan.savings_goal)}</T>
          </View>
        </View>
      </View>

      <Banner message={st.text} tone={st.tone} />
      {pr.alerts.map((a) => <Banner key={a} message={a} tone={a.includes('over budget') ? 'danger' : 'warning'} />)}

      <View style={{ gap: 12 }}>
        <SectionTitle title="Spending limits" />
        {plan.status === 'impossible' ? null : pr.categories.map((c) => {
          const color = c.state === 'over' ? colors.danger : c.state === 'warning' ? colors.warning : colors.forest;
          return (
            <Card key={c.category_id} style={{ gap: 10 }}>
              <View style={styles.catTop}>
                <CategoryIcon icon={c.icon} color={c.color} size={40} />
                <View style={{ flex: 1 }}>
                  <T v="bodyStrong">{c.name}</T>
                  <T v="small">{c.is_essential ? 'Essential' : 'Flexible'}</T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T v="bodyStrong" color={color}>{formatMoney(c.spent)}</T>
                  <T v="small">of {formatMoney(c.limit)}</T>
                </View>
              </View>
              <ProgressBar percent={c.percent} color={color} />
            </Card>
          );
        })}
        {pr.unplanned_spent > 0 && <T v="small">Plus {formatMoney(pr.unplanned_spent)} spent in categories outside your plan.</T>}
      </View>

      {plan.fixed.length > 0 && (
        <Card style={{ gap: 12 }}>
          <SectionTitle title="Fixed bills" />
          {plan.fixed.map((f) => (
            <View key={f.name} style={styles.fixedRow}>
              <Text style={{ fontSize: 18 }}>{iconFor(f.name)}</Text>
              <T v="body" style={{ flex: 1 }}>{f.name}</T>
              <T v="bodyStrong">{formatMoney(f.amount)}</T>
            </View>
          ))}
          <View style={[styles.fixedRow, styles.totalRow]}>
            <T v="bodyStrong" style={{ flex: 1 }}>Total per {per}</T>
            <T v="bodyStrong">{formatMoney(plan.fixed_total)}</T>
          </View>
        </Card>
      )}

      {plan.tips.length > 0 && (
        <View style={{ gap: 10 }}>
          <SectionTitle title="Tips for you" />
          {plan.tips.map((t) => (
            <View key={t} style={styles.tip}>
              <Ionicons name="bulb-outline" size={18} color={colors.forest} style={{ marginTop: 2 }} />
              <T v="small" color={colors.ink} style={{ flex: 1 }}>{t}</T>
            </View>
          ))}
        </View>
      )}
      <Button title="Make a new plan" variant="secondary" icon="refresh" onPress={onEdit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bill: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 14, gap: 10 },
  billTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hero: { borderRadius: radius.xl, overflow: 'hidden', padding: 20, gap: 10, backgroundColor: '#165A2F' },
  heroValue: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 50, color: colors.white, letterSpacing: -1 },
  glass: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: radius.md, padding: 14, marginTop: 8, gap: 12 },
  catTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fixedRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  tip: { flexDirection: 'row', gap: 10, backgroundColor: colors.mint, borderRadius: radius.md, padding: 14 },
});
