import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { api } from '../../api';
import { useAuth } from '../../auth';
import DonutChart from '../../components/DonutChart';
import TerraceArt from '../../components/TerraceArt';
import {
  Card, CategoryIcon, EmptyState, ErrorBanner, ExpenseRow, ProgressBar, RoundButton, Screen, SectionTitle, StatTile, T, UnderlineTabs,
} from '../../components/ui';
import { colors, fonts, radius } from '../../theme';
import { formatMoney, greeting, startOfMonth, startOfWeek, toISODate } from '../../utils';

export default function Home() {
  const { user } = useAuth();
  const [period, setPeriod] = useState('month');
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [budget, setBudget] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const today = new Date();
    const start = period === 'week' ? startOfWeek(today) : startOfMonth(today);
    try {
      const [s, r, b] = await Promise.all([
        api('/expenses/summary', { params: { start_date: toISODate(start), end_date: toISODate(today) } }),
        api('/expenses', { params: { limit: 5 } }),
        api('/budget/current'),
      ]);
      setSummary(s); setRecent(r); setBudget(b); setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [period]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const days = summary ? Math.max(1, Math.round((new Date() - new Date(summary.start_date)) / 86400000) + 1) : 1;
  const firstName = user?.name?.split(' ')[0] || 'there';
  const periodWord = period === 'week' ? 'this week' : 'this month';
  const prog = budget?.progress;

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <View style={styles.header}>
        <T v="h1">Hi, {firstName}</T>
        <RoundButton icon="notifications-outline" onPress={() => router.push('/budget')} />
      </View>

      <UnderlineTabs value={period} onChange={setPeriod} options={[{ label: 'This month', value: 'month' }, { label: 'This week', value: 'week' }]} />
      <ErrorBanner message={error} />

      {/* Hero card with the green artwork */}
      <View style={styles.hero}>
        <TerraceArt seed={5} bands={9} palette="teal" />
        <T v="label" color="rgba(255,255,255,0.8)">Spent {periodWord}</T>
        <Text style={styles.heroValue}>{formatMoney(summary?.total ?? 0)}</Text>
        <View style={styles.glass}>
          <View style={{ flex: 1 }}>
            <T v="caption">{greeting()}</T>
            <T v="bodyStrong">{summary?.count ?? 0} expenses · {formatMoney(Math.round((summary?.total ?? 0) / days))}/day</T>
          </View>
          <RoundButton dark icon="add" size={40} onPress={() => router.push('/add')} />
        </View>
      </View>

      {/* Budget glance */}
      <Pressable onPress={() => router.push('/budget')}>
        <Card style={{ gap: 10 }}>
          <SectionTitle title="Your budget" />
          {prog ? (
            <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T v="small">Spent {formatMoney(prog.spent)} of {formatMoney(prog.spendable)}</T>
                <T v="small" color={colors.ink}>{prog.days_left} days left</T>
              </View>
              <ProgressBar percent={prog.percent} color={prog.percent > 100 ? colors.danger : prog.percent >= 80 ? colors.warning : colors.forest} height={10} />
              <T v="small">You can safely spend <T v="small" color={colors.forest} style={{ fontFamily: fonts.semibold }}>{formatMoney(prog.safe_daily)}</T> a day.</T>
            </>
          ) : (
            <T v="small">Make a plan from your bills and savings goal. Tap to start.</T>
          )}
        </Card>
      </Pressable>

      {/* Category breakdown */}
      <View style={{ gap: 12 }}>
        <SectionTitle title="Where your money went" />
        {summary && summary.count > 0 ? (
          <Card style={{ gap: 18 }}>
            <View style={{ alignItems: 'center' }}>
              <DonutChart data={summary.by_category.map((c) => ({ value: c.total, color: c.color }))} label="Total" value={formatMoney(summary.total)} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <StatTile label="Top" value={summary.by_category[0].name.split(' ')[0]} />
              <StatTile label="Share" value={`${Math.round(summary.by_category[0].percent)}%`} />
              <StatTile label="Days" value={String(summary.by_day.length)} />
            </View>
            <View style={{ gap: 14 }}>
              {summary.by_category.map((c) => (
                <View key={c.category_id ?? 'none'} style={styles.legendRow}>
                  <CategoryIcon icon={c.icon} color={c.color} size={38} />
                  <View style={{ flex: 1 }}>
                    <View style={styles.legendTop}>
                      <T v="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>{c.name}</T>
                      <T v="bodyStrong">{formatMoney(c.total)}</T>
                    </View>
                    <ProgressBar percent={Math.max(c.percent, 2)} color={c.color} height={6} />
                  </View>
                </View>
              ))}
            </View>
          </Card>
        ) : (
          <Card>
            <EmptyState icon="pie-chart-outline" title={`Nothing spent ${periodWord}`} message="Add an expense and your breakdown shows up here." actionTitle="Add expense" onAction={() => router.push('/add')} />
          </Card>
        )}
      </View>

      {recent.length > 0 && (
        <View style={{ gap: 12 }}>
          <SectionTitle title="Recent expenses" action="See all" onAction={() => router.push('/expenses')} />
          {recent.map((e) => <ExpenseRow key={e.id} expense={e} onPress={() => router.push(`/expense/${e.id}`)} />)}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hero: { borderRadius: radius.xl, overflow: 'hidden', padding: 20, paddingTop: 22, minHeight: 210, justifyContent: 'space-between', backgroundColor: colors.forestDeep },
  heroValue: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 52, color: colors.white, letterSpacing: -1 },
  glass: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.94)', borderRadius: radius.md, padding: 12, paddingLeft: 16, marginTop: 24 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  legendTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, gap: 8 },
});
