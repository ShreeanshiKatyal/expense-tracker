import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '../../api';
import { Chip, EmptyState, ErrorBanner, ExpenseRow, Input, RoundButton, T } from '../../components/ui';
import { useCategories } from '../../hooks';
import { colors, fonts, radius } from '../../theme';
import { formatMoney, friendlyDate, startOfMonth, startOfWeek, toISODate } from '../../utils';

const PERIODS = [
  { label: 'All time', value: 'all' },
  { label: 'This month', value: 'month' },
  { label: 'This week', value: 'week' },
];

export default function Expenses() {
  const { categories } = useCategories();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [period, setPeriod] = useState('all');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // wait until the user stops typing for 300ms before searching
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  const search = useCallback(async () => {
    setLoading(true);
    const today = new Date();
    const start = period === 'week' ? startOfWeek(today) : period === 'month' ? startOfMonth(today) : null;
    try {
      const data = await api('/expenses/search', {
        params: {
          q: debounced.trim(),
          category_id: categoryId,
          start_date: start ? toISODate(start) : null,
          min_amount: minAmount,
          max_amount: maxAmount,
          limit: 200,
        },
      });
      setResults(data);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [debounced, categoryId, period, minAmount, maxAmount]);

  useFocusEffect(useCallback(() => { search(); }, [search]));

  // group results by date: "Today", "Yesterday", "Mon, 8 Dec"
  const sections = useMemo(() => {
    const map = new Map();
    for (const e of results) {
      if (!map.has(e.expense_date)) map.set(e.expense_date, []);
      map.get(e.expense_date).push(e);
    }
    return [...map.entries()].map(([d, data]) => ({
      title: friendlyDate(d),
      total: data.reduce((s, e) => s + e.amount, 0),
      data,
    }));
  }, [results]);

  const total = results.reduce((s, e) => s + e.amount, 0);
  const activeFilters = (period !== 'all') + !!minAmount + !!maxAmount;

  const header = (
    <View style={{ gap: 14, paddingBottom: 4 }}>
      <T v="h1">Expenses</T>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Input
          style={{ flex: 1 }}
          icon="search"
          placeholder="Search food, uber, rent…"
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          right={query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={colors.faint} />
            </Pressable>
          ) : null}
        />
        <View><RoundButton icon="options-outline" size={54} dark={showFilters || activeFilters > 0} onPress={() => setShowFilters((s) => !s)} />{activeFilters > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{activeFilters}</Text></View>}</View>
      </View>

      {showFilters && (
        <View style={styles.filterPanel}>
          <Text style={styles.filterLabel}>Time</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {PERIODS.map((p) => (
              <Chip key={p.value} label={p.label} selected={period === p.value} onPress={() => setPeriod(p.value)} />
            ))}
          </View>
          <Text style={styles.filterLabel}>Amount (₹)</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Input style={{ flex: 1 }} placeholder="Min" keyboardType="numeric" value={minAmount} onChangeText={(t) => setMinAmount(t.replace(/[^0-9.]/g, ''))} />
            <Input style={{ flex: 1 }} placeholder="Max" keyboardType="numeric" value={maxAmount} onChangeText={(t) => setMaxAmount(t.replace(/[^0-9.]/g, ''))} />
          </View>
          {activeFilters > 0 && (
            <Pressable onPress={() => { setPeriod('all'); setMinAmount(''); setMaxAmount(''); }}>
              <Text style={{ color: colors.danger, fontFamily: fonts.semibold }}>Clear filters</Text>
            </Pressable>
          )}
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="All" selected={categoryId === null} onPress={() => setCategoryId(null)} />
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} icon={c.icon} color={c.color} selected={categoryId === c.id}
            onPress={() => setCategoryId(categoryId === c.id ? null : c.id)} />
        ))}
      </ScrollView>

      <ErrorBanner message={error} />

      <View style={styles.resultBar}>
        <Text style={fonts.regular && { fontFamily: fonts.regular, fontSize: 12.5, color: colors.sub }}>
          {results.length} {results.length === 1 ? 'expense' : 'expenses'} · <Text style={{ fontFamily: fonts.semibold, color: colors.ink }}>{formatMoney(total)}</Text>
        </Text>
        {loading && <ActivityIndicator size="small" color={colors.forest} />}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <SectionList
        sections={sections}
        keyExtractor={(e) => String(e.id)}
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 14, paddingBottom: 120 }}
        ListHeaderComponent={header}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        renderSectionHeader={({ section }) => (
          <View style={styles.dayHeader}>
            <Text style={styles.dayTitle}>{section.title}</Text>
            <Text style={styles.dayTotal}>{formatMoney(section.total)}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <View style={{ marginBottom: 10 }}>
            <ExpenseRow expense={item} onPress={() => router.push(`/expense/${item.id}`)} />
          </View>
        )}
        ListEmptyComponent={!loading ? (
          <EmptyState
            icon={debounced || categoryId || activeFilters ? 'search-outline' : 'receipt-outline'}
            title={debounced || categoryId || activeFilters ? 'No matching expenses' : 'No expenses yet'}
            message={debounced ? `Nothing found for "${debounced}". Try another word.` : 'Tap the + button to add your first one.'}
          />
        ) : null}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  filterBtn: {
    width: 50, height: 50, borderRadius: radius.md, backgroundColor: colors.card,
    borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center',
  },
  filterBtnActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  badge: {
    position: 'absolute', top: -5, right: -5, minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  filterPanel: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, gap: 10 },
  filterLabel: { fontSize: 13, fontFamily: fonts.medium, color: colors.sub },
  resultBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, marginBottom: 8, paddingHorizontal: 4 },
  dayTitle: { fontSize: 12, fontFamily: fonts.semibold, color: colors.sub, textTransform: 'uppercase', letterSpacing: 0.5 },
  dayTotal: { fontSize: 12, fontFamily: fonts.semibold, color: colors.sub },
  item: { backgroundColor: colors.card, paddingHorizontal: 14 },
  itemFirst: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingTop: 2 },
  itemLast: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, paddingBottom: 2 },
});
